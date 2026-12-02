import { Component, OnDestroy, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideCheck as Check, LucideCopy as Copy, LucideDownload as Download, LucideHand as Hand, LucideDynamicIcon, LucideMessageSquare as MessageSquare, LucideMic as Mic, LucideMicOff as MicOff, LucideSend as Send, LucideTrash2 as Trash2, LucideType as Type, LucideVolume2 as Volume2, LucideX as X } from '@lucide/angular';
import { ConversationService } from '../../core/services/conversation.service';
import { RecognitionEngineService } from '../../core/services/recognition-engine.service';
import { SpeechRecognitionService } from '../../core/services/speech-recognition.service';
import { SpeechSynthesisService } from '../../core/services/speech-synthesis.service';
import { InputModality, ParticipantRole } from '../../core/models/ai.models';

@Component({
  selector: 'expresa-conversation',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideDynamicIcon],
  template: `
    <section aria-labelledby="conversation-heading" class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <div>
          <h1 id="conversation-heading" class="text-2xl font-semibold tracking-tight">
            Conversación
          </h1>
          <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Alterna entre participantes sin iniciar sesión y combina señas confirmadas, voz transcrita y texto manual.
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            (click)="copyConversation()"
            [disabled]="conversation.messages().length === 0"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium disabled:opacity-40"
          >
            <svg [lucideIcon]="copied() ? icons.check : icons.copy" [size]="14" aria-hidden="true" />
            {{ copied() ? 'Copiada' : 'Copiar' }}
          </button>
          <button
            type="button"
            (click)="exportConversation()"
            [disabled]="conversation.messages().length === 0"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium disabled:opacity-40"
          >
            <svg [lucideIcon]="icons.download" [size]="14" aria-hidden="true" />
            Exportar .txt
          </button>
          <button
            type="button"
            (click)="conversation.clear()"
            [disabled]="conversation.messages().length === 0"
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-red-600 disabled:opacity-40"
          >
            <svg [lucideIcon]="icons.trash" [size]="14" aria-hidden="true" />
            Limpiar
          </button>
        </div>
      </div>

      <label class="tool-action"><input type="checkbox" [checked]="conversation.persistHistory()" (change)="conversation.setPersistence(!conversation.persistHistory())"> Recordar esta conversación en este dispositivo</label>
      @if (stt.errorMessage(); as message){<p role="alert">{{message}}</p>}
      <!-- Conversation Thread -->
      <div
        class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 min-h-[280px] max-h-[420px] overflow-y-auto space-y-3"
        aria-label="Historial de conversación de la sesión"
      >
        @if (conversation.messages().length === 0) {
          <div class="h-56 flex flex-col items-center justify-center text-center text-zinc-500">
            <svg [lucideIcon]="icons.chat" [size]="28" class="mb-2 opacity-50" aria-hidden="true" />
            <p class="text-sm font-medium">Aún no hay mensajes confirmados</p>
            <p class="text-xs mt-1 max-w-md">
              Redacta un mensaje, importa el texto reconocido por señas o dicta por voz, y confirma para incorporarlo al diálogo.
            </p>
          </div>
        } @else {
          @for (msg of conversation.messages(); track msg.id) {
            <article
              class="flex flex-col max-w-[85%] rounded-2xl p-3.5 border"
              [class.ml-auto]="msg.participant === 'hearing'"
              [class.bg-cobalt/10]="msg.participant === 'deaf'"
              [class.border-cobalt/25]="msg.participant === 'deaf'"
              [class.bg-zinc-100]="msg.participant === 'hearing'"
              [class.dark:bg-zinc-800]="msg.participant === 'hearing'"
              [class.border-zinc-200]="msg.participant === 'hearing'"
              [class.dark:border-zinc-700]="msg.participant === 'hearing'"
            >
              <div class="flex items-center justify-between gap-3 text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                <span class="font-semibold text-ink dark:text-zinc-200">
                  {{ msg.participant === 'deaf' ? 'Persona sorda' : 'Persona oyente' }}
                  ·
                  {{ msg.modality === 'sign' ? 'Señas LSA' : msg.modality === 'voice' ? 'Voz' : 'Texto' }}
                </span>
                <div class="flex items-center gap-1.5">
                  <span>{{ msg.timestamp | date: 'HH:mm' }}</span>
                  <button
                    type="button"
                    (click)="tts.speak(msg.text)"
                    aria-label="Reproducir mensaje en voz alta"
                    class="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <svg [lucideIcon]="icons.volume" [size]="13" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    (click)="conversation.removeMessage(msg.id)"
                    aria-label="Eliminar mensaje"
                    class="p-1 rounded hover:bg-red-500/15 text-red-600"
                  >
                    <svg [lucideIcon]="icons.close" [size]="13" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p class="text-sm text-ink dark:text-zinc-100 break-words">{{ msg.text }}</p>
            </article>
          }
        }
      </div>

      <!-- Composer -->
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 p-1 bg-zinc-50 dark:bg-zinc-950" role="group" aria-label="Participante activo">
            <button
              type="button"
              (click)="participant.set('deaf')"
              class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              [class.bg-cobalt]="participant() === 'deaf'"
              [class.text-white]="participant() === 'deaf'"
            >
              Persona sorda
            </button>
            <button
              type="button"
              (click)="participant.set('hearing')"
              class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              [class.bg-cobalt]="participant() === 'hearing'"
              [class.text-white]="participant() === 'hearing'"
            >
              Persona oyente
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              (click)="importFromSigns()"
              [disabled]="!engine.getAccumulatedText()"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium disabled:opacity-40"
            >
              <svg [lucideIcon]="icons.hand" [size]="14" aria-hidden="true" />
              Traer señas confirmadas
            </button>

            <button
              type="button"
              (click)="toggleVoiceDictation()"
              [disabled]="!stt.supported()"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium disabled:opacity-40"
              [class.border-red-500]="stt.listening()"
              [class.text-red-600]="stt.listening()"
            >
              <svg [lucideIcon]="stt.listening() ? icons.micOff : icons.mic" [size]="14" aria-hidden="true" />
              {{ stt.listening() ? 'Detener dictado' : 'Dictar por voz' }}
            </button>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            [ngModel]="draftText()"
            (ngModelChange)="onDraftChange($event)"
            (keydown.enter)="confirmMessage()"
            placeholder="Escribe o revisa el borrador antes de confirmar el mensaje..."
            aria-label="Borrador del mensaje a confirmar"
            class="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm min-h-[44px]"
          />
          <button
            type="button"
            (click)="confirmMessage()"
            [disabled]="!draftText().trim()"
            class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cobalt text-white text-sm font-medium hover:bg-deepblue disabled:opacity-40 min-h-[44px]"
          >
            <svg [lucideIcon]="icons.send" [size]="16" aria-hidden="true" />
            Confirmar mensaje
          </button>
        </div>
      </div>
    </section>
  `
})
export class ConversationComponent implements OnDestroy {
  readonly conversation = inject(ConversationService);
  readonly engine = inject(RecognitionEngineService);
  readonly stt = inject(SpeechRecognitionService);
  readonly tts = inject(SpeechSynthesisService);

