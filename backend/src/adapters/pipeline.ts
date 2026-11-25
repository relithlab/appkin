import { conceptUiImages, type ConceptUi } from "../../../pipeline/src/concept-ui";
import { selectedModel, selectedModelConfig } from "../model-selection";
import { currentWorker, workerIsAlive, type WorkerOwner } from "../worker";
import path from "node:path";
import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { DesignService, pipelineRoot, z, json, write, exists, semanticHash, WorkbenchError, withLock } from "../../../pipeline/dist/src/integration.js";
import type { MarketApp } from "../../../shared/market";
import type { PipelineProgress } from "../../../shared/contracts";
import { HighLevelDocument } from "../high-level";
import { featureById } from "../../../shared/catalog";
import { SignalsStore } from "./signals";

const identifier = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/);
export const DesignInput = z.object({
  request_key: identifier,
  base_app_id: z.string().min(1).max(240).optional(),
  scan_ids: z.array(z.string().regex(/^scan-[a-f\d]{64}$/)).max(8),
  brief: z.object({ name: z.string().trim().min(1).max(60), audience: z.string().max(600), purpose: z.string().max(600), goal: z.string().max(600), style: z.enum(["warm", "sage", "ink"]), coreTasks: z.array(z.string().min(1).max(80)).min(1).max(12).optional(), requiredStates: z.array(z.enum(["normal", "empty", "no_results", "error", "delete_confirmation", "unsaved_changes"])).min(1).max(6).optional() }).strict(),
  preferences: z.array(z.object({ app_id: z.string().regex(/^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+$/), feature_ids: z.array(z.string().min(1).max(240)).max(20) }).strict()).max(40),
  requested_features: z.array(z.string().min(1).max(240)).max(100).default([]),
  approved_outline: z.object({ revision: identifier, document: HighLevelDocument }).strict().optional(),
  feature_requests: z.array(z.object({ id: z.string().min(1).max(240), name: z.string().trim().min(1).max(120), description: z.string().max(1000) }).strict()).max(100).default([]),
}).strict();
export type DesignInputValue = z.infer<typeof DesignInput>;
export type PipelineJob = { worker?: WorkerOwner; id: string; design_id: string; input: DesignInputValue; signature: string;
  status: "queued" | "running" | "waiting_inputs" | "waiting_user" | "succeeded" | "failed"; phase: string;
  created_at: string; updated_at: string; reference_apps: { appId: string; title: string; rank: number }[];
  approvedConcept?: z.infer<typeof ConceptUi>; execution?: "listing"; progress?: PipelineProgress; result?: Awaited<ReturnType<DesignService["get"]>>; error?: { code: string; message: string }; cli_exit_code?: number | null };
export type PipelineRunner = (request: { run: string; brief: string; market: string; config: string }) => Promise<number | null>;
export type PipelineOptions = { directory: string; config?: string; runner?: PipelineRunner };

