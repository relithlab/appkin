import { parseMarketResult } from "../src/market";

export function marketResult(domain: string, options: { count?: number; indexes?: number[]; prefix?: string } = {}) {
  const generatedAt = new Date().toISOString();
  const names = ["Calendar Pro", "Notes Daily", "Color Notes", "Todo Planner", "Focus Flow"];
  const packages = ["calendar", "notes", "colornote", "todo", "focus"];
  const appIndices = options.indexes || Array.from({ length: options.count ?? names.length }, (_, index) => index);
  return parseMarketResult({
    domain, category: domain, status: "complete", generatedAt, country: "us", language: "en",
    scanId: "scan-" + "a".repeat(64), queries: [], warnings: [],
    apps: appIndices.map((index, position) => {
      const appId = `com.${options.prefix || "example"}.${packages[index]}`;
      return {
        appId, title: names[index], developer: "Example Labs", provenance: "user_listing",
        rank: position + 1, score: 0, summary: "Save notes and lists offline.",
        description: "Write notes, search, and organize them in folders.",
        storeUrl: `https://play.google.com/store/apps/details?id=${appId}`,
        iconUrl: `https://play-lh.googleusercontent.com/icon${index}`,
        screenshots: [`https://play-lh.googleusercontent.com/shot${index}`],
        listedFeatures: { generatedAt, model: "fixture", template: "fixture", items: [
          { name: "Quick notes", detail: "Write and save notes offline." },
          { name: "Find notes", detail: "Find an existing note." },
          { name: "Organize notes", detail: "Keep related notes together." },
        ] },
      };
    }),
  });
}
