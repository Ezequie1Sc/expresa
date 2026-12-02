# Diagnóstico V1.2

Se conserva el modelo y su normalización. Comparación con SignScan: espejo antes del detector, 21 puntos por mano, seis valores intercalados, slots Left/Right, deltas y normalización posicional coinciden. El original también repite después de dos segundos; Expresa ahora bloquea la misma clase hasta retirar la mano durante ocho fotogramas, confirmar otra clase o pulsar Repetir seña. Se limpia el búfer tras confirmación, retirada y repetición explícita. Se elimina la inicialización Lenis según prueba física del usuario.

La normalización muestra fuerte asimetría: media absoluta de las medias del slot Left 0.22838, Right 0.00522. Esto sugiere predominio de Left en entrenamiento, no demuestra lateralidad física ni justifica intercambiar slots. Probar ambas manos, centradas y a distancia moderada. El código sintético suministrado tiene otras cinco clases; no demuestra que los pesos actuales se entrenaran con esos datos. No se garantiza precisión real.

Prueba ejecutada: compilación aislada TypeScript de filtro/preprocesamiento/modelos y cinco comprobaciones Node (confirmación, bloqueo tras 10 segundos, repetición explícita, cambio, retirada). No se ejecutó build Angular completo ni cámara física. Ejecutar pnpm test, typecheck y validate:model localmente. Importar pesos con scripts/import_model.py como antes. No se incluyen pesos restringidos.