export function processPipelineRunner(): PipelineRunner {
  return async input => {
    const selection = selectedModel();
    let config = input.config;
    let executionSelection = selection;
    if (selection) {
      config = path.join(path.dirname(input.run), "selected-model.config.json");
      // A resumed detailed run retains its original model configuration.
      // Its fingerprint and validated cached stages must stay reproducible.
      if (!(await exists(config))) await write(config, selectedModelConfig(await json(input.config), selection));
      const saved = await json(config);
      executionSelection = { provider: saved.provider, model: saved.model, effort: saved.reasoning_effort };
    }
    const output = path.join(path.dirname(input.run), "execution.log");
    const handle = await fs.open(output, "a");
    try {
      return await new Promise<number | null>((resolve, reject) => {
        const child = spawn(process.execPath, ["--import", "tsx", "src/listing-design.ts", "--run", input.run, "--brief", input.brief, "--listings", input.market, "--config", config], {
          cwd: pipelineRoot, env: { ...process.env, ...(executionSelection ? { MELD_MODEL_SELECTION: JSON.stringify(executionSelection) } : {}) }, stdio: ["ignore", handle.fd, handle.fd],
        });
        const stop = () => child.kill("SIGTERM");
        const cleanup = () => { process.off("SIGTERM", stop); process.off("SIGINT", stop); };
        process.once("SIGTERM", stop); process.once("SIGINT", stop);
        child.once("error", error => { cleanup(); reject(error); });
        child.once("close", code => { cleanup(); resolve(code); });
      });
    } finally { await handle.close(); }
  };
}
export class PipelineJobs {
  private tail: Promise<unknown> = Promise.resolve();
  constructor(readonly service: DesignService, readonly signals: SignalsStore, readonly options: PipelineOptions) {}
  file(id: string) {
    if (!/^pipeline-[a-f\d-]{36}$/.test(id)) throw new WorkbenchError("invalid_job", "Invalid pipeline job.");
    return path.join(this.options.directory, `${id}.json`);
  }
  async get(id: string): Promise<PipelineJob> {
    try {
      const job: PipelineJob = await json(this.file(id));
      const run = path.join(this.options.directory, id, "listing-design", "run.json");
      if (job.execution === "listing" && job.progress && await exists(run)) {
        const state = await json(run);
        job.progress.modelCalls = state.calls?.length || 0;
      }
      if (job.status === "failed" && job.progress) {
        const current = job.progress.steps.find(step => step.id === job.progress!.stage);
        if (current) current.status = "failed";
      }
      return job;
    } catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new WorkbenchError("not_found", "This design request was not found.", 404); throw error; }
  }
  async recover() {
    await fs.mkdir(this.options.directory, { recursive: true });
    for (const file of await fs.readdir(this.options.directory)) {
      if (!/^pipeline-[a-f\d-]{36}\.json$/.test(file)) continue;
      const job = await this.get(file.slice(0, -5));
      if (!["queued", "running"].includes(job.status) || workerIsAlive(job.worker)) continue;
      if (await exists(path.join(this.service.store.directory(job.design_id), "manifest.json"))) {
        job.result = await this.service.get(job.design_id); job.status = "succeeded"; job.phase = "Your design is ready.";
      } else { job.status = "failed"; job.error = { code: "interrupted", message: "The design request was interrupted. Your choices are saved; retry to continue." }; }
      job.updated_at = new Date().toISOString(); await write(this.file(job.id), job);
    }
  }
  async submit(input: DesignInputValue, preparation?: { approvedConcept?: z.infer<typeof ConceptUi> }) {
    await conceptUiImages(preparation?.approvedConcept);
    const scans = await Promise.all(input.scan_ids.map(id => this.signals.read(id)));
    if (new Set(input.scan_ids).size !== input.scan_ids.length) throw new WorkbenchError("invalid_input", "Choose each scan only once.");
    const all = new Map<string, MarketApp>();
    for (const scan of scans) for (const app of scan.apps) if (!app.retained && !all.has(app.appId)) all.set(app.appId, app);
    if (input.base_app_id && !all.has(input.base_app_id)) throw new WorkbenchError("invalid_base_app", "Choose a base app from the current reference apps.", 422);
    const preferences = new Map(input.preferences.map(p => [p.app_id, p.feature_ids]));
    if (preferences.size !== input.preferences.length) throw new WorkbenchError("invalid_input", "Choose each reference app only once.");
    const described = new Map(input.feature_requests.map(feature => [feature.id, feature]));
    if (described.size !== input.feature_requests.length) throw new WorkbenchError("invalid_feature", "Describe each requested feature only once.");
    const hasFeature = (id: string, appId?: string) => Object.hasOwn(featureById, id) || (described.has(id) && (!appId || id.startsWith(`${appId}:`)));
    if (input.requested_features.some(id => !hasFeature(id))) throw new WorkbenchError("invalid_feature", "A requested feature is no longer available.");
    for (const preference of input.preferences) {
      if (!all.has(preference.app_id)) throw new WorkbenchError("stale_reference", "A selected app is outside these market results. Refresh your app selection.", 409);
      if (preference.feature_ids.some(id => !hasFeature(id, preference.app_id))) throw new WorkbenchError("invalid_feature", "A selected feature is no longer available.");
    }
    if (new Set([...preferences.keys(), ...(input.base_app_id ? [input.base_app_id] : [])]).size > 5) throw new WorkbenchError("too_many_references", "Choose at most five reference apps, including the base app.");
    const apps = [...all.values()].slice(0, 5);
    return withLock(path.join(this.options.directory, "submit.lock"), async () => {
      const indexFile = path.join(this.options.directory, "index.json"); const index = await exists(indexFile) ? await json(indexFile) : {};
      const signature = semanticHash(preparation ? { input, preparation } : input);
      if (Object.hasOwn(index, input.request_key)) {
        if (index[input.request_key].signature !== signature) throw new WorkbenchError("idempotency_conflict", "This request ID was used for different choices.", 409);
        return this.get(index[input.request_key].id);
      }
      const job: PipelineJob = { worker: currentWorker(), id: `pipeline-${randomUUID()}`, design_id: `design-${randomUUID()}`, input, signature, ...preparation,
        status: "queued", phase: "Preparing your detailed design…", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), reference_apps: apps.map(a => ({ appId: a.appId, title: a.title, rank: a.rank })) };
      await write(this.file(job.id), job); await write(path.join(this.options.directory, job.id, "market.json"), { classification: "market_signals", scans, apps, base_app_id: input.base_app_id, preferences: input.preferences, feature_requests: input.feature_requests, limitations: ["Reference context comes from user-selected store listings."] });
      index[input.request_key] = { signature, id: job.id }; await write(indexFile, index);
      this.enqueue(job, apps); return job;
    }, 1000);
  }
  async resume(id: string) {
    return withLock(path.join(this.options.directory, "resume.lock"), async () => {
      const job = await this.get(id);
      if (job.status !== "failed") return job;
      if (!job.input.approved_outline) throw new WorkbenchError("outline_required", "Approve your app plan before building.", 409);
      const market = await json(path.join(this.options.directory, job.id, "market.json"));
      if (job.status === "failed") await write(path.join(this.options.directory, job.id, `failed-attempt-${Date.now()}.json`), job);
      job.worker = currentWorker(); job.status = "queued"; job.phase = "Continuing from your saved progress…"; delete job.error; await write(this.file(id), job);
      this.enqueue(job, market.apps); return job;
    }, 1000);
  }
  private enqueue(job: PipelineJob, apps: MarketApp[]) {
    this.tail = this.tail.then(async () => {
      job.worker = currentWorker(); job.status = "running"; await write(this.file(job.id), job);
      try { await this.runListingDesign(job, apps); }
      catch (error) {
        const failure = error as WorkbenchError;
        job.status = "failed"; job.error = { code: failure.code || "design_failed", message: failure.message };
        if (job.progress) {
          const step = job.progress.steps.find(item => item.id === job.progress!.stage);
          if (step) step.status = "failed";
        }
      } finally { job.updated_at = new Date().toISOString(); await write(this.file(job.id), job); }
    }).catch(() => undefined);
  }
  private async runListingDesign(job: PipelineJob, apps: MarketApp[]) {
    if (!job.input.approved_outline) throw new WorkbenchError("outline_required", "Approve your app plan before building.", 409);
    const directory = path.join(this.options.directory, job.id);
    const run = path.join(directory, "listing-design");
    const { document } = job.input.approved_outline;
    const base = apps.find(app => app.appId === job.input.base_app_id);
    const brief = {
      project_name: job.input.brief.name, target_users: job.input.brief.audience || "Personal use",
      core_tasks: document.features.map(feature => feature.title),
      ...(job.input.brief.requiredStates ? { required_states: job.input.brief.requiredStates } : {}),
      max_features: 5, max_navigation: 3, offline_only: true,
      implementation: "Android Kotlin / Jetpack Compose", excluded: ["accounts", "cloud sync"],
      scope: "Implement the approved high-level design. Preserve its features, flows, appearance, choices, and exclusions. Use the supplied listings only as context for the user's approved choices.",
      market_signals: {
        classification: "user_supplied_listings",
        approved_high_level: job.input.approved_outline,
        ...(job.approvedConcept ? { approved_concept: job.approvedConcept } : {}),
        ...(base ? { foundation: { app_id: base.appId, title: base.title, purpose: base.summary } } : {}),
      },
    };
    const marketFile = path.join(directory, "listing-input.json");
    const briefFile = path.join(directory, "listing-brief.json");
    const market = { classification: "user_supplied_listings", reference_apps: apps };
    await write(marketFile, market);
    await write(briefFile, brief);
    job.execution = "listing";
    job.progress = { stage: "merge", apps: [], steps: [{ id: "merge", label: "Prepare your detailed design", status: "running" }, { id: "document", label: "Save your design", status: "pending" }] };
    job.phase = "Preparing your detailed design…";
    await write(this.file(job.id), job);
    const config = this.options.config || path.join(pipelineRoot, "config/runtime.pipeline.json");
    const runner = this.options.runner || processPipelineRunner();
    job.cli_exit_code = await runner({ run, brief: briefFile, market: marketFile, config });
    if (job.cli_exit_code !== 0) throw new WorkbenchError("design_review_failed", "The detailed design needs another pass. Your choices are saved.", 422);
    const review = await json(path.join(run, "synthesis/design-review.json"));
    if (!review.passed || review.issues.some((issue: { severity: string }) => issue.severity === "blocking")) throw new WorkbenchError("design_review_failed", "The detailed design needs another pass.", 422);
    job.progress.steps[0].status = "completed";
    job.progress.steps[1].status = "running";
    job.progress.stage = "document";
    job.phase = "Saving your design…";
    await write(this.file(job.id), job);
    job.result = await this.service.initialize(job.design_id, run, await json(config));
    await write(path.join(this.service.store.directory(job.design_id), "market-handoff.json"), market);
    job.status = "succeeded";
    job.phase = "Your design is ready.";
    job.progress.stage = "complete";
    job.progress.steps[1].status = "completed";
  }
  async idle() { await this.tail; }
}
