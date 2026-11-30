# Editing an Appkin design

[English](design-doc-interaction.md) · [简体中文](i18n/zh-CN/design-doc-interaction.md) · [한국어](i18n/ko/design-doc-interaction.md) · [日本語](i18n/ja/design-doc-interaction.md) · [Español](i18n/es/design-doc-interaction.md)

Start in the [Appkin workspace](../README.md#quick-start) with a description or confirmed Google Play listings. The editable high-level design records the app's purpose, selected features, screens, and appearance.

- Edit a field directly, then save a new outline revision.
- Describe a change to preview the revised outline and approve it when it matches your intent.
- Approve the outline to generate a detailed Android design and start the build.
- Download the APK. Send feedback to rebuild the same project, or return to the design for a larger change.

The server validates design references and accepted revisions before compiling an APK. It stores generated files and revision history under `frontend/.meld-cache/`. Existing projects retain their earlier builds and saved revisions.

See the [project workflow and API guide](project-workflow.md) for version checks, idempotent requests, build artifacts, and verification.
