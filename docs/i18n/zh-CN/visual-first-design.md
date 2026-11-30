# 使用 Codex 进行视觉优先设计

[English](../../visual-first-design.md) · [简体中文](visual-first-design.md) · [한국어](../ko/visual-first-design.md) · [日本語](../ja/visual-first-design.md) · [Español](../es/visual-first-design.md)

首页将需求描述转化为推荐参考 App。在第二阶段 **Review and customize**，可编辑的文字设计位于主栏，右侧 **PREVIEW YOUR DESIGN** 区域显示静态预览、生成状态和已用时间。窄屏时预览移到文字下方。

首次显示已保存的高层设计时自动生成预览。保存文字修改或应用变更方案时也会生成新图。生成期间保留前一张图，并允许继续编辑文字。预览请求按顺序执行；文字在生成期间变化时，随后渲染最新保存的版本。图片不会改写文字设计。每张图绑定准确的概要版本，后续编码只使用匹配的图片。审阅页不再显示 UI FOUNDATION 卡片，内部仍使用参考 App 证据指导设计。

确认的 PNG 及其哈希会传入高层设计、详细设计、Android 编码与代码审查。生成概念图与原参考 App 截图分别标识。确认图定义实际 App 应保留的插画、构图与风格；必要的 Android 适配会记录说明，并由独立的[概念图一致性检查](concept-fidelity.md)在交付前比较实际 APK 截图。交付页展示构建 APK 与设备截图。

## 账户连接

在 Appkin 中使用 **Sign in with OpenAI** 连接现有 Codex CLI 登录。图片工作器通过该账户启用原生 `image_generation`，以 GPT-6.1 Sol 和 low 推理强度编排图片生成。Codex 管理原生图像模型；Appkin 使用选定的工作模型编写代码。

## 存储与恢复

图片和生成记录位于 `frontend/.meld-cache/visual-designs/<request-id>/`。各项目独立保存预览历史。服务端提供确认的概要与保存的参考 App 界面证据，首次可用的参考截图指导初始预览。每次编辑将选定的上一版 PNG 作为修改目标，并保存新 PNG。版本创建后保持不变，确认时记录准确的图片哈希。原生结果须为当前 CLI 会话生成图片目录中新建的 PNG；普通模型调用保留各自的无工具策略。

HTTP API 支持异步创建（`POST /api/visual-designs`）、状态（`GET /api/visual-designs/<id>`）、图片（`GET .../image`）与确认（`POST .../approve`）。创建请求按请求键幂等。每个服务一次运行一个图片任务，限时五分钟，每段历史最多二十版。中断的任务可重试，较早图片仍可使用。该流程使用工作区共享的本地 Codex 连接。

## 验证

实际专注计时器案例先生成绿色版本，再改成海军蓝，随后确认并验证 PNG 哈希。服务测试覆盖历史、幂等、恢复和图片完整性；浏览器测试覆盖预览、文字编辑、版本选择与需求研究交接。APK 截图比较由[概念图一致性检查](concept-fidelity.md)完成。
