# Appkin Community backend

The local API saves projects and design revisions, resolves user-selected Google Play listings, and delivers APK builds. Start the website and API together from the repository root with `npm start` after setup and build.

The reference endpoints accept a known app name or an individual Google Play link. The design worker receives the selected listing features and the approved outline. The Android worker compiles and tests the generated app, and validates the generated APK artifact before delivery.

See the [project workflow and API guide](../docs/project-workflow.md) for production startup, project routes, and optional Android verification.
