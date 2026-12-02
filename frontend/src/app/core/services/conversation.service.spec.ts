import { describe, expect, it } from 'vitest';
import { ConversationService } from './conversation.service';

describe('ConversationService', () => {
  it('agrega, elimina, formatea y limpia mensajes únicamente en memoria', () => {
    const svc = new ConversationService();
    svc.addMessage('deaf', 'sign', 'Hola');
    svc.addMessage('hearing', 'voice', '¿Cómo estás?');

    expect(svc.messages().length).toBe(2);
    const txt = svc.formatAsPlainText();
    expect(txt).toContain('Persona sorda (Señas): Hola');
    expect(txt).toContain('Persona oyente (Voz): ¿Cómo estás?');

    svc.removeMessage(svc.messages()[0].id);
    expect(svc.messages().length).toBe(1);

    svc.clear();
    expect(svc.messages().length).toBe(0);
  });
  it('recuerda solo al aceptar y elimina la copia al desactivar', () => {
    localStorage.clear();
    const service = new ConversationService();
    service.addMessage('hearing', 'text', 'Hola');
    expect(new ConversationService().messages()).toHaveLength(0);
    service.setPersistence(true);
    expect(new ConversationService().messages()[0].text).toBe('Hola');
    service.setPersistence(false);
    expect(new ConversationService().messages()).toHaveLength(0);
  });
});
