import { test, expect } from "./fixtures";

for (const url of ["/#/domains", "/#/apps", "/#/apps/forest", "/legacy#/review", "/legacy#/result"]) test("old bookmark opens only the current studio: " + url, async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("meld.workspace.v1", JSON.stringify({ version: 1, name: "My notes", domains: ["Productivity"], selected: { forest: ["timer"], ticktick: ["tasks"] }, intent: { idea: "Tasks and short notes together", turns: [], approved: false } }));
      sessionStorage.setItem("seeded", "true");
    }
  });
  await page.goto(url);
  await expect(page.getByRole("navigation", { name: "App creation steps" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /What would you love/ })).toBeVisible();
  await expect(page.getByLabel("What should your app do?", { exact: true })).toHaveValue("Tasks and short notes together");
  expect(new URL(page.url()).hash).toBe("");
  expect(new URL(page.url()).pathname).toBe("/");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("meld.workspace.v1")!).selected)).toEqual({});
  await expect(page.getByRole("link", { name: "Earlier workspace & browser demos" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Start with a smarter combination" })).toHaveCount(0);
  await expect(page.getByText("Forest", { exact: true })).toHaveCount(0);
});

test("new app clears the previous draft and stays in the current studio", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("What should your app do?", { exact: true }).fill("Private study notes");
  await page.getByRole("button", { name: "New app", exact: true }).click();
  await expect(page.getByLabel("What should your app do?", { exact: true })).toBeEmpty();
  await expect(page.getByRole("heading", { name: "Select your domains", exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: /What would you love/ })).toBeVisible();
  await expect(page.getByLabel("What should your app do?", { exact: true })).toBeEmpty();
});
