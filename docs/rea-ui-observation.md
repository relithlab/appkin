# REA evidence and Android UI review

New APK analysis runs collect an authenticated REA artifact inventory, project the Android application graph, and save an open reconstruction obligation ledger. Device observation is configured explicitly. The static model-facing REA whitelist remains unchanged; the observation orchestrator owns device installation, startup and evidence acquisition.

The UI improvement path is:

```
Original APK → REA graph + device/screens/logs → actual screenshot model analysis
 → concrete visual rules in the design → Kotlin implementation
 → matching candidate scenarios → screenshot review → targeted code repairs
```

## Reference collection in the web pipeline

Use Node 22.19+ (the pinned local Node is `pipeline/tools/node/bin/node`). REA, Android platform tools and an already-running emulator must be installed; start the emulator before collection. The same existing CLI login used by the project supplies visual-model access.

Set `MELD_REA_OBSERVATION_CONFIG` to an absolute JSON path before starting the backend. [The example](../pipeline/config/reference-observation.example.json) declares an emulator, allows installing the selected reference APKs, and supplies Antimine game/settings scenarios. It can also be supplied under `reference_observation` in the pipeline runtime config.

Each workflow uses a scenario plan for the selected package, controls, onboarding, permissions and language. `captureLaunchScreen: true` additionally collects a launch observation. Plans specify installation and interaction steps; UI text is treated as reference data.

Reference evidence is saved under `observations/<app_id>/` with:

- `application-graph.json`: DEX/resource/native component inventory and bridge hypotheses.
- `native-analysis.json`: native inventory, requested probes and unexamined libraries.
- `screens/`: REA PNG captures and independently collected UIAutomator XML.
- `actions/` and `calls/`: bounded UI actions and raw REA requests/results, including failures.
- `visual-brief.json`: actual image analysis when a configured visual model succeeds.
- `evidence-bundle.json`, `rea-obligation-ledger.json`, `manifest.json`: exported evidence, open obligations and artifact hashes.

The per-app manifest binds the plan, APK digest, device, scenarios and file hashes. `reference-observations.json` pins each manifest digest. Resume validates saved captures; it never overwrites sealed observations. A device lock prevents simultaneous observation collectors from mixing scenarios. Other external device controllers must use a separate emulator or remain idle.

The normal static and market-assisted design paths both consume validated observation context, using the saved per-reference records. Visual rules remain in the saved brief through design approval and code generation. Visual rules come from the recorded screenshots.

## Candidate review and repair in web builds

Set `MELD_UI_VALIDATION_CONFIG` to an absolute path. [The build example](../backend/ui-validation.example.json) selects a saved reference by base package; `projects` can override it for a specific project ID. Relative reference directories resolve against this config file. `requireMatch: true` blocks unmatched builds; the default preserves existing build behavior.

For configured builds, the worker verifies the original reference, supplies its visual rules to code generation, compiles the candidate with unit-test and lint gates, reviews the implementation against the approved outline, installs that exact APK only after the implementation review passes, runs the candidate-specific scenario steps, and attaches both sets of PNGs to a fresh visual-model call. Scenario IDs **and goals** must match. Approved appearance and intentional feature adaptations take precedence over copying reference branding or matching pixels.

UI review findings feed bounded source repairs. Required reference and candidate captures bind the comparison to their APKs. Builds publish `ui-validation.json` and `ui-comparison.html` alongside the APK, with separate `visualVerified` and `runtimeVerified` fields.

Review output records scenario coverage, observations and review status. CLI responses use a 12,000-token post-response validation budget.

## Standalone collection, comparison and replay

Run from `pipeline/`, with the pinned Node directory on `PATH`:

```bash
npm run observe -- collect --plan /absolute/path/reference-plan.json --out /absolute/path/new-reference
npm run observe -- validate --out /absolute/path/new-reference
npm run observe -- replay --out /absolute/path/new-reference
npm run observe -- compare --reference /absolute/path/new-reference --candidate /absolute/path/new-candidate --design /absolute/path/approved-design.json --model claude-sonnet-5 --out /absolute/path/new-comparison
```

A collection plan contains `packageName`, `apk`, `role` (`reference` or `candidate`), optional `serial`, explicit `install`, and one to six `scenarios`. APK paths in CLI plans resolve relative to the plan file. Each scenario has a stable `id`, a semantic `goal`, optional exact `expectedText` and `absentText` assertions, and bounded steps: `tap` with exact text/content-description/resource-ID selector, `back`, `wait`, or normalized-coordinate `swipe`. Explicit `ifPresent` taps can handle a known first-launch tutorial; an absent control is recorded, and ambiguous selectors still fail. Each scenario restarts the app but preserves existing data; use a controlled fixture/device state for deterministic behavior tests.

