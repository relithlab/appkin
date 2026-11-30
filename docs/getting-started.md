# Installation and everyday use

[English](getting-started.md) · [简体中文](i18n/zh-CN/getting-started.md) · [한국어](i18n/ko/getting-started.md) · [日本語](i18n/ja/getting-started.md) · [Español](i18n/es/getting-started.md)

[Install Docker](https://docs.docker.com/get-docker/)

## 1. Prepare Docker

Install Docker for your operating system. On Windows and macOS, install and open Docker Desktop. Run `docker compose version` in your terminal to check that Compose is available.

Install [Git](https://git-scm.com/downloads) to clone the repository and update the code.

## 2. Clone and start

Run these commands from the repository root. During setup, review and accept the Android SDK licenses to install the build tools.

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

## 3. Connect your account and build your first app

Open [localhost:4174](http://localhost:4174). Choose **Sign in with OpenAI**, then **Open OpenAI sign-in**. Complete sign-in on OpenAI’s page, return to Appkin, choose your model and reasoning level, and select **Continue to Appkin**.

Describe your idea and choose **Research and generate design**. Appkin automatically uses up to three reference apps. You can also choose **Generate design from description** to start directly with your description.

Review the screens and workflows, save your edits, and choose **Approve design and build app**. Download the APK and install it on Android. Depending on the completed checks, the download button says **Download Android app** or **Download preview APK**. Preview status means device verification is pending.

## 4. Continue a saved project

Reopen the workspace to continue your saved projects. Change and approve the design in the same project to create the next version.

Use these commands to check status, read recent startup logs, stop, and restart.

```bash
docker compose ps
docker compose logs --tail=100 appkin
docker compose down
docker compose up -d
```

Projects, sign-in, caches, and signing keys are stored in named volumes. `docker compose down` preserves their data. `docker compose down -v` deletes volume data. Back up and restore all six volumes defined in compose.yaml together.

## 5. Ports and updates

Docker uses port 4174 for the workspace and 1455 for the OpenAI sign-in callback. If another program occupies these ports, close it before running `docker compose up -d`. Complete sign-in in a browser on the computer running Docker.

Wait for active jobs to finish before updating code and rebuilding the image.

```bash
git pull --ff-only
docker compose build
docker compose up -d
```

## 6. Run directly on your computer

Install Node.js 24, Python 3.10+, JDK 17+, Android SDK 35, platform-tools, and build-tools 35.0.0. Accept the SDK licenses and set `JAVA_HOME` and `MELD_ANDROID_SDK` to their actual installation paths. Clone the repository and enter its folder, then run the following commands.

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

Open [localhost:4173](http://localhost:4173). Set `MELD_API_PORT` before starting to choose a different port. Run `npm run doctor -- --url http://127.0.0.1:4173` to check the environment. Projects and builds are stored in `frontend/.meld-cache`.

With ADB installed, save the downloaded file as app.apk and run `adb install -r app.apk` to install it on a connected Android device.

[Account connection and model choice](model-accounts.md) · [Project workflow and API](project-workflow.md)

[Back to README](../README.md)
