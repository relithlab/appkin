import path from "node:path";
import { promises as fs } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { z, json, write, exists, fileSha, WorkbenchError } from "../../pipeline/dist/src/integration.js";
import { ConceptUi, conceptUiImages } from "../../pipeline/src/concept-ui";
import { modelJson } from "./model";

const run = promisify(execFile);
const contractCacheVersion = "v2";
const Bounds = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), width: z.number().positive().max(1), height: z.number().positive().max(1) }).strict()
  .refine(b => b.x + b.width <= 1.001 && b.y + b.height <= 1.001, "Region exceeds the reference image");
const Design = z.object({
  sceneId: z.string().regex(/^[a-z][a-z0-9-]{0,59}$/),
  state: z.string().min(1).max(1000),
  elements: z.array(z.object({ id: z.string().regex(/^[a-z][a-z0-9-]{0,59}$/), role: z.enum(["toolbar", "illustration", "text", "control", "progress"]), bounds: Bounds, requiredInViewport: z.boolean(), treatment: z.string().min(1).max(600) }).strict()).min(1).max(24),
  illustrations: z.array(z.object({ id: z.string().regex(/^[a-z][a-z0-9-]{0,59}$/), bounds: Bounds, treatment: z.string().min(1).max(500) }).strict()).max(6),
  palette: z.array(z.object({ role: z.string().min(1).max(60), color: z.string().regex(/^#[a-fA-F0-9]{6}$/) }).strict()).min(2).max(12),
  typography: z.array(z.object({ role: z.string().min(1).max(60), sizeToWidth: z.number().positive().max(.25), weight: z.number().int().min(100).max(900) }).strict()).max(10),
  adaptations: z.array(z.string().max(600)).max(8),
}).strict();
export const ConceptFidelity = z.object({
  version: z.literal(1), concept: ConceptUi, designHash: z.string(),
  reference: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }).strict(),
  asset: z.object({ path: z.literal("app/src/main/assets/meld-approved-concept.png"), sha256: z.string().regex(/^[a-f0-9]{64}$/) }).strict(),
  design: Design,
}).strict();
export type ConceptFidelityT = z.infer<typeof ConceptFidelity>;

export const FidelityReview = z.object({
  verdict: z.enum(["pass", "fail", "unknown"]),
  scores: z.object({ layout: z.number().min(0).max(100), artwork: z.number().min(0).max(100), palette: z.number().min(0).max(100), typography: z.number().min(0).max(100), controls: z.number().min(0).max(100) }).strict(),
  requiredControlsVisible: z.boolean(),
  criticalMismatches: z.array(z.string().max(1200)).max(12),
  repairInstructions: z.array(z.string().max(1600)).max(12),
  observations: z.array(z.string().max(1000)).min(1).max(12),
}).strict();
export type FidelityReviewT = z.infer<typeof FidelityReview>;
export function fidelityReviewPassed(review: FidelityReviewT) {
  return review.verdict === "pass" && review.requiredControlsVisible && !review.criticalMismatches.length &&
    Object.values(review.scores).every(score => score >= 85) && review.scores.artwork >= 90;
}

export async function pngInfo(file: string) {
  const stat = await fs.lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 12 * 1024 * 1024) throw new WorkbenchError("concept_evidence_invalid", "Invalid concept comparison image.", 422);
  const bytes = await fs.readFile(file);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) || bytes.toString("ascii", 12, 16) !== "IHDR") throw new WorkbenchError("concept_evidence_invalid", "Concept comparison requires PNG images.", 422);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

