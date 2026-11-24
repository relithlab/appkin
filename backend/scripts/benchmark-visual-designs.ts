import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { VisualDesign } from "../../shared/visual-design";

// Measures fresh requests through the same HTTP API as the browser. No cache
// hits, fixtures, skeletons or prior images count as a generated result.
const args = process.argv.slice(2), countAt = args.indexOf("--count"), count = countAt < 0 ? 3 : Number(args[countAt + 1]);
if (!Number.isInteger(count) || count < 1 || count > 10) throw new Error("Use --count 1 through 10.");
const targetMs = Number(process.env.MELD_VISUAL_TARGET_MS || 30000);
if (!Number.isFinite(targetMs) || targetMs <= 0) throw new Error("Set a positive MELD_VISUAL_TARGET_MS.");
const base = process.env.MELD_VISUAL_BENCHMARK_URL || "http://127.0.0.1:4173";
const cases = ["A minimal study timer: 25:00, Start focus, today's minutes and current task. White and navy.", "A personal budget tracker: balance, spending categories, recent transactions and Add expense. White and teal.", "A daily habit tracker: today's habits, completion toggles and weekly streak. White and warm green."];
const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../frontend/.meld-cache/visual-benchmarks", `${Date.now()}-${randomUUID()}`);
await fs.mkdir(directory, { recursive: true });
const results: { id: string; prompt: string; acknowledgementMs: number; imageVisibleMs: number | null; status: string; error?: string }[] = [];
for (let i = 0; i < count; i++) {
  const started = performance.now(), prompt = cases[i % cases.length];
  const response = await fetch(`${base}/api/visual-designs`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestKey: randomUUID(), prompt }) });
  if (!response.ok) throw new Error(`Creation failed: HTTP ${response.status}`);
  let record: VisualDesign = await response.json(); const acknowledgementMs = Math.round(performance.now() - started);
  const deadline = performance.now() + 310000;
  while (record.status === "running" && performance.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 200));
    const status = await fetch(`${base}/api/visual-designs/${record.id}`);
    if (!status.ok) throw new Error(`Polling failed: HTTP ${status.status}`);
    record = await status.json();
  }
  let imageVisibleMs: number | null = null;
  if (record.status === "succeeded") {
    const image = await fetch(`${base}/api/visual-designs/${record.id}/image`);
    const bytes = Buffer.from(await image.arrayBuffer());
    if (!image.ok || bytes.toString("hex", 0, 8) !== "89504e470d0a1a0a") throw new Error("The image endpoint did not return a PNG.");
    imageVisibleMs = Math.round(performance.now() - started);
  }
  const result = { id: record.id, prompt, acknowledgementMs, imageVisibleMs, status: record.status, ...(record.error ? { error: record.error } : {}) };
  results.push(result); console.log(JSON.stringify(result));
  await fs.writeFile(path.join(directory, "results.json"), JSON.stringify({ base, targetMs, results }, null, 2));
}
if (results.some(result => result.status !== "succeeded" || result.imageVisibleMs === null || result.imageVisibleMs > targetMs)) {
  console.log(`The fresh-image ${targetMs / 1000}-second target was not met in every case.`); process.exitCode = 1;
}
console.log(`Benchmark record: ${directory}`);
