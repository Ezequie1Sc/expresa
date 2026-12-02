import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  inject,
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  PreferencesService,
} from '../../core/services/preferences.service';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

@Component({
  selector: 'expresa-landing',
  imports: [RouterLink],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
})
export class LandingComponent implements AfterViewInit, OnDestroy {

  private readonly host = inject(ElementRef);
  private readonly zone = inject(NgZone);
  private readonly prefs = inject(PreferencesService);

  private readonly media = gsap.matchMedia();

  private destroyed = false;

  private intro?: gsap.core.Timeline;

  readonly joints = [
    [55, 119],
    [39, 98],
    [23, 83],
    [13, 66],
    [5, 53],
    [36, 69],
    [31, 46],
    [28, 29],
    [27, 14],
    [50, 66],
    [48, 39],
    [48, 22],
    [48, 7],
    [64, 68],
    [67, 45],
    [69, 30],
    [72, 15],
    [76, 76],
    [83, 58],
    [88, 46],
    [93, 35],
  ];

  readonly bones = [
    [0, 1, 2, 3, 4],
    [0, 5, 6, 7, 8],
    [5, 9, 10, 11, 12],
    [9, 13, 14, 15, 16],
    [13, 17, 18, 19, 20],
    [17, 0],
  ].map((path) =>
    path.map((i) => this.joints[i].join(',')).join(' ')
  );

