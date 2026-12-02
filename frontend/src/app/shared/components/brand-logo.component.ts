import { Component, input } from '@angular/core';

@Component({
  selector: 'expresa-brand-logo',
  standalone: true,
  template: `
    <span class="inline-flex items-center gap-2.5 select-none">
      <img
        src="/assets/brand/symbol.webp"
        alt=""
        aria-hidden="true"
        [width]="size()"
        [height]="size()"
        class="rounded-lg shrink-0"
      />
      @if (showWordmark()) {
        <span
          class="font-app font-bold tracking-tight"
          [class]="wordmarkClass()"
        >
          expresa<span class="text-cobalt">.</span>
        </span>
      }
    </span>
  `
})
export class BrandLogoComponent {
  readonly size = input<number>(32);
  readonly showWordmark = input<boolean>(true);
  readonly wordmarkClass = input<string>('text-xl text-ink dark:text-paper');
}
