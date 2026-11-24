<p><img src="../frontend/public/favicon.svg" width="44" alt="Appkin" /></p>

# Project workspace and API

The default studio has three steps: **Describe your app → Review and customize → Get your app**. Its persistent sidebar shows the same app profile throughout. Market evidence, reference apps, conflict choices, design changes and Android builds belong to one server-owned project.

## Run from the repository root

Use Node 24 and Python 3.10+. Install with `npm run setup`, then run:

```bash
npm run dev
npm run build
npm test
```

Development serves the integrated studio and project API at **http://127.0.0.1:4173**. Vite installs the project API directly, so no second server is required. `npm --prefix backend run dev` remains available for an optional standalone API on port 3001 (`MELD_API_PORT` overrides it). Production should serve static frontend files and the API through one HTTPS domain.

`frontend/` contains React and its typed API client. `backend/` owns HTTP routes, profiles, jobs, research and builds. `pipeline/` contains the existing analysis/design engine. `shared/` contains public contracts and catalog normalization. Compatibility exports and provider endpoints remain for existing integrations. Old routes open the current studio. Discovery uses the market and intent APIs, then imports selected references into the project API for review and delivery.

## Saved state and progress

The browser stores only the current project ID and temporary UI state. The server persists the brief, reference snapshots, selected/custom features, pending decisions, current/approved design revisions and latest build. Every mutation carries `expectedVersion`; outdated writes return `stale_project`. Actions also carry `requestKey`; retry the same body and key to reuse the saved job.

Long-running actions return HTTP **202** and a job. Poll `GET /api/jobs/{jobId}`. Status is `queued`, `running`, `waiting_inputs`, `waiting_user`, `succeeded` or `failed`. Errors use `{ "error": { "code": "...", "message": "..." } }`. Model work continues independently of the browser connection.

Research can scan two topics; the review suggests features from at most five ranked references. Selected references receive priority when the analysis worker chooses its five inputs. Initial APK analysis pauses after comparison. Users confirm saved option IDs before the engine generates its first design. Subsequent requests produce proposals or clarification; proposals do not publish revisions until selected changes are confirmed. The readable document is regenerated from the validated detailed design. History remains immutable, and restore publishes another revision. Profile snapshots preserve the corresponding brief/evidence/preferences for restoration.

## Public API

| Method and route | Purpose |
| --- | --- |
| `GET /api/status` | Workflow availability and optional example |
| `POST /api/projects` | Create from `{requestKey, brief}`; optional configured `exampleId` |
| `GET /api/projects` | List saved apps |
| `GET /api/projects/{id}` | Profile, document, pending decision and build |
| `PATCH /api/projects/{id}` | `{expectedVersion, brief?, featurePreferences?}` |
| `POST /api/projects/{id}/research` | `{requestKey, expectedVersion}` → market and listing-feature job |
| `POST /api/projects/{id}/design` | Analyze selected reference files and begin merge decisions |
| `POST /api/projects/{id}/changes` | Action fields plus `baseRevision`, `text`, `edits` |
| `POST /api/projects/{id}/decisions/{decisionId}/confirm` | Action fields plus `selections` or `baseRevision`/`selectedChangeIds` |
| `POST /api/projects/{id}/decisions/{decisionId}/dismiss` | Dismiss a change proposal using `expectedVersion` |
| `GET /api/projects/{id}/revisions` | History across project design lineages |
| `POST /api/projects/{id}/restore` | Action fields plus `baseRevision`, `targetRevision` |
| `POST /api/projects/{id}/builds` | Action fields plus the exact `revision` to approve/build |
| `GET /api/projects/{id}/build-input` | Authoritative detailed design, brief, choices and hash |
| `GET /api/projects/{id}/references/{refId}?kind=feature&revision={rev}` | Developer evidence for a document item |
| `GET /api/projects/{id}/artifacts/{revision}/{name}` | Verified design artifacts |
| `GET /api/projects/{id}/builds/{jobId}/artifacts/{name}` | Owned, hash-verified APK and build files |
| `GET /api/jobs/{jobId}` | Unified progress |
| `POST /api/jobs/{jobId}/resume` | Recheck reference files and resume analysis |