  ngAfterViewInit(): void {

    if (this.prefs.preferences().reducedMotionOverride) {
      return;
    }

    const root: HTMLElement = this.host.nativeElement;

    this.zone.runOutsideAngular(() => {

      this.media.add(
        '(prefers-reduced-motion: no-preference)',
        () => {

          // Apertura cinematográfica.
          const introCleanup = this.openCanvas(root);

          // Movimiento ambiental continuo de las manos.
          const floatingCleanup = this.animateHands(root);

          // Movimiento de las manos durante el scroll.
          gsap
            .timeline({
              defaults: {
                ease: 'sine.inOut',
              },
              scrollTrigger: {
                trigger: '.hero',
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            })
            .to(
              '.traveler.left',
              {
                xPercent: 9,
                yPercent: 8,
                rotation: -11,
                scale: 0.96,
              },
              0,
            )
            .to(
              '.traveler.right',
              {
                xPercent: -6,
                yPercent: 10,
                rotation: -7,
                scale: 0.94,
              },
              0,
            )
            .to('.traveler.left', {
              xPercent: -14,
              yPercent: 21,
              rotation: -6,
              scale: 0.86,
            })
            .to(
              '.traveler.right',
              {
                xPercent: 16,
                yPercent: 18,
                rotation: -4,
                scale: 0.84,
              },
              '<',
            );

          // Animación de reconocimiento ilustrado.
          gsap
            .timeline({
              defaults: {
                ease: 'sine.inOut',
              },
              scrollTrigger: {
                trigger: '.transform',
                start: 'top 78%',
                end: 'bottom 85%',
                scrub: true,
              },
            })
            .from(
              '.tracked',
              {
                xPercent: -12,
                rotation: -14,
                duration: 1.2,
              },
              0,
            )
            .from(
              '.tracked svg',
              {
                opacity: 0,
                duration: 0.55,
              },
              0.15,
            )
            .from(
              '.tracked circle',
              {
                opacity: 0,
                stagger: 0.022,
              },
              0.22,
            )
            .from(
              '.hola',
              {
                opacity: 0.16,
                scale: 0.94,
                duration: 0.7,
              },
              0.55,
            );

          // Animaciones de las secciones editoriales.
          for (const [trigger, selector] of [
            ['.gesture', '.person'],
            ['.tech', '.window'],
            ['.privacy', '.privacy-art'],
            ['.closing', '.panorama'],
          ]) {

            gsap.from(selector, {
              y: 22,
              opacity: 0.76,
              ease: 'sine.out',
              scrollTrigger: {
                trigger,
                start: 'top 92%',
                end: 'top 20%',
                scrub: true,
              },
            });

          }

          // Liberación de animaciones y observadores.
          return () => {
            introCleanup?.();
            floatingCleanup();
          };

        },
        root,
      );

      // Desplazamiento horizontal en pantallas grandes.
      this.media.add(
        '(min-width: 850px) and (min-height: 480px) and (prefers-reduced-motion: no-preference)',
        () => {

          const stage =
            root.querySelector<HTMLElement>('.horizontal');

          const track =
            stage?.querySelector<HTMLElement>('.track');

          if (!stage || !track) {
            return;
          }

          stage.classList.add('scroll-stage');

          gsap.to(track, {
            xPercent: -200,
            ease: 'none',
            scrollTrigger: {
              trigger: stage,
              start: 'top top',
              end: 'bottom bottom',
              scrub: true,
              invalidateOnRefresh: true,
            },
          });

          return () => {
            stage.classList.remove('scroll-stage');
          };

        },
        root,
      );

      // Actualizar las posiciones después de cargar las fuentes.
      document.fonts.ready.then(() => {

        if (!this.destroyed) {
          ScrollTrigger.refresh();
        }

      });

    });

  }

  /**
   * Movimiento ambiental de las manos.
   *
   * Funciona aunque el usuario permanezca inmóvil
   * dentro del hero.
   *
   * Cada mano tiene su propio ciclo para conseguir
   * un movimiento más natural.
   */
  private animateHands(root: HTMLElement): () => void {

    const hero =
      root.querySelector<HTMLElement>('.hero');

    const left =
      root.querySelector<HTMLElement>(
        '.traveler.left .hand-float'
      );

    const right =
      root.querySelector<HTMLElement>(
        '.traveler.right .hand-float'
      );

    if (!hero || !left || !right) {
      return () => {};
    }

    const mobile = window.matchMedia(
      '(max-width: 620px)'
    ).matches;

    const distance = mobile ? 0.65 : 1;

    // Origen de rotación cercano a las muñecas.
    gsap.set(left, {
      transformOrigin: '15% 75%',
      force3D: true,
    });

    gsap.set(right, {
      transformOrigin: '85% 25%',
      force3D: true,
    });

    // Movimiento independiente de la mano izquierda.
    const leftMotion = gsap.timeline({
      repeat: -1,
      paused: true,
      defaults: {
        ease: 'sine.inOut',
      },
    });

    leftMotion
      .to(left, {
        x: 18 * distance,
        y: -16 * distance,
        rotation: 3,
        duration: 2.8,
      })
      .to(left, {
        x: 7 * distance,
        y: 8 * distance,
        rotation: -2,
        duration: 2.6,
      })
      .to(left, {
        x: 0,
        y: 0,
        rotation: 0,
        duration: 2.6,
      });

    // Movimiento independiente de la mano derecha.
    const rightMotion = gsap.timeline({
      repeat: -1,
      paused: true,
      defaults: {
        ease: 'sine.inOut',
      },
    });

    rightMotion
      .to(right, {
        x: -20 * distance,
        y: 17 * distance,
        rotation: -3.5,
        duration: 3.4,
      })
      .to(right, {
        x: -8 * distance,
        y: -9 * distance,
        rotation: 2,
        duration: 2.8,
      })
      .to(right, {
        x: 0,
        y: 0,
        rotation: 0,
        duration: 3.1,
      });

    let heroVisible = true;

    const updatePlayback = () => {

      const shouldPlay =
        heroVisible &&
        !document.hidden &&
        !this.destroyed;

      if (shouldPlay) {

        leftMotion.resume();
        rightMotion.resume();

      } else {

        leftMotion.pause();
        rightMotion.pause();

      }

    };

    // Pausar las manos cuando el hero no está visible.
    const observer = new IntersectionObserver(
      ([entry]) => {

        heroVisible = entry.isIntersecting;

        updatePlayback();

      },
      {
        threshold: 0.05,
      },
    );

    observer.observe(hero);

    // Pausar cuando el usuario cambia de pestaña.
    document.addEventListener(
      'visibilitychange',
      updatePlayback,
    );

    updatePlayback();

    return () => {

      observer.disconnect();

      document.removeEventListener(
        'visibilitychange',
        updatePlayback,
      );

      leftMotion.kill();
      rightMotion.kill();

    };

  }

  /**
   * Apertura cinematográfica.
   *
   * No utiliza sessionStorage ni una bandera estática.
   * Por lo tanto, vuelve a ejecutarse al recargar
   * o al regresar desde la aplicación.
   */
  private openCanvas(
    root: HTMLElement
  ): (() => void) | undefined {

    // Respetar los enlaces directos a otras secciones.
    if (location.hash) {
      return;
    }

    const events = new AbortController();

    const finish = () => this.finishIntro();

    const timeline = gsap.timeline({
      paused: true,

      defaults: {
        ease: 'power2.out',
      },

      onComplete: () => {

        events.abort();

        root.classList.remove('intro-active');

        this.intro = undefined;

      },
    });

    this.intro = timeline;

    root.classList.add('intro-active');

    timeline

      // Aparición del fondo.
      .from(
        '.paint',
        {
          opacity: 0,
          scale: 1.04,
          duration: 0.62,
        },
        0,
      )

      // Aparición de la pincelada.
      .from(
        '.brush',
        {
          scaleX: 0.06,
          opacity: 0,
          duration: 0.72,
        },
        0.12,
      )

      // Entrada escalonada del título.
      .from(
        '.line > span',
        {
          yPercent: 108,
          duration: 0.72,
          stagger: 0.13,
        },
        0.29,
      )

      // Entrada de la mano izquierda.
      .from(
        '.traveler.left img',
        {
          xPercent: -56,
          yPercent: 18,
          rotation: -9,
          scale: 0.9,
          opacity: 0,
          duration: 1.02,
        },
        0.66,
      )

      // Entrada de la mano derecha.
      .from(
        '.traveler.right img',
        {
          xPercent: 52,
          yPercent: -16,
          rotation: 8,
          scale: 0.92,
          opacity: 0,
          duration: 1.05,
        },
        0.72,
      )

      // Subrayado ilustrado.
      .from(
        '.underline',
        {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.52,
        },
        1.05,
      )

      // Elementos decorativos.
      .from(
        '.scribbles, .strap',
        {
          opacity: 0,
          duration: 0.54,
          stagger: 0.11,
        },
        1.32,
      )

      // Marca y navegación.
      .from(
        '.mast > a:first-child, .mast nav',
        {
          opacity: 0,
          y: -5,
          duration: 0.42,
          stagger: 0.1,
        },
        1.59,
      )

      // Botones y elementos inferiores.
      .from(
        '.enter, .herobase',
        {
          opacity: 0,
          y: 6,
          duration: 0.43,
          stagger: 0.12,
        },
        1.94,
      );

    // Permitir que el usuario interrumpa la apertura.
    window.addEventListener(
      'wheel',
      finish,
      {
        passive: true,
        signal: events.signal,
      },
    );

    window.addEventListener(
      'touchmove',
      finish,
      {
        passive: true,
        signal: events.signal,
      },
    );

    window.addEventListener(
      'scroll',
      () => {

        if (window.scrollY > 2) {
          finish();
        }

      },
      {
        passive: true,
        signal: events.signal,
      },
    );

    window.addEventListener(
      'keydown',
      (event) => {

        if (
          [
            'Escape',
            'Tab',
            ' ',
            'PageDown',
            'PageUp',
            'End',
            'Home',
            'ArrowDown',
            'ArrowUp',
          ].includes(event.key)
        ) {

          finish();

        }

      },
      {
        signal: events.signal,
      },
    );

    root.addEventListener(
      'focusin',
      (event) => {

        if (
          !(event.target as Element).matches('.skip-intro')
        ) {

          finish();

        }

      },
      {
        signal: events.signal,
      },
    );

    // La apertura se reproduce aunque algún recurso
    // tarde demasiado en cargar.
    const timer = window.setTimeout(() => {

      if (
        !events.signal.aborted &&
        !this.destroyed
      ) {

        timeline.play();

      }

    }, 950);

    events.signal.addEventListener(
      'abort',
      () => window.clearTimeout(timer),
      {
        once: true,
      },
    );

    // Precarga de las texturas del hero.
    const paper = [
      'navy-paper',
      'gouache-texture',
      'brush-stroke-blue',
    ].map((name) => {

      const img = new Image();

      img.src = '/assets/art/' + name + '.webp';

      return img;

    });

    const images = [
      ...root.querySelectorAll<HTMLImageElement>(
        '.traveler img, .brand'
      ),
      ...paper,
    ];

    // Esperar fuentes e imágenes sin bloquear
    // permanentemente la animación.
    Promise.allSettled([
      document.fonts.ready,
      ...images.map((img) => img.decode()),
    ]).then(() => {

      if (
        !events.signal.aborted &&
        !this.destroyed
      ) {

        window.clearTimeout(timer);

        timeline.play();

      }

    });

    return () => {

      events.abort();

      timeline.kill();

      root.classList.remove('intro-active');

      this.intro = undefined;

    };

  }

  /**
   * Finaliza inmediatamente la apertura.
   */
  finishIntro(): void {

    const skipFocused =
      document.activeElement?.classList.contains(
        'skip-intro'
      );

    this.intro?.progress(1);

    if (skipFocused) {

      this.host.nativeElement
        .querySelector('.mast a')
        ?.focus({
          preventScroll: true,
        });

    }

  }

  /**
   * Liberar todos los recursos al abandonar la landing.
   */
  ngOnDestroy(): void {

    this.destroyed = true;

    this.media.revert();

  }

}