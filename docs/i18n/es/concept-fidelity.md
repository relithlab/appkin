# Construir la interfaz del diseño aprobado

[English](../../concept-fidelity.md) · [简体中文](../zh-CN/concept-fidelity.md) · [한국어](../ko/concept-fidelity.md) · [日本語](../ja/concept-fidelity.md) · [Español](concept-fidelity.md)

La vista previa aprobada es el objetivo visual de la app y acompaña toda la implementación. Las funciones y la fidelidad visual se verifican por separado. Cuando hay un concepto aprobado, ambas verificaciones deben superarse antes de la entrega.

1. **Fijar el objetivo.** Se verifican el PNG y su SHA-256 y se extrae un contrato visual con regiones, controles visibles, recortes de ilustraciones, colores y tipografía. El análisis se guarda en caché por hash de imagen y se vincula al hash del diseño de la compilación.
2. **Reutilizar las ilustraciones.** El PNG original se incluye como recurso. El código nativo decodifica las regiones decorativas indicadas. El texto, los valores, los botones, los selectores y la navegación se implementan como controles nativos reales.
3. **Compilar y capturar.** Se ejecutan compilación, pruebas JVM y lint. Después se captura el APK real en el estado representado, con una relación de aspecto equivalente. La captura queda vinculada al hash del APK instalado.
4. **Verificar la apariencia por separado.** La comparación visual recibe primero el objetivo y después la captura. Evalúa distribución, ilustraciones, paleta, tipografía y controles. Cada criterio debe obtener al menos 85 puntos y las ilustraciones al menos 90. Todos los controles requeridos deben ser visibles y no debe quedar ninguna diferencia crítica. El informe conserva las puntuaciones.
5. **Ajustar y verificar el comportamiento.** Las capturas que no alcanzan el umbral vuelven a la generación de código con comentarios vinculados a su hash. Tras superar la verificación visual, también se ejecutan el recorrido de dispositivo configurado y la revisión de implementación. El APK final conserva el hash verificado.

Los resultados incluyen el contrato, `concept-fidelity-report.json` y una comparación del objetivo y la captura que puede abrirse sin conexión. Los bytes de las ilustraciones del APK se comprueban con el hash del PNG aprobado. Cada compilación usa la última imagen aprobada del proyecto, aunque las funciones no hayan cambiado. Los APK anteriores siguen disponibles y se marcan como versiones previas hasta verificar la nueva imagen. `conceptVerified` corresponde al diseño generado aprobado; `visualVerified`, a la comparación independiente en ejecución con la app de referencia original. Cada informe identifica sus escenas.

Estas etapas se ejecutan durante la implementación y compilación. Se mantiene el proceso inicial de aclaración y generación de vistas previas. Reutilizar la ilustración aprobada evita otra solicitud de generación de imágenes.

## Configurar las capturas

Las compilaciones con un concepto aprobado utilizan un emulador Android y capturas reales. Sin un escenario específico, se captura el inicio en frío de la pantalla principal del candidato aislado mediante `MELD_CONCEPT_SERIAL` o el dispositivo nativo configurado; el valor predeterminado es `emulator-5580`. La pantalla debe corresponder al objetivo. Si falta esa evidencia, la entrega queda pendiente. Las capturas proceden del APK actual.

Para un estado de negocio concreto, configura el script del servidor `AndroidEnvironment.conceptCapture`. Este maneja el APK candidato y escribe `home.png` y `capture.json` con `apkSha256`, `packageId`, `sceneId` e `image: "home.png"`. `forest-concept-capture.py` muestra un estado real con una tarea seleccionada. El identificador de escena debe coincidir con el contrato fijado. Los resultados de ejecución del dispositivo y de captura se registran por separado de la evaluación visual.

El emulador adopta la relación de aspecto del objetivo y restaura sus ajustes de pantalla después. Las imágenes grandes se reducen proporcionalmente a un máximo de 2048 píxeles en el lado mayor. Focus Grove usa 940 × 1672, 320 dpi y navegación por gestos. Los recorridos también comprueban ventanas compactas y orientación horizontal.

## Reutilizar código conservando la aprobación

Un `sourceSeed` de confianza puede aportar fuentes Kotlin fijadas por hash, el hash del diseño y la revisión anterior. Cada ajuste calcula las rutas modificadas, conservadas y eliminadas. El código reutilizado también pasa compilación, pruebas, controles de dispositivo y verificación del concepto.

Las pruebas automatizadas cubren integridad de recursos, caché del contrato, visibilidad de controles, umbrales visuales, alineación del área de pantalla y vínculo entre los hashes del APK y la captura. Las capturas reales registran la app de ejemplo junto con su objetivo aprobado.
