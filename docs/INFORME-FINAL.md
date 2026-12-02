# Expresa · Informe de entrega
**Hackathon TUP 2026 · 2 de diciembre de 2026**

## Producto

Expresa combina reconocimiento experimental de ocho clases de LSA, mensajes escritos y voz. La entrega incluye el monorepo Angular/FastAPI, recursos, archivos de bloqueo, pruebas, configuración para Vercel y Render y capturas tomadas del producto en ejecución.

## Diseño y funcionamiento

La portada sigue el recorrido del video principal. Dos manos de gran escala conectan el hero con la escena de las personas que conversan. Los cortes de papel, pinceladas y capas SVG enlazan las escenas. La transformación hacia HOLA ilustra la lógica de seguimiento. SEÑAS, TEXTO y VOZ se recorren horizontalmente en escritorio y verticalmente en móvil o con movimiento reducido. El cierre conduce a /app.

El espacio de comunicación utiliza Geist, iconografía Lucide, navegación responsive y dos temas. Permite iniciar, pausar y detener el reconocimiento, mostrar u ocultar puntos y componer un mensaje. Conversación admite turnos escritos, señas confirmadas y texto dictado. Se puede exportar y controlar si se conserva el historial. Antes de enviar texto a Gemini se muestra la copia que saldrá del navegador. Cada sugerencia se puede aceptar o descartar.

## Decisiones técnicas

Se preservó el BiLSTM y la normalización original de 45×504. Se fijaron TensorFlow.js 4.22.0 y MediaPipe 0.10.18. El video se refleja antes de la detección. El pipeline aplica los umbrales de confianza y margen, el consenso temporal y el control de repetición. El detector, los WASM y las fuentes se sirven desde el sitio.

Se corrigió la combinación Angular 22.3 / TypeScript 6.0.3 / Zone.js. Se migraron los iconos a @lucide/angular y las pruebas a Vitest 4. Se añadió buffer para compilar una dependencia transitiva de TensorFlow.js para navegador. El proyecto evita descargar pesos en la landing. El backend limita las solicitudes y el tiempo de espera del proveedor. Rechaza campos extra y descarta sugerencias que cambien la secuencia de palabras.

## Verificación

| Prueba | Resultado |
| --- | --- |
| Compilación de producción, type checking y ESLint | Aprobados |
| Pruebas unitarias y de API | 15 de frontend y 15 de backend aprobadas |
| Equivalencia de tres muestras | Máximo de 1,490116e-7 en Node y 4,172325e-7 en Chromium, con umbral de 0,0001 |
| Responsive | Siete escenas y seis rutas de app, revisadas en 390×844, 768×1024, 1366×768 y 1920×1080 |
| Cámara | MediaPipe real con cámara virtual, pausa, privacidad, cierre de pistas y recuperación ante fallas de permiso o modelo |
| Accesibilidad | Cero infracciones detectadas por axe-core en los estados iniciales evaluados de la portada y la aplicación |

Los registros de alcance y advertencias están en docs/TESTING.md. La equivalencia verifica la conversión matemática. Faltan mediciones de precisión con personas, pruebas de voz y cámara físicas en Windows y una solicitud real a Gemini.

## Inicio en Windows

Desde la carpeta expresa extraída, ajusta la ubicación del paquete original si hace falta.

```powershell
py -3.12 scripts/import_model.py "..\EXPRESA-DEVELOPMENT(2).zip"
cd frontend
corepack pnpm install --frozen-lockfile
corepack pnpm validate:model
corepack pnpm start
```

La portada está en http://localhost:4200 y las herramientas en http://localhost:4200/app. El README incluye los comandos para levantar FastAPI en un entorno Python 3.12. El servicio opcional expone /health, /api/v1/capabilities y /api/v1/assistant/refine.

## Publicación

El frontend se compila en Vercel desde frontend mediante pnpm build:prod. EXPRESA_API_URL contiene la URL pública HTTPS de Render. El Blueprint de la raíz inicia FastAPI y comprueba /health. La clave de Gemini pertenece al servidor. Los valores de configuración están en docs/DEPLOYMENT.md.

La autorización de redistribución de los pesos convertidos sigue pendiente. El ZIP excluye los dos shards y el detector entrenado. Para uso local, el importador recupera los siete archivos de tu ZIP original y comprueba sus SHA-256. Las configuraciones de despliegue se entregan sin publicar el sitio en cuentas externas.
