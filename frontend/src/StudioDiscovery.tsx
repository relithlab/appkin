import { useEffect, useState } from "react";
import { api } from "./api";
import { Icon } from "./icons";
import { intentBrief } from "./intent";
import ReferenceApps, { FeatureMix } from "./ReferenceApps";
import { emptyDraft, loadDraft, storageKey } from "./state";
import type { Draft } from "./state";
import { marketReferenceApp } from "./market";
import type { MarketResult } from "./market";
import type { Brief, FeatureRequest } from "../../shared/contracts";

type Candidate = { appId: string; title: string; developer: string };
type Props = { initialBrief?: Brief; projectId?: string; savedReferences?: MarketResult[]; savedBaseAppId?: string; savedSelections?: Record<string, string[]>; savedFeatures?: FeatureRequest[]; busy: boolean; confirm: (draft: Draft) => Promise<void> };

export default function StudioDiscovery({ initialBrief, projectId, savedReferences, savedBaseAppId, savedSelections, savedFeatures, busy, confirm }: Props) {
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = loadDraft();
    if (saved.projectId === projectId) {
      return {
        ...saved, idea: saved.idea ?? (intentBrief(saved.intent).slice(0, 3000) || saved.intent?.idea || initialBrief?.input || ""),
        referenceListings: saved.referenceListings || [],
        ...(saved.referenceListings ? {} : { baseAppId: undefined, selected: {} }),
      };
    }
    return { ...emptyDraft(), name: initialBrief?.name || "", audience: initialBrief?.audience || "", idea: initialBrief?.input || "", referenceListings: savedReferences || [], baseAppId: savedBaseAppId, selected: savedSelections || {}, customFeatures: savedFeatures || [] };
  });
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Candidate[]>([]);
  const [pending, setPending] = useState<"lookup" | "listing">();
  const [feature, setFeature] = useState("");
  const [error, setError] = useState("");
  const [referenceError, setReferenceError] = useState("");
  const listings = draft.referenceListings || [];
  const apps = listings.flatMap(listing => listing.apps.map(app => marketReferenceApp(listing.domain, app)));
  const custom = draft.customFeatures || [];
  const locked = busy || Boolean(pending);
  const hasScope = Boolean(draft.idea?.trim() || draft.baseAppId || custom.length || Object.values(draft.selected).some(ids => ids.length));

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch { /* The active draft remains in memory. */ }
  }, [draft]);

  function update(patch: Partial<Draft>) {
    setDraft(current => ({ ...current, ...patch }));
    setError("");
  }

  async function lookup() {
    if (locked || !query.trim() || apps.length >= 5) return;
    setPending("lookup");
    setReferenceError("");
    setMatches([]);
    try {
      const found = await api<{ apps: Candidate[] }>("/api/reference-apps/lookup", { query: query.trim() });
      setMatches(found.apps);
      if (!found.apps.length) setReferenceError("No matching name. Try the full name or paste the Google Play link.");
    } catch (failure) {
      setReferenceError((failure as Error).message);
    } finally {
      setPending(undefined);
    }
  }

  async function add(appId: string) {
    if (locked || apps.length >= 5 || apps.some(app => app.id === appId)) return;
    setPending("listing");
    setReferenceError("");
    try {
      const { reference } = await api<{ reference: MarketResult }>("/api/reference-apps/add", { appId });
      update({ referenceListings: [...listings, reference] });
      setMatches([]);
      setQuery("");
    } catch (failure) {
      setReferenceError((failure as Error).message);
    } finally {
      setPending(undefined);
    }
  }

  function remove(appId: string) {
    const { [appId]: _removed, ...selected } = draft.selected;
    update({
      referenceListings: listings.map(listing => ({ ...listing, apps: listing.apps.filter(app => app.appId !== appId) })).filter(listing => listing.apps.length),
      selected,
      baseAppId: draft.baseAppId === appId ? undefined : draft.baseAppId,
      customFeatures: custom.filter(item => !item.id.startsWith(`${appId}:`)),
    });
  }

  function selectAll(appId: string, ids: string[]) {
    update({
      selected: { ...draft.selected, [appId]: ids },
      customFeatures: custom.filter(item => !item.id.startsWith(`${appId}:`) || ids.includes(item.id)),
    });
  }

  function select(appId: string, id: string, checked: boolean) {
    const current = draft.selected[appId] || [];
    selectAll(appId, checked ? [...new Set([...current, id])] : current.filter(item => item !== id));
  }

  async function submit() {
    if (locked || !hasScope) return;
    const total = Object.values(draft.selected).flat().length + custom.filter(item => !apps.some(app => app.features.some(feature => feature.id === item.id))).length;
    if (total > 20 || custom.some(item => !item.name.trim())) {
      setError("Choose up to 20 features and give each custom feature a name.");
      return;
    }
    await confirm({ ...draft, name: draft.name.trim() || "My app" });
  }

  return <div className="studio-discovery">
    <section className="studio-card studio-reference-panel" aria-label="Your app idea">
      <label className="studio-input-label" htmlFor="community-idea">What should your app do?</label>
      <textarea id="community-idea" rows={5} maxLength={3000} value={draft.idea || ""} onChange={event => update({ idea: event.target.value })} placeholder="I need one place to track cake orders, pickup times, and deposits." />
      <details className="studio-details"><summary>App name and preferences</summary><div className="studio-form-grid">
        <label>App name<input maxLength={60} value={draft.name} onChange={event => update({ name: event.target.value })} placeholder="My app" /></label>
        <label>Who is it for?<input maxLength={600} value={draft.audience} onChange={event => update({ audience: event.target.value })} /></label>
      </div></details>
    </section>

    <div className="studio-selection-layout community-selection">
      <section className="studio-card studio-reference-panel" aria-label="Reference apps">
        <h2>Add reference apps</h2><p>Optional. Bring up to five apps you already know and pick the features you want to adapt.</p>
        <form className="community-reference-form" onSubmit={event => { event.preventDefault(); void lookup(); }}>
          <label className="studio-input-label" htmlFor="reference-query">App name or Google Play link</label>
          <div className="studio-inline"><input id="reference-query" value={query} maxLength={400} disabled={locked || apps.length >= 5} onChange={event => { setQuery(event.target.value); setMatches([]); setReferenceError(""); }} placeholder="Bakesy or a Play Store link" /><button className="studio-button secondary" disabled={locked || !query.trim() || apps.length >= 5}>Look up app</button></div>
        </form>
        {pending && <p role="status" className="studio-note">{pending === "lookup" ? "Looking up that app…" : "Reading this Google Play listing…"}</p>}
        {referenceError && <p role="alert" className="studio-note">{referenceError}</p>}
        {matches.length > 0 && <ul className="community-reference-matches" aria-label="Matching app names">{matches.map(app => {
          const added = apps.some(existing => existing.id === app.appId);
          return <li key={app.appId}><div><strong>{app.title}</strong><small>{app.developer} · {app.appId}</small></div><button type="button" className="studio-button secondary" aria-label={`Add ${app.title}`} disabled={locked || added} onClick={() => void add(app.appId)}>{added ? "Added" : "Add reference"}</button></li>;
        })}</ul>}
        {apps.length > 0 && <div className="community-added-references" aria-label="Added references">{apps.map(app => <button type="button" key={app.id} className="studio-text-button" disabled={locked} aria-label={`Remove reference ${app.name}`} onClick={() => remove(app.id)}>{app.name} <Icon name="X" size={14} /></button>)}</div>}
        <ReferenceApps listingOnly apps={apps} baseAppId={draft.baseAppId} chooseBase={id => update({ baseAppId: id })} selections={draft.selected} custom={custom} disabled={locked} select={select} selectAll={selectAll} customize={(appId, item) => update({ selected: { ...draft.selected, [appId]: [...new Set([...(draft.selected[appId] || []), item.id])] }, customFeatures: [...custom.filter(f => f.id !== item.id), item] })} />
      </section>
      <aside className="studio-card studio-mix-panel" aria-label="Feature mixer">
        <h2>Your app plan</h2>
        {draft.baseAppId && <div className="studio-base-summary is-selected"><strong>{apps.find(app => app.id === draft.baseAppId)?.name} as a starting point</strong><button className="studio-text-button" disabled={locked} onClick={() => update({ baseAppId: undefined })}>Clear starting point</button></div>}
        {Boolean(apps.length || custom.length) && <FeatureMix apps={apps} selections={draft.selected} custom={custom} disabled={locked} remove={select} removeCustom={id => update({ customFeatures: custom.filter(f => f.id !== id) })} />}
        <label className="studio-input-label" htmlFor="studio-custom-feature">Your own feature idea</label>
        <div className="studio-inline"><input id="studio-custom-feature" value={feature} maxLength={120} onChange={event => setFeature(event.target.value)} placeholder="Add pickup date to each order" /><button className="studio-button secondary" disabled={locked || !feature.trim() || custom.length >= 20} onClick={() => { update({ customFeatures: [...custom, { id: `custom-${crypto.randomUUID()}`, name: feature.trim(), description: feature.trim() }] }); setFeature(""); }}>Add</button></div>
        <button className="studio-button primary" disabled={locked || !hasScope} onClick={() => void submit()}>{apps.length ? "Confirm features and generate design" : "Generate design from description"} <Icon name="Sparkles" size={17} /></button>
        {error && <p className="studio-error" role="alert">{error}</p>}
      </aside>
    </div>
  </div>;
}
