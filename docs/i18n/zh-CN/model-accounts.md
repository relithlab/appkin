# 账户连接与模型选择

[English](../../model-accounts.md) · [简体中文](model-accounts.md) · [한국어](../ko/model-accounts.md) · [日本語](../ja/model-accounts.md) · [Español](../es/model-accounts.md)

Docker 已包含 Codex CLI。打开 [localhost:4174](http://localhost:4174)，点击 **Sign in with OpenAI**，再点击 **Open OpenAI sign-in**，在 OpenAI 页面完成登录后返回 Appkin。

Appkin 识别到账户连接后，可以选择模型和推理等级。默认推荐 **GPT-6.1 Sol · Medium**。点击 **Continue to Appkin** 进入工作区。之后可以从页面顶部的账户设置重新选择。

选择会用于参考产品的功能摘要、设计、代码生成和实现检查。新请求使用新设置；已开始的任务继续使用启动时记录的设置。

Docker 将 Codex 登录保存在 `account` 卷中，将模型选择保存在 `projects` 卷中的 `model-selection.json`。**Disconnect from Appkin** 会清除工作区的模型选择，并取消进行中的登录。若要退出 Codex 账户，可运行：

```bash
docker compose exec appkin codex logout
```

本机运行时，先安装 Codex CLI，再运行 `codex login`。回到 Appkin，点击 **Check connection again**。本机默认使用 [localhost:4173](http://localhost:4173)。

OpenAI 回调端口为 1455。请在可以访问运行 Appkin 的机器上的回调地址的浏览器中登录。同一台机器上的本地工作区共享这份账户连接。

[安装与日常使用](getting-started.md) · [账户连接与模型选择](model-accounts.md) · [参考产品、设计与 APK 构建](project-workflow.md)

[返回 README](../../../README.zh-CN.md)
