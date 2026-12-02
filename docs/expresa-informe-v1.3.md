# Expresa V1.3 · Reconocimiento local de cinco señas

La implementación parte del ZIP V1.2 corregido. MediaPipe obtiene los puntos de la imagen original y un Worker clasifica movimientos completos. Se conservan la cámara, el lienzo de privacidad, la conversación, las herramientas de voz y el backend. En la portada solo cambió el texto relacionado con el vocabulario y el motor. La aceptación física con manos sin guantes sigue pendiente.

## Auditoría y vocabulario

El JSON RAW contiene 165 ejemplos de 45 fotogramas. El archivo de plantillas contiene los mismos 165 ejemplos en orden, de diez identificadores de participante. Las secuencias preparadas tienen entre 27 y 45 fotogramas de 128 valores. Los adjuntos contienen la selección aceptada; la revisión de las otras 85 grabaciones de las 250 procesadas requeriría sus archivos originales.

| ID LSA64 | Nombre oficial | Expresa | Muestras |
| --- | --- | --- | ---: |
| 022 | Water | Agua | 45 |
| 023 | Food | Comida | 29 |
| 033 | Hungry | Hambre | 15 |
| 051 | Thanks | Gracias | 36 |
| 056 | Help | Ayuda | 40 |

Fuente y licencia: [LSA64, Ronchetti et al., CACIC 2016](https://facundoq.github.io/datasets/lsa64/). La página indica CC BY-NC-SA 4.0 y menciona expresamente las versiones preprocesadas. El banco binario y su índice incluyen la misma licencia, atribución y cambios. El ZIP se entrega para este prototipo no comercial. La publicación del proyecto no se efectuó. Antes de distribuirlo públicamente, revisar la finalidad, conservar el aviso del banco y verificar los derechos del detector que se añada. Los vídeos y el JSON RAW quedan fuera de la distribución. El detector se instala desde la copia local mediante verificación SHA-256. El diccionario identifica las entradas y evita mostrar ilustraciones como guía para ejecutar una seña.

## Equivalencia con Colab

La implementación mantiene el promedio de muñecas, escala media muñeca–punto 9, ejes y lateralidad. Los bloques Left y Right tienen 63 componentes más un indicador. La preparación elimina los frames sin ninguna mano. DTW usa distancia euclidiana en los 128 componentes, banda de máximo entre 10 y la diferencia de longitudes, tres predecesores y división final por la suma de longitudes. Dos filas float64 sustituyen la matriz de programación dinámica; las plantillas son float32 contiguas. KNN vota entre los tres vecinos y conserva el vecino más cercano en los empates.

**151/165 correctas, 91,52 % de exactitud y 91,94 % de exactitud balanceada.** Cada consulta excluyó todas las muestras de su participante. Python/SciPy y TypeScript produjeron esta misma matriz. Los cinco recalls y el total coinciden con Colab. La solicitud no incluía las celdas fuera de la diagonal de la matriz de Colab para una comparación independiente de cada error.

| Real / predicha | Agua | Comida | Hambre | Gracias | Ayuda | Recall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Agua | 45 | 0 | 0 | 0 | 0 | 100 % |
| Comida | 0 | 24 | 1 | 3 | 1 | 82,76 % |
| Hambre | 0 | 0 | 15 | 0 | 0 | 100 % |
| Gracias | 0 | 0 | 0 | 34 | 2 | 94,44 % |
| Ayuda | 0 | 0 | 0 | 7 | 33 | 82,50 % |

En los 165 RAW, el máximo error absoluto de la normalización TypeScript frente a las plantillas exportadas fue 9,54 × 10⁻⁷. Para la primera y la última plantilla, ambas implementaciones dieron DTW 2,9497822663034836. Al reproducir el primer RAW contra el banco completo, Python y TypeScript coincidieron en Agua y en los tres índices de vecinos (0, 3 y 4); la diferencia de distancia al primer vecino fue 3,0 × 10⁻⁸.

## Canal de cámara y rechazo

Se limita el muestreo a un fotograma de video nuevo cada 48 ms como mínimo. La frecuencia efectiva depende de la cámara y del coste de MediaPipe. Los timestamps reales definen la duración. El detector recibe el canvas original; solo el lienzo de presentación aplica espejo CSS, incluidos los puntos. Se conserva la etiqueta de MediaPipe. Si el detector devuelve dos manos con la misma lateralidad, se usa para ese lado la detección con mayor puntuación. Una inversión persistente del detector puede afectar la predicción.

El primer frame con manos inicia la captura. La ausencia de manos por 650 ms o los 3,5 s de duración cierran el segmento. Se descarta la cola sin manos y se toman 45 instantes uniformes entre el inicio y la última detección usando el frame más cercano. Se eliminan después las ausencias. Se requieren al menos 350 ms, seis muestras capturadas, 27 instantes con manos y un desplazamiento de algún punto mayor de 0,04 en coordenadas normalizadas de imagen. Estas condiciones experimentales permiten descartar poses quietas. Una pérdida interna breve queda en la secuencia temporal. Una vez cerrado el gesto se exige un segundo continuo de ausencia antes de rearmar la captura. Mantener la pose al llegar al límite no rearma el sistema.

Los límites experimentales se calcularon por clase sobre vecinos de otros sujetos, usando los aciertos con mayoría y margen positivo. La distancia máxima es el percentil empírico 95 inferior y el margen mínimo el percentil 5 inferior. El margen es la distancia al mejor vecino de otra clase menos la distancia al mejor vecino de la clase ganadora. Se exige mayoría y que la etiqueta se mantenga al clasificar el primer 90 % de los frames preparados.

| Clase | Distancia máxima | Margen mínimo |
| --- | ---: | ---: |
| Agua | 0,5241 | 1,3051 |
| Comida | 1,7166 | 1,0506 |
| Hambre | 3,6998 | 0,8988 |
| Gracias | 3,3691 | 0,2239 |
| Ayuda | 1,6563 | 0,0892 |

Sobre las mismas 165 plantillas con consulta por participante excluido, los controles de distancia, margen y votos retuvieron 140. Al exigir también estabilidad, se aceptaron 139, de las que 132 fueron correctas. Los umbrales fueron calibrados usando ese conjunto, por lo que estas cifras son descriptivas. Un negativo sintético fuera de distribución fue rechazado. Falta una colección independiente de gestos desconocidos con personas reales para estimar falsas aceptaciones.

## Ensayo del flujo completo sobre coordenadas RAW

Se reprodujeron los 45 frames de cada clip a intervalos sintéticos de 50 ms, seguidos por ausencia de manos. Se ejecutaron la segmentación, remuestreo, normalización, exclusión de sujeto, DTW y rechazo. El reloj simulado permite reproducir las pérdidas presentes en las coordenadas. No recupera la duración original de los videos.

| Resultado por clip | Primera segmentación (320 ms) | Versión entregada |
| --- | ---: | ---: |
| Una sola palabra correcta | 112 | 131 |
| Sin palabra aceptada | 34 | 28 |
| Una sola palabra equivocada | 7 | 6 |
| Más de una palabra | 12 | 0 |

Estos resultados motivaron la separación entre cierre y rearme. La prueba actúa como regresión sobre los mismos clips usados para ajustar los tiempos. Una ausencia suficientemente prolongada seguida de una nueva detección puede seguir pareciendo un nuevo gesto. La prueba con personas distintas deberá evaluar ese caso y la distinción entre Ayuda y Gracias.

## Rendimiento y ciclo de vida

El Worker descarga los dos archivos del banco una vez al abrir una sesión. Cada gesto preparado se transfiere como ArrayBuffer. Hay una sola inferencia pendiente; se descarta una nueva solicitud si el Worker continúa ocupado. Pausar invalida resultados pendientes; cerrar o cambiar de cámara termina el Worker, cierra las pistas, cancela la captura y libera el detector. La síntesis, el dictado y Gemini usan los flujos existentes de texto.

En Chromium 158 headless, Linux, se midieron 21 consultas espaciadas a lo largo del banco completo: **mediana 30,0 ms y p95 46,4 ms** de cálculo dentro del Worker. El banco ocupa 3.094.528 bytes de coordenadas. Tras la serie, CDP registró 668.232 bytes usados en el heap JS del Worker y 13.091.761 bytes de almacenamiento de respaldo. Son medidas puntuales del Worker, no memoria total de cámara, GPU o pestaña. La prueba de carga incluyó las propias plantillas y una consulta obtuvo otra etiqueta por mayoría; su objetivo es la latencia. El Ryzen 5 5500U y la cámara física quedan pendientes.

## Verificación y reproducción

- Instalación con lock congelado, TypeScript, ESLint y build Angular de producción. El bundle de reconocimiento utiliza MediaPipe, el Worker y el banco. TensorFlow.js queda como dependencia de desarrollo para pruebas y herramientas históricas.
- 21 pruebas frontend, incluyendo el ensayo RAW opcional con los adjuntos. 15 pruebas backend aprobadas con un aviso de deprecación del cliente Starlette. Las pruebas cubren ausencias, datos no finitos, escala degenerada, ambas manos, longitudes variables, votos, pérdida breve, gesto sostenido y repetición deliberada.
- El navegador recorrió las siete escenas y las herramientas a 390 × 844, 768 × 1024, 1366 × 768 y 1920 × 1080. Las regresiones de movimiento incluyen dos tamaños intermedios, retorno, resize y movimiento reducido. El recorrido funcional ejercita permisos, cámara virtual con detector real, pausa, privacidad, liberación de pistas, banco ausente, conversación, persistencia y envío de texto a la API de síntesis instrumentada. La audición de voz, el dictado físico y Gemini en vivo requieren sus servicios y hardware.
- Para repetir la referencia: desde frontend ejecutar `node scripts/validate-dtw.mjs "ruta/sign-templates.json" "ruta/expresa-landmarks-raw.json"`. Desde la raíz ejecutar `python scripts/validate_reference.py "ruta/sign-templates.json"` con NumPy y SciPy. Para el ensayo RAW de Vitest establecer EXPRESA_RAW y EXPRESA_TEMPLATES con las rutas absolutas. Los números, medidas y matriz están en los cuatro JSON de resultados de docs.
- Para repetir la medición del Worker, compilar el frontend y servir **ese mismo build** en localhost. Desde frontend, configurar EXPRESA_TEST_ORIGIN e invocar `node scripts/benchmark-worker.mjs` con Chromium de Playwright instalado.

## Prueba de aceptación en tu laptop

1. Sigue el README para importar el detector, instalar y arrancar. Abre la cámara en localhost o HTTPS. Comprueba que ambas manos caben en el encuadre y que aparecen los puntos en modo privacidad.
2. Con alguien que conozca las cinco señas de LSA, registra cinco intentos independientes por palabra, con manos sin guantes. Empieza y termina fuera del encuadre. Prueba también gestos desconocidos, una mano quieta y dos repeticiones deliberadas. Anota palabra esperada, emitida, rechazo, duplicados y latencia.
3. Abre el diagnóstico y exporta los casos difíciles antes de detener la cámara. Desde frontend usa `node scripts/replay-dtw.mjs archivo.json`. Desde la raíz usa `python scripts/replay_camera.py archivo.json` con NumPy y SciPy. Ambos comandos reproducen la fase de clasificación sobre los 45 frames remuestreados. Los controles previos de movimiento y duración se comprueban por separado con los tiempos y coordenadas RAW.
4. Evalúa tasas separadas de acierto, rechazo y aceptación de desconocidos; conserva sesiones nuevas para evaluación posterior al ajuste. El prototipo reconoce cinco palabras y no sustituye a intérpretes.

Las instrucciones de instalación están en README.md, el despliegue en docs/DEPLOYMENT.md y el inventario de cambios en docs/archivos-v1.3.txt. Los informes, capturas y videos etiquetados con versiones anteriores son históricos.
