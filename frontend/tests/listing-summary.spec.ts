import { test, expect } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createFeatureService } from "../../backend/src/adapters/claude";

const bakesy = { app_id: "app.bakesy.release", title: "Bakesy", summary: "Manage bakery orders.", description: "Make custom order forms." };

test("the listing service summarizes and caches one confirmed store listing", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "appkin-listing-summary-"));
  let runs = 0;
  try {
    const service = createFeatureService({
      env: {}, model: "fixture", templateDir: path.resolve("prompts/app-features"),
      workDir: directory, cacheDir: directory, auth: async () => ({ loggedIn: true }),
      runner: async (_args, prompt) => {
        runs++;
        expect(prompt).toContain(bakesy.app_id);
        return { code: 0, stderr: "", stdout: JSON.stringify({ structured_output: {
          apps: [{ app_id: bakesy.app_id, features: [{ name: "Custom order forms", detail: "Create a form for bakery orders." }] }],
        } }) };
      },
    });
    const first = await service.extract("Reference apps", bakesy, false, new AbortController().signal);
    expect(first.features[bakesy.app_id].items[0].name).toBe("Custom order forms");
    const cached = await service.extract("Reference apps", bakesy, false, new AbortController().signal);
    expect(cached).toMatchObject({ cached: true, features: first.features });
    expect(runs).toBe(1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
