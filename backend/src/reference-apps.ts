import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { z, WorkbenchError } from "../../pipeline/dist/src/integration.js";
import { REFERENCE_DOMAIN, packageId } from "../../shared/market";
import type { MarketApp, MarketResult, ReferenceMatch } from "../../shared/market";
import { claudeOptionsFromEnv, createFeatureService } from "./adapters/claude";
import path from "node:path";
import type { SignalsStore } from "./adapters/signals";
import { researchReferences, ResearchCandidate } from "./reference-research";
import { readBody, send } from "./http";
import type { ApiPlugin } from "./http";

const run = promisify(execFile);
const Package = z.string().max(160).regex(packageId);
const Identity = z.object({ appId: Package, title: z.string().trim().min(1).max(120), developer: z.string().trim().min(1).max(120) });
const Listing = Identity.extend({ summary: z.string().max(1000), description: z.string().max(4000), iconUrl: z.string(), screenshots: z.array(z.string()).max(4) });
const Query = z.object({ query: z.string().trim().min(1).max(400) }).strict();
const Idea = z.object({ idea: z.string().trim().min(1).max(3000) }).strict();
const Selection = z.object({ appId: Package }).strict();

export function referenceInput(query: string) {
  if (!query.includes("://")) {
    if (query.length > 120 || query.includes("/")) throw new WorkbenchError("invalid_reference", "Enter an app name or a Google Play app link.", 400);
    return { name: query };
  }
  try {
    const url = new URL(query);
    const ids = url.searchParams.getAll("id");
    if (url.origin === "https://play.google.com" && !url.username && !url.password && url.pathname === "/store/apps/details" && ids.length === 1) {
      return { appId: Package.parse(ids[0]) };
    }
  } catch { /* Use the same message for every invalid store link. */ }
  throw new WorkbenchError("invalid_reference", "Paste the Google Play link for an individual app.", 400);
}

export function referenceAppsApi(env: Record<string, string | undefined>, frontendDir: string, signals: SignalsStore): ApiPlugin {
  const listingDir = path.resolve(frontendDir, env.MELD_MARKET_DIR || "..");
  const interpreter = process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python";
  const python = env.MELD_MARKET_PYTHON || path.join(listingDir, interpreter);
  const features = createFeatureService(claudeOptionsFromEnv(env, frontendDir));
  async function readListing(action: "lookup" | "listing" | "search", value: string, signal: AbortSignal) {
    try {
      const { stdout } = await run(python, ["-m", "app_market.reference", action, value], { cwd: listingDir, timeout: 30000, maxBuffer: 128_000, signal });
      return JSON.parse(stdout) as unknown;
    } catch {
      throw new WorkbenchError("listing_unavailable", "Google Play did not respond. Try again or continue with your description.", 502);
    }
  }
  async function loadReference(appId: string, signal: AbortSignal, recommendationReason?: string) {
    const listing = Listing.nullable().parse(await readListing("listing", appId, signal));
    if (!listing || listing.appId !== appId) throw new WorkbenchError("listing_not_found", "That Google Play listing is unavailable.", 404);
    const { features: summaries } = await features.extract(REFERENCE_DOMAIN, { app_id: appId, title: listing.title, summary: listing.summary, description: listing.description }, false, signal);
    const app: MarketApp = { ...listing, recommendationReason, provenance: "user_listing", rank: 1, score: 0, storeCategory: REFERENCE_DOMAIN, genreId: null, rating: null, ratings: 0, installs: 0, offersIap: false, containsAds: false, price: 0, currency: null, components: {}, recentReviews: 0, storeUrl: `https://play.google.com/store/apps/details?id=${encodeURIComponent(appId)}`, listedFeatures: summaries[appId] };
    return app;
  }
  async function saveReferences(apps: MarketApp[], additionalApps: ReferenceMatch[] = []) {
    const record: MarketResult = { domain: REFERENCE_DOMAIN, category: REFERENCE_DOMAIN, genreId: null, queries: [], country: "us", language: "en", status: "complete", generatedAt: new Date().toISOString(), apps, additionalApps, warnings: [], candidates: apps.length + additionalApps.length, ranked: 0, failedRequests: 0, windowDays: 0 };
    return signals.record(record);
  }
  const install: ApiPlugin["configureServer"] = server => { server.middlewares.use(async (req, res, next) => {
    if (!req.url?.startsWith("/api/reference-apps/")) return next();
    const controller = new AbortController();
    const cancel = () => controller.abort();
    res.once("close", cancel);
    try {
      if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) throw new WorkbenchError("origin_denied", "Open Appkin Community from its own browser address.", 403);
      if (req.method !== "POST") throw new WorkbenchError("not_found", "Endpoint not found.", 404);
      if (req.url === "/api/reference-apps/discover") {
        const { idea } = Idea.parse(await readBody(req));
        const { name, picks } = await researchReferences(idea, path.join(frontendDir, ".meld-cache"), async query =>
          z.array(ResearchCandidate).max(8).parse(await readListing("search", query, controller.signal)), controller.signal);
        const results = await Promise.allSettled(picks.slice(0, 3).map(pick => loadReference(pick.appId, controller.signal, pick.reason)));
        controller.signal.throwIfAborted();
        if (results.length && results.every(result => result.status === "rejected")) {
          const failure = results[0];
          if (failure.status === "rejected") throw failure.reason;
        }
        const apps = results.flatMap(result => result.status === "fulfilled" ? [result.value] : []);
        const usedIds = new Set(apps.map(app => app.appId));
        const additionalApps = picks.filter(pick => !usedIds.has(pick.appId)).slice(0, 5)
          .map(({ appId, title, developer, summary, iconUrl }) => ({ appId, title, developer, summary, iconUrl }));
        const references = apps.length ? [{ reference: await saveReferences(apps, additionalApps) }] : [];
        return send(res, 200, { name, references });
      }
      if (req.url === "/api/reference-apps/lookup") {
        const input = referenceInput(Query.parse(await readBody(req)).query);
        const listing = input.appId ? Listing.nullable().parse(await readListing("listing", input.appId, controller.signal)) : null;
        const apps = input.appId ? (listing ? [Identity.parse(listing)] : []) : z.array(Identity).max(5).parse(await readListing("lookup", input.name!, controller.signal));
        return send(res, 200, { apps });
      }
      if (req.url !== "/api/reference-apps/add") throw new WorkbenchError("not_found", "Endpoint not found.", 404);
      const { appId } = Selection.parse(await readBody(req));
      send(res, 200, { reference: await saveReferences([await loadReference(appId, controller.signal)]) });
    } catch (error) {
      const e = error as WorkbenchError;
      if (!controller.signal.aborted) send(res, error instanceof z.ZodError ? 400 : e.status || 502, { error: { code: e.code || "reference_failed", message: error instanceof z.ZodError ? "Check your idea or Google Play link and try again." : e.status ? e.message : "Appkin could not load that reference. Try again or continue with your description." } });
    } finally { res.off("close", cancel); }
  }); };
  return { name: "appkin-reference-apps", configureServer: install, configurePreviewServer: install };
}
