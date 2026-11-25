import { test, expect } from "./fixtures";
import { fromScannerReport } from "../src/market";
import { scannerReport } from "./market-data";
import { rankForIntent, featureMatches } from "../src/relevance";
import { buildCatalog } from "../src/market";
import { parseIntent, intentBrief } from "../src/intent";
import type { SearchPlan } from "../src/intent";

export const searchPlan: SearchPlan = { summary: "Offline notes for students", audience: "Students", features: [{ name: "Quick notes", terms: ["quick notes", "notepad"] }], exclusions: ["Accounts and sync"], assumptions: ["One device"], topics: [{ domain: "Notes & lists", queries: ["offline quick notes", "student notepad"] }] };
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
test("damaged saved intent does not discard the rest of the workspace", async ({ page }) => {
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("meld.workspace.v1"))).not.toBeNull();
  await page.evaluate(() => localStorage.setItem("meld.workspace.v1", JSON.stringify({ version: 1, name: "My saved project", domains: ["Notes & lists"], selected: {}, intent: { idea: "test", turns: [], approved: true, reply: { message: "test", questions: [], plan: { summary: "test", audience: "test", topics: [null] } } } })));
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("meld.workspace.v1")!).name)).toBe("My saved project");
  await expect(page.getByRole("heading", { name: /What would you love/ })).toBeVisible();
  await expect(page.getByLabel("What should your app do?", { exact: true })).toBeEmpty();
});
