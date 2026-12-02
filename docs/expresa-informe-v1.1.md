# Expresa v1.1 · Apertura y desplazamiento

**2 de diciembre de 2026.** La mano izquierda queda dentro del hero azul durante toda su trayectoria. En la prueba de cambios de dirección, el desfase horizontal del panel respecto al desplazamiento bajó de 137,12 px a 0,09 px en el percentil 95. El intervalo entre fotogramas en el percentil 95 fue prácticamente idéntico en ambas versiones. La mejora comprobada es la sincronización espacial.

## Diagnóstico de la entrega anterior

Se compiló la misma distribución que se había entregado, con SHA-256 `94eff181fdeaf4bb4b2dce6f85363a434b18b90b64e81a2a88560dc2d34abafc`. Se contrastó su código con el video grabado por el usuario, la captura del cruce y las dos referencias de movimiento.

- **Transición del hero.** Las manos pertenecían al contenedor que incluía la escena crema y se pintaban por encima de su cabecera. La segunda parte de la trayectoria trasladaba la izquierda hasta el 85 % de la altura del hero. El borde irregular cortaba el brazo mientras la palma avanzaba sobre las letras.
- **Respuesta al scroll.** La rueda ya se interpolaba en Lenis. Los valores de scrub de 0,4 s en las manos y 0,35 s en las modalidades volvían a suavizar la respuesta. Al invertir la rueda, el documento y el dibujo podían avanzar a distinto ritmo. La medición de posición que se detalla abajo reproduce ese desfase en el capítulo horizontal.
- **Fijación y geometría.** La escena horizontal dependía de la fijación y del espaciador generados por ScrollTrigger. La devolución al flujo y los refrescos de medidas eran puntos sensibles. La portada ya utilizaba el ticker de GSAP fuera de Angular. La inspección no reveló un segundo bucle automático de Lenis en la versión original.
- **Otras composiciones.** En el video original, las manos tapaban partes de SEÑAS y TEXTO; la palma del reconocimiento se cruzaba con HOLA. El video permite ver estos cruces. Por sí solo no permite atribuir cada tirón de la computadora a CPU, GPU o grabación de pantalla.

## Cambios en las siete escenas

| Escena | Refinamiento |
| --- | --- |
| Expresarnos nos une | Apertura de 2,49 s. Lienzo, textura y pincelada, titular revelado por líneas, manos opuestas, trazos, cabecera y controles. El gesto de entrada anima las imágenes y el scroll mueve sus contenedores. |
| Cada gesto importa | Trayectorias periféricas más cortas, ligera rotación y escala, recorte dentro del hero. El papel rasgado descubre la cabecera crema. Las figuras de la segunda escena retoman el gesto en el tercio inferior. |
| De un gesto a una palabra | La ilustración y los puntos comparten una transformación. Los trazos, los puntos y HOLA aparecen en secuencia. La palma tiene espacio propio junto a la palabra y por encima de la nota. |
| Señas, texto y voz | Visor sticky nativo, altura reservada en CSS y traslación lineal de dos anchuras. Título, ilustración y explicación ocupan zonas distintas. El recorrido invertido conserva el mismo encuadre. |
| Tecnología con propósito | La ventana ilustrada entra con 22 px de desplazamiento y un cambio leve de opacidad. El enlace conserva una posición estable. |
| Privacidad e inclusión | La mano acompaña el texto desde una columna independiente en escritorio y desde debajo en móvil. |
| Un mundo sin barreras | La panorámica entra con el mismo ritmo. El CTA conserva su destino y el historial restaura la posición al volver. |

La apertura se recuerda en la sesión de la pestaña. **Omitir apertura**, Escape, navegación por teclado y desplazamiento anticipado la cierran. El usuario puede moverse incluso durante la preparación de imágenes. Hay una salida inmediata por error de carga y una espera máxima de 950 ms antes de ofrecer la composición estática. El movimiento reducido del sistema o de la aplicación ofrece lectura vertical y contenido inmediato.

## Renderizado y recursos

