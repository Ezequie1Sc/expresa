import {
  Component,
  computed,
  signal,
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
  LucideDynamicIcon,
  LucideSearch,
  LucideHand,
  LucideCircleCheck,
  LucideArrowRight,
  LucideBookOpen,
} from '@lucide/angular';

import {
  PracticeModalComponent,
} from './components/practice-modal.component';

interface SignEntry {
  id: string;
  label: string;
  description: string;
  video: string;
}

const VOCABULARY: readonly SignEntry[] = [
  {
    id: '022',
    label: 'Agua',
    description: 'Expresa la necesidad de beber agua.',
    video: '/assets/videos/agua.mp4',
  },
  {
    id: '023',
    label: 'Comida',
    description: 'Comunica una necesidad de alimentación.',
    video: '/assets/videos/comida.mp4',
  },
  {
    id: '033',
    label: 'Hambre',
    description: 'Expresa que tienes hambre.',
    video: '/assets/videos/hambre.mp4',
  },
  {
    id: '051',
    label: 'Gracias',
    description: 'Expresa gratitud hacia otra persona.',
    video: '/assets/videos/gracias.mp4',
  },
  {
    id: '056',
    label: 'Ayuda',
    description: 'Comunica que necesitas asistencia.',
    video: '/assets/videos/ayuda.mp4',
  },
];

@Component({
  selector: 'expresa-dictionary',
  standalone: true,
  imports: [
    FormsModule,
    LucideDynamicIcon,
    PracticeModalComponent,
  ],
  template: `
    <section class="space-y-6">

      <header class="border-b border-zinc-200
        dark:border-zinc-800 pb-5">

        <div class="flex items-center gap-2
          text-xs text-zinc-500 mb-3">

          <svg [lucideIcon]="icons.book" [size]="15" />

          Diccionario · Lengua de Señas Argentina
        </div>

        <h1 class="text-3xl font-semibold tracking-tight">
          Aprende y practica
        </h1>

        <p class="text-sm text-zinc-500 mt-2 max-w-xl">
          Descubre cinco señas de uso cotidiano.
          Observa los movimientos y practica con
          nuestro reconocimiento experimental.
        </p>

      </header>

      <div class="rounded-2xl border border-zinc-200
        dark:border-zinc-800 bg-white dark:bg-zinc-900
        p-5 space-y-4">

        <div class="flex justify-between items-center">

          <div>
            <h2 class="text-sm font-semibold">
              Tu progreso
            </h2>

            <p class="text-xs text-zinc-500 mt-1">
              {{ practiced().length }} de 5 señas
              con coincidencia experimental
            </p>
          </div>

          <span class="text-3xl font-semibold tracking-tight">
            {{ progress() }}%
          </span>

        </div>

        <div
          class="h-2 rounded-full bg-zinc-100
            dark:bg-zinc-800 overflow-hidden"
          role="progressbar"
          aria-label="Progreso de práctica"
          [attr.aria-valuenow]="progress()"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            class="h-full rounded-full bg-cobalt
              transition-all duration-500"
            [style.width.%]="progress()"
          ></div>
        </div>

      </div>

      <div class="relative">

        <svg
          [lucideIcon]="icons.search"
          [size]="17"
          class="absolute left-4 top-1/2
            -translate-y-1/2 text-zinc-400"
        />

        <input
          type="search"
          [ngModel]="query()"
          (ngModelChange)="query.set($event)"
          placeholder="Buscar una seña..."
          aria-label="Buscar una seña"
          class="w-full rounded-xl border border-zinc-200
            dark:border-zinc-800 bg-white dark:bg-zinc-900
            pl-11 pr-4 py-3 text-sm"
        />

      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2
        xl:grid-cols-3 gap-5">

        @for (entry of filteredEntries(); track entry.id) {

          <article class="rounded-2xl overflow-hidden
            border border-zinc-200 dark:border-zinc-800
            bg-white dark:bg-zinc-900">

            <div class="aspect-[4/3] bg-zinc-950">

              <video
                [src]="entry.video"
                [attr.aria-label]="'Demostración de ' + entry.label"
                class="w-full h-full object-contain"
                controls
                muted
                playsinline
                preload="metadata"
              ></video>

            </div>

            <div class="p-5 space-y-4">

              <div class="flex justify-between items-center">

                <span class="text-xs text-zinc-500">
                  Palabra · LSA
                </span>

                @if (practiced().includes(entry.label)) {

                  <span class="inline-flex items-center
                    gap-1 text-xs text-emerald-600
                    dark:text-emerald-400">

                    <svg
                      [lucideIcon]="icons.check"
                      [size]="14"
                    />

                    Practicada

                  </span>

                } @else {

                  <span class="text-xs text-zinc-500">
                    Por practicar
                  </span>

                }

              </div>

              <div>

                <h2 class="text-2xl font-semibold tracking-tight">
                  {{ entry.label }}
                </h2>

                <p class="text-sm text-zinc-500 mt-2">
                  {{ entry.description }}
                </p>

              </div>

              <button
                type="button"
                (click)="openPractice(entry)"
                class="w-full flex items-center justify-between
                  gap-2 bg-cobalt hover:bg-deepblue text-white
                  rounded-xl px-4 py-3 text-sm font-medium
                  transition-colors"
              >

                <span class="flex items-center gap-2">

                  <svg
                    [lucideIcon]="icons.hand"
                    [size]="17"
                  />

                  Practicar seña

                </span>

                <svg
                  [lucideIcon]="icons.arrow"
                  [size]="16"
                />

              </button>

            </div>

          </article>

        }

      </div>

      @if (filteredEntries().length === 0) {

        <div class="text-center py-12 text-zinc-500">

          <p class="font-medium">
            No encontramos esa seña.
          </p>

          <p class="text-sm mt-2">
            Prueba con Agua, Comida, Hambre, Gracias o Ayuda.
          </p>

        </div>

      }

      <footer class="border-t border-zinc-200
        dark:border-zinc-800 pt-5 space-y-2
        text-xs text-zinc-500 leading-relaxed">

        <p>
          Videos de referencia y plantillas derivados de
          <a
            href="https://facundoq.github.io/datasets/lsa64/"
            target="_blank"
            rel="noopener noreferrer"
            class="underline"
          >
            LSA64 — Ronchetti y colaboradores (2016).
          </a>
        </p>

        <p>
          Licencia:
          <a
            href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            class="underline"
          >
            CC BY-NC-SA 4.0.
          </a>

          Videos renombrados y plantillas procesadas
          para este prototipo educativo.
        </p>

        <p>
          Las coincidencias son experimentales y no
          certifican el dominio de la lengua de señas.
        </p>

      </footer>

      @if (selected(); as entry) {

        <expresa-practice-modal
          [label]="entry.label"
          [videoUrl]="entry.video"
          (completed)="markPracticed($event)"
          (closed)="selected.set(null)"
        />

      }

    </section>
  `,
})
export class DictionaryComponent {
  readonly query = signal('');

