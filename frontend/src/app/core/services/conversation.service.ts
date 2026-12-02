import { Injectable, signal } from '@angular/core';
import { ConversationMessage, InputModality, ParticipantRole } from '../models/ai.models';

/**
 * Mantiene el historial de conversación únicamente en memoria durante la sesión.
 * No persiste conversaciones sensibles automáticamente en localStorage ni servidores.
 */
@Injectable({ providedIn: 'root' })
export class ConversationService {
  private readonly key = 'expresa.conversation.v1';
  readonly messages = signal<ConversationMessage[]>([]);
  readonly persistHistory = signal(false);
  constructor() {
    try {
      const stored = localStorage.getItem(this.key);
      if (stored !== null) {
        const items: unknown = JSON.parse(stored);
        if (Array.isArray(items)) {
          this.messages.set(items.filter(m => m && typeof m.text === 'string' && typeof m.timestamp === 'number' && typeof m.id === 'string' && ['sign','voice','text'].includes(m.modality) && ['deaf','hearing'].includes(m.participant)));
          this.persistHistory.set(true);
        }
      }
    } catch { /* Funciona en memoria si el almacenamiento está restringido. */ }
  }
  setPersistence(enabled:boolean): void { this.persistHistory.set(enabled); this.sync(); }
  private sync(): void {
    try { if (this.persistHistory()) localStorage.setItem(this.key, JSON.stringify(this.messages())); else localStorage.removeItem(this.key); }
    catch { this.persistHistory.set(false); }
  }

  addMessage(participant: ParticipantRole, modality: InputModality, text: string): void {
    const clean = text.trim();
    if (!clean) return;
    const msg: ConversationMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      participant,
      modality,
      text: clean,
      timestamp: Date.now()
    };
    this.messages.update((list) => [...list, msg]);
    this.sync();
  }

  removeMessage(id: string): void {
    this.messages.update((list) => list.filter((m) => m.id !== id));
    this.sync();
  }

  clear(): void {
    this.messages.set([]);
    this.sync();
  }

  formatAsPlainText(): string {
    return this.messages()
      .map((m) => {
        const who = m.participant === 'deaf' ? 'Persona sorda' : 'Persona oyente';
        const mod = m.modality === 'sign' ? 'Señas' : m.modality === 'voice' ? 'Voz' : 'Texto';
        const time = new Date(m.timestamp).toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit'
        });
        return `[${time}] ${who} (${mod}): ${m.text}`;
      })
      .join('\n');
  }
}
