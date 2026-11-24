import { useEffect, useState } from "react";
import IntentPanel from "./IntentPanel";
import ReferenceApps, { FeatureMix } from "./ReferenceApps";
import type { FeatureSummaryStatus } from "./ReferenceApps";
import DiscoveryProgress from "./DiscoveryProgress";
import { Icon } from "./icons";
import type { ReferenceApp } from "./data";
import { emptyDraft, loadDraft, storageKey, catalog, startDiscovery, withMarketResult, withListedFeatures } from "./state";
import type { Draft } from "./state";
import { buildCatalog, referenceFit } from "./market";
import { featureMatches, rankForIntent } from "./relevance";
import { defaultComplexity } from "./feasibility";
import { useMarket } from "./useMarket";
import { useListedFeatures } from "./useFeatures";
import type { Brief } from "../../shared/contracts";

type Props = { initialBrief?: Brief; projectId?: string; busy: boolean; confirm: (draft: Draft) => Promise<void> };
export default function StudioDiscovery({ initialBrief, projectId, busy, confirm }: Props) {
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = loadDraft();
    if (!initialBrief) return saved;
    if (saved.projectId === projectId) return { ...saved, discoveryStarted: false };
    return { ...emptyDraft(), name: initialBrief.name, audience: initialBrief.audience, description: initialBrief.purpose, goal: initialBrief.goal, style: initialBrief.style, domains: initialBrief.domains.slice(0, 2), intent: initialBrief.input ? { idea: initialBrief.input.slice(0, 3000), turns: [], approved: false } : undefined };
  });
  const [query, setQuery] = useState(""), [feature, setFeature] = useState(""), [error, setError] = useState("");
  const [showAllMatches, setShowAllMatches] = useState(false), [requestedSummaries, setRequestedSummaries] = useState<string[]>([]);
  const source = draft.discoverySource || (draft.intent?.approved ? "idea" : "domains");
  const searching = draft.discoveryStarted && (source === "domains" || draft.intent?.approved);
  const plan = source === "idea" && draft.intent?.approved ? draft.intent.reply?.plan : undefined;
  const activeDomains = searching ? draft.domains : [];
  const market = useMarket(activeDomains, draft.market, (name, result) => setDraft(d => withMarketResult(d, name, result)), plan?.topics);
  const all = buildCatalog(draft.domains, draft.market);
  const eligible = catalog(draft);
  const visibleIds = new Set(eligible.map(a => a.id));
  const hidden = all.filter(a => !visibleIds.has(a.id));
  const matching = rankForIntent(eligible, plan).filter(a => `${a.name} ${a.tagline} ${a.features.map(f => `${f.name} ${f.description}`).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  const pinnedIds = new Set([...Object.entries(draft.selected).filter(([, ids]) => ids.length).map(([id]) => id), ...(draft.baseAppId ? [draft.baseAppId] : [])]);
  const topMatches = [...matching.filter(app => pinnedIds.has(app.id)), ...matching.filter(app => !pinnedIds.has(app.id))].slice(0, 20);
  const shown = showAllMatches ? topMatches : [...topMatches.slice(0, 8), ...topMatches.slice(8).filter(app => pinnedIds.has(app.id))];
  const summaryTargets = [...new Set([...topMatches.slice(0, 8).map(app => app.id), ...requestedSummaries, ...pinnedIds])];
  const listing = useListedFeatures(activeDomains, draft.market, features => setDraft(d => withListedFeatures(d, features)), (draft.complexity ?? defaultComplexity) === "review", summaryTargets);
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(draft)); } catch { setError("This browser could not save your choices. Keep this page open while you continue."); } }, [draft]);
  function update(patch: Partial<Draft>) {
    setDraft(d => ({ ...d, ...patch,
      ...(patch.domains || Object.hasOwn(patch, "intent") ? { customFeatures: [], selected: {}, baseAppId: undefined } : {}),
      ...(patch.domains && !Object.hasOwn(patch, "intent") ? { market: {}, selected: {}, discoveryStarted: false } : {}),
      ...(Object.hasOwn(patch, "intent") && !patch.intent?.approved ? {
        discoveryStarted: false,
        ...(d.intent?.reply?.plan ? {
          goal: d.goal === d.intent.reply.plan.summary ? "" : d.goal,
          description: d.description === d.intent.reply.plan.summary ? "" : d.description,
          audience: d.audience === d.intent.reply.plan.audience ? "" : d.audience,
        } : {}),
      } : {}),
      ...(Object.hasOwn(patch, "intent") && !patch.intent ? { market: {} } : {}),
    }));
    setError("");
  }
  const custom = draft.customFeatures || [];
  const baseApp = all.find(a => a.id === draft.baseAppId);
  const selectedCount = new Set([...Object.entries(draft.selected).filter(([, ids]) => ids.length).map(([id]) => id), ...(draft.baseAppId ? [draft.baseAppId] : [])]).size;
  const selectedFeatureIds = new Set(Object.values(draft.selected).flat());
  const own = custom.filter(f => !all.some(a => a.features.some(item => item.id === f.id)));
  const featureCount = selectedFeatureIds.size + own.length;
  function summaryStatus(app: ReferenceApp): FeatureSummaryStatus {
    const names = [app.domain, ...(app.alsoIn || [])];
    const active = names.map(name => listing.states[name]).find(state => state?.phase === "running" && state.appIds.includes(app.id));
    if (active?.phase === "running") return { phase: active.queued ? "queued" : "loading" };
    const failed = names.find(name => listing.states[name]?.phase === "error");
    if (failed) return { phase: "paused", retry: () => void listing.retry(failed) };
    if (listing.connection?.available === false) return { phase: "unavailable", retry: () => void listing.check() };
    return { phase: listing.connection?.available ? "queued" : "pending" };
  }
  function selectAll(appId: string, ids: string[]) {
    update({ selected: { ...draft.selected, [appId]: ids }, customFeatures: custom.filter(f => !all.find(a => a.id === appId)?.features.some(item => item.id === f.id) || ids.includes(f.id)) });
  }
  function select(appId: string, id: string, checked: boolean) {
    selectAll(appId, checked ? [...new Set([...(draft.selected[appId] || []), id])] : (draft.selected[appId] || []).filter(f => f !== id));
  }
  async function submit() {
    if (!draft.baseAppId) { setError("Choose a foundation app to continue."); return; }
    if (selectedCount > 5) { setError("Choose up to five reference apps."); return; }
    if (selectedFeatureIds.size + own.length > 20) { setError("Choose up to 20 features for this first version."); return; }
    if (custom.some(f => !f.name.trim() || !f.description.trim())) { setError("Give each custom feature a name and description."); return; }
    await confirm({ ...draft, name: draft.name.trim() || `${draft.domains[0] || "My"} app`.slice(0, 60) });
  }
  return <div className="studio-discovery">
    {!searching ? <>
      <IntentPanel draft={draft} update={update} onApproved={() => setDraft(d => startDiscovery(d, "idea"))} />
    </> : <>
      <button className="studio-text-button" onClick={() => update({ discoveryStarted: false })}><Icon name="ArrowLeft" size={15} />Edit your idea</button>
      {plan && <div className="studio-card"><h2>Your confirmed search</h2><p>{plan.summary}</p><p className="studio-note">{plan.features.map(f => f.name).join(" · ")}</p></div>}
      <div className="studio-selection-layout">
      <section className="studio-card studio-reference-panel" aria-label="Market signals"><h2>Choose what goes into your app</h2><p>Use a reference app as the foundation, choose individual features, or do both. Nothing is added unless you select it.</p>
        {!market.connection?.available && <p role="status" className="studio-note">{market.connection?.reason || "Connecting to the app store…"} <button className="studio-text-button" onClick={() => void market.check()}>Check connection</button></p>}
        {draft.domains.map(name => {
          const scan = draft.market?.[name], pending = market.scans[name], summaries = listing.states[name];
          const fits = scan?.apps.filter(a => eligible.some(e => e.id === a.appId)).length || 0;
          const summaryApps = scan?.apps.filter(a => !a.retained && a.description !== undefined && visibleIds.has(a.appId)) || [];
          const completed = summaryApps.filter(a => a.listedFeatures).length;
          return <div className="studio-scan-row" key={name}><div><strong>{name}</strong>
            <p className="studio-note" role="status">{pending?.phase === "scanning" ? (pending.queued ? "Waiting to search Google Play…" : "Searching Google Play…") : pending?.phase === "error" ? pending.message : scan ? `${fits} shown · ${scan.ranked} ranked${scan.failedRequests ? " · some requests failed" : ""}` : "Waiting for app search"}</p>
            <DiscoveryProgress domain={name} search={pending} summaries={summaries} completed={completed} total={summaryApps.length} />
            {!pending && !summaries && summaryApps.length > 0 && completed === summaryApps.length && <p className="studio-summary-complete"><Icon name="CircleCheck" size={16} />All {completed} app summaries ready</p>}
            {summaries?.phase === "error" && <p role="alert" className="studio-note">{summaries.message} <button className="studio-text-button" onClick={() => void listing.retry(name)}>Retry feature summaries</button></p>}
            {scan?.warnings.map(warning => <p key={warning} className="studio-note">{warning}</p>)}
          </div><button className="studio-text-button" disabled={pending?.phase === "scanning"} onClick={() => void market.scan(name, true)}>{pending?.phase === "error" ? "Retry search" : "Rescan"}</button></div>;
        })}
        <div className="studio-form-grid"><label>Find an app or feature<input value={query} onChange={e => setQuery(e.target.value)} /></label><label>App complexity<select value={draft.complexity ?? defaultComplexity} onChange={e => update({ complexity: e.target.value as Draft['complexity'] })}><option value="review">Include apps needing review</option><option value="simple">Simple apps only</option></select></label></div>
        {hidden.length > 0 && <details className="studio-details"><summary>See what was filtered out ({hidden.length})</summary>{hidden.map(a => <p key={a.id}><strong>{a.name}</strong> — {referenceFit(a).reason}</p>)}</details>}
        {!shown.length && draft.domains.every(name => draft.market?.[name] && market.scans[name]?.phase !== "scanning") && <p role="status">{all.length ? "Apps were found, but none match your idea and filters. Revise the idea or search." : "No relevant apps were found. Revise your idea or retry the search."}</p>}
        {!listing.connection?.available && eligible.some(a => !a.market?.listedFeatures) && <p className="studio-note">{listing.connection?.reason || "Connecting to feature summaries…"} <button className="studio-text-button" onClick={() => void listing.check()}>Retry summary connection</button></p>}
        <div className="studio-match-count"><strong>{showAllMatches ? topMatches.length : Math.min(8, topMatches.length)} shown</strong><span>· {Math.min(20, matching.length)} best matches{matching.length > 20 ? ` from ${matching.length} relevant apps` : ""}</span></div>
        <ReferenceApps baseAppId={draft.baseAppId} chooseBase={baseAppId => update({ baseAppId })} apps={shown} selections={draft.selected} custom={custom} disabled={busy} select={select} selectAll={selectAll} customize={(appId, f) => update({ selected: { ...draft.selected, [appId]: [...new Set([...(draft.selected[appId] || []), f.id])] }, customFeatures: [...custom.filter(x => x.id !== f.id), f] })} matches={a => featureMatches(a, plan)} summaryStatus={summaryStatus} onExplore={appId => setRequestedSummaries(current => current.includes(appId) ? current : [...current, appId])} />
        {topMatches.length > 8 && <button className="studio-button secondary studio-show-matches" onClick={() => setShowAllMatches(value => !value)}>{showAllMatches ? "Show fewer apps" : `Show ${topMatches.length - 8} more matches`}</button>}
      </section>
      <aside className="studio-card studio-mix-panel" aria-label="Feature mixer"><div className="studio-plan-heading"><p className="studio-eyebrow">YOUR APP PLAN</p><h2>Review your choices</h2><p>This is what will be sent to the design step.</p></div>{baseApp ? <div className="studio-base-summary is-selected"><p className="studio-eyebrow">FOUNDATION</p><strong><Icon name="CircleCheck" size={16} />{baseApp.name}</strong><p>Its core purpose and screen structure anchor your app.</p><button className="studio-text-button" disabled={busy} onClick={() => update({ baseAppId: undefined })}>Change foundation</button></div> : <div className="studio-base-summary"><p className="studio-eyebrow">FOUNDATION · REQUIRED</p><strong>Choose a foundation app</strong><p>Select “Use as base” on one app before continuing.</p></div>}<FeatureMix apps={all} selections={draft.selected} custom={custom} disabled={busy} remove={select} removeCustom={id => update({ customFeatures: custom.filter(f => f.id !== id) })} />
        <label className="studio-input-label" htmlFor="studio-custom-feature">Your own feature idea</label><div className="studio-inline"><input id="studio-custom-feature" maxLength={120} value={feature} onChange={e => setFeature(e.target.value)} placeholder="Describe a feature you’d like to add" /><button className="studio-button secondary" disabled={busy || !feature.trim() || custom.length >= 20} onClick={() => { update({ customFeatures: [...custom, { id: `custom-${crypto.randomUUID()}`, name: feature.trim(), description: feature.trim() }] }); setFeature(""); }}>Add</button></div>
        <details className="studio-details"><summary>A few preferences, if you have them</summary><div className="studio-form-grid"><label>App name<input maxLength={60} value={draft.name} onChange={e => update({ name: e.target.value })} placeholder="You can name it later" /></label><label>Who is it for?<input maxLength={600} value={draft.audience} onChange={e => update({ audience: e.target.value })} /></label><label>Starting style<select value={draft.style} onChange={e => update({ style: e.target.value as Draft['style'] })}><option value="warm">Warm and welcoming</option><option value="sage">Calm and natural</option><option value="ink">Simple and focused</option></select></label></div></details>
        <p className={`studio-selection-readiness${baseApp ? " is-ready" : ""}`} role="status"><Icon name={baseApp ? "CircleCheck" : "CircleAlert"} size={16} />{baseApp ? `Ready: ${baseApp.name} foundation${featureCount ? ` with ${featureCount} selected ${featureCount === 1 ? "feature" : "features"}` : ""}.` : "Choose a foundation app to continue."}</p>
        <button className="studio-button primary" disabled={busy || !baseApp} onClick={() => void submit()}>Confirm features and generate design <Icon name="Sparkles" size={17} /></button>
      </aside>
      </div>
    </>}
    {error && <p className="studio-error" role="alert">{error}</p>}
  </div>;
}