Optional `vision` selects `claude_cli` or `codex_cli`, an available `model`, and `reasoningEffort`. Screenshots reach the model as image attachments. Review schemas and screenshot attachments are retained. Review output cannot pass by omitting required scenarios.

For continuously rendering native surfaces, a scenario may set `allowVisualOnly: true`. Collection then uses a screenshot plus independent foreground-window identity. Hierarchy-backed scenarios also support text assertions and accessibility inspection. Action records distinguish executed and `not_observable` steps.

Replay verifies artifact hashes, imports the bundle into a fresh REA session and checks that Evidence IDs are preserved. Original captures remain immutable.

## Native analysis and reconstruction ledger

The application graph exposes native libraries and path-based DEX/native hypotheses. To inspect a specific library, add `native` probes to a collection plan (or a package config):

```json
{
  "native": [{ "path": "lib/x86_64/libsgtatham.so", "provider": "ghidra", "addresses": [] }]
}
```

Native probes extract inventoried ELF members with digest verification and a 64 MiB bound. REA requests binary layout and the configured provider overview; explicit addresses request bounded decompilation. Install and configure the native provider through the pinned REA documentation. Result records include provider status and library inventory.

The orchestrator creates UI scenario obligations using session Evidence. Ledger records bind implementation owners, original cases, candidate fixtures and comparable verifiers. Device tests check undo, persistence and other stateful behavior alongside screenshot review.

To evaluate actual implementation bindings later, run `npm run observe -- ledger --request /absolute/path/request.json --out /absolute/path/new-ledger`. The request contains the upstream `evidence_bundle`, `reviewed_obligations` and `manifest` fields. REA authenticates the bundle and validates every binding; the saved result reports `ready`, `open`, `failed` or `unknown`. The command validates recorded verifier Evidence and its manifest bindings.

## Validation record

Policy tests in `pipeline/tests/observation.test.ts` cover evidence integrity, serial restrictions, selectors, scenario completeness and gate decisions. Live emulator/model records live in `outputs/rea-ui-integration/`, with the exercised APKs and scenario results.


Local live verification on 2026-10-17 used Antimine (`dev.lucanlm.antimine`, APK `e7b635b6629bc5b0f59c2700a82079386a90f3a04b39e92e0cf0bb090979e974`) and the delivered Minefield Plus APK (`a52d2ecafcfaa027f3ee610a4a06ea0c9475db77647ab11839d296f2ea433dfd`). The game and settings screens were captured on `emulator-5580`, with exact installed-APK digest checks. The active Antimine board required explicit visual-only scope; its foreground window and REA screenshot were recorded while hierarchy access remained unavailable. The candidate retained hierarchy evidence. Actual model image input, finite two-screen comparison, artifact validation and fresh-session REA evidence import all passed. The self-contained report is `outputs/rea-ui-integration/comparison-final/comparison.html`.

The original application graph inventories eight native libraries. Native probe extraction, provider status and reconstruction bindings are saved with the REA evidence bundle. Website and standalone API builds use the same configured observation and comparison services.

### Task reset and file pickers

Observation plans and per-project UI validation entries accept `resetTask: true`. This resolves the declared package's launcher, verifies the component belongs to that package, and starts a fresh task with `NEW_TASK | CLEAR_TASK`. App data is preserved. This is useful when Android document-picker activities survive an app force-stop. Tap steps also accept an optional normalized `point: [x, y]` within the uniquely matched node; the default is its center. File-picker tiles can reserve the center for a preview, so a selection scenario may need another point inside the tile. Neither option permits arbitrary shell actions.

### Development rebuilds and worker recovery

The studio watches source files, but excludes emitted `pipeline/dist/` modules and scans only `index.html` for browser dependencies. A pipeline compile no longer triggers overlapping Vite restarts. Restart the launcher explicitly after updating server implementation. `frontend/tests/dev-rebuild-live.mjs` checks that the frontend remains available while the pipeline compiler runs; its API requests are stubbed to keep existing jobs untouched.

Project and pipeline jobs record their local worker process identity. Startup recovery skips live workers; on Linux it also checks the process start identity to avoid confusing a reused PID with the original worker. Legacy jobs without an owner and jobs whose worker has exited still follow interrupted-job recovery. Deterministic regressions hold an actual build or pipeline producer at a barrier while a second service instance starts recovery.

