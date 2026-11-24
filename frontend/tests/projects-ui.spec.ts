import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { fileSha } from "../../pipeline/dist/src/integration.js";
import { projectServer, idea } from "./project-fixtures";
import type { ProjectTestServer } from "./project-fixtures";

async function connect(page: Page, api: ProjectTestServer) {
  await page.route("**/api/**", async route => {
    const request = route.request(), url = new URL(request.url());
    try {
      // Keep fixture HTTP forwarding outside the browser context's request
      // lifecycle, so closing a page cannot strand an APIResponse-backed route.
      const response = await fetch(api.address + url.pathname + url.search, { method: request.method(), headers: { "Content-Type": "application/json", Origin: api.address }, body: request.postData() || undefined, signal: AbortSignal.timeout(30000) });
      const headers = Object.fromEntries(response.headers);
      // Node has decoded the response body; do not forward hop-by-hop chunking
      // headers into Playwright's buffered fulfillment (including downloads).
      for (const name of ["transfer-encoding", "connection", "keep-alive", "content-length"]) delete headers[name];
      await route.fulfill({ status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) });
    } catch (error) {
      // Reload/teardown may cancel a route while its forwarded response is in
      // flight. Other forwarding failures remain visible to the test.
      const cancelled = page.isClosed() || request.failure()?.errorText === "net::ERR_ABORTED" || String(error).includes("Route is already handled");
      if (!cancelled) throw error;
      // A failed fulfill leaves the route's handled promise open. Explicitly
      // abort it so BrowserContext.close does not wait on a cancelled reload.
      await route.abort().catch(() => undefined);
    }
  });
}
async function disconnect(page: Page, api: ProjectTestServer) {
  // Release in-flight route handlers before closing the page. Closing first
  // can wait forever on a cancelled reload's unfulfilled route promise.
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.close();
  await api.close();
}
async function openReferences(page: Page, api: ProjectTestServer) {
  const saved = await api.service.create({ requestKey: randomUUID(), brief: idea });
  await api.service.research(saved.id, { requestKey: randomUUID(), expectedVersion: saved.version });
  await api.service.idle();
  await page.goto(`/?project=${saved.id}`);
}
async function example(page: Page, api: ProjectTestServer) {
  const saved = await api.service.create({ requestKey: randomUUID(), brief: idea, exampleId: "notes" });
  await page.goto(`/?project=${saved.id}`);
  await expect(page.getByRole("heading", { name: "Your app, in plain language." })).toBeVisible({ timeout: 20000 });
}
test("saved references → human choices → design → selective change → APK (synthetic providers)", async ({ page }) => {
  test.setTimeout(60000); const api = await projectServer({ listedFeatures: true });
  try {
    await connect(page, api); await openReferences(page, api);
    await expect(page.getByRole("heading", { name: "Choose what goes into your app" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Feature mixer" })).toContainText("Choose a foundation app to continue.");
    const appOrder = await page.locator(".studio-reference-card h3").allTextContents();
    expect(appOrder.length).toBeGreaterThan(0); expect(appOrder.length).toBeLessThanOrEqual(5);
    expect(api.counts().analysisCalls).toBe(0);
    await expect(page.locator(".studio-feature-choice")).toHaveCount(0);
    await page.getByRole("button", { name: `Explore ${appOrder[0]}`, exact: true }).click();
    await expect(page.locator(".studio-feature-choice")).toHaveCount(3);
    const feature = page.locator(".studio-feature-choice").filter({ hasText: "Quick notes" }).first();
    await feature.getByRole("checkbox").check();
    await feature.getByText("Customize Quick notes", { exact: true }).click();
    await feature.getByLabel("Feature name", { exact: true }).fill("Quick capture");
    await feature.getByLabel("How should it work?", { exact: true }).fill("Capture a note offline with a single action.");
    await page.getByRole("button", { name: `Close feature choices for ${appOrder[0]}` }).click();
    expect(await page.locator(".studio-reference-card .studio-reference-toggle h3").allTextContents()).toEqual(appOrder);
    await page.getByPlaceholder("Describe a feature you’d like to add").fill("Pin important notes");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    expect(api.counts().analysisCalls).toBe(0);
    await expect(page.getByRole("button", { name: "Confirm features and generate design" })).toBeDisabled();
    await page.getByRole("radio").first().check();
    await expect(page.getByRole("complementary", { name: "Feature mixer" })).toContainText("Ready:");
    await page.getByRole("button", { name: "Confirm features and generate design" }).click(); await expect(page.getByRole("heading", { name: "A few choices shape your app." })).toBeVisible();
    const featureProjectId = new URL(page.url()).searchParams.get("project")!;
    const featureProject = await api.service.get(featureProjectId), preferences = featureProject.featurePreferences;
    const designJob = await api.service.storedJob(featureProject.activeJobId!);
    const submitted = await api.service.pipeline.get(designJob.pipelineJobId!);
    expect(submitted.input.feature_requests).toEqual(expect.arrayContaining([expect.objectContaining({ name: "Quick capture", description: "Capture a note offline with a single action." }), expect.objectContaining({ name: "Pin important notes" })]));
    expect(submitted.input.feature_requests.some(feature => feature.name === "Quick notes")).toBe(false);
    expect(preferences.customRequests).toEqual(expect.arrayContaining([expect.objectContaining({ name: "Quick capture", description: "Capture a note offline with a single action." }), expect.objectContaining({ name: "Pin important notes" })]));
    expect(Object.values(preferences.selections).flat()).toContain(preferences.customRequests.find(feature => feature.name === "Quick capture")!.id);
    await page.getByRole("radio", { name: "option-save-explicit" }).check(); await page.getByRole("button", { name: "Use these choices" }).click();
    await expect(page.getByRole("heading", { name: "Your app, in plain language." })).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole("complementary", { name: "Your app profile" })).toContainText("Pocket Notes");
    const id = new URL(page.url()).searchParams.get("project")!; const saved = await api.service.get(id); expect((await api.service.buildInput(id)).decisions.chosen_by).toBe("user");
    await page.getByLabel("What would you like to change?", { exact: true }).fill("change"); await page.getByRole("button", { name: "Review suggested changes" }).click();
    await expect(page.getByRole("heading", { name: "Choose what to keep." })).toBeVisible(); expect((await api.service.get(id)).currentDesignRevision).toBe(saved.currentDesignRevision);
    await page.locator(".studio-change").filter({ hasText: "Rename the writing feature" }).getByRole("checkbox").uncheck(); await page.getByRole("button", { name: "Confirm selected changes" }).click();
    await expect(page.getByText("Version 2", { exact: true })).toBeVisible(); expect((await api.service.buildInput(id)).developer_design.visual.colors[0].value).toBe("#246B4A");
    await page.getByRole("button", { name: "Approve and build" }).click(); await expect(page.getByRole("heading", { name: "Your Android app is ready." })).toBeVisible();
    await page.reload(); await expect(page.getByRole("heading", { name: "Your Android app is ready." })).toBeVisible();
    const pendingDownload = page.waitForEvent("download"); await page.getByRole("link", { name: "Download Android app" }).click();
    const download = await pendingDownload; expect(download.suggestedFilename()).toBe("app.apk");
    // The event means the download started. Verify completion and bytes before
    // closing the page; otherwise context teardown races an active download.
    const downloadedFile = await download.path(); expect(downloadedFile).not.toBeNull();
    const delivered = await api.service.get(id);
    expect(await fileSha(downloadedFile!)).toBe(delivered.latestBuild!.artifacts.find(artifact => artifact.name === "app.apk")!.sha256);
    expect(delivered.latestBuild!.revision).toBe(delivered.currentDesignRevision); expect(api.counts()).toEqual({ analysisCalls: 2, buildCalls: 1 });
  } finally { await disconnect(page, api); }
});
test("the current build preview shows its own screen and APK without verification diagnostics", async ({ page }) => {
  const api = await projectServer({ buildPreview: true });
  try {
    let project = await api.service.create({ requestKey: randomUUID(), brief: idea, exampleId: "notes" });
    await api.service.build(project.id, { requestKey: randomUUID(), expectedVersion: project.version, revision: project.currentDesignRevision! });
    await api.service.idle(); project = await api.service.get(project.id);
    expect(project.latestBuild?.status).toBe("preview");
    expect(project.lastDeliveredBuild).toBeUndefined();
    await connect(page, api); await page.goto(`/?project=${project.id}`);
    await expect(page.getByRole("heading", { name: "Pocket Notes preview" })).toBeVisible();
    await expect(page.getByAltText("Latest generated app screen")).toBeVisible();
    await expect(page.getByRole("link", { name: "Download preview APK" })).toBeVisible();
    await expect(page.getByText(/failed|not passed|repair round|verification/i)).toHaveCount(0);
    const image = project.latestBuild!.artifacts.find(artifact => artifact.name === "preview.png")!;
    const response = await fetch(api.address + image.url);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("content-disposition")).toContain("inline");
  } finally { await disconnect(page, api); }
});
test("free text, clarification, dismiss and restore stay in one review workspace", async ({ page }) => {
  test.setTimeout(60000);
  const api = await projectServer();
  try {
    await connect(page, api); await example(page, api);
    await page.getByLabel("What would you like to change?").fill("vague"); await page.getByRole("button", { name: "Review suggested changes" }).click();
    await expect(page.getByRole("heading", { name: "Let’s clarify one thing." })).toBeVisible(); await page.getByRole("button", { name: "Color", exact: true }).click(); await expect(page.getByLabel("What would you like to change?")).toHaveValue(/My choice: Color/);
    await page.getByRole("button", { name: "Dismiss suggestions" }).click(); await page.getByLabel("What would you like to change?").fill("unrelated"); await page.getByRole("button", { name: "Review suggested changes" }).click(); await expect(page.getByRole("heading", { name: "Your design is unchanged." })).toBeVisible();
    await page.getByRole("button", { name: "Dismiss suggestions" }).click(); await page.getByLabel("What would you like to change?").fill("change"); await page.getByRole("button", { name: "Review suggested changes" }).click(); await page.getByRole("button", { name: "Confirm selected changes" }).click(); await expect(page.getByText("Version 2", { exact: true })).toBeVisible();
    await page.getByText("Design history and development files", { exact: true }).click(); await page.getByRole("button", { name: "Version history", exact: true }).click(); page.once("dialog", dialog => dialog.accept()); await page.getByRole("button", { name: "Restore", exact: true }).click(); await expect(page.getByText("Version 3", { exact: true })).toBeVisible();
  } finally { await disconnect(page, api); }
});
test("missing APKs continue to the design while progress stays concise across reload", async ({ page }) => {
  test.setTimeout(60000); const api = await projectServer({ apks: false });
  try {
    await connect(page, api); await openReferences(page, api);
    await page.getByRole("radio").first().check();
    await page.getByRole("button", { name: "Confirm features and generate design" }).click(); await expect(page.getByRole("heading", { name: "A few choices shape your app." })).toBeVisible();
    const progress = page.getByLabel("Design generation progress"); await expect(progress).toContainText("Get reference apps"); await expect(progress.locator("li")).toHaveCount(5);
    await expect(progress.locator(".studio-pipeline-apps")).toHaveCount(0); await expect(page.getByText("Check again", { exact: true })).toHaveCount(0); await expect(page.getByRole("button", { name: "Retry failed APK downloads" })).toHaveCount(0);
    await page.reload(); await expect(page.getByRole("heading", { name: "A few choices shape your app." })).toBeVisible();
    await page.getByRole("button", { name: "Use these choices" }).click(); await expect(page.getByRole("heading", { name: "Your app, in plain language." })).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole("link", { name: "Download Android app" })).toHaveCount(0); expect(api.counts().analysisCalls).toBe(2);
  } finally { await disconnect(page, api); }
});
for (const width of [320, 390, 1440]) test(`new workspace is accessible and fits at ${width}px`, async ({ page }) => {
  test.setTimeout(60000);
  const api = await projectServer();
  try {
    await page.setViewportSize({ width, height: 1000 }); await connect(page, api); await page.goto("/");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
    await expect(page.getByLabel("Featured app example")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Watch Mood Journal" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Try the Notes example" })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  } finally { await disconnect(page, api); }
});


