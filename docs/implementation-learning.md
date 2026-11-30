# Android guidance and implementation references

[English](implementation-learning.md) · [简体中文](i18n/zh-CN/implementation-learning.md) · [한국어](i18n/ko/implementation-learning.md) · [日本語](i18n/ja/implementation-learning.md) · [Español](i18n/es/implementation-learning.md)

Appkin keeps the chosen base app as the visual and product foundation. Two additional inputs improve the design and coding stages: a compact, reviewed Android UI rules snapshot and small, feature-matched excerpts from pinned open-source implementations.

## Android UI guidance

`pipeline/config/android-ui-guidelines.json` records official Android documentation links, a review date and concrete checks for hierarchy, layout, adaptive windows, touch targets, text scaling, semantics, contrast, system insets, back navigation and theme application. The guidance is supplied to high-level design, detailed design/workbench calls, source planning/generation/repair and implementation review. It supplements the approved base mapping and user choices. The implementation uses the SDK 35/Compose toolchain and its configured device checks.

The rules load locally without another model call or network request. Each build pins its fingerprint in `android-ui-guidelines.json`; changing those rules during recovery requires a new build.

Primary references: [Android mobile design](https://developer.android.com/design/ui/mobile), [layout basics](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-basics), [accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility), [Compose touch targets and semantics](https://developer.android.com/develop/ui/compose/accessibility/api-defaults), [adaptive window sizes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes), [system bars](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars), [back behavior](https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back).

## Source references in coding

After design approval, the build selects capabilities from the approved outline’s features, or the current detailed design’s features for legacy projects. App-store descriptions, unselected reference features and old designs do not participate. There is no new user questionnaire.

| Approved capability | Pinned implementation reference | What the agent studies |
| --- | --- | --- |
| Timer | AOSP DeskClock `Timer.kt`, `TimerDAO.kt` | Clock-derived remaining time, explicit states and persistence fields. |
| Durable CRUD | Android Architecture Samples `TaskDao.kt` | Room upserts, queries and observable local rows. |
| Purchase preview | Compose Samples / Jetsnack `CartViewModel.kt` | Immutable collection updates, adapted into a separate preview state. |
| App theme | Compose Samples / Jetnews `Theme.kt` | Applying one root Material theme with color, shape and typography roles. |

The reviewed catalog selects up to five files from three repositories. `backend/reference-sources/catalog.json` pins commit IDs, SHA-256 digests, excerpt anchors and adaptation notes. The collector retrieves those files through allowlisted HTTPS endpoints and caches verified content.

Each build saves source inputs, line-numbered excerpts, repository links, hashes, license notices and coverage status in `source-references.json`. Planning, Kotlin generation, repair and review receive the same bundle. Recovery verifies the original bundle; a new build can refresh source availability. Source text is handled as reference data throughout.

Implementation notes translate the examples into app-specific behavior: injectable clocks and reboot policy for timers, integer cents and atomic writes for ledgers, and separate preview state with idempotent confirmation for purchase sandboxes. The APK includes `assets/meld-reference-notices.txt` with source attribution and the Apache 2.0 license.

To add a source, intentionally update the reviewed catalog with a fixed commit, verified file digest and unambiguous excerpt anchors, then add a capability-selection test. Source preparation adds bounded file I/O/network work to coding; it runs after outline approval.

## Evidence and demo checks


Automated checks cover official-source IDs, rule pinning, approved-capability selection, exact source lines, cache reuse and input integrity. Build-gate tests inspect generation and review context; configured device and visual gates check the resulting APK.
