import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideCircleCheck as CheckCircle2, LucideCpu as Cpu, LucideDynamicIcon, LucideRefreshCw as RefreshCw, LucideShield as Shield } from '@lucide/angular';
import { PreferencesService } from '../../core/services/preferences.service';
import { AssistantApiService } from '../../core/services/assistant-api.service';
import { ThemePreference } from '../../core/models/ai.models';

@Component({
  selector: 'expresa-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideDynamicIcon],
  template: `
    <section aria-labelledby="settings-heading" class="space-y-6 max-w-4xl">
      <div class="border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <h1 id="settings-heading" class="text-2xl font-semibold tracking-tight">
          Configuración y diagnóstico
        </h1>
        <p class="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
          Preferencias locales no sensibles, privacidad, reconocimiento local y estado de la asistencia opcional.
        </p>
      </div>

      <!-- Apariencia y accesibilidad -->
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
        <h2 class="text-base font-semibold">Apariencia y accesibilidad</h2>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <label class="block">
            <span class="block text-xs text-zinc-500 mb-1">Tema de interfaz</span>
            <select
              [ngModel]="prefs.preferences().theme"
              (ngModelChange)="onThemeChange($event)"
              class="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm min-h-[42px]"
            >
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
              <option value="system">Seguir sistema</option>
            </select>
          </label>

          <label class="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              [ngModel]="prefs.preferences().privacyModeDefault"
              (ngModelChange)="prefs.update({ privacyModeDefault: $event })"
              class="w-4 h-4 accent-cobalt"
            />
            <span class="text-xs">
              <strong class="block text-ink dark:text-white">Iniciar en Modo privacidad</strong>
              Oculta el video de cámara y muestra solo landmarks por defecto.
            </span>
          </label>
        </div>
      </div>

      <label class="tool-action"><input type="checkbox" [ngModel]="prefs.preferences().reducedMotionOverride" (ngModelChange)="prefs.update({reducedMotionOverride:$event})"> Reducir el movimiento en la portada</label>
      <section class="rounded-2xl border p-5"><h2>Reconocedor local DTW-KNN</h2><p>165 plantillas · 5 palabras. Puedes inspeccionar distancias y exportar tu gesto desde el diagnóstico de cámara.</p></section>
      <!-- Estado del Backend FastAPI / Gemini -->
      <div class="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <svg [lucideIcon]="icons.shield" [size]="18" class="text-cobalt" aria-hidden="true" />
            <h2 class="text-base font-semibold">Asistencia lingüística opcional (FastAPI + Gemini)</h2>
          </div>
          <button
            type="button"
            (click)="assistant.checkCapabilities()"
            class="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium"
          >
            Verificar conexión
          </button>
        </div>

        @if (assistant.capabilities(); as cap) {
          <p class="text-xs text-zinc-600 dark:text-zinc-400">
            Estado: <strong>{{ cap.geminiAvailable ? 'Disponible' : 'No disponible / desactivado' }}</strong> — {{ cap.message }}
          </p>
        } @else {
          <p class="text-xs text-zinc-500">Comprobando capacidades del backend...</p>
        }
      </div>
    </section>
  `
})
export class SettingsComponent implements OnInit {
  readonly prefs = inject(PreferencesService);
  readonly assistant = inject(AssistantApiService);

  readonly icons = { cpu: Cpu, refresh: RefreshCw, check: CheckCircle2, shield: Shield };

  ngOnInit(): void {
    void this.assistant.checkCapabilities();
  }

  onThemeChange(theme: ThemePreference): void {
    this.prefs.update({ theme });
  }

}