for (const width of [390, 1440]) test(`reference cards, screenshots and feature mix work together at ${width}px`, async ({ page }) => {
  test.setTimeout(60000); const api = await projectServer({ listedFeatures: true });
  try {
    await page.setViewportSize({ width, height: 1000 }); await connect(page, api);
    await page.route("https://play-lh.googleusercontent.com/**", route => route.request().url().includes("icon0") ? route.abort() : route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="240"><rect width="120" height="240" fill="#f5e5d5"/></svg>' }));
    const saved = await (await page.request.post(api.address + "/api/projects", { data: { requestKey: randomUUID(), brief: idea } })).json();
    await api.service.research(saved.id, { requestKey: randomUUID(), expectedVersion: saved.version }); await api.service.idle();
    await page.goto(`/?project=${saved.id}`); await expect(page.locator(".studio-reference-card")).toHaveCount(5);
    const first = page.locator(".studio-reference-card").first(), name = await first.locator("h3").innerText();
    await expect(first.locator(".studio-reference-icon img")).toHaveCount(0); // Broken icon falls back to the initial.
    await first.getByRole("button", { name: `Explore ${name}`, exact: true }).click();
    await first.getByText("See app screenshots", { exact: true }).click();
    await expect(first.getByRole("region", { name: `${name} store screenshots` }).getByRole("img")).toHaveCount(2);
    const mix = page.getByRole("region", { name: "Your feature mix" });
    await first.getByRole("button", { name: "Select all", exact: true }).click();
    await expect(first.getByRole("checkbox").first()).toBeChecked(); await expect(mix).toContainText("Quick notes");
    await first.getByRole("button", { name: `Close feature choices for ${name}`, exact: true }).click();
    await mix.getByRole("button", { name: `Remove Quick notes from ${name}`, exact: true }).click();
    await first.getByRole("button", { name: `Explore ${name}`, exact: true }).click(); await expect(first.getByRole("checkbox").first()).not.toBeChecked();
    await first.getByRole("button", { name: "Clear", exact: true }).click(); await expect(mix).toContainText("Open an app on the left and check the features you want");
    await first.getByRole("checkbox").first().check(); await first.getByRole("button", { name: `Close feature choices for ${name}`, exact: true }).click();
    await first.getByRole("button", { name: `Explore ${name}`, exact: true }).click(); await expect(first.getByRole("checkbox").first()).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
    expect(api.counts().analysisCalls).toBe(0);
  } finally { await disconnect(page, api); }
});

test("choose exactly one foundation, keep additions, and restore the selection after reload", async ({ page }) => {
  const api = await projectServer({ listedFeatures: true });
  try {
    await connect(page, api); await openReferences(page, api);
    const confirm = page.getByRole("button", { name: "Confirm features and generate design" }); await expect(confirm).toBeDisabled();
    const radios = page.getByRole("radio"); await expect(radios).toHaveCount(5);
    await radios.nth(0).check(); await radios.nth(2).check(); await expect(radios.nth(0)).not.toBeChecked(); await expect(radios.nth(2)).toBeChecked();
    const names = await page.locator(".studio-market-app h3").allTextContents();
    await page.getByRole("button", { name: `Explore ${names[1]}`, exact: true }).click();
    await page.locator(".studio-feature-choice").first().getByRole("checkbox").check(); await expect(radios.nth(2)).toBeChecked();
    await page.getByRole("button", { name: `Close feature choices for ${names[1]}` }).click();
    await page.setViewportSize({ width: 1920, height: 1200 });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.screenshot({ path: "../outputs/base-app-selection.png", fullPage: true });
    await confirm.click(); await expect(page.getByRole("heading", { name: "A few choices shape your app." })).toBeVisible();
    const id = new URL(page.url()).searchParams.get("project")!;
    const saved = await api.service.get(id); const chosen = saved.featurePreferences.baseAppId;
    expect(chosen).toBeTruthy(); expect(Object.values(saved.featurePreferences.selections).flat()).toHaveLength(1);
    await page.reload(); await expect(page.locator(".studio-base-summary")).toContainText(names[2]);
    expect((await api.service.get(id)).featurePreferences.baseAppId).toBe(chosen);
  } finally { await disconnect(page, api); }
});
