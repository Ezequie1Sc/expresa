> Documento histórico de la implementación anterior. Para el motor actual consulta [Expresa V1.3](expresa-informe-v1.3.md) y la [licencia del banco derivado](../frontend/public/assets/lsa64/LICENSE.txt).

# Pipeline de Inteligencia Artificial Local — Expresa

## 1. Flujo completo
1. **Captura reflejada**: `CameraService.captureMirroredFrame()` dibuja el fotograma de `getUserMedia` sobre un canvas offscreen aplicando `ctx.translate(w, 0); ctx.scale(-1, 1);` antes de la detección (nunca solo reflejo CSS).
2. **MediaPipe Hand Landmarker**: `hand_landmarker.task` con `runningMode: 'VIDEO'`, `numHands: 2`, `minHandDetectionConfidence: 0.7`, `minHandPresenceConfidence: 0.5`, `minTrackingConfidence: 0.7` y timestamps estrictamente monotónicos.
3. **Extracción por mano (126 features)**: Para los 21 landmarks, usando landmark 0 (muñeca) como referencia: `[x, y, z, x_rel, y_rel, z_rel]`. Si `handedness === 'Left'`, se invierte **exclusivamente** el signo de `x_rel`.
4. **Vector base por fotograma (252 features)**: `[Left(126), Right(126)]`. Mano ausente → 126 ceros.
5. **Características temporales (504 features)**: `delta = currentBase - previousBase` (252 ceros en el primer fotograma), concatenando `[currentBase, delta]`.
6. **Normalización `[45, 504]`**: Posición a posición con `normalization.json`:
   `normalized[t][f] = (sequence[t][f] - mean[t][f]) / (std[t][f] + 1e-7)`.
7. **Inferencia BiLSTM (`[1, 45, 504]` → `[1, 8]`)**: Clases `["A", "B", "C", "Hola", "L", "LL", "Tu", "Z"]`.
8. **Filtrado temporal**:
   - Inferencia solo cuando el búfer tiene 45 fotogramas, ≥20 fotogramas con manos y cada `predictionInterval = 5` fotogramas.
   - Candidata válida si `top1 > 0.70` y `(top1 - top2) > 0.15`.
   - Confirmación si alcanza ≥3 votos en historial de 5 predicciones, respetando cooldown de 2000 ms (o reinicio tras pausa/acción explícita).
   - Limpieza automática del historial al desaparecer las manos.

El clasificador conserva los 1 059 400 parámetros del BiLSTM convertido. El test de Node comprueba forma de entrada y salida, cantidad de parámetros y estabilidad del recuento de tensores después de cada inferencia. Las tres entradas de validación ya están normalizadas. La admisión o rechazo de una clase en la cámara depende además de las reglas temporales anteriores.

El detector MediaPipe utiliza el delegado CPU y los WASM locales de su paquete. TensorFlow.js intenta WebGL, WASM y CPU en ese orden. El modelo queda en memoria entre usos durante la sesión para acelerar el diagnóstico o una segunda activación. Las pistas de video y el detector se cierran al detener la cámara o navegar fuera del reconocimiento. La ruta de la portada no descarga pesos. Los hashes de los siete archivos originales están en scripts/model-sha256.json.