`brief` includes `input`, `name`, `audience`, `purpose`, `goal`, `style` and `domains`. Only `input` is required when creating it; other fields have defaults. Research can infer an English profile, search topics, category-specific `coreTasks` and applicable `requiredStates`. These optional brief fields also accept explicit product requirements; games are not forced through notes-only tasks. `featurePreferences` contains `selections` keyed by reference app ID and `customRequests` as `{id, name, description}`. Public change proposals contain explanations and IDs; compiled patch operations remain internal.

## APK analysis and Android builds

Set `MELD_APK_DIR` to standalone `<package.name>.apk` files. The backend can acquire reference APKs from Aptoide and reuse cached files. Configure pinned REA tools with `npm --prefix pipeline run setup`, or point `MELD_PIPELINE_TOOL_ROOT` at an existing installation. The design brief records listing sources and completed static analysis.

The build worker plans small Kotlin modules and generates each file separately from the approved detailed revision. It runs Gradle `assembleDebug`, `testDebugUnitTest` and `lintDebug`, then reviews the compiled implementation against the design. Repairs update affected files while retaining unchanged modules. Interrupted generation can resume an ordered checkpoint for the same revision and design hash. It checks that tests actually ran, validates the APK archive and publishes hashes. Standard Gradle/manifest scaffolding is supplied; application feature code is generated from the design. Each attempt has its own source directory and logs.

Configure `MELD_ANDROID_SDK` (SDK 35) and `JAVA_HOME` (JDK 17+). The worker produces a **debug APK** with build, review and configured device results in its reports. Existing Android source and imported analysis are preserved. Design changes start a new approval/build cycle while retaining earlier deliveries.

Runtime data lives in ignored `frontend/.meld-cache/`: projects, jobs, profiles and builds under `workflow/`, and validated design workspaces under `designs/`. The account page connects your OpenAI account through the official Codex CLI and saves the selected GPT model and reasoning effort; see [account setup](model-accounts.md). GPT-6.1 Sol / medium is the recommended default.

## Verification

```bash
npm --prefix pipeline test
npm --prefix frontend test
./.venv/bin/python -m unittest discover -s tests -v
```

API/browser tests cover project state, design approval, ownership and downloads. `frontend/tests/projects-live.mjs` exercises the React UI, Codex design changes, Android generation and APK download. Set `MELD_LIVE_PROJECT` to continue an already-confirmed test project. Reports and screenshots go to `frontend/qa-screenshots/project-flow/`; enable live Google Play tests with `MELD_LIVE_MARKET=1`.

### Local verification, 14 October 2026

- Production frontend build and backend typecheck passed.
- 44 pipeline tests, 94 frontend/API/browser tests and 27 scanner tests passed.
- Codex generated a habit-tracker profile and listing summaries for two live searches. The handoff preserved five reference packages and a custom gentle-restart feature across reload.
- Codex proposed and confirmed a brown-accent revision in a separate Notes workspace while preserving source-design hashes.

The delivery page and build report expose the current saved job and published artifacts.


### Market references and feature confirmation

After research, the review page shows up to five distinct reference apps, ordered by market-signal score and scanner rank. Cards include the store icon, rating, installs, score and feature tags. Opening a card expands screenshots, feature choices, customization and user journeys. The sidebar groups selected features by source and includes custom ideas; phones also show an in-page summary. Preferences are saved through the project PATCH endpoint.

Users select features, customize their names and behavior, or add free-text features before clicking **Confirm features and generate design**. The frontend saves preferences through `PATCH /api/projects/:id`, then starts `POST /api/projects/:id/design`. A customized listing feature retains its source feature ID and APK preference; its custom request overrides the original wording in the backend's requested features. Research itself never starts design generation. Design conflicts, when present, are resolved within the same review page.

### Reference acquisition and progress

Design jobs check local APKs, then acquire references from Aptoide. Completed APK specifications, reference listings and selected features feed detailed synthesis. Market-assisted synthesis supports references using their store descriptions and user requests. The pipeline records source provenance, validation and per-attempt diagnostics.

The browser shows only five stages: **Get reference apps → Review reference apps → Compare features → Merge the design → Write your design document**. No per-app download list, byte counters or retry step appears in the normal flow. `GET /api/jobs/:id` retains per-app diagnostics for development, including `skipped` analysis status. The pipeline freezes its APK input set once analysis begins so a later download cannot change references during conflict confirmation.

