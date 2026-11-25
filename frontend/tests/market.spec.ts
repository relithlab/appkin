import { test, expect } from "./fixtures";
import { buildCatalog } from "../src/market";
import { marketResult } from "./market-data";

test("missing and empty scans never create a catalog from presets", () => {
  expect(buildCatalog(["Productivity", "Notes & lists"], undefined)).toEqual([]);
  const empty = { ...marketResult("Productivity"), apps: [] };
  expect(buildCatalog(["Productivity"], { Productivity: empty })).toEqual([]);
});
