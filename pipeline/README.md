# Design pipeline

This package turns an approved Appkin Community outline into a detailed Android design. It validates the design, saves editable revisions, and supplies the approved revision to the APK build worker. The workspace starts the pipeline after the user approves the outline.

```bash
npm ci
npm run build
npm test
```

The pipeline reads the approved outline, selected listing context, and approved visual concept when present. Draft generation, review, and repair checkpoints are saved with the project. See the [project workflow guide](../docs/project-workflow.md) for the Community API and Android build setup.
