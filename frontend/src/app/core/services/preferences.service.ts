import { Injectable, effect, signal } from '@angular/core';
import { ThemePreference, UserPreferences } from '../models/ai.models';

const STORAGE_KEY = 'expresa.preferences.v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  privacyModeDefault: false,
  reducedMotionOverride: false,
  speechRate: 1.0,
  speechVolume: 1.0,
  preferredVoiceUri: '',
  preferredCameraId: ''
};

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  readonly preferences = signal<UserPreferences>(this.loadInitial());
  readonly isDark = signal<boolean>(false);

  constructor() {
    effect(() => {
      const prefs = this.preferences();
      this.persist(prefs);
      this.applyTheme(prefs.theme);
    });
  }

  update(patch: Partial<UserPreferences>): void {
    this.preferences.update((curr) => ({ ...curr, ...patch }));
  }

  toggleTheme(): void {
    const next: ThemePreference = this.isDark() ? 'light' : 'dark';
    this.update({ theme: next });
  }

  reset(): void {
    this.preferences.set({ ...DEFAULT_PREFERENCES });
  }

  private loadInitial(): UserPreferences {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PREFERENCES };
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PREFERENCES };
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      return { ...DEFAULT_PREFERENCES, ...parsed };
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  }

  private persist(prefs: UserPreferences): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignora cuotas de almacenamiento llenas en navegación privada.
    }
  }

  private applyTheme(theme: ThemePreference): void {
    if (typeof document === 'undefined') return;
    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = theme === 'dark' || (theme === 'system' && prefersDark);
    this.isDark.set(dark);
    document.documentElement.classList.toggle('dark', dark);
  }
}
