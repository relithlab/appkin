import { test, expect } from "./fixtures";
import { rankReferences } from "../../backend/src/reference-research";
import { referenceInput } from "../../backend/src/reference-apps";
import { Handoff } from "../server/workflow";
import { marketResult } from "./market-data";

test("reference links must identify an individual Google Play app", () => {
  expect(referenceInput("Bakesy")).toEqual({ name: "Bakesy" });
  expect(referenceInput("https://play.google.com/store/apps/details?id=app.bakesy.release&hl=en")).toEqual({ appId: "app.bakesy.release" });
  for (const query of [
    "https://example.org/store/apps/details?id=app.bakesy.release",
    "https://play.google.com/store/search?q=Bakesy",
    "https://play.google.com/store/apps/details?id=app.bakesy.release&id=other.app",
  ]) expect(() => referenceInput(query)).toThrow("Google Play link");
});

test("a description starts design without a market request or reference app", async ({ page }) => {
  const research: string[] = [];
  page.on("request", req => { if (/\/api\/(market|intent|reference-apps)\//.test(req.url())) research.push(req.url()); });
  let handoff: unknown;
  await page.route("**/api/workflow/import", route => {
    handoff = route.request().postDataJSON();
    return route.fulfill({ status: 409, json: { error: { message: "Handoff received" } } });
  });
  await page.goto("/");
  await page.getByLabel("What should your app do?").fill("Save my cake orders and pickup times.");
  await page.getByRole("button", { name: "Generate design from description" }).click();
  await expect.poll(() => handoff).toMatchObject({ scanIds: [], references: [], brief: { input: "Save my cake orders and pickup times." } });
  expect(Handoff.safeParse(handoff).success).toBe(true);
  expect(research).toEqual([]);
});

test("research carries the recommended apps into design without a selection step", async ({ page }) => {
  const reference = marketResult("Reference apps", { indexes: [1] });
  reference.apps[0] = { ...reference.apps[0], appId: "app.bakesy.release", title: "Bakesy" };
  await page.route("**/api/reference-apps/discover", async route => {
    expect(route.request().postDataJSON()).toEqual({ idea: "A simple cake order book" });
    await route.fulfill({ json: { name: "Cake Ledger", references: [{ appId: "app.bakesy.release", reference }] } });
  });
  await page.route("**/api/workflow/import", route => route.fulfill({ status: 409, json: { error: { message: "Handoff received" } } }));
  await page.goto("/");
  await page.getByLabel("What should your app do?").fill("A simple cake order book");
  const request = page.waitForRequest(req => req.url().endsWith("/api/workflow/import"));
  await page.getByRole("button", { name: "Research and generate design" }).click();
  const handoff = (await request).postDataJSON();
  expect(handoff).toMatchObject({ featureMode: "automatic", references: [{ appId: "app.bakesy.release", features: [] }], brief: { name: "Cake Ledger" } });
  expect(Handoff.safeParse(handoff).success).toBe(true);
  expect(Handoff.safeParse({ ...handoff, baseAppId: "app.bakesy.release" }).success).toBe(false);
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /add reference|choose features/i })).toHaveCount(0);
});

test("Community production routes omit the hosted discovery and APK preparation endpoints", async ({ request }) => {
  for (const path of ["/api/market/scan", "/api/intent/clarify", "/api/claude/features", "/api/design/generate",
    "/api/projects/project-00000000-0000-4000-8000-000000000001/reference-preparation",
    "/api/projects/project-00000000-0000-4000-8000-000000000001/research"]) {
    expect((await request.post(path, { data: {} })).status(), path).toBe(404);
  }
});

test("recommendations prioritize an exact app and deduplicate listings", () => {
  const bakesy = { appId: "app.bakesy.release", title: "Bakesy: Home Bakery Biz App", developer: "Bakesy", summary: "Manage bakery orders" };
  const other = { appId: "app.other", title: "Bakery order log", developer: "Local", summary: "Bakery orders" };
  const matching = ["Pickup", "Cake", "Home"].map((name, index) => ({ appId: `app.bakery_${index}`, title: `${name} Bakery`, developer: "Local", summary: "Track bakery orders" }));
  const unrelated = { appId: "app.music", title: "Music", developer: "Local", summary: "Listen to music" };
  expect(rankReferences([{ query: "bakery orders", apps: [other, bakesy, ...matching, unrelated] }, { query: "Bakesy", apps: [bakesy] }]).map(app => app.appId)).toEqual([bakesy.appId, other.appId, ...matching.map(app => app.appId), unrelated.appId]);
});

test("Android setup is shown only while setup is needed", async ({ page }) => {
  await page.clock.install();
  let ready = false;
  await page.route("**/api/status", route => route.fulfill({ json: { available: true, buildAvailable: ready } }));
  await page.goto("/");
  await expect(page.getByText("Set up Android builds", { exact: true })).toBeVisible();
  await expect(page.getByText("docker compose run --rm appkin setup", { exact: true })).toBeVisible();
  ready = true;
  await page.clock.fastForward(15000);
  await expect(page.getByText("Set up Android builds", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Ready to build", { exact: true })).toHaveCount(0);
});


test("store results survive synonym and localized-title searches", () => {
  const apps = [
    { appId: "app.finance", title: "财富管家", developer: "Example", summary: "Manage your money" },
    { appId: "app.bakesy", title: "Bakesy", developer: "Example", summary: "All-In-One Business Tool" },
  ];
  expect(rankReferences([{ query: "portfolio tracker", apps: [apps[0]] }])[0].appId).toBe("app.finance");
  expect(rankReferences([{ query: "cake orders", apps: [apps[1]] }])[0].appId).toBe("app.bakesy");
});

test("spaced brand names rank first without duplicates or more than eight results", () => {
  const brand = { appId: "app.brand", title: "MyFitnessPal: Calorie Counter", developer: "Example", summary: "Nutrition" };
  const others = Array.from({ length: 10 }, (_, i) => ({ appId: `app.other_${i}`, title: `Fitness ${i}`, developer: "Example", summary: "Fitness tracker" }));
  const results = rankReferences([{ query: "My Fitness Pal", apps: [...others, brand] }, { query: "fitness", apps: [brand, ...others] }]);
  expect(results[0].appId).toBe(brand.appId);
  expect(results).toHaveLength(8);
  expect(new Set(results.map(app => app.appId)).size).toBe(8);
});
