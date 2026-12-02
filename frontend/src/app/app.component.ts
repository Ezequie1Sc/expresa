import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PreferencesService } from './core/services/preferences.service';
import { AccessibilityAnnouncerComponent } from './shared/components/accessibility-announcer.component';

@Component({
  selector: 'expresa-root',
  standalone: true,
  imports: [RouterOutlet, AccessibilityAnnouncerComponent],
  template: `
    <a class="skip-link" href="#main-content" (click)="skip($event)">Saltar al contenido principal</a>
    <router-outlet />
    <expresa-accessibility-announcer />
  `
})
export class AppComponent {
  skip(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main-content');
    main?.focus(); main?.scrollIntoView();
  }
  // Inicializa preferencias de tema y accesibilidad al arrancar.
  private readonly _prefs = inject(PreferencesService);
}
