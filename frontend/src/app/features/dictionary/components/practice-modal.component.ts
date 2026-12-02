import {
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import {
  LucideDynamicIcon,
  LucideX,
  LucideCamera,
  LucideCameraOff,
  LucideCircleCheck,
  LucideRefreshCw,
  LucideShield,
} from '@lucide/angular';

import {
  RecognitionEngineService,
} from '../../../core/services/recognition-engine.service';

@Component({
  selector: 'expresa-practice-modal',
  standalone: true,
  imports: [LucideDynamicIcon],
  templateUrl: './practice-modal.component.html',
  styleUrl: './practice-modal.component.scss',
})
export class PracticeModalComponent implements OnDestroy {
  readonly engine = inject(RecognitionEngineService);

  readonly label = input.required<string>();
  readonly videoUrl = input.required<string>();

  readonly closed = output<void>();
  readonly completed = output<string>();

  readonly cameraCanvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>('cameraCanvas');

  readonly referenceVideo =
    viewChild.required<ElementRef<HTMLVideoElement>>('referenceVideo');

  readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly attempts = signal(0);
  readonly successes = signal(0);
  readonly starting = signal(false);
  readonly slow = signal(false);
  readonly repeat = signal(true);

  readonly toast = signal<{
    type: 'success' | 'retry';
    title: string;
    message: string;
  } | null>(null);

  readonly icons = {
    close: LucideX,
    camera: LucideCamera,
    cameraOff: LucideCameraOff,
    check: LucideCircleCheck,
    retry: LucideRefreshCw,
    shield: LucideShield,
  };

  private lastCandidate: unknown = null;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private destroyed = false;

  constructor() {
    effect(() => {
      const candidate = this.engine.candidate();

      if (
        !this.engine.practiceMode() ||
        !candidate ||
        candidate === this.lastCandidate
      ) {
        return;
      }

      this.lastCandidate = candidate;

      this.attempts.update(value => value + 1);

      const correct =
        candidate.label === this.label() &&
        candidate.reason === 'Aceptada';

      if (correct) {
        this.successes.update(value => value + 1);

        this.completed.emit(this.label());

        this.showToast(
          'success',
          '¡Bien hecho!',
          `Tu gesto coincide con ${this.label()}.`
        );
      } else {
        this.showToast(
          'retry',
          'Sigue practicando',
          'Observa el video y repite el movimiento.'
        );
      }
    });
  }

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
  }

  async startCamera(): Promise<void> {
    if (this.starting() || this.destroyed) return;

    this.starting.set(true);
    this.lastCandidate = null;

    this.engine.practiceMode.set(true);

    this.engine.attachCanvas(
      this.cameraCanvas().nativeElement
    );

    try {
      await this.engine.start();
    } finally {
      if (!this.destroyed) {
        this.starting.set(false);
      }
    }
  }

  stopCamera(): void {
    this.engine.stop();
    this.engine.practiceMode.set(false);
    this.starting.set(false);
  }

  toggleSpeed(): void {
    this.slow.update(value => !value);

    this.referenceVideo().nativeElement.playbackRate =
      this.slow() ? 0.5 : 1;
  }

  toggleRepeat(): void {
    this.repeat.update(value => !value);
  }

  dismissToast(): void {
    clearTimeout(this.toastTimer);
    this.toast.set(null);
  }

  close(): void {
    this.cleanup();
    this.dialog().nativeElement.close();
    this.closed.emit();
  }

  onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  ngOnDestroy(): void {
    this.cleanup();
  }

  private cleanup(): void {
    if (this.destroyed) return;

    this.destroyed = true;

    clearTimeout(this.toastTimer);

    this.engine.stop();
    this.engine.practiceMode.set(false);
    this.engine.attachCanvas(null);
  }

  private showToast(
    type: 'success' | 'retry',
    title: string,
    message: string
  ): void {
    clearTimeout(this.toastTimer);

    this.toast.set({ type, title, message });

    this.toastTimer = setTimeout(() => {
      this.toast.set(null);
    }, 4000);
  }
}