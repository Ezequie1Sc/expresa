> Documento histórico de la implementación anterior. Para el motor actual consulta [Expresa V1.3](expresa-informe-v1.3.md) y la [licencia del banco derivado](../frontend/public/assets/lsa64/LICENSE.txt).

# Validación de la entrega inicial

La [validación de la revisión v1.1](expresa-informe-v1.1.md) documenta la nueva apertura, la restitución del scroll, el recorrido horizontal y las mediciones comparadas.

El 2 de diciembre de 2026 se verificó la compilación de producción servida en localhost con Chromium 158 en Linux. El entorno de desarrollo de destino es Windows 11, Node 24.16 y Python 3.12.

| Ensayo | Resultado observado |
| --- | --- |
| Instalación y compilación | pnpm 10.6.0 completó la instalación con el lock congelado. Angular compiló para producción. JS + CSS iniciales de 356,87 kB sin comprimir. |
| Type checking y lint | TypeScript 6.0.3 comprobó aplicación y especificaciones. ESLint terminó correctamente. |
| Frontend | 15 pruebas Vitest aprobadas en cinco archivos. Cubren orden izquierda/derecha, características relativas, ausencias, deltas, normalización, secuencia, confianza, consenso y repeticiones. También verifican persistencia, control de reentrada, arranque concurrente y cierre de pistas concedidas después de cancelar. |
| Backend | 15 pruebas pytest aprobadas. Se comprobaron health, capabilities, CORS, configuración, payload, cuotas, timeout, rechazo de campos adicionales y respuestas del proveedor. Una advertencia de deprecación proviene de la combinación Starlette TestClient y HTTPX. |
| Inferencia numérica | Forma de entrada [1,45,504], salida [1,8], 1 059 400 parámetros. Las tres muestras pasaron en CPU y WebGL. En Node, el recuento de tensores se mantuvo estable tras cada inferencia. |
| Landing y rutas | Se recorrieron las siete escenas, incluidos los tres paneles horizontales en escritorio. Pruebas a 390×844, 768×1024, 1366×768 y 1920×1080. Sin desbordamiento horizontal del documento. La portada no solicitó el modelo. Las seis rutas de herramientas abrieron en los cuatro tamaños. |
| Cámara | Detector real con dispositivo virtual. Se verificaron ausencia de manos, privacidad, pausa, reanudación y cierre de pistas. Se provocaron denegación de permiso y modelo ausente. Cero excepciones de página sin capturar. |
| Comunicación | Edición de transcripción, envío a conversación, confirmación de turnos, persistencia y revocación, filtro del diccionario y cambio de tema. |
| Accesibilidad automática | axe-core, reglas WCAG 2 y 2.1, niveles A y AA. Cero infracciones detectadas en la portada y en los estados iniciales de las seis pantallas con tema claro y oscuro. Se comprobó la lectura vertical de las modalidades con movimiento reducido. |

| Equivalencia | Error absoluto máximo |
| --- | ---: |
| Node CPU, muestra 0 | 1,192093e-7 |
| Node CPU, muestra 1 | 5,960464e-8 |
| Node CPU, muestra 2 | 1,490116e-7 |
| Chromium WebGL, máximo de las tres muestras | 4,172325e-7 |
| Umbral | < 0,0001 |

## Repetición local

Importa los archivos del modelo, instala las dependencias y ejecuta desde frontend:

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm validate:model
pnpm build:prod
```

Para el recorrido en navegador, sirve la aplicación en http://localhost:4200, y desde una segunda terminal frontend ejecuta `pnpm exec playwright install chromium` y `pnpm test:browser`. EXPRESA_TEST_ORIGIN permite indicar otro servidor; EXPRESA_CAPTURE_DIR guarda capturas si se proporciona un directorio. El 404 intencional reproduce el caso de modelo ausente. Para el backend, ejecuta `python -m pytest -q` desde backend con su entorno activo.

La compilación conserva cuatro advertencias sobre dependencias CommonJS de TensorFlow.js. La instalación informa diferencias transitivas de @emnapi en un binding WASI opcional. No afectaron la compilación nativa Linux probada. Quedan pendientes cámara y voz físicas, experiencia con lectores de pantalla, Windows 11 y una llamada a Gemini con credenciales reales.
