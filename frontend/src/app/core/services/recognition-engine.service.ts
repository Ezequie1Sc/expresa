import { Injectable, inject, signal } from '@angular/core';
import {
  ConfirmedSignEvent,
  DetectedHand,
  RecognitionVisualState,
} from '../models/ai.models';
import { Gesture } from '../ai/gesture';
import type { RawFrame, vote } from '../ai/dtw';
import { CameraAccessError, CameraService } from './camera.service';
import { HandLandmarkerService } from './hand-landmarker.service';
import { PreferencesService } from './preferences.service';
import { AccessibilityAnnouncerService } from './accessibility-announcer.service';

const HAND_CONNECTIONS: readonly [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

@Injectable({ providedIn: 'root' })
export class RecognitionEngineService {
  private readonly camera = inject(CameraService);
  private readonly landmarker = inject(HandLandmarkerService);
  private readonly prefs = inject(PreferencesService);
  private readonly announcer = inject(AccessibilityAnnouncerService);

  readonly visualState = signal<RecognitionVisualState>('camera-off');
  readonly statusDetail = signal<string>(
    'Cámara desactivada. Presiona Iniciar cámara para comenzar.',
  );
  readonly candidate = signal<
    (ReturnType<typeof vote> & { reason: string; latency: number }) | null
  >(null);
  readonly lastConfirmed = signal<ConfirmedSignEvent | null>(null);
  readonly detectedHandsCount = signal<number>(0);
  readonly handFramesInBuffer = signal<number>(0);
  readonly accumulatedTokens = signal<string[]>([]);
  readonly sessionHistory = signal<ConfirmedSignEvent[]>([]);
  readonly privacyMode = signal<boolean>(
    this.prefs.preferences().privacyModeDefault,
  );

  readonly cameraActive = this.camera.active;
  readonly cameraDevices = this.camera.devices;
  readonly activeCameraId = this.camera.activeDeviceId;
  readonly modelStatus = signal('idle');
  readonly modelBackend = signal('DTW-KNN');
  readonly detectorReady = this.landmarker.ready;
  readonly sides = signal('');
  readonly phase = signal('esperando');
  readonly duration = signal(0);

  private worker: Worker | null = null;
  private cancelLoad?: () => void;
  private busy = false;
  private epoch = 0;
  private lastTime = -Infinity;
  private gesture = new Gesture();
  private replay?: ReturnType<Gesture['push']>;
  exportSequence() {
    if (!this.replay) return;
    const { raw, selected, ms } = this.replay;
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            version: '1.3',
            raw,
            frames: selected,
            durationMs: ms,
          }),
        ],
        { type: 'application/json' },
      ),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expresa-camara.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  private loadWorker() {
    const worker = new Worker(
      new URL('../ai/recognizer.worker', import.meta.url),
      { type: 'module' },
    );
    this.worker = worker;
    return new Promise<void>((resolve, reject) => {
      this.cancelLoad = () => reject(Error('Inicio cancelado'));
      const fail = (message: string) => {
        reject(Error(message));
        if (this.running) {
          this.stop();
          this.visualState.set('recoverable-error');
          this.statusDetail.set(message);
        }
      };
      worker.onerror = (e) => fail(e.message);
      worker.onmessage = ({ data }) => {
        if (data.error) {
          fail(data.error);
          return;
        }
        if (data.ready) {
          this.cancelLoad = undefined;
          resolve();
          return;
        }
        this.busy = false;
        if (data.epoch !== this.epoch || this.paused()) return;
        this.candidate.set(data);

        if (this.practiceMode()) {
          const accepted = data.reason === 'Aceptada';

          this.visualState.set(
            accepted
              ? 'confirmed-sign'
              : 'insufficient-prediction'
          );

          this.statusDetail.set(
            accepted
              ? 'Coincidencia experimental encontrada.'
              : 'Intenta reproducir nuevamente el movimiento.'
          );

          return;
        }
        const vocabulary = [
          'Agua',
          'Comida',
          'Hambre',
          'Gracias',
          'Ayuda'
        ];

        const validCandidate =
          typeof data.label === 'string' &&
          vocabulary.includes(data.label) &&
          Number.isFinite(data.distance);

        if (!validCandidate) {
          this.visualState.set('insufficient-prediction');
          this.statusDetail.set('Sin candidato valido.');
          return;
        }

        this.statusDetail.set(
          'Candidato incorporado al texto.'
        );
        const event = {
          id: crypto.randomUUID(),
          label: data.label,
          timestamp: Date.now(),
          distance: data.distance,
        };
        this.lastConfirmed.set(event);
        this.accumulatedTokens.update((t) => [...t, event.label]);
        this.sessionHistory.update((h) => [event, ...h].slice(0, 50));
        this.visualState.set('confirmed-sign');
        this.announcer.announce(event.label);
      };
      worker.postMessage({
        base: new URL('assets/lsa64/', document.baseURI).href,
      });
    });
  }
  private displayCanvas: HTMLCanvasElement | null = null;
  private displayCtx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private running = false;
  private generation = 0;
  readonly paused = signal(false);
  readonly practiceMode = signal(false);
  readonly showLandmarks = signal(true);

  togglePause(): void {
    this.paused.update((value) => !value);
    this.epoch++;
    this.gesture = new Gesture();
    if (!this.paused() && this.running) {
      this.gesture.state = 'retirar manos';
      this.gesture.lastSeen = performance.now();
    }
    this.phase.set(this.gesture.state);
    this.duration.set(0);
    this.candidate.set(null);
    this.handFramesInBuffer.set(0);
    this.visualState.set('waiting-hands');
    this.statusDetail.set(
      this.paused()
        ? 'Reconocimiento en pausa.'
        : 'Retira las manos y comienza otro gesto.',
    );
  }

  attachCanvas(canvas: HTMLCanvasElement | null): void {
    this.displayCanvas = canvas;
    this.displayCtx = canvas ? canvas.getContext('2d') : null;
  }

  togglePrivacyMode(): void {
    const next = !this.privacyMode();
    this.privacyMode.set(next);
    this.clearCanvas();
    this.prefs.update({ privacyModeDefault: next });
    this.announcer.announce(
      next
        ? 'Modo privacidad activado: video oculto, solo landmarks visibles.'
        : 'Modo privacidad desactivado: vista de cámara visible.',
    );
  }

  async start(deviceId?: string): Promise<void> {
    this.stop();
    const generation = this.generation;
    this.privacyMode.set(this.prefs.preferences().privacyModeDefault);
    this.visualState.set('model-loading');
    this.statusDetail.set(
      'Cargando plantillas LSA64 y detector MediaPipe en tu navegador...',
    );

    this.modelStatus.set('loading');
    try {
      await Promise.all([this.loadWorker(), this.landmarker.ensureLoaded()]);
      if (generation !== this.generation) return;
      this.modelStatus.set('ready');
      this.landmarker.resetTimestamp();

      await this.camera.start(
        deviceId || this.prefs.preferences().preferredCameraId || undefined,
      );

      if (generation !== this.generation) return;
      this.running = true;
      this.visualState.set('waiting-hands');
      this.statusDetail.set(
        'Cámara activa. Muestra una o ambas manos dentro del encuadre.',
      );
      this.announcer.announce(
        'Cámara iniciada y modelo listo para reconocer señas.',
      );
      this.loop();
    } catch (err) {
      if (generation !== this.generation) return;
      this.stop();
      this.running = false;
      if (err instanceof CameraAccessError) {
        if (err.code === 'permission-denied') {
          this.visualState.set('permission-denied');
        } else if (err.code === 'not-found' || err.code === 'unsupported') {
          this.visualState.set('camera-unavailable');
        } else {
          this.visualState.set('recoverable-error');
        }
        this.statusDetail.set(err.message);
      } else {
        this.visualState.set('recoverable-error');
        this.statusDetail.set(
          err instanceof Error
            ? err.message
            : 'Error recuperable al iniciar el reconocimiento.',
        );
      }
      this.announcer.announce(this.statusDetail());
    }
  }

  async switchCamera(deviceId: string): Promise<void> {
    this.prefs.update({ preferredCameraId: deviceId });
    if (this.running) {
      await this.start(deviceId);
    }
  }

  stop(): void {
    this.generation++;
    this.cancelLoad?.();
    this.cancelLoad = undefined;
    this.worker?.terminate();
    this.worker = null;
    this.busy = false;
    this.modelStatus.set('idle');
    this.replay = undefined;
    this.duration.set(0);
    this.sides.set('');
    this.paused.set(false);
    this.landmarker.close();
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.camera.stop();
    this.epoch++;
    this.gesture = new Gesture();
    this.phase.set(this.gesture.state);
    this.duration.set(0);
    this.candidate.set(null);
    this.detectedHandsCount.set(0);
    this.handFramesInBuffer.set(0);
    this.clearCanvas();
    this.visualState.set('camera-off');
    this.statusDetail.set('Cámara detenida. El reconocimiento está detenido.');
  }

  appendSpace(): void {
    this.accumulatedTokens.update((tokens) => [...tokens, ' ']);
  }

  removeLastToken(): void {
    this.accumulatedTokens.update((tokens) => tokens.slice(0, -1));
  }

  clearAccumulatedText(): void {
    this.accumulatedTokens.set([]);
    this.lastConfirmed.set(null);
  }

  replaceAccumulatedText(newText: string): void {
    const trimmed = newText.trim();
    this.accumulatedTokens.set(trimmed ? [trimmed] : []);
  }

  getAccumulatedText(): string {
    const raw = this.accumulatedTokens();
    let out = '';
    for (let i = 0; i < raw.length; i++) {
      const token = raw[i];
      if (token === ' ') {
        if (!out.endsWith(' ')) out += ' ';
      } else if (token.length > 1 && token !== 'LL') {
        if (out.length > 0 && !out.endsWith(' ')) out += ' ';
        out += token + ' ';
      } else {
        out += token;
      }
    }
    return out.trim();
  }

  private loop = (): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);

    try {
      this.processFrame();
    } catch {
      this.stop();
      this.visualState.set('recoverable-error');
      this.statusDetail.set(
        'No se pudo procesar el fotograma. Puedes reiniciar la cámara.',
      );
      this.announcer.announce(this.statusDetail());
    }
  };

  private processFrame(): void {
    const now = performance.now();
    if (now - this.lastTime < 48) return;
    const source = this.camera.captureRawFrame();
    if (!source) return;
    this.lastTime = now;
    const hands = this.landmarker.detectForVideo(source, now);
    this.detectedHandsCount.set(hands.length);
    this.renderDisplay(source, hands);
    if (this.paused()) return;
    const frame: RawFrame = {};
    for (const h of hands.slice().sort((a, b) => a.score - b.score)) {
      if (
        h.landmarks.length === 21 &&
        h.landmarks.every((p) => [p.x, p.y, p.z].every(Number.isFinite))
      )
        frame[h.handedness] = h.landmarks.map((p) => [p.x, p.y, p.z]);
    }
    this.sides.set(Object.keys(frame).join(' + '));
    const previous = this.gesture.state;
    const completed = this.gesture.push(now, frame);
    if (previous === 'esperando' && this.gesture.state === 'capturando') {
      this.visualState.set('analyzing');
      this.statusDetail.set(
        'Capturando el gesto. Retira las manos al terminar.',
      );
      this.candidate.set(null);
    }
    this.phase.set(this.gesture.state);
    const frames = this.gesture.samples;
    this.handFramesInBuffer.set(frames.length);
    if (frames.length) this.duration.set(now - frames[0].time);
    if (!completed) return;
    this.replay = completed;
    this.duration.set(completed.ms);
    if (completed.reason || this.busy) {
      this.candidate.set(null);
      this.visualState.set('insufficient-prediction');
      this.statusDetail.set(completed.reason || 'Procesando el gesto anterior');
      return;
    }
    this.busy = true;
    this.worker!.postMessage({ seq: completed.seq, epoch: this.epoch }, [
      completed.seq.buffer,
    ]);
  }

  private renderDisplay(
    mirroredSource: HTMLCanvasElement,
    hands: readonly DetectedHand[],
  ): void {
    const canvas = this.displayCanvas;
    const ctx = this.displayCtx;
    if (!canvas || !ctx) return;

    if (
      canvas.width !== mirroredSource.width ||
      canvas.height !== mirroredSource.height
    ) {
      canvas.width = mirroredSource.width;
      canvas.height = mirroredSource.height;
    }

    if (this.privacyMode()) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Cuadrícula sutil en modo privacidad
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 40; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 40; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    } else {
      ctx.drawImage(mirroredSource, 0, 0, canvas.width, canvas.height);
    }

    if (!this.showLandmarks() && !this.privacyMode()) return;
    for (const hand of hands) {
      const isLeft = hand.handedness === 'Left';
      ctx.strokeStyle = isLeft ? '#93C5FD' : '#2563EB';
      ctx.lineWidth = 3;

      for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
        const a = hand.landmarks[startIdx];
        const b = hand.landmarks[endIdx];
        if (!a || !b) continue;
        ctx.beginPath();
        ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
        ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
        ctx.stroke();
      }

      for (let i = 0; i < hand.landmarks.length; i++) {
        const lm = hand.landmarks[i];
        ctx.beginPath();
        ctx.arc(
          lm.x * canvas.width,
          lm.y * canvas.height,
          i === 0 ? 6 : 4,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = i === 0 ? '#FEF3C7' : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#173A9B';
        ctx.stroke();
      }
    }
  }

  private clearCanvas(): void {
    if (!this.displayCanvas || !this.displayCtx) return;
    this.displayCtx.clearRect(
      0,
      0,
      this.displayCanvas.width,
      this.displayCanvas.height,
    );
  }
}

