# 安装与日常使用

[English](../../getting-started.md) · [简体中文](getting-started.md) · [한국어](../ko/getting-started.md) · [日本語](../ja/getting-started.md) · [Español](../es/getting-started.md)

[安装 Docker](https://docs.docker.com/get-docker/)

## 1. 准备 Docker

通过上面的官方链接安装适合你系统的 Docker。Windows 和 macOS 用户可以安装 Docker Desktop，安装后将它启动。在终端运行 `docker compose version`，确认 Compose 可以使用。


同时[安装 Git](https://git-scm.com/downloads)，用于克隆仓库和更新代码。

## 2. 克隆并启动

以下命令都从仓库根目录运行。setup 会显示 Android SDK 许可，按提示确认后继续安装。

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

## 3. 连接账户并做出第一个 App

打开 [localhost:4174](http://localhost:4174)。选择 **Sign in with OpenAI**，再选择 **Open OpenAI sign-in**，在 OpenAI 页面完成登录。返回 Appkin，选择模型和推理等级，然后点击 **Continue to Appkin**。

输入想解决的问题，点击 **Research and generate design**。Appkin 会自动使用最多三个参考产品。你也可以选择 **Generate design from description**，直接从描述开始。

检查页面和流程，保存修改，再点击 **Approve design and build app**。构建结束后下载 APK，并安装到 Android 设备上。下载按钮可能显示 **Download Android app** 或 **Download preview APK**，取决于该构建已完成的验证。preview 状态表示设备验证仍待完成。

## 4. 继续使用项目

重新打开工作区，可以继续已有项目。修改设计并确认后，会为同一个项目生成新版本。

通过下列命令查看运行状态、查看近期启动日志、停止和重新启动。

```bash
docker compose ps
docker compose logs --tail=100 appkin
docker compose down
docker compose up -d
```

项目、登录状态、构建缓存和签名密钥保存在命名卷中。`docker compose down` 会保留这些数据；`docker compose down -v` 会删除卷中的数据。备份和恢复时，请一起保留 compose.yaml 中定义的六个卷。

## 5. 使用端口与更新代码

Docker 的工作区使用 4174 端口，OpenAI 登录回调用 1455 端口。这两个端口应在运行 Appkin 的机器上可用。若已有程序占用它们，先结束对应程序，再运行 `docker compose up -d`。在运行 Docker 的同一台机器上，通过浏览器完成登录。

等待正在运行的任务结束，再更新代码和重建镜像。

```bash
git pull --ff-only
docker compose build
docker compose up -d
```

## 6. 直接在本机运行

本机运行需要 Node.js 24、Python 3.10+、JDK 17+、Android SDK 35、platform-tools 和 build-tools 35.0.0。接受 SDK 许可，并把 `JAVA_HOME` 和 `MELD_ANDROID_SDK` 设置为实际安装位置。克隆仓库并进入目录后执行下列命令。

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

本机入口是 [localhost:4173](http://localhost:4173)。可以在启动前设置 `MELD_API_PORT` 来选择其他端口。用 `npm run doctor -- --url http://127.0.0.1:4173` 检查本机环境。项目与构建保存在 `frontend/.meld-cache` 中。

如果已安装 ADB，可以把下载的文件命名为 app.apk，并运行 `adb install -r app.apk` 安装到已连接的 Android 设备。

[安装与日常使用](getting-started.md) · [账户连接与模型选择](model-accounts.md) · [参考产品、设计与 APK 构建](project-workflow.md)

[返回 README](../../../README.zh-CN.md)
