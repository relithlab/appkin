<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="Appkin" /></p>

<h1 align="center">Appkin</h1>

<p align="center"><a href="README.md" lang="en">English</a> · <a href="README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="README.ko.md" lang="ko">한국어</a> · <a href="README.ja.md" lang="ja">日本語</a> · <a href="README.es.md" lang="es">Español</a></p>

<p align="center"><strong>把餐巾纸上的点子，变成 App。</strong></p>

<p align="center">无需编程或提示词编写经验。</p>

<p align="center">随手记下你的想法，哪怕是在晚餐时的餐巾纸上。Appkin 帮你把想法整理成设计、做成 App，再和你一起不断改进。</p>

<p align="center"><a href="#demos">观看演示</a> · <a href="#quick-start">开始使用</a> · <a href="https://docs.docker.com/get-docker/">安装 Docker</a> · <a href="https://recast.relithlab.com/">体验完整版</a></p>

<a id="demos"></a>

## 观看演示

下方是完整循环播放的演示。点击视频可观看带英文旁白的版本。

### Mina’s Orders

Mina 按订单制作蛋糕。她希望在一个地方看到要做什么、谁即将来取货，以及哪些订金已经支付。

[![Mina’s Orders](docs/demos/minas-orders-preview.webp)](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view)

[观看 Mina’s Orders · 1:25](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view) · [安装 Docker](https://docs.docker.com/get-docker/)

### Aster Invest

一次即将到来的基金出资通知，让 Alex 想做一个 App，在同一个页面查看持仓、可用现金和接下来的付款。

[![Aster Invest](docs/demos/aster-invest-preview.webp)](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view)

[观看 Aster Invest · 1:38](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view) · [安装 Docker](https://docs.docker.com/get-docker/)

## Appkin 怎么帮你做 App

1. **说出想法。** 用自己的话描述想解决的问题。
2. **研究并起草设计。** Appkin 寻找相关 Android App，自动采用最多三个参考产品生成设计。其余匹配结果可在 **More references** 中展开查看。
3. **检查设计。** 阅读页面和使用流程，直接编辑或描述想调整的地方，再确认设计。
4. **构建、试用和改进。** 下载 APK，在 Android 上安装试用。回到同一个项目继续提出修改并重新构建。

<a id="quick-start"></a>

## 快速开始

先[安装并启动 Docker](https://docs.docker.com/get-docker/)，再[安装 Git](https://git-scm.com/downloads)，然后在终端执行以下命令。

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

运行 setup 时，阅读并接受 Android SDK 许可。Appkin 会安装 Android 工具，并保存下来供后续构建使用。

打开 [localhost:4174](http://localhost:4174)，连接 OpenAI 账户，然后描述你的 App。确认设计后即可构建和下载 APK。

Docker 中已包含 Node.js 24、Python、JDK 17、Android SDK 35 和构建工具 35.0.0。镜像使用 Linux AMD64；Apple Silicon 通过 Docker 仿真运行。

项目、账户连接、构建缓存和 Android 签名密钥会保存在 Docker 卷中。使用 `docker compose down` 停止，再用 `docker compose up -d` 启动。

### 直接在本机运行

本机运行需要 Node.js 24、Python 3.10+、JDK 17+、Android SDK 35、platform-tools 和 build-tools 35.0.0。接受 SDK 许可，并把 `JAVA_HOME` 和 `MELD_ANDROID_SDK` 设置为实际安装位置。克隆仓库并进入目录后执行下列命令。

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

本机运行的入口是 [localhost:4173](http://localhost:4173)。

## 使用文档

- [安装与日常使用](docs/i18n/zh-CN/getting-started.md)
- [账户连接与模型选择](docs/i18n/zh-CN/model-accounts.md)
- [参考产品、设计与 APK 构建](docs/i18n/zh-CN/project-workflow.md)

## 技术指南

- [构建与确认设计一致的界面](docs/i18n/zh-CN/concept-fidelity.md)
- [编辑 Appkin 设计](docs/i18n/zh-CN/design-doc-interaction.md)
- [使用 Codex 进行视觉优先设计](docs/i18n/zh-CN/visual-first-design.md)
- [Android 界面指南与实现参考](docs/i18n/zh-CN/implementation-learning.md)
- [界面设计与编码技能](docs/i18n/zh-CN/ui-coding-skills.md)

## 许可证

Appkin 由 Relith Lab 开发，以 [Apache License 2.0](LICENSE) 发布。第三方声明随对应组件提供。

## 体验完整的 Appkin

在完整版中深入探索参考产品、比较 App、逐项选择要采用的功能，并在浏览器中试用生成的 Android App。

[体验完整版 Appkin](https://recast.relithlab.com/)，使用 Google 或 GitHub 登录，创建自己的工作区。
