# Habilidades de diseño de UI y programación

[English](../../ui-coding-skills.md) · [简体中文](../zh-CN/ui-coding-skills.md) · [한국어](../ko/ui-coding-skills.md) · [日本語](../ja/ui-coding-skills.md) · [Español](ui-coding-skills.md)

La habilidad Base App UI Design está en `pipeline/skills/base-ui-design/SKILL.md`. Las llamadas de diseño general y detallado la cargan cuando hay capturas de la app original. Conserva la jerarquía observada, navegación y puntos de referencia de cada pantalla, y documenta adaptaciones y procedencia de imágenes.

La implementación Android carga tres perfiles de compatibilidad revisados: edge-to-edge, adaptive y jetpack-compose-performance. Se aplican a planificación, generación, ajustes y revisión. El diseño visual usa Base App UI Design; la programación recibe diseños aprobados e imágenes de referencia.

Las fuentes originales se conservan en `backend/skills/upstream`, fijadas al commit de android/skills `95ea931a1ad8f9b2be132ae0cfb2aad964d71118`, con licencia Apache 2.0. Los perfiles revisados se dirigen a SDK 35 y Compose BOM 2025.05.01.

El registro verifica el hash de cada archivo y los límites de enlaces simbólicos. Cada compilación fija el manifiesto en `coding-skills.json`. Si las habilidades cambian durante la recuperación, se registra la situación y se detiene esa recuperación. Los informes incluyen huella, revisión de fuentes y herramientas. Cargar las reglas no añade llamadas al modelo ni descargas.

Los planes iniciales y de ajuste pasan por validación semántica acotada antes de generar fuentes. El proceso registra comentarios, admite hasta tres rondas de revisión y guarda un punto de control del manifiesto validado antes de generar módulos.

La aceptación nativa configurada proporciona un informe vinculado al APK y hasta cuatro PNG candidatos verificados, junto con imágenes de referencia para revisar la implementación. Los resultados de fuentes, revisión, dispositivo y apariencia conservan sus etapas en el registro de compilación.

Una instantánea independiente y fijada de reglas Android complementa diseño e implementación. La programación también recibe fragmentos de proyectos abiertos revisados, fijados por commit y correspondientes a las funciones aprobadas. Ambos acompañan a los tres perfiles y capturas de referencia. Consulta [referencias de implementación](implementation-learning.md) para fuentes, etapas, caché, adaptación y verificación.