Lenis usa únicamente el ticker de GSAP, con `autoRaf: false`, y comunica su posición a ScrollTrigger. La rueda con puntero preciso conserva una interpolación de 0,16. Las transformaciones vinculadas al recorrido usan `scrub: true`; el tacto conserva el desplazamiento nativo. El componente libera los contextos de animación, eventos y ticker al salir. Se hace un refresco cuando están listas las fuentes. No hay lecturas de geometría por fotograma en el código de animación de la landing.

El visor reserva `100svh + 200vw` en escritorio. La versión vertical se activa por debajo de 850 px de ancho o 480 px de alto, y con movimiento reducido. La geometría inicial permite que el navegador restaure el punto de lectura. Las imágenes tienen dimensiones declaradas. La apertura espera la decodificación de manos, marca y texturas esenciales; las ilustraciones posteriores mantienen carga diferida. Los WebP existentes ya eran adecuados: las manos principales miden 1089 × 511 y 1152 × 606, con aproximadamente 56 y 83 KiB. Se reutilizaron los originales, la máscara de gouache estática, las fuentes y el logotipo.

## Medición comparable

Chromium 158 headless en Linux, viewport 1366 × 768, compilaciones de producción servidas en localhost, contexto nuevo por pasada. La prueba comenzó con fuentes y apertura estabilizadas. Se aplicaron 24 eventos de rueda de +210, 12 de −210 y 18 de +240, con 20 ms de espera programada entre eventos. Se hicieron tres pasadas por versión, en orden anterior/nueva/nueva/anterior/anterior/nueva. La tabla presenta la mediana de las tres pasadas. El tiempo entre callbacks de animación aproxima la cadencia del navegador.

| Métrica por recorrido | Anterior | v1.1 |
| --- | ---: | ---: |
| Intervalo entre fotogramas, mediana | 16,7 ms | 16,7 ms |
| Intervalo entre fotogramas, p95 | 16,8 ms | 16,8 ms |
| Intervalos superiores a 25 ms | 1 | 3 |
| Tareas largas observadas de al menos 50 ms | 0 | 0 |
| Recalculados de layout | 20 | 17 |
| Recalculados de estilo | 199 | 247 |
| Tiempo acumulado de layout | 1,97 ms | 2,00 ms |
| Tiempo acumulado de JavaScript | 66,63 ms | 61,07 ms |
| Heap JS utilizado al final | 6,51 MB | 6,52 MB |

En una prueba independiente de la escena horizontal, se midió la distancia entre la posición visible del track y la posición esperada según el scroll vertical efectivo. Se aplicaron 10 impulsos de +160, 8 de −150 y 7 de +160, con 25 ms de espera programada. Hubo 96 muestras por versión.

| Error de posición horizontal | Anterior | v1.1 |
| --- | ---: | ---: |
| Mediana | 78,59 px | 0,09 px |
| Percentil 95 | 137,12 px | 0,09 px |
| Máximo | 163,42 px | 0,09 px |

Una traza adicional de DevTools registró 42 eventos de pintura y 4,67 ms acumulados en la anterior, frente a 39 y 3,77 ms en v1.1. El tiempo sumado de las tareas de rasterización pasó de 2519 a 2197 ms. Son tiempos acumulados entre trabajadores en una sola traza por versión. El rendimiento físico, la memoria gráfica y los fotogramas que presenta la Radeon requieren medición en Windows. Los datos sí muestran menor desfase al invertir la rueda; para la cadencia general, el p95 permaneció igual y hubo más intervalos >25 ms en la pasada mediana de v1.1.

## Pruebas y evidencias

