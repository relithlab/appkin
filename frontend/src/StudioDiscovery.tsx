import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Icon } from "./icons";
import { emptyDraft, loadDraft, storageKey } from "./state";
import type { Draft } from "./state";
import type { MarketResult } from "./market";
import type { Brief } from "../../shared/contracts";

type Research = { name: string; references: { reference: MarketResult }[] };
type Props = { initialBrief?: Brief; projectId?: string; busy: boolean; confirm: (draft: Draft) => Promise<void> };

export default function StudioDiscovery({ initialBrief, projectId, busy, confirm }: Props) {
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = loadDraft();
    if (saved.projectId === projectId) return { ...saved, idea: saved.idea ?? initialBrief?.input ?? "" };
    return { ...emptyDraft(), name: initialBrief?.name || "", audience: initialBrief?.audience || "", idea: initialBrief?.input || "" };
  });
  const [researching, setResearching] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const idea = draft.idea?.trim() || "";
  const locked = busy || researching;

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify({ ...draft, projectId })); }
    catch { /* The active draft remains in memory. */ }
  }, [draft, projectId]);
  useEffect(() => () => active.current?.abort(), []);

  function update(patch: Partial<Draft>) {
    setDraft(current => ({ ...current, ...patch }));
    setError("");
  }

  async function submit(research: boolean) {
    if (locked || active.current || !idea) return;
    setError("");
    let completion = { name: "", references: [] } as Research;
    if (research) {
      const controller = new AbortController();
      active.current = controller;
      setResearching(true);
      try {
        completion = await api<Research>("/api/reference-apps/discover", { idea }, "POST", controller.signal);
        if (controller.signal.aborted) return;
      } catch (failure) {
        if (!controller.signal.aborted) setError((failure as Error).message);
        return;
      } finally {
        if (active.current === controller) {
          active.current = null;
          setResearching(false);
        }
      }
    }
    await confirm({ ...draft, idea, featureMode: "automatic", name: draft.name.trim() || completion.name || "My app", referenceListings: completion.references.map(item => item.reference) });
  }

  return <div className="studio-discovery">
    <section className="studio-card studio-reference-panel" aria-label="Your app idea">
      <label className="studio-input-label" htmlFor="community-idea">What should your app do?</label>
      <textarea id="community-idea" rows={5} maxLength={3000} disabled={locked} value={draft.idea || ""} onChange={event => update({ idea: event.target.value })} placeholder="I need one place to track cake orders, pickup times, and deposits." />
      <p className="studio-note">Tell us what you need. Appkin will find relevant Android apps and use their store listings to draft a design around your idea.</p>
      <details className="studio-details"><summary>App name and preferences</summary><div className="studio-form-grid">
        <label>App name<input maxLength={60} disabled={locked} value={draft.name} onChange={event => update({ name: event.target.value })} placeholder="My app" /></label>
        <label>Who is it for?<input maxLength={600} disabled={locked} value={draft.audience} onChange={event => update({ audience: event.target.value })} /></label>
      </div></details>
      {researching && <div className="studio-progress" role="status"><Icon name="LoaderCircle" size={21} /><div><strong>Researching reference apps…</strong><p>Appkin is checking Google Play and finding examples that fit your idea.</p></div><button className="studio-text-button" onClick={() => active.current?.abort()}>Cancel</button></div>}
      {error && <p className="studio-error" role="alert">{error}</p>}
      <div className="studio-actions">
        <button className="studio-button primary" disabled={locked || !idea} onClick={() => void submit(true)}>Research and generate design <Icon name="Sparkles" size={17} /></button>
        <button className="studio-text-button" disabled={locked || !idea} onClick={() => void submit(false)}>Generate design from description</button>
      </div>
    </section>
  </div>;
}
