# Diseño visual con Codex

[English](../../visual-first-design.md) · [简体中文](../zh-CN/visual-first-design.md) · [한국어](../ko/visual-first-design.md) · [日本語](../ja/visual-first-design.md) · [Español](visual-first-design.md)

La página inicial convierte la descripción en recomendaciones de apps de referencia. En la segunda etapa, **Review and customize**, el diseño editable en texto ocupa la columna principal. El panel derecho **PREVIEW YOUR DESIGN** muestra una imagen estática, el estado de generación y el tiempo transcurrido. En pantallas estrechas aparece debajo del texto.

La vista previa se genera automáticamente al mostrar por primera vez el diseño general guardado. Guardar cambios de texto o aplicar una propuesta también genera otra imagen. Durante la generación sigue visible la imagen anterior y se puede seguir editando el texto. Las solicitudes se procesan en serie: si el texto cambia, la siguiente imagen usa la última versión guardada. La generación de imágenes no reescribe el diseño textual. Cada imagen queda vinculada a su versión exacta del esquema para la implementación posterior. La revisión no muestra la tarjeta UI FOUNDATION; la evidencia de las referencias sigue orientando el diseño internamente.

El PNG aprobado y su hash acompañan al diseño general, el diseño detallado, la implementación Android y la revisión de código. Los conceptos generados se identifican por separado de las capturas de las apps originales. El PNG es el objetivo de ilustración, composición y estilo de la app. Las adaptaciones necesarias para Android se documentan y una [verificación independiente de fidelidad](concept-fidelity.md) compara capturas del APK antes de entregarlo. La pantalla de entrega muestra el APK y sus capturas de dispositivo.

## Conexión

Usa **Sign in with OpenAI** en Appkin para conectar tu sesión existente de Codex CLI. El proceso de imágenes habilita `image_generation` nativo mediante esa cuenta y utiliza GPT-6.1 Sol con razonamiento low para coordinarlo. Codex gestiona el modelo nativo de imágenes; Appkin usa el modelo de trabajo seleccionado para programar.

## Almacenamiento y recuperación

Las imágenes y sus registros se guardan en `frontend/.meld-cache/visual-designs/<request-id>/`. Cada proyecto tiene su historial de vistas previas. El servidor aporta el esquema confirmado y la evidencia de UI guardada; la primera captura disponible orienta la imagen inicial. Cada edición usa el PNG anterior seleccionado como objetivo y guarda un PNG nuevo. Las versiones son inmutables y la aprobación registra el hash exacto. Los resultados nativos deben ser PNG nuevos creados en el directorio de imágenes generadas del hilo CLI actual. Las llamadas normales al modelo conservan sus políticas independientes sin herramientas.

La API HTTP ofrece creación asíncrona (`POST /api/visual-designs`), estado (`GET /api/visual-designs/<id>`), imagen (`GET .../image`) y aprobación (`POST .../approve`). La creación es idempotente por clave de solicitud. Se ejecuta un trabajo de imagen por servicio, con un límite de cinco minutos y veinte versiones por historial. Los trabajos interrumpidos pueden reintentarse y las imágenes anteriores siguen disponibles. Se utiliza la conexión local compartida de Codex del espacio de trabajo.

## Verificación

En un caso real de temporizador de estudio se generó una primera versión verde, se editó a azul marino y se aprobó y verificó el hash del PNG. Las pruebas del servicio cubren historial, idempotencia, recuperación e integridad. Las pruebas del navegador cubren vistas previas, edición de texto, versiones y el paso desde la investigación de requisitos. Las comparaciones del APK se ejecutan en la [verificación de fidelidad](concept-fidelity.md).
