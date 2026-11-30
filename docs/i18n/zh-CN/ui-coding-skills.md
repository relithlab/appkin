# 界面设计与编码技能

[English](../../ui-coding-skills.md) · [简体中文](ui-coding-skills.md) · [한국어](../ko/ui-coding-skills.md) · [日本語](../ja/ui-coding-skills.md) · [Español](../es/ui-coding-skills.md)

Base App UI Design 技能位于 `pipeline/skills/base-ui-design/SKILL.md`。存在原参考 App 截图时，高层与详细界面设计调用才加载其指令，保留已观察到的层级、导航与页面锚点，并记录适配。参考记录注明截图来源。

Android 实现调用加载三个经审阅的兼容配置：edge-to-edge、adaptive 和 jetpack-compose-performance，应用于规划、源码生成、调整和实现审查。界面设计使用 Base App UI Design 技能，编码使用确认的设计与参考图。

上游文件保存在 `backend/skills/upstream`，固定到 android/skills 提交 `95ea931a1ad8f9b2be132ae0cfb2aad964d71118`，许可为 Apache 2.0。审阅后的配置面向 SDK 35 与 Compose BOM 2025.05.01。

注册表验证每个文件的哈希和符号链接边界。各构建在 `coding-skills.json` 中固定清单；恢复时技能变化会单独报告并停止该次恢复。构建报告记录指纹、源码版本与工具链。加载规则无需额外模型调用或网络下载。

源码生成前，初始与后续实现计划会进行有界语义验证。工作器记录反馈，最多进行三轮审阅，并在生成模块前保存已验证清单的检查点。

配置的原生验收提供绑定 APK 的报告和最多四张已核验的候选 PNG，与参考图一起用于实现审查。源码、审查、设备与视觉结果分别保存在构建记录中。

独立固定的 Android 移动界面规则快照补充设计与实现。编码还使用已审阅、固定提交的开源项目中与确认功能匹配的源码片段。这两类输入与三个编码配置、参考截图一起传入流程。来源、阶段、缓存、适配与验证详见[实现参考](implementation-learning.md)。
