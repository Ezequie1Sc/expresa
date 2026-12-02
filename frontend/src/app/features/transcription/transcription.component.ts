import { Component, OnDestroy, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ConversationService } from '../../core/services/conversation.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideCircleAlert as AlertCircle, LucideCheck as Check, LucideCopy as Copy, LucideDynamicIcon, LucideMic as Mic, LucideMicOff as MicOff, LucidePause as Pause, LucidePlay as Play, LucideSquare as Square, LucideTrash2 as Trash2, LucideVolume2 as Volume2 } from '@lucide/angular';
import { SpeechRecognitionService } from '../../core/services/speech-recognition.service';
import { SpeechSynthesisService } from '../../core/services/speech-synthesis.service';
import { PreferencesService } from '../../core/services/preferences.service';

@Component({
  selector: 'expresa-transcription',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideDynamicIcon],
  template: `
    <section aria-labelledby="transcription-heading" class="space-y-6">
      <div class="border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <h1 id="transcription-heading" class="text-2xl font-semibold tracking-tight">
          Voz y texto
        </h1>
        <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
          Dicta, revisa la transcripción o escucha un mensaje. El dictado puede usar el servicio en línea de tu navegador.
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Voz a texto -->
        <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-base font-semibold">Voz a texto</h2>
            @if (stt.listening()) {
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-medium">
                <span class="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                Micrófono activo
              </span>
            }
          </div>

          @if (!stt.supported()) {
            <div class="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 flex gap-2">
              <svg [lucideIcon]="icons.alert" [size]="16" class="shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Tu navegador no soporta SpeechRecognition / webkitSpeechRecognition. Puedes escribir o editar el texto manualmente en el campo inferior.
              </p>
            </div>
          }

          @if (stt.errorMessage(); as err) {
            <div role="alert" class="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-200">
              {{ err }}
            </div>
          }

          <div class="flex flex-wrap items-center gap-2">
            @if (!stt.listening()) {
              <button
                type="button"
                (click)="stt.start(selectedLang())"
                [disabled]="!stt.supported()"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cobalt text-white text-sm font-medium hover:bg-deepblue disabled:opacity-40 min-h-[44px]"
              >
                <svg [lucideIcon]="icons.mic" [size]="17" aria-hidden="true" />
                Iniciar escucha
              </button>
            } @else {
              <button
                type="button"
                (click)="stt.stop()"
                class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-medium hover:bg-red-700 min-h-[44px]"
              >
                <svg [lucideIcon]="icons.micOff" [size]="17" aria-hidden="true" />
                Detener escucha
              </button>
            }

            <select
              [ngModel]="selectedLang()"
              (ngModelChange)="selectedLang.set($event)"
              aria-label="Idioma de reconocimiento de voz"
              class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm min-h-[44px]"
            >
              <option value="es-AR">Español (Argentina)</option>
              <option value="es-ES">Español (España)</option>
              <option value="es-MX">Español (México)</option>
            </select>
          </div>

          @if (stt.interimTranscript()) {
            <div class="rounded-xl bg-cobalt/5 border border-cobalt/20 px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300">
              <span class="font-semibold text-cobalt dark:text-skybrand">Transcripción provisional: </span>
              {{ stt.interimTranscript() }}
            </div>
          }

          <div>
            <label for="stt-transcript" class="block text-xs font-medium text-zinc-500 mb-1.5">
              Transcripción final (editable)
            </label>
            <textarea
              id="stt-transcript"
              rows="5"
              [ngModel]="stt.finalTranscript()"
              (ngModelChange)="stt.setFinalTranscript($event)"
              placeholder="El texto transcrito aparecerá aquí. También puedes escribir directamente..."
              class="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-sm focus:border-cobalt focus:ring-1 focus:ring-cobalt"
            ></textarea>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              (click)="sendToConversation()" [disabled]="!stt.finalTranscript().trim()" class="tool-action">Enviar a conversación</button>
            <button type="button" (click)="copyTranscript()"
              [disabled]="!stt.finalTranscript()"
              class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium disabled:opacity-40"
            >
              <svg [lucideIcon]="copied() ? icons.check : icons.copy" [size]="14" aria-hidden="true" />
              {{ copied() ? 'Copiado' : 'Copiar' }}
            </button>
            <button
              type="button"
              (click)="stt.clear()"
              [disabled]="!stt.finalTranscript() && !stt.interimTranscript()"
              class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium disabled:opacity-40"
            >
              <svg [lucideIcon]="icons.trash" [size]="14" aria-hidden="true" />
              Limpiar
            </button>
            <button
              type="button"
              (click)="sendToTts()"
              [disabled]="!stt.finalTranscript()"
              class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium disabled:opacity-40"
            >
              <svg [lucideIcon]="icons.volume" [size]="14" aria-hidden="true" />
              Pasar a Texto a voz
            </button>
          </div>

          <p class="text-[11px] text-zinc-500 dark:text-zinc-400">
            Aviso de transparencia: el reconocimiento de voz mediante Web Speech API puede utilizar servicios externos del proveedor de tu navegador y requerir conexión a Internet.
          </p>
        </div>

        <!-- Texto a voz -->
        <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <h2 class="text-base font-semibold">Texto a voz (speechSynthesis)</h2>

          @if (!tts.supported()) {
            <div class="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              Tu navegador no soporta síntesis de voz mediante speechSynthesis.
            </div>
          }

          <div>
            <label for="tts-input" class="block text-xs font-medium text-zinc-500 mb-1.5">
              Texto para reproducir
            </label>
            <textarea
              id="tts-input"
              rows="5"
              [ngModel]="ttsText()"
              (ngModelChange)="ttsText.set($event)"
              placeholder="Escribe o pega el texto que deseas reproducir en voz alta..."
              class="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-sm focus:border-cobalt focus:ring-1 focus:ring-cobalt"
            ></textarea>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label class="block">
              <span class="text-zinc-500 block mb-1">Voz disponible (prioridad español)</span>
              <select
                [ngModel]="prefs.preferences().preferredVoiceUri"
                (ngModelChange)="prefs.update({ preferredVoiceUri: $event })"
                class="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs min-h-[40px]"
              >
                <option value="">Automática en español</option>
                @for (v of tts.voices(); track v.voiceURI) {
                  <option [value]="v.voiceURI">{{ v.name }} ({{ v.lang }})</option>
                }
              </select>
            </label>

            <div class="space-y-2">
              <label class="block">
                <span class="text-zinc-500 flex justify-between">
                  <span>Velocidad</span>
                  <span>{{ prefs.preferences().speechRate.toFixed(1) }}x</span>
                </span>
                <input
                  type="range"
                  min="0.5"
                  max="1.8"
                  step="0.1"
                  [ngModel]="prefs.preferences().speechRate"
                  (ngModelChange)="prefs.update({ speechRate: +$event })"
                  class="w-full accent-cobalt"
                />
              </label>

              <label class="block">
                <span class="text-zinc-500 flex justify-between">
                  <span>Volumen</span>
                  <span>{{ Math.round(prefs.preferences().speechVolume * 100) }}%</span>
                </span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  [ngModel]="prefs.preferences().speechVolume"
                  (ngModelChange)="prefs.update({ speechVolume: +$event })"
                  class="w-full accent-cobalt"
                />
              </label>
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              (click)="tts.speak(ttsText())"
              [disabled]="!ttsText().trim() || !tts.supported()"
              class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cobalt text-white text-sm font-medium hover:bg-deepblue disabled:opacity-40 min-h-[44px]"
            >
              <svg [lucideIcon]="icons.play" [size]="16" aria-hidden="true" />
              Reproducir
            </button>

            <button
              type="button"
              (click)="tts.togglePause()"
              [disabled]="!tts.speaking()"
              class="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-sm font-medium disabled:opacity-40 min-h-[44px]"
            >
              <svg [lucideIcon]="icons.pause" [size]="16" aria-hidden="true" />
              {{ tts.paused() ? 'Reanudar' : 'Pausar' }}
            </button>

            <button
              type="button"
              (click)="tts.stop()"
              [disabled]="!tts.speaking()"
              class="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-sm font-medium disabled:opacity-40 min-h-[44px]"
            >
              <svg [lucideIcon]="icons.stop" [size]="16" aria-hidden="true" />
              Detener
            </button>
          </div>
        </div>
      </div>
    </section>
  `
})
export class TranscriptionComponent implements OnDestroy {
  private readonly conversation = inject(ConversationService);
  private readonly router = inject(Router);
  sendToConversation(): void {
    const text = this.stt.finalTranscript().trim();
    if (!text) return;
    this.conversation.addMessage('hearing','voice',text);
    void this.router.navigateByUrl('/app/conversation');
  }
  readonly stt = inject(SpeechRecognitionService);
  readonly tts = inject(SpeechSynthesisService);
  readonly prefs = inject(PreferencesService);

  readonly Math = Math;
  readonly selectedLang = signal<string>('es-AR');
  readonly ttsText = signal<string>('');
  readonly copied = signal<boolean>(false);

  readonly icons = {
    mic: Mic,
    micOff: MicOff,
    copy: Copy,
    check: Check,
    trash: Trash2,
    volume: Volume2,
    play: Play,
    pause: Pause,
    stop: Square,
    alert: AlertCircle
  };

  ngOnDestroy(): void {
    this.stt.stop();
    this.tts.stop();
  }

  async copyTranscript(): Promise<void> {
    const t = this.stt.finalTranscript();
    if (!t || typeof navigator === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(t);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }

  sendToTts(): void {
    this.ttsText.set(this.stt.finalTranscript());
  }
}
