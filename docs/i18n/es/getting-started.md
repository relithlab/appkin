# Instalación y uso diario

[English](../../getting-started.md) · [简体中文](../zh-CN/getting-started.md) · [한국어](../ko/getting-started.md) · [日本語](../ja/getting-started.md) · [Español](getting-started.md)

[Instalar Docker](https://docs.docker.com/get-docker/)

## 1. Preparar Docker

Instala Docker para tu sistema desde el enlace oficial de arriba. En Windows y macOS, puedes instalar y abrir Docker Desktop. Ejecuta `docker compose version` en una terminal para comprobar que Compose está disponible.


[Instala también Git](https://git-scm.com/downloads) para clonar el repositorio y actualizar el código.

## 2. Clonar e iniciar

Ejecuta los siguientes comandos desde la raíz del repositorio. Durante setup, acepta las licencias del SDK de Android para instalar las herramientas.

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

## 3. Conectar tu cuenta y crear tu primera app

Abre [localhost:4174](http://localhost:4174). Pulsa **Sign in with OpenAI** y después **Open OpenAI sign-in**. Inicia sesión en la página de OpenAI, vuelve a Appkin, elige el modelo y el nivel de razonamiento, y pulsa **Continue to Appkin**.

Describe tu app y elige **Research and generate design**. Appkin usa automáticamente hasta tres apps de referencia. También puedes elegir **Generate design from description** para empezar directamente con tu descripción.

Revisa las pantallas y los flujos, guarda los cambios y pulsa **Approve design and build app**. Cuando termine, descarga el APK e instálalo en Android. El botón mostrará **Download Android app** o **Download preview APK**, según las comprobaciones realizadas. El estado preview indica que queda pendiente la verificación en un dispositivo.

## 4. Retomar un proyecto

Al volver al espacio de trabajo puedes continuar tus proyectos guardados. Modifica y aprueba el diseño dentro del mismo proyecto para crear la siguiente versión.

Usa estos comandos para consultar el estado y los registros recientes de inicio, detener Appkin y volver a iniciarlo.

```bash
docker compose ps
docker compose logs --tail=100 appkin
docker compose down
docker compose up -d
```

Los proyectos, la sesión, la caché y las claves de firma se guardan en volúmenes con nombre. `docker compose down` conserva esos datos. `docker compose down -v` elimina los datos de los volúmenes. Para hacer una copia de seguridad y restaurarla, conserva juntos los seis volúmenes definidos en compose.yaml.

## 5. Puertos y actualizaciones

El espacio de trabajo de Docker usa el puerto 4174 y la devolución de llamada de OpenAI usa el 1455. Si otro programa ocupa esos puertos, ciérralo y ejecuta `docker compose up -d`. Completa el inicio de sesión desde un navegador en el equipo que ejecuta Docker.

Espera a que terminen las tareas activas antes de actualizar el código y reconstruir la imagen.

```bash
git pull --ff-only
docker compose build
docker compose up -d
```

## 6. Ejecutar directamente en tu equipo

Para ejecutarlo directamente, instala Node.js 24, Python 3.10+, JDK 17+, Android SDK 35, platform-tools y build-tools 35.0.0. Acepta las licencias del SDK y configura `JAVA_HOME` y `MELD_ANDROID_SDK` con las rutas reales de instalación. Clona el repositorio, entra en su carpeta y ejecuta estos comandos.

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

Abre [localhost:4173](http://localhost:4173). Puedes configurar `MELD_API_PORT` antes de iniciar para elegir otro puerto. Comprueba el entorno con `npm run doctor -- --url http://127.0.0.1:4173`. Los proyectos y las compilaciones se guardan en `frontend/.meld-cache`.

Si tienes ADB instalado, guarda el archivo descargado como app.apk y ejecuta `adb install -r app.apk` para instalarlo en un dispositivo Android conectado.

[Instalación y uso diario](getting-started.md) · [Conexión de cuenta y selección de modelo](model-accounts.md) · [Apps de referencia, diseño y compilación de APK](project-workflow.md)

[Volver al README](../../../README.es.md)
