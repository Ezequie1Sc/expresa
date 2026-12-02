# Movimiento de la portada

## Entrada

La apertura dura 2,49 s desde que se decodifican el papel, la pincelada, el logotipo y las dos manos y se resuelven las fuentes. Se pinta primero el lienzo cobalto. La pincelada crece desde su borde izquierdo, las dos líneas del titular entran por sus propias ventanas, después llegan las manos desde lados opuestos y por último se revelan los trazos, la cabecera y los controles. La página conserva su altura y permite el desplazamiento desde el primer momento.

**Omitir apertura**, la rueda, un gesto táctil, el foco de navegación y las teclas de desplazamiento conducen al estado final. Escape también la termina. Si falla una imagen o la preparación excede 950 ms, se muestra la composición final y el navegador continúa cargando los recursos. Se recuerda la entrada por pestaña. Para verla de nuevo, abre una pestaña independiente o elimina la clave de sesión `expresa.apertura.v1.1` y recarga. Un enlace directo a una sección entra de inmediato.

## Manos y escenas

Las dos manos se mueven dentro del recorte de la portada azul. La mano izquierda conserva su manga en el margen inferior y la derecha acompaña el título desde arriba. Sus contenedores controlan el scroll y las imágenes interiores controlan la entrada. El borde rasgado conduce a la escena crema, donde el gesto continúa en las figuras que conversan. Los titulares tienen espacio propio incluso durante el recorrido inverso.

En la escena de reconocimiento, la palma y su esqueleto comparten la misma transformación. Las conexiones y los 21 puntos preceden a la palabra HOLA. Las figuras de la conversación, la ventana tecnológica, la mano de privacidad y la panorámica final avanzan 22 px durante la entrada de su sección. Estas ilustraciones funcionan sin cámara.

## Desplazamiento

Con puntero preciso, Lenis interpola la rueda con `lerp: 0.16`. Su reloj automático está desactivado. El ticker de GSAP lo actualiza fuera de la zona de Angular y sus eventos de scroll notifican a ScrollTrigger. El tacto conserva el desplazamiento nativo. Los recorridos utilizan `scrub: true`. La segunda interpolación que separaba el dibujo de la posición de lectura se eliminó.

Desde 850 px de ancho y 480 px de alto, el capítulo de modalidades reserva en CSS una pantalla más dos anchuras de recorrido. Un visor sticky conserva el encuadre. El track se traslada de 0 a −200 % al recorrer el capítulo, con el mismo mapa en ambos sentidos. En ventanas estrechas o bajas, las tres modalidades se leen verticalmente. La preferencia de movimiento reducido del sistema y el ajuste de Expresa ofrecen una composición estática y vertical.

Cada ruta conserva sus contextos de animación. Al salir se revierten las transformaciones, se cancela la apertura pendiente y se retiran el ticker y los eventos de Lenis. La navegación de historial recupera la posición de lectura. Las imágenes reservan su tamaño y se hace un refresco de geometría al estabilizarse las fuentes.
