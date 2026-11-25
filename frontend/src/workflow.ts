import { REFERENCE_DOMAIN } from "../../shared/market";
import { listedFeatureChoices } from "./market";
import { selectedApps } from "./state";
import type { Draft } from "./state";
import { intentBrief } from "./intent";
export type { Project, Job, UserDocument } from "../../shared/contracts";

export function handoffBody(draft: Draft) {
  if (draft.referenceListings) {
    const apps = draft.referenceListings.flatMap(listing => listing.apps);
    const references = apps.map(app => ({
      appId: app.appId,
      features: listedFeatureChoices(app).filter(feature => draft.selected[app.appId]?.includes(feature.id)).map(({ id, name, description }) => ({ id, name, description })),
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
      ...(base ? { baseAppId: base.appId } : {}),
      brief: { input, name: draft.name.trim(), audience: draft.audience, purpose: input.slice(0, 600), goal: draft.goal, style: draft.style, domains: apps.length ? [REFERENCE_DOMAIN] : [] },
      scanIds: draft.referenceListings.map(listing => listing.scanId!),
      references,
    };
  }
  const apps = selectedApps(draft);
  if (!draft.name.trim()) throw new Error("Give your app a name first.");
  if (!apps.length || apps.length > 5) throw new Error("Choose one to five reference apps for this build.");
  if (apps.some(a => !a.market || a.id !== draft.baseAppId && !a.market.listedFeatures)) throw new Error("Choose live apps with completed feature summaries for your selected improvements.");
  const scans = Object.values(draft.market || {}).filter(s => apps.some(a => s.apps.some(x => x.appId === a.id && !x.retained)));
  if (!scans.length || scans.some(s => !s.scanId) || apps.some(a => !scans.some(s => s.apps.some(x => x.appId === a.id && !x.retained)))) throw new Error("Rescan your domains to save the references for this build.");
  const base = apps.find(app => app.id === draft.baseAppId);
  const fallback = base ? `Build around ${base.name}'s primary purpose and core user loop. Adapt the selected and custom features as improvements to this base.` : `Build ${draft.name} from the selected features.`;
  return {
    ...(draft.baseAppId ? { baseAppId: draft.baseAppId } : {}),
    brief: { ...(draft.visualDesign ? { visualDesign: draft.visualDesign } : {}), input: (draft.discoverySource !== "domains" ? intentBrief(draft.intent) : "") || draft.goal || draft.description || fallback, name: draft.name.trim(), audience: draft.audience, purpose: draft.description, goal: draft.goal, style: draft.style, domains: draft.domains },
    scanIds: scans.map(s => s.scanId!),
    references: apps.map(a => ({ appId: a.id, features: a.features.filter(f => draft.selected[a.id]?.includes(f.id)).map(({ id, name, description }) => ({ id, name, description })) })),
  };
}
export async function handoffKey(body: unknown) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(body)));
  const hex = [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
