import { REFERENCE_DOMAIN } from "../../shared/market";
import type { Draft } from "./state";
import { listedFeatureChoices } from "./market";
export type { Project, Job, UserDocument } from "../../shared/contracts";

export function handoffBody(draft: Draft) {
  const listings = draft.referenceListings || [];
  const apps = listings.flatMap(listing => listing.apps);
  const references = apps.map(app => ({
    appId: app.appId,
    features: draft.featureMode === "automatic" ? [] : listedFeatureChoices(app).filter(feature => draft.selected[app.appId]?.includes(feature.id)).map(({ id, name, description }) => ({ id, name, description })),
  }));
  const base = apps.find(app => app.appId === draft.baseAppId);
  const chosen = [...references.flatMap(app => app.features), ...(draft.customFeatures || [])];
  const fallback = [
    base ? `Use the main workflow described in the selected ${base.title} listing as a starting point.` : "",
    chosen.length ? `Build an Android app with these chosen features: ${[...new Set(chosen.map(feature => feature.name))].join(", ")}.` : "",
  ].filter(Boolean).join(" ");
  const input = draft.idea?.trim() || fallback;
  if (!input || !draft.name.trim()) throw new Error("Describe your app or choose reference features first.");
  return {
    ...(draft.featureMode === "automatic" ? { featureMode: draft.featureMode } : base ? { baseAppId: base.appId } : {}),
    brief: { ...(draft.visualDesign ? { visualDesign: draft.visualDesign } : {}), input, name: draft.name.trim(), audience: draft.audience, purpose: input.slice(0, 600), goal: draft.goal, style: draft.style, domains: apps.length ? [REFERENCE_DOMAIN] : [] },
    scanIds: listings.map(listing => listing.scanId!),
    references,
  };
}
export async function handoffKey(body: unknown) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(body)));
  const hex = [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
