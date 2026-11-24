import { test, expect } from "./fixtures";
import { fromScannerReport } from "../src/market";
import { scannerReport } from "./market-data";
import { rankForIntent, featureMatches } from "../src/relevance";
import { buildCatalog } from "../src/market";
import { parseIntent, intentBrief } from "../src/intent";
import type { SearchPlan } from "../src/intent";
import AxeBuilder from "@axe-core/playwright";

export const searchPlan: SearchPlan = { summary: "Offline notes for students", audience: "Students", features: [{ name: "Quick notes", terms: ["quick notes", "notepad"] }], exclusions: ["Accounts and sync"], assumptions: ["One device"], topics: [{ domain: "Notes & lists", queries: ["offline quick notes", "student notepad"] }] };
test("idea asks questions before scanning, then confirms specific queries and survives reload", async ({ page }) => {
  const scans: any[] = [], calls: any[] = [];
  await page.route("**/api/intent/clarify", route => {
    const input = route.request().postDataJSON(); calls.push(input);
    return route.fulfill({ json: input.turns.length ? { message: "Check this scope.", questions: [], plan: searchPlan } : { message: "Two details will help.", questions: [{ id: "audience", question: "Who will use this?", options: ["Students", "Just me"] }, { id: "task", question: "What should it do first?", options: ["Quick notes", "Flashcards"] }], plan: null } });
  });
  await page.route("**/api/market/**", route => {
    if (route.request().url().endsWith("status")) return route.fulfill({ json: { available: true } });
    scans.push(route.request().postDataJSON());
    return route.fulfill({ json: { result: fromScannerReport("Notes & lists", scannerReport("Notes & lists")) } });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Select your domains" })).toHaveCount(0);
  await page.getByLabel("What would you like to build?", { exact: true }).fill("Something for studying");
  await page.getByRole("button", { name: "Clarify my idea" }).click();
  await expect(page.getByRole("group", { name: "Who will use this?" })).toBeVisible();
  expect(scans).toHaveLength(0);
  await page.getByRole("button", { name: "Students", exact: true }).click();
  await page.getByRole("button", { name: "Quick notes", exact: true }).click();
  await page.getByRole("button", { name: "Continue with answers" }).click();
  await expect(page.getByRole("heading", { name: "Check your search plan" })).toBeVisible();
  expect(calls[1].turns.map((t: any) => t.answer)).toEqual(["Students", "Quick notes"]);
  expect(scans).toHaveLength(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Confirm and find apps" })).toBeVisible();
  await page.getByRole("button", { name: "Confirm and find apps" }).click();
  await expect(page.getByRole("heading", { name: "Choose what goes into your app" })).toBeVisible();
  await expect.poll(() => scans.length).toBeGreaterThan(0);
  expect(scans[0].queries).toEqual(searchPlan.topics[0].queries);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem("meld.workspace.v1")!))).intent.approved).toBe(true);
});
test("failed clarification keeps the idea and offers retry without inventing a plan", async ({ page }) => {
  await page.route("**/api/intent/clarify", route => route.fulfill({ status: 502, json: { error: { message: "The model is temporarily unavailable." } } }));
  await page.goto("/"); await page.getByLabel("What would you like to build?", { exact: true }).fill("A gaming app");
  await page.getByRole("button", { name: "Clarify my idea" }).click();
  await expect(page.getByRole("alert")).toContainText("temporarily unavailable");
  await expect(page.getByRole("button", { name: "Retry clarification" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm and find apps" })).toHaveCount(0);
  await page.reload(); await expect(page.getByLabel("What would you like to build?", { exact: true })).toHaveValue("A gaming app");
});
test("a busy idea check retries automatically and keeps the same input", async ({ page }) => {
  const calls: unknown[] = [];
  await page.route("**/api/intent/clarify", route => {
    calls.push(route.request().postDataJSON());
    return calls.length === 1
      ? route.fulfill({ status: 429, json: { error: { code: "busy", message: "An earlier check is finishing." } } })
      : route.fulfill({ json: { message: "Check your idea.", questions: [], plan: searchPlan } });
  });
  await page.goto("/");
  await page.getByLabel("What would you like to build?", { exact: true }).fill("Offline notes for students");
  await page.getByRole("button", { name: "Clarify my idea" }).click();
  await expect(page.getByRole("region", { name: "Describe your idea" }).getByRole("status")).toContainText("retry automatically");
  await expect(page.getByRole("button", { name: "Confirm and find apps" })).toBeVisible();
  expect(calls).toHaveLength(2); expect(calls[1]).toEqual(calls[0]);
  await expect(page.getByRole("alert")).toHaveCount(0);
});
test("reset cancels a queued retry and a new idea can start immediately", async ({ page }) => {
  const calls: string[] = [];
  await page.route("**/api/intent/clarify", route => {
    const { idea } = route.request().postDataJSON(); calls.push(idea);
    return idea === "Old idea"
      ? route.fulfill({ status: 429, json: { error: { code: "busy", message: "An earlier check is finishing." } } })
      : route.fulfill({ json: { message: "Check your idea.", questions: [], plan: searchPlan } });
  });
  await page.goto("/");
  await page.getByLabel("What would you like to build?", { exact: true }).fill("Old idea");
  await page.getByRole("button", { name: "Clarify my idea" }).click();
  await expect(page.getByRole("region", { name: "Describe your idea" }).getByRole("status")).toContainText("retry automatically");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByLabel("What would you like to build?", { exact: true })).toBeEmpty();
  await page.getByLabel("What would you like to build?", { exact: true }).fill("New idea");
  await page.getByRole("button", { name: "Clarify my idea" }).click();
  await expect(page.getByRole("button", { name: "Confirm and find apps" })).toBeVisible();
  await page.waitForTimeout(2200); // The abandoned retry must not fire later.
  expect(calls).toEqual(["Old idea", "New idea"]);
});
test("editing a pending idea discards a late response", async ({ page }) => {
  let release!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/intent/clarify", async route => { await hold; await route.fulfill({ json: { message: "Old plan", questions: [], plan: searchPlan } }).catch(() => {}); });
  await page.goto("/"); await page.getByLabel("What would you like to build?", { exact: true }).fill("Old idea");
  await page.getByRole("button", { name: "Clarify my idea" }).click();
  await expect(page.getByRole("region", { name: "Describe your idea" }).getByRole("status")).toContainText("Clarifying");
  await page.getByLabel("What would you like to build?", { exact: true }).fill("New idea"); release();
  await expect(page.getByRole("button", { name: "Clarify my idea" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Confirm and find apps" })).toHaveCount(0);
});
test("feature relevance ranks matches without changing market scores or hiding unmatched apps", () => {
  const result = fromScannerReport("Notes & lists", scannerReport("Notes & lists"));
  const apps = buildCatalog(["Notes & lists"], { "Notes & lists": result });
  const ranked = rankForIntent(apps, searchPlan);
  expect(ranked[0].id).toBe("com.example.notes"); expect(featureMatches(ranked[0], searchPlan)).toEqual(["Quick notes"]);
  expect(ranked).toHaveLength(apps.length); expect(ranked[0].market!.score).toBe(result.apps.find(a => a.appId === ranked[0].id)!.score);
  expect(parseIntent({ idea: "test", turns: [], approved: true, reply: { message: "test", questions: [], plan: { ...searchPlan, topics: [] } } })).toBeUndefined();
});
test("platformer search excludes a delivery app named Run and prioritizes the named reference", () => {
  const base = buildCatalog(["Notes & lists"], { "Notes & lists": fromScannerReport("Notes & lists", scannerReport("Notes & lists")) })[0];
  const food = { ...base, id: "delivery.run", name: "Run Delivery", market: { ...base.market!, storeCategory: "FOOD_AND_DRINK", genreId: "FOOD_AND_DRINK", summary: "Order food for delivery" } };
  const game = { ...base, id: "game.tiny", name: "Tiny Platformer", market: { ...base.market!, storeCategory: "GAME_ARCADE", genreId: "GAME_ARCADE", summary: "Jump across platforms" } };
  const plan = { ...searchPlan, summary: "A platformer game", referenceApps: ["Tiny Platformer"], topics: [{ domain: "Platformer games", queries: ["Tiny Platformer", "offline platformer game"] }] };
  expect(rankForIntent([food, game], plan).map(app => app.name)).toEqual(["Tiny Platformer"]);
});
test("confirmed scope limits survive a long clarification history", () => {
  const brief = intentBrief({ idea: "Long original idea. ".repeat(150), turns: Array.from({ length: 9 }, () => ({ question: "More context?", answer: "detail ".repeat(150) })), approved: true, reply: { message: "Confirmed", questions: [], plan: searchPlan } });
  expect(brief.length).toBeLessThanOrEqual(6000);
  expect(brief).toContain("Confirmed scope: Offline notes for students");
  expect(brief).toContain("Excluded: Accounts and sync");
  expect(brief).toContain("Agreed assumptions: One device");
});
test("idea panel keeps the six-domain layout accessible on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("damaged saved intent does not discard the rest of the workspace", async ({ page }) => {
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("meld.workspace.v1"))).not.toBeNull();
  await page.evaluate(() => localStorage.setItem("meld.workspace.v1", JSON.stringify({ version: 1, name: "My saved project", domains: ["Notes & lists"], selected: {}, intent: { idea: "test", turns: [], approved: true, reply: { message: "test", questions: [], plan: { summary: "test", audience: "test", topics: [null] } } } })));
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("meld.workspace.v1")!).name)).toBe("My saved project");
  await expect(page.getByRole("heading", { name: "Start with an idea" })).toBeVisible();
  await expect(page.getByLabel("What would you like to build?", { exact: true })).toBeEmpty();
});

