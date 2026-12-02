# Control sobre los datos

| Acción | Tratamiento |
| --- | --- |
| Visitar la portada | Imágenes, fuentes y código servidos por el sitio. Sin permisos de cámara o micrófono. |
| Reconocer señas | Video reflejado, landmarks y secuencia temporal en el dispositivo. La cámara se activa por una acción explícita. |
| Ocultar video | Muestra los puntos sobre un lienzo neutro. La cámara permanece activa hasta que la persona la detiene. |
| Pausar y detener | La pausa detiene la clasificación y reinicia la ventana temporal. Detener o salir cierra las pistas de video. |
| Conversar | Mensajes en memoria. La casilla «Recordar esta conversación» permite persistirlos en el perfil del navegador. Desmarcarla elimina la copia guardada. El usuario también puede vaciar o exportar el historial. |
| Dictar o reproducir | La disponibilidad de voces y dictado depende del navegador. El servicio de voz del navegador puede utilizar Internet. |
| Consultar Gemini | Se muestra la instantánea de texto antes del envío. El backend admite únicamente texto confirmado. El usuario decide si acepta la propuesta. Un mensaje modificado desde la consulta queda protegido contra una sugerencia obsoleta. |

Los registros de aplicación del backend contienen datos operativos, como la longitud, y omiten el contenido del mensaje. La API key permanece en el servidor.
