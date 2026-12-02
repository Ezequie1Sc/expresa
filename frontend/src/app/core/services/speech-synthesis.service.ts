import { Injectable, inject, signal } from '@angular/core';
import { PreferencesService } from './preferences.service';

@Injectable({ providedIn: 'root' })
export class SpeechSynthesisService {
  private readonly prefs = inject(PreferencesService);

  readonly supported = signal<boolean>(
    typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  readonly voices = signal<SpeechSynthesisVoice[]>([]);
  readonly speaking = signal<boolean>(false);
  readonly paused = signal<boolean>(false);

  constructor() {
    if (this.supported()) {
      this.loadVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => this.loadVoices());
    }
  }

  private loadVoices(): void {
    if (!this.supported()) return;
    const raw = window.speechSynthesis.getVoices();
    const sorted = [...raw].sort((a, b) => {
      const aEs = a.lang.toLowerCase().startsWith('es') ? 0 : 1;
      const bEs = b.lang.toLowerCase().startsWith('es') ? 0 : 1;
      if (aEs !== bEs) return aEs - bEs;
      return a.name.localeCompare(b.name);
    });
    this.voices.set(sorted);
  }

  speak(text: string): void {
    if (!this.supported() || !text.trim()) return;
    this.stop();

    const utterance = new SpeechSynthesisUtterance(text.trim());
    const p = this.prefs.preferences();
    utterance.rate = p.speechRate;
    utterance.volume = p.speechVolume;
    utterance.lang = 'es-AR';

    const selected =
      this.voices().find((v) => v.voiceURI === p.preferredVoiceUri) ??
      this.voices().find((v) => v.lang.toLowerCase().startsWith('es')) ??
      null;

    if (selected) {
      utterance.voice = selected;
      utterance.lang = selected.lang;
    }

    utterance.onstart = () => {
      this.speaking.set(true);
      this.paused.set(false);
    };
    utterance.onend = () => {
      this.speaking.set(false);
      this.paused.set(false);
    };
    utterance.onerror = () => {
      this.speaking.set(false);
      this.paused.set(false);
    };

    window.speechSynthesis.speak(utterance);
  }

  togglePause(): void {
    if (!this.supported() || !this.speaking()) return;
    if (this.paused()) {
      window.speechSynthesis.resume();
      this.paused.set(false);
    } else {
      window.speechSynthesis.pause();
      this.paused.set(true);
    }
  }

  stop(): void {
    if (!this.supported()) return;
    window.speechSynthesis.cancel();
    this.speaking.set(false);
    this.paused.set(false);
  }
}
