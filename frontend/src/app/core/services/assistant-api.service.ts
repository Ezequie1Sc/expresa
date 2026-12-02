import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AssistantRefineResponse, BackendCapabilities } from '../models/ai.models';

@Injectable({ providedIn: 'root' })
export class AssistantApiService {
  private readonly http = inject(HttpClient);

  readonly capabilities = signal<BackendCapabilities | null>(null);
  readonly loading = signal<boolean>(false);
  readonly lastError = signal<string | null>(null);

  async checkCapabilities(): Promise<BackendCapabilities> {
    try {
      if (!environment.apiBaseUrl) throw new Error('Asistencia sin configurar');
      const resp = await firstValueFrom(
        this.http
          .get<BackendCapabilities>(`${environment.apiBaseUrl}/api/v1/capabilities`)
          .pipe(timeout(4000))
      );
      this.capabilities.set(resp);
      this.lastError.set(null);
      return resp;
    } catch {
      const fallback: BackendCapabilities = {
        status: 'degraded',
        geminiAvailable: false,
        modelConfigured: false,
        maxTextLength: 500,
        message:
          'El backend de asistencia lingüística no está disponible. Puedes seguir usando las herramientas locales.'
      };
      this.capabilities.set(fallback);
      return fallback;
    }
  }

  async refineText(text: string): Promise<AssistantRefineResponse> {
    this.loading.set(true);
    this.lastError.set(null);
    try {
      if (!environment.apiBaseUrl) throw new Error('Asistencia sin configurar');
      const resp = await firstValueFrom(
        this.http
          .post<AssistantRefineResponse>(`${environment.apiBaseUrl}/api/v1/assistant/refine`, {
            text
          })
          .pipe(timeout(12000))
      );
      return resp;
    } catch (err) {
      const msg =
        'La asistencia lingüística opcional con Gemini no está disponible en este momento. Puedes continuar usando tu texto original sin restricciones.';
      this.lastError.set(msg);
      return {
        originalText: text,
        suggestedText: text,
        changed: false,
        note: msg,
        providerAvailable: false
      };
    } finally {
      this.loading.set(false);
    }
  }
}