  readonly participant = signal<ParticipantRole>('deaf');
  readonly modality = signal<InputModality>('text');
  readonly draftText = signal<string>('');
  private readonly dictating = signal(false);
  private readonly updateVoiceDraft = effect(() => {
    const text = this.stt.finalTranscript().trim();
    if(this.dictating() && text) { this.draftText.set(text); this.modality.set('voice'); this.participant.set('hearing'); }
  });
  readonly copied = signal<boolean>(false);

  readonly icons = {
    chat: MessageSquare,
    copy: Copy,
    check: Check,
    download: Download,
    trash: Trash2,
    hand: Hand,
    mic: Mic,
    micOff: MicOff,
    type: Type,
    send: Send,
    volume: Volume2,
    close: X
  };

  ngOnDestroy(): void {
    this.stt.stop();
    this.tts.stop();
  }

  onDraftChange(value: string): void {
    this.dictating.set(false);
    this.draftText.set(value);
  }

  importFromSigns(): void {
    const signText = this.engine.getAccumulatedText();
    if (!signText) return;
    this.draftText.set(signText);
    this.modality.set('sign');
    this.participant.set('deaf');
  }

  toggleVoiceDictation(): void {
    if (this.stt.listening()) {
      this.stt.stop();
      const transcribed = this.stt.finalTranscript().trim();
      if (transcribed) {
        this.draftText.set(transcribed);
        this.modality.set('voice');
        this.participant.set('hearing');
      }
    } else {
      this.dictating.set(true);
      this.stt.clear();
      this.stt.start('es-AR');
    }
  }

  confirmMessage(): void {
    const clean = this.draftText().trim();
    if (!clean) return;
    this.dictating.set(false);
    this.stt.stop();
    this.conversation.addMessage(this.participant(), this.modality(), clean);
    this.draftText.set('');
    this.modality.set('text');
  }

  async copyConversation(): Promise<void> {
    const text = this.conversation.formatAsPlainText();
    if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(text);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }

  exportConversation(): void {
    const text = this.conversation.formatAsPlainText();
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expresa-conversacion-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
