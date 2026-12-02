# Despliegue

El banco DTW derivado se distribuye bajo CC BY-NC-SA 4.0 con su atribución. Antes de un despliegue público verifica la finalidad no comercial y los derechos de distribución del detector MediaPipe. El ZIP incluye el importador local del detector.

## Vercel

1. Usa expresa como raíz del repositorio y frontend como Root Directory del proyecto.
2. Selecciona Node 24.x y activa ENABLE_EXPERIMENTAL_COREPACK=1 para respetar pnpm 10.6.0. La instalación usa pnpm install --frozen-lockfile.
3. Define EXPRESA_API_URL con el origen HTTPS público de Render o déjalo vacío para usar las funciones locales. El script de build valida la URL.
4. Compila con pnpm build:prod. La salida es dist/expresa-frontend/browser.
5. vercel.json proporciona rutas SPA para /app y sus subrutas. Los assets mantienen rutas reales y los pesos permiten revalidación. Tras obtener autorización, incorpora hand_landmarker.task a la compilación mediante un mecanismo privado. El .gitignore protege los pesos contra publicaciones accidentales.
6. Abre /app/recognition mediante navegación directa y comprueba la cámara y el diagnóstico desde el dominio HTTPS final.

## Render

El Blueprint render.yaml usa backend como directorio raíz, Python 3.12.10, pip install -r requirements.lock y uvicorn app.main:app --host 0.0.0.0 --port $PORT. El health check es /health.

| Variable de servidor | Uso |
| --- | --- |
| ALLOWED_ORIGINS | Orígenes exactos de Vercel y otros clientes autorizados, separados por coma. |
| ENVIRONMENT | production |
| GEMINI_API_KEY | Clave privada de Render para el proveedor opcional. |
| GEMINI_MODEL | Modelo de Gemini que esté disponible para esa clave. |
| REQUEST_TIMEOUT_SECONDS | Por defecto 10 segundos. |
| RATE_LIMIT_REQUESTS y RATE_LIMIT_WINDOW_SECONDS | Por defecto 20 solicitudes por IP cada 60 segundos. |
| DAILY_QUOTA_LIMIT | Por defecto 500 solicitudes por proceso y día. |

Verifica /health y /api/v1/capabilities antes de configurar la URL pública del frontend. Los límites se mantienen en memoria por proceso. El reinicio del servicio reinicia los contadores.