| Verificación | Resultado |
| --- | --- |
| Instalación y producción | Lock congelado instalado con pnpm 10.6.0. Angular 22.3.2 compiló. Bundle inicial de 356,87 kB. Cuatro advertencias CommonJS procedentes de TensorFlow.js. |
| Tipos y ESLint | Aprobados para el frontend. |
| Unitarias | 15 de frontend aprobadas en 5 archivos. 15 de backend aprobadas con un aviso de deprecación de Starlette TestClient. |
| Modelo original | Importador verificado contra los siete SHA-256. Error absoluto máximo en Node de 1,490116 × 10⁻⁷ y en Chromium/WebGL de 4,172325 × 10⁻⁷, frente al umbral de 0,0001. |
| Regresiones de movimiento | Apertura completa y omisión; interrupción con rueda, Escape y gesto táctil emulado; recarga de sesión; red lenta; movimiento reducido; siete posiciones en la transición de manos; recorrido horizontal en ambos sentidos; regreso desde el CTA y cambio de tamaño. |
| Resoluciones | 390 × 844, 620 × 740, 768 × 1024, 900 × 600, 1366 × 768 y 1920 × 1080 en la prueba de movimiento. El recorrido funcional existente abrió las seis rutas de herramientas en las cuatro resoluciones principales. |
| Ciclo de vida | Tras tres idas y vueltas entre portada y aplicación, el recuento de listeners de rueda, tacto, scroll, resize y teclado en window fue estable. Cero excepciones de página sin capturar en los recorridos automatizados finales. |
| Aplicación | Cámara virtual con MediaPipe real, pausa, reanudación, modo privacidad, cierre de pistas, permiso denegado y modelo ausente. Diccionario, conversación, edición, persistencia, diagnóstico y cambio de tema aprobados. |
| Accesibilidad | axe-core en la portada de escritorio ya abierta, reglas WCAG 2/2.1 A y AA: cero infracciones automáticas. Movimiento reducido, foco y activación de los controles se verificaron por separado. |

Se inspeccionaron imágenes del navegador de las siete escenas en las cuatro resoluciones principales y el cruce en posiciones intermedias. En el ZIP, `previews/` contiene las capturas de la apertura, el hero, la transición a 390 y 1366 px, el proceso, los tres paneles, tecnología, privacidad, cierre y rutas de la aplicación. `previews/expresa-recorrido-v1.1.mp4` contiene la grabación real de 19,56 s en H.264, desde la entrada hasta la pantalla principal de /app.

Durante la preparación de la prueba táctil, un evento sintético sin coordenadas produjo una excepción del controlador de gestos. Se sustituyó por una secuencia de entrada táctil de Chromium. También se ajustó la comprobación de redimensionado para esperar el cambio efectivo de media query. Las pruebas de regresión originales se conservaron. Quedan pendientes la validación en el Ryzen 5 5500U, cámara y voz físicas, lector de pantalla humano y una llamada en vivo a Gemini. La configuración de Vercel y Render se incluye para despliegue; no se publicó una instancia remota.

## Archivos modificados

- `frontend/src/app/features/landing/landing.component.{ts,html,scss}` contiene las animaciones, reservas de espacio, recortes y controles.
- `frontend/src/app/app.config.ts` activa la restauración de posición del historial.
- `frontend/scripts/check-browser.mjs` espera el fin real de la apertura. `frontend/scripts/check-motion.mjs` añade las regresiones de movimiento e historial.
- `README.md`, `docs/ANIMATIONS.md`, `docs/DESIGN_SYSTEM.md` y `docs/TESTING.md` documentan la revisión. Este informe también se encuentra en `docs/`, junto con `mediciones-v1.1.json`, que conserva las muestras por ejecución y los resúmenes de traza.
- `previews/` contiene las evidencias regeneradas. El código del backend, el pipeline neuronal, las dependencias y los archivos de bloqueo coinciden con la entrega anterior.

## Ejecutar en Windows

Extrae el ZIP en una carpeta nueva. Abre PowerShell en la carpeta interior `expresa`. Ajusta la ruta del primer comando a tu archivo original del modelo.

```powershell
py -3.12 scripts/import_model.py "..\EXPRESA-DEVELOPMENT(2).zip"
cd frontend
corepack pnpm install --frozen-lockfile
corepack pnpm validate:model
corepack pnpm start
```

Abre http://localhost:4200 en una pestaña independiente para ver la apertura. Usar rueda, tacto o teclado durante ella conduce al estado listo. La portada funciona también sin importar los pesos. Para repetir los recorridos, deja el servidor abierto y, en otra terminal desde `expresa/frontend`, ejecuta:

```powershell
corepack pnpm exec playwright install chromium
corepack pnpm test:browser
node scripts/check-motion.mjs
```

Para medir en la Radeon, usa una compilación de producción servida localmente y graba en Chrome DevTools → Performance el mismo tramo de ida y vuelta por SEÑAS, TEXTO y VOZ. El README contiene la puesta en marcha del backend opcional y `docs/DEPLOYMENT.md` la configuración de Vercel y Render.