`MELD_APK_AUTO_DOWNLOAD=false` disables network acquisition. `MELD_AAPT` selects the manifest inspection executable, defaulting to SDK `build-tools/35.0.0/aapt2`. Downloads use restricted HTTPS hosts, three-minute timeouts, a 256 MiB bound, source size/MD5 checks, package validation and SHA-256 provenance. [Aptoide API documentation](https://ws2.aptoide.com/api/7/app/getMeta?info=1).

### High-level design first

The project API generates a short high-level design immediately after feature confirmation, using compact reference features and user preferences. APK preparation runs concurrently. The initial call targets 350–600 words, with a 3,500-token response validation budget and three-minute model timeout.

`POST /api/projects/:id/design` publishes `highLevelDesign` on the project. Users can directly edit overview, features, journeys, pages and appearance through `PATCH /api/projects/:id/high-level` with an expected project version and base revision. Desktop users double-click document text (or press Enter/F2); touch users tap it. Enter finishes a single-line edit, Ctrl/Cmd+Enter finishes a multiline edit, and Escape cancels the current field. Edits stay local until **Save design edits** creates a version; unsaved edits block approval. Free-text changes use the existing `/changes` endpoint and produce a preview; applying the preview creates a new immutable outline revision. Approval creates the linked developer specification.

`POST /api/projects/:id/approve-outline` approves the exact saved outline revision. The `detail` job then acquires references, creates the full developer specification constrained by that outline, and automatically starts the Android build. The approved product outline governs source-app adaptations. Reference synthesis supports both APK and market-assisted inputs. Detailed design and build artifacts keep their own revision/hash, linked back through `highLevelDesign.developerRevision`; edits clear outline approval and require approval of the new version. Legacy detailed-design examples remain supported.

Live high-level check (2026-10-14): Image Studio revision `hl-v0001-78217075160b` was generated in 26.4 seconds and displayed at 1440px and 390px. A regression test covers its structured response schema.


### Reference preparation overlaps user review

Production starts a reference-only pipeline when research publishes its reference set. It downloads APKs and runs `--analysis-only` while users select features and edit the high-level design. `Project.referencePreparation` exposes phase and progress independently of the project action. Reopened reviews reuse the same idempotent preparation through `POST /api/projects/:id/reference-preparation`. Set `MELD_BACKGROUND_REFERENCES=false` to disable it.

Approval queues detailed synthesis after preparation and reuses saved APK hashes and validated analysis. Feature and outline edits reuse the reference work; changing research input selects a new preparation. Reference identities are checked before reuse, and workers resume saved analysis after a service restart. Detailed design then proceeds through review, APK compilation and configured validation gates.

### Local Android verification

Approved-design verification prepares the pictured business state on the isolated QA emulator through real app controls. A bounded interaction routine can add example records, change their completion state and return to the target screen before capture. Each step saves its screenshot, accessibility hierarchy and actions. The independent visual gate then compares that APK-bound capture with the approved image; configured project-specific capture scripts take priority. Scene preparation stops when controls are unavailable or its interaction budget is exhausted.

Temporary model-capacity responses receive up to three attempts with short backoff. Each attempt retains its request and response; quota and configuration errors remain distinct from temporary capacity.

The personal-checklist acceptance harness is `frontend/tests/checklist-native.py`. Configure `MELD_NATIVE_SMOKE_PROJECT` with that case's project ID, `MELD_NATIVE_SMOKE_SCRIPT` with the script's absolute path, `MELD_NATIVE_SMOKE_ADB` with the ADB executable, `MELD_NATIVE_SMOKE_SERIAL` with an isolated QA emulator and `MELD_NATIVE_SMOKE_OUTPUT` with a local temporary directory. It verifies exact successive text entry, filtering, persistence, deletion, Undo and empty-input rejection. It clears only the generated package's QA data. The build worker binds its report to the APK hash and supplies the report and screenshots to implementation review. Missing required device evidence requests configuration; retry rebuilds the saved compiled source and collects evidence rather than rewriting unrelated app code.

Download the built APK from the app workspace and install it on a connected Android device with `adb install -r app.apk`.

Implementation follows the [Android Emulator command-line interface](https://developer.android.com/studio/run/emulator-commandline) and [ADB installation and screen capture commands](https://developer.android.com/tools/adb).


## Base app and feature merging

Select one of the current top five references as the base app, then choose enhancements from any reference or add custom ideas. The base retains its primary purpose and core user journey without requiring every listed feature to be selected. For example, an Antimine base remains Minesweeper; another game's hint presentation may improve it, but Sudoku is not automatically added as another mode. Branding, advertisements and account systems are not inherited.

`PATCH /api/projects/:id` accepts `featurePreferences: { baseAppId, selections, customRequests }` with `expectedVersion`. The server validates the base against current ranked results. Research changes clear the base; profile snapshots and restores preserve it. The browser requires an explicit choice for new designs; existing API clients and saved projects may omit it for backward compatibility. Choosing “Change base or features” invalidates the current design approval and opens selection again; prior design revisions remain saved.

The pipeline receives `base_app_id`. Server-owned listing metadata becomes `brief.market_signals.foundation`, carried into synthesis, review and the immutable build input. Design calls preserve the base purpose, explain adaptations and request clarification for product changes. Users review and approve the readable outline; detailed review reconciles inline edits with that foundation.

Reference preparation is keyed to the reference set. Switching bases within that set reuses saved analysis. Source records identify store listings and APK observations.

### Design guidance and implementation learning

High-level and detailed designs receive a locally reviewed Android mobile UI rules snapshot. After approval, coding prepares small, capability-matched source excerpts from pinned AOSP/Android sample implementations, with file hashes, source lines, adaptation notes and license attribution. Generation, repairs and implementation review receive the same saved bundle. Build downloads include `android-ui-guidelines.json` and `source-references.json`; a build report records their fingerprints and coverage. See [implementation learning](implementation-learning.md).

## Production server and service checks

Build once, then run the website and API in the same process:

```bash
npm run build
npm run doctor
npm start
```

`npm start` supervises the server, restarts after an unexpected exit and stops after five rapid failures to keep configuration errors visible. SIGINT/SIGTERM stops both supervisor and server.

The production URL is `http://127.0.0.1:4173`. Set `MELD_API_PORT` in the launch environment to choose another port; the production launcher pins 4173 by default instead of inheriting a development API port from `.env.local`. The server reads `frontend/.env.local` and uses the same saved accounts, projects and jobs as development. Rebuild after code changes; restart explicitly after an active job finishes. `npm run dev` remains the development entry point.

On macOS, development, production and the doctor share discovery of the standard Android Studio SDK and bundled JDK (or Homebrew JDK 17). Explicit SDK and Java settings take priority.

`GET /api/health` checks process liveness. `GET /api/ready` checks the website bundle, compiled pipeline and writable storage, returning 503 when a required component is unavailable. Run `npm run doctor -- --url http://127.0.0.1:4173` to check the actual HTML, API responses and server-side Codex availability as well as local dependencies. Java and adb checks identify build tools that need setup. Health responses contain component names, without local paths or credentials.

For a Linux user service, run `npm run service:install`, then `systemctl --user enable --now recast`. The generated unit pins the current Node executable, restarts after failures and writes logs to `journalctl --user -u recast -f`. Stop an existing development/preview listener before starting the service on that port. Use `systemctl --user restart recast` after deploying a completed build. For service startup without a login session, configure user lingering through the server administrator.

From a different computer, forward the server port with SSH (`ssh -L 4173:127.0.0.1:4173 user@server`) and open `http://127.0.0.1:4173` in that computer’s browser. The default listener stays on server loopback.

## Preview progress and content reuse

The preview reports persisted `preparing`, `generating` and `finalizing` stages, followed by `ready` or `failed`. CLI turn-start events advance the generating stage; image validation and saving advance finalization. The UI shows elapsed time and, after at least three recorded runs, the median recent generation time as an estimate. It does not invent a completion percentage.

Content reuse includes the project, outline revision, design text, actual base-reference image hash, parent image hash, edit history and renderer configuration version. Matching requests attach to the running task or reuse its validated PNG across reloads and backend restarts. Failed, interrupted or damaged results are generated again under a new request key. Request IDs remain idempotent; deliberate **Regenerate** sends `force: true` to bypass content reuse. Existing design history and approved image hashes are preserved.
