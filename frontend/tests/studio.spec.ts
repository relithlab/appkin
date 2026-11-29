import { exampleProject } from "./project-fixtures";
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
    await expect(page.getByRole("button", { name: "Try again", exact: true })).toBeVisible();
    await expect(page.getByText("Temporary outline failure")).toHaveCount(0);
    await page.reload(); await page.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(page.getByLabel("High-level design", { exact: true })).toBeVisible();
    expect(server.received).toHaveLength(2); expect(server.received[1].featurePreferences).toEqual(project.featurePreferences);
  } finally { await page.unrouteAll({ behavior: "wait" }).catch(() => undefined); await server.close(); }
});

test("a failed repair never presents an older download as the current build and can be rebuilt", async ({ page }) => {
  const server = await integrated();
  try {
    let project = await exampleProject(server, { name: "Notes", input: "An offline notes app", audience: "Students", purpose: "Save notes", goal: "Study", domains: ["Notes & lists"], style: "warm" });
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

test("automatic design shows the shortlist and keeps other matches available after reload", async ({ page }) => {
  const server = await integrated();
  try {
    const original = server.draft.referenceListings[0];
    const app = original.apps[0];
    const apps = [app, { ...app, title: "Recipe Book", appId: "com.example.recipes" }, { ...app, title: "Pickup Planner", appId: "com.example.pickups" }];
    const extra = { appId: "com.example.calendar", title: "Order Calendar", developer: "Example", summary: "See orders by pickup date." };
    const scan = await server.signals.record({ ...original, apps, additionalApps: [extra] });
    const input = Handoff.parse({ ...handoffBody({ ...server.draft, referenceListings: [scan], featureMode: "automatic" }), requestKey: randomUUID() });
    expect(input.references.map(reference => reference.appId)).toEqual(apps.map(reference => reference.appId));
    const project = await importSelection(server.service, server.signals, input);
    const saved = project.references["Reference apps"];
    expect(saved.apps.map(reference => reference.appId)).toEqual(apps.map(reference => reference.appId));
    expect(saved.additionalApps).toEqual([extra]);
    await connect(page, server);
    await page.goto(`/?project=${project.id}`);
    await expect(page.getByText("Used in your design", { exact: true })).toBeVisible();
    await expect(page.getByRole("article", { name: /Reference app:/ })).toHaveCount(3);
    await expect(page.getByRole("link", { name: "Explore the full version" })).toHaveAttribute("href", "https://recast.relithlab.com/");
    await page.reload();
    const more = page.getByRole("region", { name: "More references" });
    await more.getByText(extra.title).click();
    await expect(more.getByText(extra.summary)).toBeVisible();
    await expect(more.getByRole("link", { name: "View on Google Play" })).toHaveAttribute("href", `https://play.google.com/store/apps/details?id=${extra.appId}`);
  } finally { await page.unrouteAll({ behavior: "wait" }).catch(() => undefined); await server.close(); }
});
