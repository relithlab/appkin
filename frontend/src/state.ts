import { canonicalDomain } from "./data";
import { parseMarketResult, marketReferenceApp } from "./market";
import type { MarketResult } from "./market";
export type Style = "warm" | "sage" | "ink";
export type Draft = {
  visualDesign?: import("../../shared/visual-design").VisualDesignRef;
  version: 1;
  idea?: string;
  referenceListings?: MarketResult[];
  featureMode?: "automatic";
  workspaceId?: string;
  customFeatures?: { id: string; name: string; description: string }[];
  projectId?: string;
  designId?: string;
  designJobId?: string;
  designProposalId?: string;
  domains: string[];
  selected: Record<string, string[]>;
  baseAppId?: string;
  name: string;
  audience: string;
  description: string;
  style: Style;
  built: boolean;
  goal: string;
};
export const storageKey = "meld.workspace.v1";
export const emptyDraft = (): Draft => ({
  version: 1,
  workspaceId: crypto.randomUUID(),
  domains: [],
  selected: {},
  name: "",
  audience: "",
  description: "",
  style: "warm",
  built: false,
  goal: "",
});

export function loadDraft(): Draft {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (!raw || raw.version !== 1) return emptyDraft();
    const d = emptyDraft();
    if (typeof raw.workspaceId === "string" && /^[a-f\d-]{36}$/.test(raw.workspaceId)) d.workspaceId = raw.workspaceId;
    if (raw.visualDesign && /^[a-f0-9-]{36}$/.test(raw.visualDesign.id) && /^[a-f0-9]{64}$/.test(raw.visualDesign.sha256)) d.visualDesign = raw.visualDesign;
    if (Array.isArray(raw.customFeatures)) d.customFeatures = raw.customFeatures.filter((f: unknown): f is NonNullable<Draft['customFeatures']>[number] => {
      if (!f || typeof f !== 'object') return false;
      const value = f as Record<string, unknown>;
      return typeof value.id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,239}$/.test(value.id) && typeof value.name === 'string' && value.name.length <= 120 && typeof value.description === 'string' && value.description.length <= 1000;
    }).slice(0, 20);
    if (typeof raw.projectId === "string" && /^project-[a-f\d-]{36}$/.test(raw.projectId)) d.projectId = raw.projectId;
    for (const key of ["designId", "designJobId", "designProposalId"] as const)
      if (typeof raw[key] === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(raw[key])) d[key] = raw[key];
    d.domains = Array.isArray(raw.domains)
      ? [
          ...new Set<string>(
            raw.domains
              .filter(
                (v: unknown) =>
                  typeof v === "string" && v.trim() && v.trim().length <= 48,
              )
              .map(canonicalDomain),
          ),
        ].slice(0, 8)
      : [];
    const rawSelected = raw.selected && typeof raw.selected === "object" ? raw.selected : {};
    const priorDescription = raw.idea ?? raw.intent?.idea ?? raw.description;
    if (typeof priorDescription === "string") d.idea = priorDescription.slice(0, 3000);
    if (Array.isArray(raw.referenceListings)) {
      d.referenceListings = raw.referenceListings.slice(0, 5).flatMap((item: unknown) => {
        try {
          const listing = parseMarketResult(item);
          return listing.scanId && listing.apps.length >= 1 && listing.apps.length <= 5 && listing.apps.every(app => app.provenance === "user_listing") ? [listing] : [];
        } catch { return []; }
      });
      const apps = (d.referenceListings || []).flatMap(listing => listing.apps.map(app => marketReferenceApp(listing.domain, app)));
      d.selected = Object.fromEntries(apps.map(app => [app.id, app.features.filter(feature => Array.isArray(rawSelected[app.id]) && rawSelected[app.id].includes(feature.id)).map(feature => feature.id)]));
      d.baseAppId = apps.some(app => app.id === raw.baseAppId) ? raw.baseAppId : undefined;
    }
    for (const key of ["name", "audience", "description", "goal"] as const)
      if (typeof raw[key] === "string")
        d[key] = raw[key].slice(0, key === "name" ? 60 : 600);
    if (["warm", "sage", "ink"].includes(raw.style)) d.style = raw.style;
    d.built =
      raw.built === true &&
      Object.values(d.selected).some((v) => v.length) &&
      !!d.name.trim();
    return d;
  } catch {
    return emptyDraft();
  }
}