### Repair plan integrity

Repair plans may retire obsolete Kotlin modules through `removePaths` when moving or splitting declarations. Removed paths must name existing modules inside the generated source tree, must be unique, and cannot also be edited in the same plan. The projected implementation remains bounded to 20 modules. Removed modules stay absent when an interrupted plan resumes; completed replacement modules are preserved. This prevents the original definitions from surviving alongside newly split files.

The implementation review precedes device and screenshot checks. Compiler, review, native, and visual failures retain their stage in `failure.json`. Recovery does not discard native or visual findings merely because Gradle previously succeeded; legacy native-error records are also recognized. Generated tests should exercise production domain logic through injectable platform ports, rather than reimplementing the feature in test-only stand-ins.

Repair-plan validation rejects an oversized or inconsistent plan before applying source changes, then requests at most three corrected plans with the precise validation error. Saved plans are revalidated before source recovery. Replaying unchanged APK-bound feedback preserves the existing plan and completed modules. New feedback invalidates an older partial plan while preserving its completed source edits.

Repair retries compare the exact prior APK-feedback receipt before replaying findings: unchanged feedback preserves the current repair plan and new findings still invalidate it. Source modules have a bounded ten-minute deadline so the existing 24k-token execution budget can complete on a slower authenticated CLI; completed modules remain checkpointed after timeout.

Localized source repairs use exact unique text edits. Substantial rewrites may instead return complete contents for the single planned file, avoiding a duplicated old/new file in the response. The two forms are mutually exclusive, share the existing path/content bounds, and are validated during checkpoint recovery before compilation and review.

A complete generated snapshot can resume after a source-gate interruption without repeating generation. This records source recovery only: path/API checks, compilation, unit tests, lint, model review and configured runtime gates still run. The source policy permits direct heap-statistic reads, or a local immutable Runtime alias whose every use is a heap-statistic getter; process access and escaping aliases remain blocked.

The opt-in image-editor regression records per-case progress with the tested APK digest. Its scroll helper rechecks autofocus-driven keyboard visibility after reading the hierarchy, resolves accessible aliases after scrolling, and clips gestures and target centers away from system navigation. A deterministic Python fixture exercises the keyboard-opening race and a target initially obscured by navigation; it runs with deterministic device adapters.

### Capture preflight and actionable UI failures

Screen comparison checks its executable adb path before model calls or compilation. The observer and REA child use the same resolver (`REA_ADB_PATH`, then `MELD_ANDROID_ADB`, then the pipeline SDK); the web launcher forwards the override. This catches stale SDK paths before an expensive build.

A failed expected/blocked-text assertion is eligible for a bounded app repair only when the scenario retained its screenshot, hierarchy and foreground-window evidence. The repair receives the scene goal and visible controls. Missing device or capture evidence stops with diagnostics instead of generating speculative app changes. The reference and tested APK hashes must still match before publication.

The opt-in image-editor device gate also exercises portrait/landscape keyboard Apply, rotation with an unsaved caption draft, stable None thumbnails while a filter is pending, saved-image sharing preparation failure followed by Retry, and readable initial captions on a 12MP image. The sharing fault changes only the isolated generated app's cache directory permission and restores it in `finally`; no recipient is selected. These cases complement exported-pixel and blur-performance checks.

Native processes terminated by a signal are infrastructure failures and stop app repair. Retry recognizes historical null-exit reports and ignores repair checkpoints derived solely from a harness interruption, while retaining the accepted source and all failed evidence. Regression coverage terminates a synthetic Python child with SIGTERM and verifies no app-generation call follows. Keyboard hit testing translates the IME window's local content inset into absolute screen coordinates; portrait and landscape frame offsets have a separate deterministic regression.

The native image-editor harness searches for its exact synthetic fixture filename rather than depending on its position in Android's growing Recent feed. It addresses the DocumentsUI search field by resource ID, including the AutoCompleteTextView used on Android 13, and taps the result away from its preview icon. A deterministic fixture covers a feed containing only unrelated exports before search.

The image-editor UI checks read visible system inset sources before rejecting a bottom-row target. A portrait navigation margin cannot be applied blindly in landscape: this dedicated emulator has no bottom navigation bar, and its full-width tool labels are valid near the bottom edge. Keyboard bounds still use the IME window's absolute content origin. Pure regressions cover visible bottom navigation, side navigation, hidden bars and unknown dump formats; an actual-device portrait/landscape probe verifies the unchanged APK. Historical tool-selector exceptions are recognized as harness retries instead of app-generation requests.
