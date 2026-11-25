# Editing an Appkin design

Start in the [Community workspace](../README.md#quick-start) with a description or confirmed Google Play listings. The editable high-level design records the app's purpose, selected features, screens, and appearance.

- Edit a field directly, then save a new outline revision.
- Describe a change to preview the revised outline and approve it when it matches your intent.
- Approve the outline to generate a detailed Android design and start the build.
- Download the APK. Send feedback to rebuild the same project, or return to the design for a larger change.

The server validates design references and accepted revisions before compiling an APK. It stores generated files and revision history under `frontend/.meld-cache/`. Existing projects retain their earlier builds and saved revisions.

See the [project workflow and API guide](project-workflow.md) for version checks, idempotent requests, build artifacts, and verification.
