# Conexión de cuenta y selección de modelo

[English](../../model-accounts.md) · [简体中文](../zh-CN/model-accounts.md) · [한국어](../ko/model-accounts.md) · [日本語](../ja/model-accounts.md) · [Español](model-accounts.md)

Docker incluye Codex CLI. Abre [localhost:4174](http://localhost:4174), pulsa **Sign in with OpenAI** y después **Open OpenAI sign-in**. Inicia sesión en OpenAI y vuelve a Appkin.

Cuando se confirme la conexión, elige el modelo y el nivel de razonamiento. La opción recomendada es **GPT-6.1 Sol · Medium**. Pulsa **Continue to Appkin**. Puedes cambiar la selección desde los ajustes de cuenta de la cabecera.

La selección se aplica a los resúmenes de funciones, el diseño, la generación de código y la revisión de la implementación. Las solicitudes nuevas usan la selección nueva; las tareas ya iniciadas conservan la configuración con la que comenzaron.

Docker guarda la sesión de Codex en el volumen `account` y la selección de modelo en `model-selection.json`, dentro del volumen `projects`. **Disconnect from Appkin** borra la selección del espacio de trabajo y cancela un inicio de sesión en curso. Para cerrar la sesión de Codex, ejecuta:

```bash
docker compose exec appkin codex logout
```

Para ejecutar Appkin directamente en tu equipo, instala Codex CLI y ejecuta `codex login`. Vuelve a Appkin y pulsa **Check connection again**. La dirección predeterminada es [localhost:4173](http://localhost:4173).

La devolución de llamada de OpenAI usa el puerto 1455. Inicia sesión desde un navegador que pueda acceder a esa dirección en el equipo donde se ejecuta Appkin. La conexión de la cuenta se comparte en el espacio de trabajo local.

[Instalación y uso diario](getting-started.md) · [Conexión de cuenta y selección de modelo](model-accounts.md) · [Apps de referencia, diseño y compilación de APK](project-workflow.md)

[Volver al README](../../../README.es.md)
