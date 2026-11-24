# Base app UI as the design foundation

Recast reads the selected base app's screenshots before generating the user-facing design. The same saved images and layout analysis guide high-level design, detailed design and Android source generation.

## Reference selection

The resolver uses an original-app capture configured under `MELD_UI_VALIDATION_CONFIG.bases[packageId]`, or a completed capture from the project's background reference analysis. Captures bind the reference role, observation manifest and selected package name.

Google Play listing screenshots provide a second source. The resolver downloads up to six images and labels their source in the design page. Visual analysis extracts app controls, navigation, hierarchy, typography, colors and spacing from the supplied images.

Downloads use concurrent requests with bounded size, timeouts and trusted image-host redirects. Image bytes and SHA-256 hashes are saved locally. JPEG, PNG and WebP reach the model with their recorded media types.

## Design and approval

Each proposed screen records its reference screenshot and layout rules or its role as a newly proposed screen. The review page shows thumbnails, sources and the design mapping alongside selected features and appearance choices.

Outline approval pins the reference identity. Manual edits retain it; subsequent model edits reuse the same verified images. Detailed design, Android generation and their reviews receive the actual screenshots. Hash checks bind the reference throughout generation and building.

## Cache and reuse

Analysis is cached by project, base package and source snapshot. A changed base or snapshot creates a new reference; repeated use checks the saved bytes. In the Image Editor probe, loading the four-image cache took 13.5–36.4 ms across three samples. Screenshot-based design can begin while APK analysis runs in the background.

## Image Editor example

[Image Editor — Base UI](http://127.0.0.1:4173/?project=project-fa3cf644-7891-466a-b2f0-8d9192cbc1d7) uses four Picsart listing screenshots. Outline `hl-v0004-b0b2cf1cba2b` combines a large photo preview, compact dark toolbar, white icons, bottom icon-label tools and Cancel/Apply panels.


## Verification

Repository checks passed: 110 pipeline tests, 203 web/backend tests, 13 targeted base-UI/high-level checks, backend/frontend typechecks and the production build. The live model generated the saved design with attached screenshots. Browser checks at 1440px and 390px verified the reference panel, screen mappings and four hash-matched JPEG downloads. The independent API serves the same reference images. Local run records live in `outputs/base-ui-integration/`.
