# UI design and coding skills

The Base App UI Design skill lives in `pipeline/skills/base-ui-design/SKILL.md`. Only high-level and detailed UI design calls load its instructions when original base screenshots are available. It preserves observed hierarchy, navigation and screen anchors while documenting intentional adaptations. Reference records identify the screenshot source.

Android implementation calls load three reviewed compatibility profiles: edge-to-edge, adaptive and jetpack-compose-performance. They apply to planning, source generation, repair and implementation review. UI design uses the Base App UI Design skill; coding consumes the approved designs and reference images.

Upstream sources are retained under `backend/skills/upstream`, pinned to android/skills commit `95ea931a1ad8f9b2be132ae0cfb2aad964d71118` with the Apache 2.0 license. Reviewed compatibility profiles target SDK 35 and Compose BOM 2025.05.01.

The registry verifies every file hash and rejects symlink escapes. Each build pins its manifest in `coding-skills.json`; resuming that build with changed skills fails explicitly. Build reports carry the fingerprint, source revision and toolchain. Rule loading adds no model round trip or network fetch.

`MELD_PROJECT_EXAMPLE` selects a delivered project for the homepage. Opening it reuses its saved design, APK and validation reports. Reference screenshots and generated-app captures retain their source labels.

Initial and repair plans receive bounded semantic validation before source generation. The worker records feedback, allows up to three correction attempts and checkpoints the validated manifest before generating modules.

Configured native acceptance supplies an APK-bound report and up to four verified candidate PNGs alongside base images for implementation review. Source, review, device and visual results retain their stages in the build record.

Android mobile UI guidance now supplements design and implementation through a separately pinned rules snapshot. Coding also receives approved-feature implementation excerpts from reviewed, commit-pinned open-source projects. Both inputs accompany the three coding profiles and base screenshots. See [implementation learning](implementation-learning.md) for sources, stages, caching, adaptation and verification.
