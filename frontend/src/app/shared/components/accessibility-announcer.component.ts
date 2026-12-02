import { Component, inject } from '@angular/core';
import { AccessibilityAnnouncerService } from '../../core/services/accessibility-announcer.service';

@Component({
  selector: 'expresa-accessibility-announcer',
  standalone: true,
  template: `
    <div
      class="sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {{ announcer.message() }}
    </div>
  `
})
export class AccessibilityAnnouncerComponent {
  readonly announcer = inject(AccessibilityAnnouncerService);
}
