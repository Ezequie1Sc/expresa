import { Injectable, signal } from '@angular/core';

interface BrowserSpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    [index: number]: {
      readonly isFinal: boolean;
      readonly 0: { readonly transcript: string };
    };
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

@Injectable({ providedIn: 'root' })
export class SpeechRecognitionService {
  readonly supported = signal<boolean>(this.detectSupport());
  readonly listening = signal<boolean>(false);
  readonly interimTranscript = signal<string>('');
  readonly finalTranscript = signal<string>('');
  readonly errorMessage = signal<string | null>(null);
  readonly language = signal<string>('es-AR');

  private recognition: BrowserSpeechRecognition | null = null;

  private getConstructor(): SpeechRecognitionCtor | null {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  }

  private detectSupport(): boolean {
    return this.getConstructor() !== null;
  }

  start(lang: string = this.language()): void {
    const Ctor = this.getConstructor();
    if (!Ctor) {
      this.errorMessage.set(
        'Tu navegador no es compatible con Web Speech API. Puedes escribir el texto manualmente.'
      );
      return;
    }

    this.stop();
    this.errorMessage.set(null);
    this.language.set(lang);

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onstart = () => {
      this.listening.set(true);
    };

    rec.onresult = (event) => {
      let interim = '';
      let finalized = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalized += text + ' ';
        } else {
          interim += text;
        }
      }
      this.interimTranscript.set(interim.trim());
      if (finalized.trim()) {
        this.finalTranscript.update((prev) => `${prev} ${finalized.trim()}`.trim());
      }
    };

    rec.onerror = (ev) => {
      const map: Record<string, string> = {
        'not-allowed': 'Permiso de micrófono denegado por el usuario o el navegador.',
        'service-not-allowed': 'El servicio de reconocimiento de voz del navegador fue bloqueado.',
        'no-speech': 'No se detectó voz. Intenta hablar más cerca del micrófono.',
        'audio-capture': 'No se encontró un micrófono operativo.',
        network:
          'Error de red: el reconocimiento de voz del navegador requiere conexión a Internet.'
      };
      this.errorMessage.set(map[ev.error] ?? `Error de reconocimiento de voz: ${ev.error}`);
      this.listening.set(false);
    };

    rec.onend = () => {
      this.listening.set(false);
      this.interimTranscript.set('');
    };

    try {
      this.recognition = rec;
      rec.start();
    } catch {
      this.errorMessage.set('No se pudo iniciar la escucha del micrófono.');
      this.listening.set(false);
    }
  }

  stop(): void {
    if (this.recognition) {
      this.recognition.onstart = null;
      this.recognition.onend = null;
      this.recognition.onerror = null;
      this.recognition.onresult = null;
      try {
        this.recognition.stop();
      } catch {
        // Ignora errores si ya estaba detenido.
      }
      this.recognition = null;
    }
    this.listening.set(false);
    this.interimTranscript.set('');
  }

  setFinalTranscript(text: string): void {
    this.finalTranscript.set(text);
  }

  clear(): void {
    this.finalTranscript.set('');
    this.interimTranscript.set('');
    this.errorMessage.set(null);
  }
}