export async function pinConceptFidelity(directory: string, source: string, value: unknown, designHash: string, ask = modelJson): Promise<ConceptFidelityT | null> {
  if (!value) return null;
  const concept = ConceptUi.parse(value);
  await conceptUiImages(concept);
  const file = path.join(directory, "concept-fidelity.json");
  let contract: ConceptFidelityT;
  if (await exists(file)) {
    contract = ConceptFidelity.parse(await json(file));
    if (contract.concept.sha256 !== concept.sha256 || contract.concept.id !== concept.id || contract.designHash !== designHash) throw new WorkbenchError("concept_changed", "The approved UI target changed. Start a new build.", 409);
  } else {
    const reference = await pngInfo(concept.path);
    const cache = path.join(path.dirname(concept.path), "fidelity-contracts", `${contractCacheVersion}-${concept.sha256}.json`);
    let design: z.infer<typeof Design>;
    if (await exists(cache)) {
      if ((await fs.lstat(cache)).isSymbolicLink()) throw new WorkbenchError("concept_asset_invalid", "Redirected visual contract cache.", 422);
      const saved = z.object({ sha256: z.literal(concept.sha256), design: Design }).strict().parse(await json(cache));
      design = saved.design;
    } else {
      design = Design.parse(await ask(path.join(directory, "model"), "concept-contract", "Translate the attached user-approved app UI into a concise binding visual implementation contract. Coordinates are normalized to the entire image including system bars. Identify every major region and required visible control, exact color roles, and typography sizes as fractions of image width. Identify reusable decorative illustration regions only: crop tightly around the actual artwork, excluding text, input fields and buttons. Never designate the entire screenshot as an illustration. The original PNG will be packaged unchanged; native code must region-decode the illustration, and implement all text and controls as real UI. Describe the pictured business state without demanding literal example data. Counts, dates, streaks, chart values and other time-dependent sample values are layout placeholders, never required target data. The target state must be achievable from a fresh install on any calendar date using visible controls, without future-dated records. Do not redesign the target. Note essential Android touch-target and system-bar adaptations, preserving visual centers and hierarchy.", { reference }, Design, 8000, "low", 240000, undefined, undefined, undefined, [concept.path]));
    }
    if (design.illustrations.some(a => a.bounds.width * a.bounds.height > .65)) throw new WorkbenchError("concept_asset_invalid", "Illustration regions must not contain the full UI.", 422);
    if (new Set(design.elements.map(e => e.id)).size !== design.elements.length || new Set(design.illustrations.map(e => e.id)).size !== design.illustrations.length) throw new WorkbenchError("concept_asset_invalid", "Visual contract IDs must be distinct.", 422);
    if (!await exists(cache)) await write(cache, { sha256: concept.sha256, design });
    contract = ConceptFidelity.parse({ version: 1, concept, designHash, reference, asset: { path: "app/src/main/assets/meld-approved-concept.png", sha256: concept.sha256 }, design });
    await write(file, contract);
  }
  const asset = path.join(source, contract.asset.path);
  await fs.mkdir(path.dirname(asset), { recursive: true });
  await fs.copyFile(concept.path, asset);
  if (await fileSha(asset) !== contract.asset.sha256) throw new WorkbenchError("concept_asset_changed", "Packaged illustration source does not match the approved image.", 409);
  return contract;
}

export const conceptFidelityInstructions = "\n# Approved concept fidelity\nWhen conceptFidelity is supplied, its pinned design is a binding visual contract. Match normalized region positions, relative sizes, palette, font hierarchy and all required controls at the reference viewport. Package asset paths are already supplied. Decode the specified illustration crop from assets/meld-approved-concept.png; preserve the original illustration pixels rather than drawing a simpler tree, icon or placeholder. A full screenshot behind invisible hit targets is prohibited: use real text, native controls, navigation and live values. Read/decode large bitmaps off the main thread once and cache bounded results. Maintain usable touch targets around the specified visual centers. Adapt compact windows without removing required controls; validate reference-viewport fidelity independently from functional correctness. Visual mismatch cannot be waived as optional polish in the dedicated concept gate.";

