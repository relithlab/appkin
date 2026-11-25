import { test, expect } from "./fixtures";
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

test("multiple references require an explicit match and keep their app features after reload", async ({ page }) => {
  const candidates = [
    { appId: "app.bakesy.release", title: "Bakesy", developer: "Bakesy" },
    { appId: "app.orders.local", title: "Orders Local", developer: "Orders Local" },
  ];
  const chosen: string[] = [];
  await page.route("**/api/reference-apps/lookup", route => {
    const { query } = route.request().postDataJSON();
    return route.fulfill({ json: { apps: candidates.filter(app => query === app.title || query.endsWith(app.appId)) } });
  });
  await page.route("**/api/reference-apps/add", route => {
    const { appId } = route.request().postDataJSON();
    const index = candidates.findIndex(app => app.appId === appId);
    chosen.push(appId);
    const listing = candidates[index];
    const result = marketResult("Reference apps", { indexes: [1] });
    result.scanId = `scan-${String(index + 1).repeat(64)}`;
    result.apps = [{ ...result.apps[0], ...listing, provenance: "user_listing", score: 0, listedFeatures: { items: [{ name: "Order form", detail: "Create an order form." }], model: "fixture", template: "fixture", generatedAt: result.generatedAt } }];
    return route.fulfill({ json: { reference: result } });
  });
  await page.goto("/");
  await page.getByLabel("What should your app do?").fill("A simple cake order book");
  const lookup = page.getByLabel("App name or Google Play link");
  await lookup.fill("Bakesy");
  await lookup.press("Enter");
  const add = page.getByRole("button", { name: "Add Bakesy", exact: true });
  await expect(add).toBeVisible();
  expect(chosen).toEqual([]);
  await add.click();
  await expect(page.getByRole("article", { name: "Reference app: Bakesy" })).toBeVisible();
  await lookup.fill("https://play.google.com/store/apps/details?id=app.orders.local");
  await lookup.press("Enter");
  await page.getByRole("button", { name: "Add Orders Local", exact: true }).click();
  await expect(page.getByRole("article", { name: "Reference app: Orders Local" })).toBeVisible();
  await page.getByRole("button", { name: "Explore Bakesy" }).click();
  await page.getByRole("dialog", { name: "Choose features from Bakesy" }).getByRole("checkbox").check();
  await page.reload();
  await expect(page.getByRole("article", { name: "Reference app: Bakesy" })).toContainText("1 selected");
  await expect(page.getByRole("article", { name: "Reference app: Orders Local" })).toBeVisible();
  await expect(page.getByText(/Signal .*\/15/)).toHaveCount(0);
  expect(chosen).toEqual(candidates.map(app => app.appId));
  await page.getByLabel("What should your app do?").clear();
  const request = page.waitForRequest(req => req.url().endsWith("/api/workflow/import"));
  await page.route("**/api/workflow/import", route => route.fulfill({ status: 409, json: { error: { message: "Handoff received" } } }));
  await page.getByRole("button", { name: "Confirm features and generate design" }).click();
  const handoff = (await request).postDataJSON();
  expect(handoff.brief.input).toContain("Order form");
  expect(handoff.references).toHaveLength(2);
  expect(Handoff.safeParse(handoff).success).toBe(true);

});

test("Community production routes omit automated discovery and APK preparation", async ({ request }) => {
  for (const path of ["/api/market/scan", "/api/intent/clarify", "/api/claude/features", "/api/design/generate",
    "/api/projects/project-00000000-0000-4000-8000-000000000001/reference-preparation",
    "/api/projects/project-00000000-0000-4000-8000-000000000001/research"]) {
    expect((await request.post(path, { data: {} })).status(), path).toBe(404);
  }
});
