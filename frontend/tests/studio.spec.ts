import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import { integrated } from "./studio-fixtures";
import { randomUUID } from "node:crypto";
import { Handoff, importSelection } from "../server/workflow";
import { handoffBody } from "../src/workflow";

async function connect(page: Page, server: Awaited<ReturnType<typeof integrated>>) {
  for (const pattern of ["**/api/status", "**/api/projects", "**/api/projects/**", "**/api/workflow/**", "**/api/jobs/**"]) await page.route(pattern, async route => {
    const req = route.request(), url = new URL(req.url());
    const response = await page.request.fetch(server.address + url.pathname + url.search, { method: req.method(), headers: { "Content-Type": "application/json", Origin: server.address }, data: req.postData() || undefined });
    await route.fulfill({ response });
  });
}
test("a failed outline keeps imported selections and retries after reload", async ({ page }) => {
  const server = await integrated({ outlineFailures: 1 });
  try {
    const project = await importSelection(server.service, server.signals, Handoff.parse({ ...handoffBody(server.draft), requestKey: randomUUID() }));
    await server.service.design(project.id, { requestKey: randomUUID(), expectedVersion: project.version }); await server.service.idle();
    await connect(page, server); await page.goto(`/?project=${project.id}`);
    await expect(page.getByRole("alert")).toContainText("Temporary outline failure");
    await page.reload(); await page.getByRole("button", { name: "Retry outline", exact: true }).click();
    await expect(page.getByLabel("High-level design", { exact: true })).toBeVisible();
    expect(server.received).toHaveLength(2); expect(server.received[1].featurePreferences).toEqual(project.featurePreferences);
  } finally { await page.unrouteAll({ behavior: "wait" }).catch(() => undefined); await server.close(); }
});

test("a failed repair never presents an older download as the current build and can be rebuilt", async ({ page }) => {
  const server = await integrated();
  try {
    let project = await server.service.create({ requestKey: randomUUID(), brief: { name: "Notes", input: "An offline notes app", audience: "Students", purpose: "Save notes", goal: "Study", domains: ["Notes & lists"], style: "warm" }, exampleId: "notes" });
    await server.service.build(project.id, { requestKey: randomUUID(), expectedVersion: project.version, revision: project.currentDesignRevision! }); await server.service.idle();
    project = await server.service.get(project.id);
    const delivered = project.latestBuild!, worker = server.options.build!;
    let fail = true;
    server.options.build = async input => { if (fail) { fail = false; throw new Error("Synthetic repair interruption"); } return worker(input); };
    await connect(page, server); await page.goto(`/?project=${project.id}`);
    const button = page.getByRole("button", { name: "Repair and rebuild", exact: true });
    await expect(button).toBeDisabled();
    await page.getByLabel("What needs fixing?", { exact: true }).fill("A saved note disappears when I reopen the app. Keep the note after restart.");
    await button.click();
    await expect(page.getByRole("heading", { name: "Your approved design is saved.", exact: true })).toBeVisible();
    await expect(page.locator(`a[href="${delivered.artifacts[0].url}"]`)).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Download/ })).toHaveCount(0);
    await page.reload();
    await page.getByRole("button", { name: "Build your app", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your Android app is ready.", exact: true })).toBeVisible();
    const after = await server.service.get(project.id);
    expect(after.latestBuild!.id).not.toBe(delivered.id);
    expect(after.currentDesignRevision).toBe(project.currentDesignRevision);
    expect(after.featurePreferences).toEqual(project.featurePreferences);
  } finally { await page.unrouteAll({ behavior: "wait" }).catch(() => undefined); await server.close(); }
});