export async function verifyPackagedConceptAsset(contract: ConceptFidelityT, apk: string) {
  let bytes: Buffer;
  try { bytes = (await run("unzip", ["-p", apk, "assets/meld-approved-concept.png"], { encoding: "buffer", timeout: 30000, maxBuffer: 12 * 1024 * 1024 })).stdout; }
  catch { throw new WorkbenchError("concept_asset_missing", "The APK does not contain the approved illustration source.", 422); }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (sha256 !== contract.asset.sha256) throw new WorkbenchError("concept_asset_changed", "The illustration packaged inside the APK differs from the approved image.", 409);
  return { path: "assets/meld-approved-concept.png", sha256, bytes: bytes.length };
}

export type ConceptCapture = { path: string; apkSha256: string; sceneId: string; origin: "native-scenario" | "cold-start" };
export function referenceCaptureSize(reference: { width: number; height: number }) {
  const scale = Math.min(1, 2048 / Math.max(reference.width, reference.height));
  return { width: Math.round(reference.width * scale), height: Math.round(reference.height * scale) };
}
/** Resize only the configured test emulator, restoring any previous override. */
export async function withConceptViewport<T>(adb: string, serial: string, reference: { width: number; height: number }, directory: string, capture: () => Promise<T>, command = run): Promise<T> {
  if (!/^emulator-\d+$/.test(serial)) throw new WorkbenchError("concept_capture_configuration", "Configure an isolated test emulator for approved-design capture.", 503);
  const target = referenceCaptureSize(reference);
  let before: string;
  try { before = String((await command(adb, ["-s", serial, "shell", "wm", "size"], { timeout: 10000 })).stdout); }
  catch { throw new WorkbenchError("concept_capture_unavailable", "Start the configured Android capture emulator before building an approved design.", 503); }
  const override = before.match(/Override size:\s*(\d+x\d+)/)?.[1];
  const current = override || before.match(/Physical size:\s*(\d+x\d+)/)?.[1];
  if (!current) throw new WorkbenchError("concept_capture_configuration", "Cannot establish the emulator viewport.", 503);
  const requested = `${target.width}x${target.height}`, changed = current !== requested;
  await write(path.join(directory, "viewport.json"), { reference, capture: target, previousSize: current, previousOverride: override || null, restoreAfterCapture: changed });
  try {
    if (changed) await command(adb, ["-s", serial, "shell", "wm", "size", requested], { timeout: 10000 });
    return await capture();
  } finally {
    if (changed) await command(adb, ["-s", serial, "shell", "wm", "size", override || "reset"], { timeout: 10000 });
  }
}
export async function captureConceptScenario(config: { script: string; adb: string; serial: string }, apk: string, packageId: string, directory: string): Promise<ConceptCapture> {
  await fs.mkdir(directory, { recursive: true });
  const env = { ...process.env, MELD_ANDROID_ADB: config.adb, MELD_ANDROID_SERIAL: config.serial, MELD_NATIVE_QA_OUTPUT: directory };
  for (const key of Object.keys(env)) if (/API_KEY|ACCESS_TOKEN|AUTH_TOKEN/.test(key)) delete env[key as keyof typeof env];
  try {
    const result = await run("python3", ["-u", config.script, apk, packageId], { env, timeout: 180000, maxBuffer: 200000 });
    await fs.writeFile(path.join(directory, "capture.log"), result.stdout + result.stderr);
  } catch (error) {
    const failure = error as { stdout?: string; stderr?: string };
    const details = (failure.stdout || "") + (failure.stderr || String(error));
    await fs.writeFile(path.join(directory, "capture.log"), details);
    if (/\nAssertionError:/.test(details)) throw new Error(`Actual approved-design scenario failed. ${details.slice(-5000)}`);
    throw new WorkbenchError("concept_capture_failed", `Concept scenario capture failed; fix its selectors/device before retrying. ${details.slice(-1600)}`, 503);
  }
  const record = z.object({ apkSha256: z.string().regex(/^[a-f0-9]{64}$/), packageId: z.literal(packageId), sceneId: z.string(), image: z.literal("home.png") }).strict().parse(await json(path.join(directory, "capture.json")));
  if (record.apkSha256 !== await fileSha(apk)) throw new WorkbenchError("concept_evidence_mismatch", "Scenario capture belongs to another APK.", 409);
  const file = path.join(directory, record.image);
  await pngInfo(file);
  return { path: file, apkSha256: record.apkSha256, sceneId: record.sceneId, origin: "native-scenario" };
}
export async function captureConceptHome(adb: string, serial: string, apk: string, packageId: string, directory: string, sceneId: string): Promise<ConceptCapture> {
  if (!/^emulator-\d+$/.test(serial) || !/^com\.meld\.apps\.p[a-f0-9]+$/.test(packageId)) throw new WorkbenchError("concept_capture_configuration", "Use a configured Android emulator and isolated generated package for concept verification.", 503);
  const command = (...args: string[]) => run(adb, ["-s", serial, ...args], { timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
  try { await command("get-state"); } catch { throw new WorkbenchError("concept_capture_unavailable", "Approved designs require actual APK screenshots. Start the configured Android emulator or set MELD_CONCEPT_SERIAL before building.", 503); }
  await command("install", "-r", apk);
  await command("shell", "input", "keyevent", "KEYCODE_WAKEUP");
  await command("shell", "wm", "dismiss-keyguard");
  await command("shell", "am", "force-stop", packageId);
  await command("shell", "am", "start", "-n", `${packageId}/generated.MainActivity`);
  await new Promise(resolve => setTimeout(resolve, 2500));
  const installed = (await command("shell", "pm", "path", packageId)).stdout.trim().replace(/^package:/, "");
  const actual = (await command("shell", "sha256sum", installed)).stdout.trim().split(/\s+/)[0];
  const apkSha256 = await fileSha(apk);
  if (actual !== apkSha256) throw new WorkbenchError("concept_apk_changed", "Installed app differs from this build.", 409);
  const capture = await run(adb, ["-s", serial, "exec-out", "screencap", "-p"], { encoding: "buffer", timeout: 30000, maxBuffer: 16 * 1024 * 1024 });
  await fs.mkdir(directory, { recursive: true });
  const target = path.join(directory, "home.png");
  await fs.writeFile(target, capture.stdout);
  const result: ConceptCapture = { path: target, apkSha256, sceneId, origin: "cold-start" };
  await write(path.join(directory, "capture.json"), { ...result, screenshotSha256: await fileSha(target) });
  return result;
}

export async function reviewConceptFidelity(contract: ConceptFidelityT, apk: string, candidate: ConceptCapture, directory: string, ask = modelJson) {
  await conceptUiImages(contract.concept);
  const apkSha256 = await fileSha(apk);
  if (candidate.apkSha256 !== apkSha256 || candidate.sceneId !== contract.design.sceneId) throw new WorkbenchError("concept_evidence_mismatch", "Concept screenshot is not bound to this APK and scene.", 409);
  const viewport = await pngInfo(candidate.path), screenshotSha256 = await fileSha(candidate.path);
  const reference = contract.reference;
  if (Math.abs(viewport.width / viewport.height / (reference.width / reference.height) - 1) > .03) {
    await write(path.join(directory, "viewport-mismatch.json"), { reference, candidate: viewport, apkSha256, screenshotSha256 });
    throw new WorkbenchError("concept_viewport_mismatch", `Capture the approved design at a matching viewport (${reference.width}×${reference.height}, aspect ${(reference.width / reference.height).toFixed(4)}). A mismatched viewport cannot establish visual fidelity.`, 422);
  }
  const review = FidelityReview.parse(await ask(directory, "concept-review", "Compare image 1 (the approved visual target) with image 2 (the ACTUAL Android APK capture). Evaluate only the declared target scene. Ignore OS clock/battery/network and literal example task names/numbers, but not missing controls, changed hierarchy, omitted daily-goal progress, extra scrolling to required visible content, artwork substitutions or materially different geometry. Assess each rubric 0–100: layout, artwork, palette, typography, controls. These are rubric scores, not measured pixel similarity. Target pass requires all >=85, artwork >=90, every required control visible and no critical mismatch. Detailed illustration replaced by flat circles/icons MUST fail artwork. Screenshot-as-app tricks or nonfunctional baked-in UI MUST fail; the illustration crop alone may reuse original pixels. Native-scenario captures supply the named state; cold starts must visibly show an equivalent state, otherwise verdict unknown. Respect minor documented Android touch-area/system-inset adaptations. State actionable region-by-region repairs rather than redesigning. Visual mismatches are blocking in this gate independently of functional review. Never declare pass from source or unit tests without the two images.", { contract, capture: { ...candidate, path: undefined, viewport, screenshotSha256 }, requiredScores: { each: 85, artwork: 90 } }, FidelityReview, 10000, "medium", 300000, undefined, undefined, undefined, [contract.concept.path, candidate.path]));
  if (await fileSha(candidate.path) !== screenshotSha256 || await fileSha(contract.concept.path) !== contract.concept.sha256) throw new WorkbenchError("concept_evidence_changed", "Comparison images changed while being reviewed. Capture this APK again.", 409);
  const report = { version: 1, passed: fidelityReviewPassed(review), conceptSha256: contract.concept.sha256, apkSha256, screenshotSha256, sceneId: candidate.sceneId, reference, viewport, review, scope: "Vision rubric for the approved scene at matched viewport; not a pixel-identity metric or verification of unpictured app states." };
  await write(path.join(directory, "concept-fidelity-report.json"), report);
  await writeConceptComparison(contract, apk, candidate, report, directory);
  return report;
}

export async function writeConceptComparison(contract: ConceptFidelityT, apk: string, candidate: ConceptCapture, report: { passed: boolean; review: FidelityReviewT; scope: string; apkSha256: string; conceptSha256: string; screenshotSha256: string }, directory: string): Promise<void> {
  if (report.passed !== fidelityReviewPassed(report.review) || report.apkSha256 !== await fileSha(apk) || report.conceptSha256 !== contract.concept.sha256 || await fileSha(contract.concept.path) !== report.conceptSha256 || await fileSha(candidate.path) !== report.screenshotSha256) throw new WorkbenchError("concept_evidence_mismatch", "Cannot render a comparison for mismatched evidence.", 409);
  const review = report.review, apkSha256 = report.apkSha256;
  const escape = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  const targetImage = (await fs.readFile(contract.concept.path)).toString("base64"), actualImage = (await fs.readFile(candidate.path)).toString("base64");
  await fs.writeFile(path.join(directory, "concept-comparison.html"), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Approved design comparison</title><style>*{box-sizing:border-box}body{margin:0;background:#fafbf8;color:#20372d;font:16px/1.6 system-ui,sans-serif}main{max-width:1120px;margin:auto;padding:32px 24px}h1{margin-bottom:8px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:24px}figure{margin:0;background:#edf1e9;padding:20px;border-radius:16px}figcaption{font-weight:650;margin-bottom:16px}img{display:block;width:100%;height:auto}small{color:#68776b;overflow-wrap:anywhere}ul{padding-left:24px}@media(max-width:650px){.pair{grid-template-columns:1fr}}</style><main><h1>${report.passed ? "Approved design comparison passed" : "Design corrections required"}</h1><p>Approved target and actual Android APK, at matching viewport proportions.</p><div id="screens" class="pair"><figure><figcaption>Approved design</figcaption><img src="data:image/png;base64,${targetImage}" alt="Approved UI target"></figure><figure><figcaption>Actual Android app</figcaption><img src="data:image/png;base64,${actualImage}" alt="Hash-bound APK screenshot"></figure></div><p>${Object.entries(review.scores).map(([key, value]) => `${escape(key)}: ${value}`).join(" · ")}</p><small>Rubric scores are model judgments, not percentages of pixel identity.</small><ul>${[...review.criticalMismatches, ...review.repairInstructions].map(issue => `<li>${escape(issue)}</li>`).join("")}</ul><small>${escape(report.scope)}<br>APK SHA-256: ${apkSha256}<br>Target SHA-256: ${contract.concept.sha256}</small></main></html>`);
}
