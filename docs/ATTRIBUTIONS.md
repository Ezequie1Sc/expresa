> Documento histórico de la implementación anterior. Para el motor actual consulta [Expresa V1.3](expresa-informe-v1.3.md) y la [licencia del banco derivado](../frontend/public/assets/lsa64/LICENSE.txt).

# Procedencia y uso

| Elemento | Procedencia y alcance |
| --- | --- |
| Código original de reconocimiento | [SignScan-Expo](https://github.com/ariel-obregon1/SignScan-Expo). Su código está bajo MIT. Copia de la licencia en licenses/SignScan-Expo-MIT.txt. |
| BiLSTM convertido | Topología, pesos, normalización y validación fueron aportados en el paquete de desarrollo. El README original identifica un modelo demostrativo entrenado con LSA64. No se verificó autorización expresa para redistribuir los shards convertidos. La publicación de esos pesos está pendiente. |
| LSA64 | Ronchetti, Quiroga, Estrebou, Lanzarini y Rosete. La [página del dataset](https://facundoq.github.io/datasets/lsa64/) especifica CC BY-NC-SA 4.0. El ZIP no incluye videos de entrenamiento. La composición exacta de los datos utilizados para estos pesos debe confirmarse con el autor. |
| MediaPipe | El runtime WASM proviene del mismo paquete Tasks Vision que el código JS. El detector entrenado se importa desde el ZIP original del desarrollador. |
| Marca y arte | Paquetes aportados para Expresa. No se identificó una licencia independiente de reutilización general de las ilustraciones. |
| Tipografías | Fontsource distribuye Anton, Knewave, Bricolage Grotesque y Geist. Los avisos originales se incluyen en licenses/. |
| Referencia de movimiento | [ZAFRA](https://github.com/jesusgabri3l/zafra). Se estudiaron el objeto persistente y el recorrido continuo. Las escenas se implementaron con recursos propios de Expresa. |

Los paquetes instalados conservan sus avisos originales. El build Angular genera 3rdpartylicenses.txt. Las condiciones del dataset y del código se documentan por separado. El importador permite reproducir el ensayo privado con los dos shards TF.js y el detector que ya tiene el desarrollador.
