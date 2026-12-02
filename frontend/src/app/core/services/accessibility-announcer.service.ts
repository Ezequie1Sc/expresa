import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AccessibilityAnnouncerService {
  readonly message = signal<string>('');
  private clearTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Anuncia únicamente resultados confirmados o cambios de estado relevantes.
   * Nunca debe invocarse por predicciones provisionales fotograma a fotograma.
   */
  announce(text: string): void {
    if (this.clearTimer) {
      clearTimeout(this.clearTimer);
    }
    this.message.set('');
    queueMicrotask(() => {
      this.message.set(text);
    });
    this.clearTimer = setTimeout(() => {
      this.message.set('');
    }, 4000);
  }
}
