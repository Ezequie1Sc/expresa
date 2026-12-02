> Documento histórico de la implementación anterior. Para el motor actual consulta [Expresa V1.3](expresa-informe-v1.3.md) y la [licencia del banco derivado](../frontend/public/assets/lsa64/LICENSE.txt).

# Arquitectura — Expresa

## 1. Monorepo
```text
expresa/
├── frontend/   # Angular 22 (landing artística "/" + aplicación funcional "/app")
├── backend/    # FastAPI (asistencia lingüística opcional con Gemini)
└── docs/       # Documentación técnica y de entrega
```

## 2. Separación de responsabilidades en Frontend
- **Lazy loading por ruta**: La ruta `/` carga únicamente la landing artística (`LandingComponent`), sin descargar `@tensorflow/tfjs`, `@mediapipe/tasks-vision` ni los shards del modelo.
- **Núcleo IA puro (`core/ai/`)**: Funciones determinísticas sin dependencias del DOM (`preprocessing.ts`, `temporal-filter.ts`, `model-validator.ts`) totalmente testeables en unidad.
- **Servicios de infraestructura (`core/services/`)**:
  - `CameraService`: `getUserMedia` bajo demanda, reflejo horizontal real en canvas offscreen.
  - `HandLandmarkerService`: MediaPipe Hand Landmarker en modo `VIDEO` con timestamps monotónicos.
  - `TfModelService`: Selección de backend (`webgl` → `wasm` → `cpu`), carga de `model.json`, inferencia single-flight con `tf.tidy()`.
  - `RecognitionEngineService`: Orquesta el bucle de renderizado y el intervalo de inferencia, exponiendo Signals reactivos y Modo privacidad.
  - `SpeechRecognitionService` / `SpeechSynthesisService`: Web Speech API y `speechSynthesis`.
  - `ConversationService`: Historial bidireccional en memoria, con persistencia en este navegador por consentimiento.
  - `AssistantApiService`: Cliente HTTP con timeout y degradación elegante cuando el backend no está disponible.

## 3. Arquitectura del Backend (`backend/`)
- `app/core/config.py`: Configuración por variables de entorno (`GEMINI_API_KEY`, `GEMINI_MODEL`, `ALLOWED_ORIGINS`, `ENVIRONMENT`).
- `app/core/rate_limit.py`: Rate limiting por IP + control de cuota diaria en memoria.
- `app/schemas/assistant.py`: Contratos Pydantic con validación estricta de longitud (`1..500` caracteres).
- `app/services/gemini_service.py`: Adaptador `google-genai` con instrucciones estrictas de no invención y conservación de letras aisladas.
- `app/api/routes.py`: `GET /health`, `GET /api/v1/capabilities`, `POST /api/v1/assistant/refine`.
