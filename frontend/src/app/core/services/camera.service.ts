import { Injectable, signal } from '@angular/core';
import { CameraDeviceInfo } from '../models/ai.models';

export type CameraErrorCode =
  | 'unsupported'
  | 'permission-denied'
  | 'not-found'
  | 'in-use'
  | 'unknown';

export class CameraAccessError extends Error {
  constructor(
    public readonly code: CameraErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'CameraAccessError';
  }
}

@Injectable({ providedIn: 'root' })
export class CameraService {
  readonly active = signal<boolean>(false);
  readonly devices = signal<CameraDeviceInfo[]>([]);
  readonly activeDeviceId = signal<string>('');

  private generation = 0;
  private stream: MediaStream | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private captureCanvas: HTMLCanvasElement | null = null;
  private captureCtx: CanvasRenderingContext2D | null = null;
  private lastVideoTime = -1;

  isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }

  /**
   * Solicita permiso de cámara únicamente tras acción explícita del usuario.
   * Prioriza la cámara frontal (facingMode: 'user') salvo que se indique deviceId.
   */
  async start(deviceId?: string): Promise<HTMLVideoElement> {
    if (!this.isSupported()) {
      throw new CameraAccessError(
        'unsupported',
        'Tu navegador no permite acceso a la cámara mediante getUserMedia.'
      );
    }

    this.stop();
    const generation = this.generation;

    const videoConstraints: MediaTrackConstraints = deviceId
      ? {
          deviceId: { exact: deviceId },
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30, max: 30 }
        }
      : {
          facingMode: { ideal: 'user' },
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30, max: 30 }
        };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false
      });

      if (generation !== this.generation) {
        stream.getTracks().forEach(track => track.stop());
        throw new Error('Inicio cancelado');
      }
      this.stream = stream;
      const video = document.createElement('video');
      this.videoElement = video;
      video.srcObject = stream;
      video.playsInline = true;
      video.muted = true;
      await video.play();

      if (generation !== this.generation) throw new Error('Inicio cancelado');
      this.lastVideoTime = -1;

      const captureCanvas = document.createElement('canvas');
      captureCanvas.width = video.videoWidth || 640;
      captureCanvas.height = video.videoHeight || 480;
      this.captureCanvas = captureCanvas;
      this.captureCtx = captureCanvas.getContext('2d', { willReadFrequently: false });

      const track = stream.getVideoTracks()[0];
      this.activeDeviceId.set(track?.getSettings().deviceId ?? deviceId ?? '');
      this.active.set(true);
      await this.refreshDevices().catch(() => []);

      return video;
    } catch (err) {
      if (generation === this.generation) this.stop();
      const domErr = err as { name?: string };
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        throw new CameraAccessError(
          'permission-denied',
          'Permiso de cámara denegado. Habilítalo en la configuración del navegador para continuar.'
        );
      }
      if (domErr?.name === 'NotFoundError' || domErr?.name === 'DevicesNotFoundError') {
        throw new CameraAccessError(
          'not-found',
          'No se detectó ninguna cámara disponible en este dispositivo.'
        );
      }
      if (domErr?.name === 'NotReadableError' || domErr?.name === 'TrackStartError') {
        throw new CameraAccessError(
          'in-use',
          'La cámara está siendo utilizada por otra aplicación.'
        );
      }
      throw new CameraAccessError(
        'unknown',
        'No se pudo iniciar la cámara. Verifica los permisos y vuelve a intentarlo.'
      );
    }
  }

  async refreshDevices(): Promise<CameraDeviceInfo[]> {
    if (!this.isSupported() || !navigator.mediaDevices.enumerateDevices) {
      return [];
    }
    const all = await navigator.mediaDevices.enumerateDevices();
    const cameras = all
      .filter((d) => d.kind === 'videoinput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Cámara ${idx + 1}`
      }));
    this.devices.set(cameras);
    return cameras;
  }

  /**
   * Captura el fotograma original. Solo la vista aplica el espejo CSS.
   * Devuelve null si el fotograma del video no cambió desde la última lectura.
   */
  captureRawFrame(): HTMLCanvasElement | null {
    const video = this.videoElement;
    const canvas = this.captureCanvas;
    const ctx = this.captureCtx;
    if (!video || !canvas || !ctx || video.readyState < 2) {
      return null;
    }

    if (video.currentTime === this.lastVideoTime) {
      return null;
    }
    this.lastVideoTime = video.currentTime;

    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.save();

    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();

    return canvas;
  }

  stop(): void {
    this.generation++;
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.pause();
      this.videoElement.srcObject = null;
      this.videoElement = null;
    }
    this.captureCanvas = null;
    this.captureCtx = null;
    this.lastVideoTime = -1;
    this.active.set(false);
  }
}
