# Interactive design documents

The new default workspace and project-based routes are documented in [project-workflow.md](project-workflow.md). This document describes the underlying design engine and compatibility endpoints, which remain available behind the backend on the frontend’s `/api` proxy.

The design workflow is integrated into the workspace **Review** page. The detailed developer design remains authoritative. A model generates a shorter English explanation for ordinary users; changes become proposals that require confirmation before updating the detailed design. This checkout now lives directly at the workspace root, without a nested `repo/` folder.

## Run

Use Node **24** (minimum 22.19). From the repository root:

```bash
scripts/dev.sh --no-open
```

The script installs both packages and the market scanner. The frontend’s `dev`, `build` and `preview` commands compile the pipeline package first. For manual setup:

```bash
npm --prefix pipeline ci
npm --prefix frontend ci
npm --prefix frontend run dev
```

Open http://127.0.0.1:4173. Pick domains, select preferences, and continue to Review. **Generate design** saves the server’s market evidence and starts the APK analysis task. After a design exists, use settings or ordinary text, review the proposed changes, and confirm the selected suggestions.

## Notes example

Import an existing completed analysis run without changing its files:

```bash
cd pipeline
npm run import -- --run /path/to/completed-run --id notes \
  --implementation /path/to/android/docs/source-design.json \
  --screenshots /path/to/android/docs/screenshots
```

Set `MELD_DESIGN_EXAMPLE=notes` in `frontend/.env.local` and restart Recast. **Open Notes example** opens the generated explanation. The direct link is http://127.0.0.1:4173/?design=notes#/review and does not require selecting a sample app first. An imported example is explicitly separate from the current market selection.

The saved Notes example uses Notally, Fossify Notes and Markor as its references. Its implementation design hash associates the baseline with the Android app. Design changes create a new revision and update the implementation status.

## Market → pipeline

`server/market.ts` publishes each successful scan through `SignalsStore`. The browser receives a `scanId`; it sends IDs to resolve the stored evidence. Saved snapshots retain rankings, titles, metrics, observation times, collection status and warnings. Source records distinguish store descriptions, user preferences and APK observations.

For one domain, all ranked apps, up to five, are passed to the analysis task. Multiple-domain results are deduplicated and limited to five, prioritizing explicitly selected references, then score, rank and package ID. Every scan remains in the handoff. More than five explicitly selected references requires a smaller selection.

Set `MELD_APK_DIR=/path/to/reference-apks`, with one standalone `<package.name>.apk` per reference. The project backend can also acquire references automatically. Configure pinned REA tools with `npm --prefix pipeline run setup` or `MELD_PIPELINE_TOOL_ROOT`. Package names and hashes bind the APKs to the selected handoff.

The analysis engine in `pipeline/` accepts one to five APKs. It collects static evidence, builds specifications, compares features, records choices and generates the developer design. Whole-design review validates the result before import.

## Frontend/backend contract

All routes use the same local server under `/api/design`. They are available in both Vite development and preview mode. Model work returns `202` with a persisted job; poll until `succeeded`, `failed`, or `waiting_inputs`.

| Route | Meaning |
| --- | --- |
| `GET /status` | Model availability and optional example ID |
| `POST /pipeline` | Server scan IDs + brief + feature preferences → analysis task |
| `POST /pipeline/{jobId}/resume` | Recheck missing reference files or resume an interrupted task |
| `GET /jobs/{jobId}` | Persisted progress, result or failure |
| `GET /designs/{id}` | Read current document, settings, artifacts and implementation status |
| `GET /designs/{id}?revision={rev}` | Read a historical version |
| `POST /designs/{id}/changes` | Interpret free text and/or structured edits into a proposal |
| `GET /designs/{id}/changes/{changeId}` | Read the saved, hash-verified proposal |
| `POST /designs/{id}/changes/{changeId}/apply` | Apply only confirmed change IDs |
| `GET /designs/{id}/references/{refId}?kind=feature&revision={rev}` | Resolve an exact developer reference |
| `GET /designs/{id}/revisions` | Read version history and provenance |
| `POST /designs/{id}/restore` | Create a new version with historical content |
| `GET /designs/{id}/build-input` | Export the authoritative approved design for app generation |
| `GET /designs/{id}/revisions/{rev}/artifacts/{name}` | Read a hash-verified artifact |

Pipeline input also accepts `feature_requests`: bounded `{id, name, description}` objects for selected store-listing features. Their IDs may include the package name and need not match the older sample catalog. They are user preferences, kept separately from server-owned market snapshots and APK findings. App-specific selections must refer to that app's feature ID prefix. Existing sample-ID clients remain compatible.

Example change request:

```json
{
  "base_revision": "v0001-example",
  "idempotency_key": "request-001",
  "text": "Pin important notes and use a deep green accent.",
  "edits": [{ "control_id": "primary-color", "value": "#246B4A" }]
}
```

A successful proposal returns `plan.disposition`: `proposal`, `clarification`, or `no_change`. Render each change’s `before`, `after`, `reason`, `impacts`, `refs` and dependencies. Confirm with `base_revision`, a new `idempotency_key`, and `selected_change_ids` taken from that proposal. Clarification answers become a new request; unrelated input has no apply action. Cancel does not publish a revision.

Use a unique key per action and the same body/key for retries. Reusing a key with different content fails. Stale revisions fail with `stale_revision`; refresh and request a new proposal. History is immutable; restoration creates another version. The browser persists design/job/proposal pointers and preserves free text through reloads. API request schemas are Zod objects in `pipeline/src/workbench/schemas.ts` and `frontend/server/pipeline.ts`; client types are in `frontend/src/design.ts`.

## App-generation boundary

`build-input` exports the confirmed detailed JSON, brief, choices, revision/hash, market handoff and implementation status. Coding and build workers consume this contract. `in_sync`, `pending_update` and `untracked` describe the design-to-implementation relationship. **Export approved design** downloads it.

The interactive design stage hands approved revisions to the Android coding/build worker. The project workspace links its detailed design, APK and reports.

## Storage and checks

All generated data stays in ignored `frontend/.meld-cache/`: `signals/` contains immutable scan snapshots; `pipeline/` contains requests, APK checks and analysis runs; `designs/<id>/` contains source snapshots, model attempts, proposals and immutable revisions. Model credentials stay on the server. The default design provider uses the existing Claude Code CLI login; no browser API key is required.

Proposals are compiled and checked **before** being shown. Confirmation applies those exact selected operations, validates references/choices/flows/acceptance/contrast, reviews consistency, and regenerates the readable projection. Blocking issues leave the current design intact. Jobs reconcile committed receipts after interruption. Original APK analysis and Android source are preserved. Model review assists validation; it is not proof of runtime behavior.

```bash
npm --prefix pipeline test
npm --prefix frontend test
./.venv/bin/python -m pip install -e '.[test]'
./.venv/bin/python -m unittest discover -s tests -v
```

Unit/API/browser tests cover design state, proposals, confirmation and revision integrity. `frontend/tests/design-live.mjs` exercises the React UI, backend and Codex with a green-accent change in the Notes workspace. Screenshots and reports go to `frontend/qa-screenshots/design/`. Enable live store checks with `MELD_LIVE_MARKET=1`.

The recorded validation passed 42 pipeline tests, 27 scanner tests, 80 frontend/API tests and the production build. The live Notes workflow used seven Codex calls to generate, review, change and re-explain the design. Confirmation published revision 2 with a green accent; both saved revisions validate and preserve their source hashes.
