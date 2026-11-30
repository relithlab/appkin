<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="" /></p>

<h1 align="center">Appkin</h1>

<p align="center"><a href="README.md" lang="en">English</a> · <a href="README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="README.ko.md" lang="ko">한국어</a> · <a href="README.ja.md" lang="ja">日本語</a> · <a href="README.es.md" lang="es">Español</a></p>

<p align="center"><strong>From napkin to app.</strong></p>

<p align="center">No coding or prompt-writing experience needed.</p>

<p align="center">Jot down your idea, even on a dinner napkin. Appkin helps you shape it into a design, builds your app, and keeps improving it with you.</p>

<p align="center">
  <a href="#watch-the-demos">Watch the demos</a> ·
  <a href="#quick-start">Get started with Appkin</a> ·
  <a href="https://recast.relithlab.com/">Try the full version</a>
</p>

## Try the full Appkin experience

Explore references in more depth with the full version of Appkin. Compare apps, choose the individual features you want to adapt, and try your own Android app in the browser.

[**Try the full version of Appkin**](https://recast.relithlab.com/). Sign in with Google or GitHub to create your workspace.

## Watch the demos

The full walkthroughs loop below. Click either demo to watch with narration.

### Mina’s Orders

Mina makes cakes to order and wants one place to see what to bake, who’s picking up next, and which deposits have been paid.

[![Full animated walkthrough of Mina choosing features and using her bakery app](docs/demos/minas-orders-preview.webp)](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view)

[Watch Mina’s Orders · 1:25](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view) · [Install Docker](https://docs.docker.com/get-docker/)

### Aster Invest

An upcoming capital call prompts Alex to build an app that brings his holdings, available cash, and upcoming payments into one view.

[![Full animated walkthrough of Alex building an app for his investments and cash flow](docs/demos/aster-invest-preview.webp)](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view)

[Watch Aster Invest · 1:38](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view) · [Install Docker](https://docs.docker.com/get-docker/)

## How Appkin works

1. **Describe your idea.** Start with what you want to get done, in your own words.
2. **Research and draft.** Appkin finds relevant Android apps and uses up to three as references for your design. You can explore other matches under **More references**.
3. **Review the design.** Read through the screens and workflows, make changes, and approve the plan when it fits.
4. **Build, try, and refine.** Download the APK and try it on Android. Describe what you want to change and rebuild the same project.

## Quick start

Install [Docker](https://docs.docker.com/get-docker/) and [Git](https://git-scm.com/downloads), start Docker, then clone and start Appkin.

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

During setup, review and accept the Android SDK licenses. Appkin installs the Android tools and saves them for future builds.

Open [localhost:4174](http://localhost:4174), sign in with OpenAI, and describe your app. Approve the design to build and download your APK. Projects, account sign-in, and build caches persist between restarts.

Docker includes Node.js 24, Python, JDK 17, Android SDK 35, and build tools 35.0.0. The image uses Linux AMD64, including on Apple Silicon through Docker's emulation.

To stop Appkin, run `docker compose down`. Start it again with `docker compose up -d`.

### Run directly on your computer

Run Appkin on a machine with **Node.js 24**, **Python 3.10+**, **JDK 17+**, and **Android SDK 35**. Install Android platform tools and build tools **35.0.0**, accept the SDK licenses, and set `JAVA_HOME` and `MELD_ANDROID_SDK` to your local installations.

Install the Codex CLI and sign in on the machine that will run Appkin.

```bash
npm install -g @openai/codex
codex login
```

Clone the repository, install dependencies, and start the workspace.

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
npm run setup
npm run build
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173), connect your OpenAI account through Codex, and describe your app. Set `MELD_API_PORT` before `npm start` if that port is in use.

Install a downloaded APK on a connected Android device with `adb install -r app.apk`. Projects and build artifacts are saved on the machine running Appkin. Run `npm run doctor -- --url http://127.0.0.1:4173` to check the local environment.

## Documentation

| Topic | Guide |
| --- | --- |
| Installation and everyday use | [Getting started](docs/getting-started.md) |
| Local workspace | [Setup and configuration](frontend/README.md) |
| Model connection | [Codex sign-in and model selection](docs/model-accounts.md) |
| Reference apps and APK builds | [Project workflow and API](docs/project-workflow.md) |

## Technical guides

- [Build the UI that was approved](docs/concept-fidelity.md)
- [Editing an Appkin design](docs/design-doc-interaction.md)
- [Visual-first design with Codex](docs/visual-first-design.md)
- [Android guidance and implementation references](docs/implementation-learning.md)
- [UI design and coding skills](docs/ui-coding-skills.md)

## License

Appkin is built by Relith Lab and released under the [Apache License 2.0](LICENSE). Third-party notices are included with their respective components.
