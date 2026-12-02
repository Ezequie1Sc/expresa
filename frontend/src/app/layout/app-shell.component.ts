import { Component, inject } from '@angular/core';
import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';

import {
  LucideBookOpen,
  LucideDynamicIcon,
  LucideHand,
  LucideHouse,
  LucideMoon,
  LucideSettings,
  LucideSun,
} from '@lucide/angular';

import { BrandLogoComponent } from '../shared/components/brand-logo.component';
import { PreferencesService } from '../core/services/preferences.service';

@Component({
  selector: 'expresa-app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideDynamicIcon,
    BrandLogoComponent,
  ],
  template: `
    <div class="desk">
      <aside>
        <a routerLink="/" aria-label="Expresa. Volver a la portada">
          <expresa-brand-logo [size]="32" />
        </a>

        <nav aria-label="Herramientas">
          @for (item of items; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="current"
              ariaCurrentWhenActive="page"
              [routerLinkActiveOptions]="{ exact: true }"
            >
              <svg
                [lucideIcon]="item.icon"
                [size]="18"
                aria-hidden="true"
              />
              {{ item.label }}
            </a>
          }
        </nav>

        <button class="theme" (click)="prefs.toggleTheme()">
          <svg
            [lucideIcon]="prefs.isDark() ? sun : moon"
            [size]="17"
          />
          Tema {{ prefs.isDark() ? 'claro' : 'oscuro' }}
        </button>
      </aside>

      <div class="work">
        <header>
          <span>Expresa <b>/</b> Espacio de comunicación</span>
          <a routerLink="/">Volver al proyecto</a>
        </header>

        <main id="main-content" tabindex="-1">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  readonly prefs = inject(PreferencesService);

  readonly sun = LucideSun;
  readonly moon = LucideMoon;

  readonly items = [
    {
      path: '/app',
      label: 'Inicio',
      icon: LucideHouse,
    },
    {
      path: '/app/recognition',
      label: 'Reconocimiento',
      icon: LucideHand,
    },
    {
      path: '/app/dictionary',
      label: 'Diccionario',
      icon: LucideBookOpen,
    },
    {
      path: '/app/settings',
      label: 'Configuración',
      icon: LucideSettings,
    },
  ];
}