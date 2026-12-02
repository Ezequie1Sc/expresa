import { Injectable, signal } from '@angular/core';
import type { HandLandmarker } from '@mediapipe/tasks-vision';
import { environment } from '../../../environments/environment';
import { DetectedHand, HandednessLabel, HandLandmarkPoint } from '../models/ai.models';

@Injectable({ providedIn: 'root' })
export class HandLandmarkerService {
  readonly ready = signal<boolean>(false);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  private landmarker: HandLandmarker | null = null;
  private generation = 0;
  private lastTimestampMs = 0;

  async ensureLoaded(): Promise<void> {
    if (this.landmarker && this.ready()) {
      return;
    }
    const generation = ++this.generation;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(
        environment.mediapipeWasmBaseUrl
      );

      const detector = await vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: `${environment.modelBasePath}/hand_landmarker.task`,
          delegate: 'CPU'
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.7,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.7
      });

      if (generation !== this.generation) { detector.close(); return; }
      this.landmarker = detector;
      this.lastTimestampMs = 0;
      this.ready.set(true);
    } catch (err) {
      if (generation !== this.generation) return;
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo inicializar MediaPipe Hand Landmarker.';
      this.errorMessage.set(msg);
      this.ready.set(false);
      throw err;
    } finally {
      if (generation === this.generation) this.loading.set(false);
    }
  }

  /**
   * Detecta manos sobre el canvas original, sin espejo.
   * Garantiza timestamps monotónicos estrictamente crecientes.
   */
  detectForVideo(source: HTMLCanvasElement, timestampMs: number): DetectedHand[] {
    if (!this.landmarker) return [];
    const safeTs = timestampMs > this.lastTimestampMs ? timestampMs : this.lastTimestampMs + 1;
    this.lastTimestampMs = safeTs;

    const result = this.landmarker.detectForVideo(source, safeTs);
    if (!result.landmarks || result.landmarks.length === 0) {
      return [];
    }

    const hands: DetectedHand[] = [];
    for (let i = 0; i < result.landmarks.length; i++) {
      const lmList = result.landmarks[i];
      const cat = result.handedness?.[i]?.[0];
      const rawName = cat?.categoryName;
      if(rawName!=='Left' && rawName!=='Right')continue;
      const handedness: HandednessLabel = rawName === 'Left' ? 'Left' : 'Right';
      const score = cat?.score ?? 1;

      const landmarks: HandLandmarkPoint[] = lmList.map((pt) => ({
        x: pt.x,
        y: pt.y,
        z: pt.z
      }));

      hands.push({ handedness, landmarks, score });
    }
    return hands;
  }

  resetTimestamp(): void {
    this.lastTimestampMs = 0;
  }

  close(): void {
    this.generation++;
    this.loading.set(false);
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.ready.set(false);
    this.lastTimestampMs = 0;
  }
}
