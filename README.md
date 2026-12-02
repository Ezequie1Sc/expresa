# Expresa V1.3

Reconocimiento local de cinco palabras de Lengua de Señas Argentina mediante MediaPipe y DTW-KNN. La portada y las herramientas de conversación, texto y voz forman parte del mismo proyecto Angular.

## Inicio en Windows

Extrae el ZIP en una carpeta nueva. Desde la carpeta interior `expresa`, en PowerShell, con Node 24.16 o posterior de la rama 24 y Python 3.12:

```powershell
py -3.12 scripts/import_detector.py "..\EXPRESA-DEVELOPMENT(2).zip"
cd frontend
corepack pnpm install --frozen-lockfile
corepack pnpm start
```

El primer comando acepta también la ruta al archivo `hand_landmarker.task` de tu instalación funcional de V1.2. Ajusta únicamente esa ruta a su ubicación. El banco derivado de 165 plantillas ya viene preparado. No necesitas importar pesos neuronales, configurar claves ni arrancar el backend para reconocer las cinco palabras.

Abre http://localhost:4200/app/recognition. Activa la cámara, comienza con las manos fuera de cuadro, realiza un gesto completo y retira las manos durante un segundo antes de la siguiente palabra. **Diagnóstico de cámara** muestra el motivo de aceptación o rechazo y permite exportar el último segmento antes de cerrar la cámara. Los puntos y los fotogramas se procesan localmente. El JSON exportado contiene coordenadas de manos y tiempos, sin video ni audio.

## Pruebas y despliegue

Desde frontend ejecuta `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm test` y `corepack pnpm build:prod`. Con la aplicación iniciada y Chromium instalado mediante `corepack pnpm exec playwright install chromium`, ejecuta `corepack pnpm test:browser` y `node scripts/check-motion.mjs`. Para reproducir un gesto exportado utiliza `node scripts/replay-dtw.mjs ruta/al/expresa-camara.json`.

Consulta el [informe V1.3](docs/expresa-informe-v1.3.md), los [datos y licencias](frontend/public/assets/lsa64/LICENSE.txt) y las [instrucciones de despliegue](docs/DEPLOYMENT.md).

## Backend opcional

Desde `expresa/backend`, crea el entorno con `py -3.12 -m venv .venv`, instala con `.\.venv\Scripts\python -m pip install -r requirements.lock` y arranca con `.\.venv\Scripts\python -m uvicorn app.main:app --reload`. Si usas Gemini, configura GEMINI_API_KEY y GEMINI_MODEL en el entorno del backend. La asistencia recibe solo texto autorizado.
