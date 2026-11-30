# Guías de Android y referencias de implementación

[English](../../implementation-learning.md) · [简体中文](../zh-CN/implementation-learning.md) · [한국어](../ko/implementation-learning.md) · [日本語](../ja/implementation-learning.md) · [Español](implementation-learning.md)

Appkin utiliza las apps de referencia como base visual y de producto. Añade dos fuentes a las etapas de diseño y programación: una instantánea breve y revisada de reglas de UI de Android y pequeños fragmentos de implementaciones abiertas, fijados a un commit y relacionados con cada función.

## Guías de UI de Android

`pipeline/config/android-ui-guidelines.json` registra enlaces oficiales, fecha de revisión y comprobaciones de jerarquía, distribución, ventanas adaptables, áreas táctiles, escalado de texto, semántica, contraste, márgenes del sistema, navegación atrás y temas. Estas reglas acompañan al diseño general, diseño detallado/workbench, planificación, generación, ajustes y revisión de implementación. Complementan el mapeo de base aprobado y los requisitos. La implementación utiliza SDK 35/Compose y sus pruebas de dispositivo configuradas.

Las reglas se cargan localmente, sin otra llamada al modelo ni solicitud de red. Cada compilación fija su huella en `android-ui-guidelines.json`. Si se cambian las reglas durante una recuperación, se inicia una nueva compilación.

Fuentes oficiales: [diseño móvil de Android](https://developer.android.com/design/ui/mobile), [distribución básica](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-basics), [accesibilidad](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility), [áreas táctiles y semántica de Compose](https://developer.android.com/develop/ui/compose/accessibility/api-defaults), [ventanas adaptables](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes), [barras del sistema](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars), [navegación atrás](https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back).

## Referencias de código

Después de aprobar el diseño, la compilación selecciona capacidades a partir de las funciones del esquema aprobado. En proyectos antiguos usa el diseño detallado actual. La selección parte del diseño confirmado y no añade otro cuestionario.

| Capacidad aprobada | Implementación fijada | Qué estudia el agente |
| --- | --- | --- |
| Temporizador | AOSP DeskClock `Timer.kt`, `TimerDAO.kt` | Tiempo restante basado en reloj, estados explícitos y campos persistentes. |
| CRUD persistente | Android Architecture Samples `TaskDao.kt` | Upserts de Room, consultas y filas locales observables. |
| Vista previa de compra | Compose Samples / Jetsnack `CartViewModel.kt` | Actualizaciones de colecciones inmutables adaptadas a un estado de vista previa independiente. |
| Tema de la app | Compose Samples / Jetnews `Theme.kt` | Un tema Material raíz con roles de color, forma y tipografía. |

El catálogo revisado selecciona hasta cinco archivos de tres repositorios. `backend/reference-sources/catalog.json` fija commits, SHA-256, anclas de fragmentos y notas de adaptación. El recolector obtiene los archivos desde endpoints HTTPS permitidos y guarda contenido verificado en caché.

Cada compilación guarda entradas, fragmentos con números de línea, enlaces, hashes, licencias y cobertura en `source-references.json`. La planificación, generación Kotlin, ajustes y revisión reciben el mismo conjunto. La recuperación verifica el conjunto original; una compilación nueva puede actualizar la disponibilidad. El código fuente se trata como datos de referencia.

Las notas traducen los ejemplos a comportamientos concretos: relojes inyectables y política de reinicio para temporizadores; céntimos enteros y escrituras atómicas para registros; estados de vista previa separados y confirmación idempotente para compras de prueba. El APK incluye `assets/meld-reference-notices.txt` con atribuciones y la licencia Apache 2.0.

Para añadir una fuente, actualiza el catálogo revisado con commit fijo, resumen verificado del archivo y anclas inequívocas, y añade una prueba de selección de capacidades. La preparación de fuentes añade trabajo acotado de archivos y red después de aprobar el esquema.

## Evidencia y verificación

Las pruebas automatizadas cubren identificadores oficiales, reglas fijadas, capacidades aprobadas, líneas exactas, reutilización de caché e integridad. Las verificaciones de compilación inspeccionan el contexto de generación y revisión; las pruebas de dispositivo y visuales configuradas verifican el APK resultante.
