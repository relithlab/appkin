# Editar un diseño de Appkin

[English](../../design-doc-interaction.md) · [简体中文](../zh-CN/design-doc-interaction.md) · [한국어](../ko/design-doc-interaction.md) · [日本語](../ja/design-doc-interaction.md) · [Español](design-doc-interaction.md)

Empieza en el [espacio de trabajo de Appkin](../../../README.es.md#quick-start) con una descripción o fichas de Google Play confirmadas. El diseño general editable recoge el propósito, las funciones, las pantallas y la apariencia de la app.

- Edita un campo y guarda una nueva versión del esquema.
- Describe un cambio, revisa el esquema propuesto y apruébalo cuando refleje lo que quieres.
- Aprueba el esquema para generar el diseño detallado de Android e iniciar la compilación.
- Descarga el APK, pruébalo y envía comentarios para reconstruir el mismo proyecto. Para cambios más amplios, vuelve al diseño.

El servidor valida las referencias y las versiones aprobadas antes de compilar el APK. Guarda los archivos generados y el historial en `frontend/.meld-cache/`. Los proyectos conservan sus compilaciones y diseños anteriores.

Consulta el [flujo del proyecto y la API](project-workflow.md) para conocer las comprobaciones de versión, solicitudes idempotentes, artefactos y verificación.
