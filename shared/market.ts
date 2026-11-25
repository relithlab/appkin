import { domains, featureById } from "./catalog";
import type { Feature, ReferenceApp } from "./catalog";

// Older listing records retain their original numeric fields for saved projects,
// normalized by the local server. Values are public Google Play snapshots.
export type MarketApp = {
  recommendationReason?: string;
  provenance?: "curated_apk" | "user_listing";
  appId: string;
  rank: number;
  title: string;
  developer: string;
  storeCategory: string;
  genreId: string | null;
  summary: string;
  rating: number | null;
  ratings: number;
  installs: number;
  offersIap: boolean;
  containsAds: boolean;
  price: number;
  currency: string | null;
  score: number;
  components: Record<string, number>;
  recentReviews: number;
  storeUrl: string;
  // The developer's store description; absent in scans saved before it existed.
  description?: string;
  // Google Play image links ("" and [] when missing); absent in older scans.
  iconUrl?: string;
  screenshots?: string[];
  // High-level features summarized from the description by Claude Code.
  listedFeatures?: ListedFeatures;
  // Kept from an earlier scan because the user selected its features.
  retained?: boolean;
};
export type ListedFeature = { name: string; detail: string };
export type ListedFeatures = {
  items: ListedFeature[];
  // Provenance, so a result can be traced to its prompt template and model.
  model: string;
  template: string;
  generatedAt: string;
};
export type ReferenceMatch = {
  appId: string;
  title: string;
  developer: string;
  summary: string;
  iconUrl?: string;
};
export type MarketStatus = "complete" | "partial" | "insufficient_results";
export type MarketResult = {
  scanId?: string;
  domain: string;
  category: string;
  genreId: string | null;
  queries: string[];
  country: string;
  language: string;
  status: MarketStatus;
  generatedAt: string;
  apps: MarketApp[];
  additionalApps?: ReferenceMatch[];
  warnings: string[];
  candidates: number;
  ranked: number;
  failedRequests: number;
  windowDays: number;
};

export const REFERENCE_DOMAIN = "Reference apps";
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const count = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
export const packageId = /^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+$/;
// One line of plain text: no control characters, collapsed whitespace.
export const plainLine = (v: unknown, max: number) =>
  typeof v === "string"
    ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max)
    : "";

// Only images on Google Play's image server are shown; anything else is dropped.
const imageUrl = (v: unknown) =>
  typeof v === "string" &&
  v.length <= 600 &&
  /^https:\/\/play-lh\.googleusercontent\.com\/[\w\-/=]+$/.test(v)
    ? v
    : "";
// Asks Google's image server for a smaller copy, e.g. "s128" or "h560".
export const sizedImage = (url: string, size: string) =>
  `${url.replace(/=[^/]*$/, "")}=${size}-rw`;

// Validates features from the local server or a saved workspace.
export function parseListedFeatures(v: unknown): ListedFeatures | undefined {
  if (!isRecord(v) || !Array.isArray(v.items)) return undefined;
  const generatedAt = text(v.generatedAt, 40);
  const model = plainLine(v.model, 80);
  const template = plainLine(v.template, 80);
  if (!model || !template || Number.isNaN(Date.parse(generatedAt)))
    return undefined;
  const items = v.items
    .filter(isRecord)
    .map((f) => ({ name: plainLine(f.name, 60), detail: plainLine(f.detail, 200) }))
    .filter((f) => f.name)
    .slice(0, 6);
  return { items, model, template, generatedAt };
}
const statuses: MarketStatus[] = ["complete", "partial", "insufficient_results"];

function marketApp(v: unknown): MarketApp {
  if (!isRecord(v)) throw new Error("Invalid market app");
  const appId = text(v.appId, 160);
  const title = text(v.title, 120);
  const storeUrl = text(v.storeUrl, 400);
  const rank = v.rank;
  const score = v.score;
  if (
    !packageId.test(appId) ||
    !title ||
    !storeUrl.startsWith("https://play.google.com/") ||
    typeof rank !== "number" ||
    !Number.isInteger(rank) ||
    rank < 1 ||
    typeof score !== "number" ||
    !Number.isInteger(score) ||
    (score < 1 && !((v.provenance === "curated_apk" || v.provenance === "user_listing") && score === 0)) ||
    score > 15
  )
    throw new Error("Invalid market app");
  const components = isRecord(v.components)
    ? Object.fromEntries(
        Object.entries(v.components)
          .filter(([, n]) => typeof n === "number" && Number.isFinite(n))
          .slice(0, 8)
          .map(([k, n]) => [k.slice(0, 40), Math.min(1, Math.max(0, n as number))]),
      )
    : {};
  return {
    appId,
    rank,
    title,
    developer: text(v.developer, 120) || "Unknown",
    storeCategory: text(v.storeCategory, 80) || "Unknown",
    genreId: text(v.genreId, 80) || null,
    summary: text(v.summary, 1000),
    rating:
      typeof v.rating === "number" && v.rating >= 0 && v.rating <= 5
        ? v.rating
        : null,
    ratings: count(v.ratings),
    installs: count(v.installs),
    offersIap: v.offersIap === true,
    containsAds: v.containsAds === true,
    price: count(v.price),
    currency: text(v.currency, 8) || null,
    score,
    components,
    recentReviews: count(v.recentReviews),
    storeUrl,
    ...(typeof v.description === "string"
      ? { description: v.description.trim().slice(0, 4000) }
      : {}),
    ...(typeof v.iconUrl === "string" ? { iconUrl: imageUrl(v.iconUrl) } : {}),
    ...(Array.isArray(v.screenshots)
      ? { screenshots: v.screenshots.map(imageUrl).filter(Boolean).slice(0, 4) }
      : {}),
    ...(parseListedFeatures(v.listedFeatures)
      ? { listedFeatures: parseListedFeatures(v.listedFeatures) }
      : {}),
    ...(v.retained === true ? { retained: true } : {}),
    ...(typeof v.recommendationReason === "string" ? { recommendationReason: v.recommendationReason.trim().slice(0, 260) } : {}),
    ...(v.provenance === "curated_apk" || v.provenance === "user_listing" ? { provenance: v.provenance } : {}),
  };
}

