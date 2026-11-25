<p><img src="../frontend/public/favicon.svg" width="44" alt="Appkin" /></p>

# Project workspace and API

The default studio has three steps: **Describe your app → Review and customize → Get your app**. Its persistent sidebar shows the same app profile throughout. Confirmed listings, selected features, design revisions and Android builds stay with the same saved project.

## Add references or start with an idea

Describe the Android app in the workspace. Optionally add up to five references one at a time. Enter a known app name to confirm a Google Play match, or paste a listing link. Appkin reads the store listing you confirm and offers features you can select and customize. The same design workflow accepts a description without references.

`POST /api/reference-apps/lookup` accepts `{ query }` and returns app identities. `POST /api/reference-apps/add` accepts `{ appId }` and records the corresponding store listing and feature summary. The server keeps an immutable snapshot for each reference. The website accepts Google Play URLs only, and model inputs treat listing text as reference material.

To run the workspace, use the [quick start](../README.md#quick-start).

## Project and design API

Each project stores the brief, reference listings, chosen features, design revisions and builds. Mutations use the current `expectedVersion`. Actions also take a `requestKey` so retries can reuse a saved job.

| Action | Endpoint |
| --- | --- |
| Create or update the project from a description and optional references | `POST /api/workflow/import` |
| Write the editable design | `POST /api/projects/{id}/design` |
| Edit the current design directly | `PATCH /api/projects/{id}/high-level` |
| Describe a change and confirm it | `POST /api/projects/{id}/changes` then `POST /api/projects/{id}/decisions/{decisionId}/confirm` |
| Approve a design and build its APK | `POST /api/projects/{id}/approve-outline` |
| Rebuild a detailed revision | `POST /api/projects/{id}/builds` |
| Check the active job and saved versions | `GET /api/projects/{id}/latest-job` and `GET /api/projects/{id}/revisions` |

The import request carries a brief, the snapshot IDs for confirmed listings, and selected feature IDs with any user edits. Use empty snapshot and reference lists for a description-only project.

## Android builds

Community turns the approved high-level design into a detailed specification using the selected listing features and custom requirements. It uses listing evidence without downloading or analyzing reference APKs.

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

### Local Android verification

Approved-design verification prepares the pictured business state on the isolated QA emulator through real app controls. A bounded interaction routine can add example records, change their completion state and return to the target screen before capture. Each step saves its screenshot, accessibility hierarchy and actions. The independent visual gate then compares that APK-bound capture with the approved image; configured project-specific capture scripts take priority. Scene preparation stops when controls are unavailable or its interaction budget is exhausted.

Temporary model-capacity responses receive up to three attempts with short backoff. Each attempt retains its request and response; quota and configuration errors remain distinct from temporary capacity.

The personal-checklist acceptance harness is `frontend/tests/checklist-native.py`. Configure `MELD_NATIVE_SMOKE_PROJECT` with that case's project ID, `MELD_NATIVE_SMOKE_SCRIPT` with the script's absolute path, `MELD_NATIVE_SMOKE_ADB` with the ADB executable, `MELD_NATIVE_SMOKE_SERIAL` with an isolated QA emulator and `MELD_NATIVE_SMOKE_OUTPUT` with a local temporary directory. It verifies exact successive text entry, filtering, persistence, deletion, Undo and empty-input rejection. It clears only the generated package's QA data. The build worker binds its report to the APK hash and supplies the report and screenshots to implementation review. Missing required device evidence requests configuration; retry rebuilds the saved compiled source and collects evidence rather than rewriting unrelated app code.

Download the built APK from the app workspace and install it on a connected Android device with `adb install -r app.apk`.

Implementation follows the [Android Emulator command-line interface](https://developer.android.com/studio/run/emulator-commandline) and [ADB installation and screen capture commands](https://developer.android.com/tools/adb).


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
