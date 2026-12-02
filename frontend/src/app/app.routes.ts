import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
    title: 'Expresa — Comunicación sin barreras'
  },
  {
    path: 'app',
    loadComponent: () =>
      import('./layout/app-shell.component').then((m) => m.AppShellComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
      },
      {
        path: 'recognition',
        loadComponent: () =>
          import('./features/recognition/recognition.component').then(
            (m) => m.RecognitionComponent
          ),
        title: 'Señas a texto — Expresa'
      },
      {
        path: 'transcription',
        loadComponent: () =>
          import('./features/transcription/transcription.component').then(
            (m) => m.TranscriptionComponent
          ),
        title: 'Voz y texto — Expresa'
      },
      {
        path: 'conversation',
        loadComponent: () =>
          import('./features/conversation/conversation.component').then(
            (m) => m.ConversationComponent
          ),
        title: 'Conversación — Expresa'
      },
      {
        path: 'dictionary',
        loadComponent: () =>
          import('./features/dictionary/dictionary.component').then(
            (m) => m.DictionaryComponent
          ),
        title: 'Diccionario LSA — Expresa'
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings.component').then(
            (m) => m.SettingsComponent
          ),
        title: 'Configuración — Expresa'
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