// Validates a normalized result, both from the local API and from saved workspaces.
export function parseAdditionalReferences(value: unknown, exclude: ReadonlySet<string>): ReferenceMatch[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set(exclude);
  const matches: ReferenceMatch[] = [];
  for (const entry of value.slice(0, 5)) {
    if (!isRecord(entry)) continue;
    const appId = text(entry.appId, 160);
    const title = plainLine(entry.title, 120);
    const developer = plainLine(entry.developer, 120);
    if (!packageId.test(appId) || seen.has(appId) || !title || !developer) continue;
    seen.add(appId);
    const icon = imageUrl(entry.iconUrl);
    matches.push({ appId, title, developer, summary: plainLine(entry.summary, 450), ...(icon ? { iconUrl: icon } : {}) });
  }
  return matches;
}

export function parseMarketResult(v: unknown): MarketResult {
  if (!isRecord(v) || !Array.isArray(v.apps) || v.apps.length > 240)
    throw new Error("Invalid market result");
  const domain = text(v.domain, 48);
  const status = statuses.find((s) => s === v.status);
  const generatedAt = text(v.generatedAt, 40);
  if (!domain || !status || Number.isNaN(Date.parse(generatedAt)))
    throw new Error("Invalid market result");
  const seen = new Set<string>();
  const apps = v.apps.map(marketApp).filter((a) => {
    const fresh = !seen.has(a.appId);
    seen.add(a.appId);
    return fresh;
  });
  const additionalApps = parseAdditionalReferences(v.additionalApps, seen);
  return {
    domain,
    ...(typeof v.scanId === "string" && /^scan-[a-f\d]{64}$/.test(v.scanId) ? { scanId: v.scanId } : {}),
    category: text(v.category, 120) || domain,
    genreId: text(v.genreId, 80) || null,
    queries: Array.isArray(v.queries)
      ? v.queries.map((q) => text(q, 120)).filter(Boolean).slice(0, 8)
      : [],
    country: text(v.country, 8) || "us",
    language: text(v.language, 12) || "en",
    status,
    generatedAt,
    apps,
    ...(additionalApps.length ? { additionalApps } : {}),
    warnings: Array.isArray(v.warnings)
      ? v.warnings.map((w) => text(w, 300)).filter(Boolean).slice(0, 6)
      : [],
    candidates: count(v.candidates),
    ranked: count(v.ranked),
    failedRequests: count(v.failedRequests),
    windowDays: count(v.windowDays),
  };
}

// The features Claude Code found in the store listing, as choosable features.
// Ids carry the app id, so the same name from two apps stays two features.
export function listedFeatureChoices(app: MarketApp): Feature[] {
  const used = new Set<string>();
  return (app.listedFeatures?.items || []).map((f) => {
    const base =
      f.name
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) || "feature";
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    used.add(slug);
    return {
      id: `${app.appId}:${slug}`,
      name: f.name,
      description: f.detail || f.name,
      icon: "Sparkles",
      flow: "",
      listed: true,
    };
  });
}

const palette = [
  ["#a85038", "#f8e8df"],
  ["#53745d", "#e9eee4"],
  ["#826342", "#f4eddd"],
  ["#536f87", "#e7edf2"],
  ["#816d97", "#eee8f3"],
];
function colorsFor(domain: string, appId: string) {
  const known = domains.find((d) => d.name === domain);
  if (known) return [known.color, known.bg];
  let hash = 0;
  for (const c of appId) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length];
}
// Selected features saved before listing summaries remain readable.
export function marketReferenceApp(
  domain: string,
  app: MarketApp,
  chosen: unknown = [],
): ReferenceApp {
  const listed = listedFeatureChoices(app);
  const kept = Array.isArray(chosen)
    ? Object.keys(featureById).filter(
        (id) => chosen.includes(id),
      )
    : [];
  const features: Feature[] = [
    ...listed,
    ...kept.map((id) => featureById[id]),
  ];
  const [color, bg] = colorsFor(domain, app.appId);
  const summary = app.summary || `${app.title} by ${app.developer}.`;
  return {
    id: app.appId,
    name: app.title,
    domain,
    tagline: summary,
    description: summary,
    icon:
      features[0]?.icon ||
      domains.find((d) => d.name === domain)?.icon ||
      "Sparkles",
    color,
    bg,
    label: "Google Play listing",
    features,
    market: app,
  };
}

// The saved listings are the catalog. Keep the user's order and deduplicate IDs.
export function buildCatalog(
  chosen: string[],
  market: Record<string, MarketResult> | undefined,
  selected: Record<string, unknown>,
): ReferenceApp[] {
  const apps = new Map<string, ReferenceApp>();
  for (const domain of chosen) {
    for (const listing of market?.[domain]?.apps || []) {
      if (!apps.has(listing.appId)) apps.set(listing.appId, marketReferenceApp(domain, listing, selected[listing.appId]));
    }
  }
  return [...apps.values()];
}
