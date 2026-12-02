import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  LucideHand,
  LucideDynamicIcon,
} from '@lucide/angular';

@Component({
  selector: 'expresa-home',
  imports: [RouterLink, LucideDynamicIcon],

  template: `
    <h1>¿Cómo quieres comunicarte?</h1>

    <p class="intro">
      Expresa tus necesidades mediante señas y transforma
      tus gestos en palabras, expresiones naturales y voz.
    </p>

    <a class="primary" routerLink="/app/recognition">
      <div>
        <svg [lucideIcon]="hand" [size]="27" />

        <h2>Señas a texto</h2>

        <p>
          Usa la cámara para reconocer cinco señas
          experimentales de Lengua de Señas Argentina.
        </p>

        <strong>Abrir reconocimiento →</strong>
      </div>

      <img
        width="260"
        height="210"
        alt=""
        src="/assets/art/hand-communication.webp"
      />
    </a>

    <a class="dictionary" routerLink="/app/dictionary">
      Consultar las cinco señas del diccionario →
    </a>
  `,

  styles: [
    `
      h1 {
        font-size: clamp(2rem, 4vw, 3.8rem);
        letter-spacing: -0.065em;
        line-height: 1.1;
        font-weight: 600;
      }

      .intro,
      p {
        color: var(--sub);
        line-height: 1.55;
      }

      .intro {
        margin: 0.9rem 0 2rem;
        max-width: 54ch;
      }

      .primary {
        padding: clamp(1.4rem, 3vw, 3rem);
        border: 1px solid var(--line);
        border-radius: 18px;

        display: flex;
        align-items: center;
        justify-content: space-between;

        gap: 1rem;

        background: linear-gradient(
          110deg,
          #152b57,
          #233f79
        );

        color: white;
        overflow: hidden;
      }

      .primary p {
        color: #d9e5fa;
        max-width: 34ch;
      }

      .primary img {
        object-fit: contain;
        width: 25%;
        height: clamp(120px, 17vw, 230px);
        transform: rotate(12deg);
        filter: drop-shadow(1px 1px 0 #9bb5dc);
      }

      h2 {
        font-size: 1.45rem;
        font-weight: 600;
        letter-spacing: -0.045em;
        margin: 0.9em 0 0.25em;
      }

      .primary h2 {
        font-size: clamp(1.7rem, 3vw, 3rem);
        margin-top: 0.3em;
      }

      .primary strong {
        display: inline-block;
        font-size: 0.8rem;
        margin-top: 1.4em;
        border-radius: 7px;
        background: white;
        color: #152b57;
        padding: 0.8em 1.1em;
      }

      .dictionary {
        display: inline-block;
        margin-top: 1rem;
        padding: 1em 0;
        font-weight: 550;
        font-size: 0.86rem;
        color: var(--link);
      }
    `,
  ],
})
export class HomeComponent {
  readonly hand = LucideHand;
}