  readonly selected = signal<SignEntry | null>(null);

  readonly practiced = signal<string[]>(
    this.loadProgress()
  );

  readonly icons = {
    search: LucideSearch,
    hand: LucideHand,
    check: LucideCircleCheck,
    arrow: LucideArrowRight,
    book: LucideBookOpen,
  };

  readonly progress = computed(() =>
    Math.round(
      this.practiced().length / VOCABULARY.length * 100
    )
  );

  readonly filteredEntries = computed(() => {
    const q = this.query().trim().toLowerCase();

    return VOCABULARY.filter(entry =>
      entry.label.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q)
    );
  });

  openPractice(entry: SignEntry): void {
    this.selected.set(entry);
  }

  markPracticed(label: string): void {
    if (!VOCABULARY.some(entry => entry.label === label)) {
      return;
    }

    if (this.practiced().includes(label)) return;

    this.practiced.update(values => [...values, label]);

    try {
      localStorage.setItem(
        'expresa.practice.v1',
        JSON.stringify(this.practiced())
      );
    } catch {
      // El progreso permanece disponible durante la sesión.
    }
  }

  private loadProgress(): string[] {
    try {
      const stored = JSON.parse(
        localStorage.getItem('expresa.practice.v1') ?? '[]'
      );

      if (!Array.isArray(stored)) return [];

      return VOCABULARY
        .filter(entry => stored.includes(entry.label))
        .map(entry => entry.label);

    } catch {
      return [];
    }
  }
}