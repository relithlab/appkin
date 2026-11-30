# 编辑 Appkin 设计

[English](../../design-doc-interaction.md) · [简体中文](design-doc-interaction.md) · [한국어](../ko/design-doc-interaction.md) · [日本語](../ja/design-doc-interaction.md) · [Español](../es/design-doc-interaction.md)

从 [Appkin 工作区](../../../README.zh-CN.md#quick-start) 开始，输入需求或提供确认的 Google Play 产品信息。可编辑的高层设计记录 App 的目的、功能、页面与外观。

- 直接编辑字段，保存新的概要版本。
- 描述想改的地方，预览调整后的概要，符合想法后再确认。
- 确认概要，生成详细 Android 设计并开始构建。
- 下载 APK，试用后反馈，重新构建同一个项目；较大的调整可以回到设计阶段。

编译 APK 前，服务端验证设计引用与已确认的版本。生成文件和版本记录保存在 `frontend/.meld-cache/`，已有项目保留先前的构建与设计版本。

有关版本检查、幂等请求、构建产物和验证，请参阅[项目流程与 API](project-workflow.md)。
