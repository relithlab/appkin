# Visual-first design with Codex

[English](visual-first-design.md) · [简体中文](i18n/zh-CN/visual-first-design.md) · [한국어](i18n/ko/visual-first-design.md) · [日本語](i18n/ja/visual-first-design.md) · [Español](i18n/es/visual-first-design.md)

The homepage turns a description into recommended reference apps. In stage two, Review and customize, the original editable text design remains the main column. A separate PREVIEW YOUR DESIGN sidebar on the right shows a static image, generation progress and elapsed time. On narrow screens it moves below the text.

A preview is generated automatically when the saved high-level design is first shown. Saving text edits or applying a change proposal automatically generates another image. The previous image stays visible during generation, and text editing remains available. Preview requests are serialized: if the text changes during generation, the latest saved revision is rendered next. Generated previews never rewrite the text design. The current image is bound to its exact outline revision for downstream coding; stale images cannot be attached. The UI FOUNDATION card is removed from review; base-app evidence still guides the design internally.

The approved PNG and its hash accompany the high-level design, detailed design, Android coding and code review. Generated concepts are labelled separately from original base-app screenshots. The approved PNG is a binding visual target: its illustration assets, composition and styles must be preserved in the actual app. Necessary Android adaptations are documented, and a separate [concept-fidelity gate](concept-fidelity.md) compares actual APK screenshots before delivery. The delivery view presents the built APK and its device captures.

## Connection

Use Sign in with OpenAI in Appkin to connect the existing Codex CLI login. The image worker enables native `image_generation` through the connected account, using GPT-6.1 Sol with low reasoning for image orchestration. Codex manages the native image model; Appkin uses the selected worker model for coding.

## Storage and recovery

Images and generation records live under `frontend/.meld-cache/visual-designs/<request-id>/`. Each project has its own saved preview history. The server supplies the confirmed outline and any saved base-app UI evidence; the first available base screenshot guides the initial preview. Each edit passes the selected prior PNG as its edit target and saves a new PNG. Versions are immutable; confirmation records the exact image hash. Native results must be PNG files newly created inside the current CLI thread's generated-image directory. Normal model calls retain their separate no-tool policy.

The HTTP API supports asynchronous creation (`POST /api/visual-designs`), status (`GET /api/visual-designs/<id>`), images (`GET .../image`) and confirmation (`POST .../approve`). Creation is idempotent by request key. One image job runs per service, with a five-minute limit and a maximum of twenty versions per history. Interrupted workers become retryable failures; earlier images remain available. This uses the workspace's shared local Codex connection.

## Verification

A live study-timer case generated a green first version and edited it to navy, then confirmed and verified the PNG hash. Service tests cover history, idempotency, recovery and image integrity. Browser tests cover previews, text edits, version selection and discovery handoff. APK screenshot comparisons run in the [concept-fidelity gate](concept-fidelity.md).
