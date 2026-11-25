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
async function example(page: Page, api: ProjectTestServer) {
  const saved = await api.service.create({ requestKey: randomUUID(), brief: idea, exampleId: "notes" });
  await page.goto(`/?project=${saved.id}`);
  await expect(page.getByRole("heading", { name: "Your app, in plain language." })).toBeVisible({ timeout: 20000 });
}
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
