# Android 界面指南与实现参考

[English](../../implementation-learning.md) · [简体中文](implementation-learning.md) · [한국어](../ko/implementation-learning.md) · [日本語](../ja/implementation-learning.md) · [Español](../es/implementation-learning.md)

Appkin 使用参考 App 作为视觉与产品基础，并为设计和编码提供两类输入：经过审阅的精简 Android 界面规则快照，以及固定版本开源实现中与功能匹配的小段源码。

## Android 界面指南

`pipeline/config/android-ui-guidelines.json` 保存官方 Android 文档链接、审阅日期及具体检查项，涵盖层级、布局、自适应窗口、触控目标、文字缩放、语义、对比度、系统边距、返回导航与主题。指南用于高层与详细设计/workbench 调用、源码规划/生成/调整及实现审查，补充确认后的基础映射和用户需求。工具链使用 SDK 35/Compose，并执行已配置的设备检查。

规则从本地加载，无需额外模型调用或网络请求。每次构建在 `android-ui-guidelines.json` 中固定规则指纹；恢复期间变更规则需要开始新的构建。

官方参考：[Android 移动设计](https://developer.android.com/design/ui/mobile)、[布局基础](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-basics)、[无障碍](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility)、[Compose 触控目标与语义](https://developer.android.com/develop/ui/compose/accessibility/api-defaults)、[自适应窗口尺寸](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)、[系统栏](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars)、[返回行为](https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back)。

## 编码时的源码参考

确认设计后，构建器从确认概要的功能中选择能力；旧项目使用当前详细设计的功能。输入以确认的设计为准，无需新增问卷。

| 确认的能力 | 固定实现参考 | Agent 学习的内容 |
| --- | --- | --- |
| 计时器 | AOSP DeskClock `Timer.kt`、`TimerDAO.kt` | 基于时钟计算剩余时间、显式状态、持久化字段。 |
| 持久化增删改查 | Android Architecture Samples `TaskDao.kt` | Room upsert、查询、可观察的本地记录。 |
| 购买预览 | Compose Samples / Jetsnack `CartViewModel.kt` | 不可变集合更新，并适配为独立预览状态。 |
| App 主题 | Compose Samples / Jetnews `Theme.kt` | 通过单一根 Material 主题应用颜色、形状与字体角色。 |

经审阅的目录最多从三个仓库选取五个文件。`backend/reference-sources/catalog.json` 固定提交 ID、SHA-256、代码片段锚点与适配说明。收集器通过允许的 HTTPS 端点下载并缓存已核验内容。

每次构建将源码输入、带行号片段、仓库链接、哈希、许可声明与覆盖状态写入 `source-references.json`。规划、Kotlin 生成、调整和审查使用相同资料包。恢复时核验原资料包；新构建可刷新源码可用状态。源码始终作为参考数据处理。

实现说明把示例转换为 App 的具体行为，例如计时器的可注入时钟与重启策略、账本的整数分与原子写入，以及购买沙盒中独立预览状态和幂等确认。APK 的 `assets/meld-reference-notices.txt` 包含源码署名和 Apache 2.0 许可。

添加参考时，更新已审阅目录，指定固定提交、核验的文件摘要与明确的片段锚点，并添加能力选择测试。源码准备在概要确认后进行，只增加有界的文件与网络工作。

## 证据与验证

自动检查覆盖官方来源 ID、规则固定、确认能力选择、准确源码行、缓存复用与输入完整性。构建门禁测试检查生成和审查上下文；已配置的设备与视觉检查验证实际 APK。