for (const cached of [false, true]) test("confirmed idea opens " + (cached ? "saved" : "new") + " results without domain selection or lost choices", async ({ page }) => {
  const result = { ...fromScannerReport("Notes & lists", scannerReport("Notes & lists", { indexes: [1] })), scanId: "scan-" + "a".repeat(64) };
  result.apps[0].listedFeatures = { items: [{ name: "Quick notes", detail: "Write and save notes offline." }], model: "fixture", template: "fixture", generatedAt: result.generatedAt };
  const scans: any[] = [];
  await page.route("**/api/market/**", route => {
    if (route.request().url().endsWith("status")) return route.fulfill({ json: { available: true } });
    scans.push(route.request().postDataJSON());
    return route.fulfill({ json: { result } });
  });
  await page.goto("/");
  // Wait for the initial draft save before replacing it, so hydration cannot
  // overwrite the fixture while the page is still mounting on slower CI.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("meld.workspace.v1"))).not.toBeNull();
  await page.evaluate(({ searchPlan, result, cached }) => localStorage.setItem("meld.workspace.v1", JSON.stringify({
    version: 1, domains: ["Notes & lists"], discoveryStarted: false,
    intent: { idea: "I want an app", turns: [{ question: "What should it do?", answer: "Keep my notes" }], reply: { message: "Ready", questions: [], plan: searchPlan }, approved: true },
    selected: cached ? { "com.example.notes": ["com.example.notes:quick-notes"] } : {},
    market: cached ? { "Notes & lists": result } : {},
    customFeatures: [{ id: "custom-pin", name: "Pin notes", description: "Pin one note at the top." }],
  })), { searchPlan, result, cached });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your confirmed search plan", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Select your domains", exact: true })).toHaveCount(0);
  expect(scans).toHaveLength(0);
  await page.getByRole("button", { name: "View app results", exact: true }).click();
  await expect(page.locator(".studio-reference-card")).toHaveCount(1);
  expect(scans).toHaveLength(cached ? 0 : 1);
  if (!cached) {
    expect(scans[0].queries).toEqual(searchPlan.topics[0].queries);
    await page.getByRole("button", { name: "Select all features from Notes Daily", exact: true }).click();
  }
  await expect(page.getByRole("button", { name: "Clear all features from Notes Daily", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("region", { name: "Your feature mix" })).toContainText("Pin notes");
  await page.getByRole("button", { name: "Edit your idea", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "View app results", exact: true }).click();
  await expect(page.getByRole("button", { name: "Clear all features from Notes Daily", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("region", { name: "Your feature mix" })).toContainText("Pin notes");
  expect(scans).toHaveLength(cached ? 0 : 1);
});
