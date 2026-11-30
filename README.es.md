<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="Appkin" /></p>

<h1 align="center">Appkin</h1>

<p align="center"><a href="README.md" lang="en">English</a> · <a href="README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="README.ko.md" lang="ko">한국어</a> · <a href="README.ja.md" lang="ja">日本語</a> · <a href="README.es.md" lang="es">Español</a></p>

<p align="center"><strong>De la servilleta a tu app.</strong></p>

<p align="center">Sin experiencia previa en programación ni en redacción de prompts.</p>

<p align="center">Anota tu idea, incluso en una servilleta durante la cena. Appkin te ayuda a darle forma, crea tu app y sigue mejorándola contigo.</p>

<p align="center"><a href="#demos">Ver las demos</a> · <a href="#quick-start">Empezar</a> · <a href="https://docs.docker.com/get-docker/">Instalar Docker</a> · <a href="https://recast.relithlab.com/">Probar la versión completa</a></p>

<a id="demos"></a>

## Ver las demos

Los recorridos completos se reproducen en bucle. Haz clic en una demo para verla con narración en inglés.

### Mina’s Orders

Mina prepara tartas por encargo y quiere ver en un mismo lugar qué tiene que hornear, quién recoge el siguiente pedido y qué anticipos se han pagado.

[![Mina’s Orders](docs/demos/minas-orders-preview.webp)](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view)

[Ver Mina’s Orders · 1:25](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view) · [Instalar Docker](https://docs.docker.com/get-docker/)

### Aster Invest

Una próxima aportación a un fondo lleva a Alex a crear una app que reúne sus inversiones, el efectivo disponible y los próximos pagos.

[![Aster Invest](docs/demos/aster-invest-preview.webp)](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view)

[Ver Aster Invest · 1:38](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view) · [Instalar Docker](https://docs.docker.com/get-docker/)

## Cómo funciona Appkin

1. **Describe tu idea.** Cuenta con tus propias palabras qué quieres conseguir.
2. **Investiga y prepara el diseño.** Appkin encuentra apps Android relacionadas y usa hasta tres como referencia. Puedes explorar otros resultados en **More references**.
3. **Revisa el diseño.** Lee las pantallas y los flujos, edita el diseño o describe los cambios que quieres y apruébalo.
4. **Compila, prueba y mejora.** Descarga el APK y pruébalo en Android. Vuelve al mismo proyecto para pedir cambios y generar la siguiente versión.

<a id="quick-start"></a>

## Inicio rápido

[Instala y abre Docker](https://docs.docker.com/get-docker/) e [instala Git](https://git-scm.com/downloads). Después ejecuta estos comandos en una terminal.

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

Durante setup, lee y acepta las licencias del SDK de Android. Appkin instala las herramientas y las guarda para futuras compilaciones.

Abre [localhost:4174](http://localhost:4174), conecta tu cuenta de OpenAI y describe tu app. Aprueba el diseño para compilar y descargar el APK.

Docker incluye Node.js 24, Python, JDK 17, Android SDK 35 y build-tools 35.0.0. La imagen usa Linux AMD64 y se ejecuta mediante la emulación de Docker en Apple Silicon.

Los proyectos, la conexión de la cuenta, la caché de compilación y la clave de firma de Android se guardan en volúmenes de Docker. Detén Appkin con `docker compose down` y vuelve a iniciarlo con `docker compose up -d`.

### Ejecutar directamente en tu equipo

Para ejecutarlo directamente, instala Node.js 24, Python 3.10+, JDK 17+, Android SDK 35, platform-tools y build-tools 35.0.0. Acepta las licencias del SDK y configura `JAVA_HOME` y `MELD_ANDROID_SDK` con las rutas reales de instalación. Clona el repositorio, entra en su carpeta y ejecuta estos comandos.

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

La ejecución directa se abre en [localhost:4173](http://localhost:4173).

## Documentación

- [Instalación y uso diario](docs/i18n/es/getting-started.md)
- [Conexión de cuenta y selección de modelo](docs/i18n/es/model-accounts.md)
- [Apps de referencia, diseño y compilación de APK](docs/i18n/es/project-workflow.md)

## Guías técnicas

- [Construir la interfaz del diseño aprobado](docs/i18n/es/concept-fidelity.md)
- [Editar un diseño de Appkin](docs/i18n/es/design-doc-interaction.md)
- [Diseño visual con Codex](docs/i18n/es/visual-first-design.md)
- [Guías de Android y referencias de implementación](docs/i18n/es/implementation-learning.md)
- [Habilidades de diseño de UI y programación](docs/i18n/es/ui-coding-skills.md)

## Licencia

Appkin está desarrollado por Relith Lab y se distribuye con la [licencia Apache 2.0](LICENSE). Los avisos de terceros acompañan a sus componentes.

## Descubre la experiencia completa de Appkin

En la versión completa puedes explorar y comparar apps de referencia, elegir funciones individuales y probar tu app Android en el navegador.

[Prueba la versión completa de Appkin](https://recast.relithlab.com/). Inicia sesión con Google o GitHub para crear tu espacio de trabajo.
