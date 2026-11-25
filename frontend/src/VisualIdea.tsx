import { useEffect, useRef, useState } from "react";
import VisualProgress from "./VisualProgress";
import { api } from "./api";
import type { Project } from "../../shared/contracts";
import type { VisualDesign, VisualDesignRef } from "../../shared/visual-design";
import "./visual-idea.css";

export default function VisualIdea({ project, disabled = false, onPendingChange, confirm }: { project: Project; disabled?: boolean; onPendingChange: (pending: boolean) => void; confirm: (reference: VisualDesignRef) => Promise<void> }) {
  const [design, setDesign] = useState<VisualDesign | null>(null), [ready, setReady] = useState(false), [posting, setPosting] = useState(false), [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const startedRevision = useRef<string | null>(null), lock = useRef(false), attaching = useRef<string | null>(null);
  const current = useRef(project), save = useRef(confirm); current.current = project; save.current = confirm;
  const revision = project.highLevelDesign!.revision, savedKey = `meld.visual-idea.${project.id}`;
  const running = posting || design?.status === "running";
  const latest = design?.history.find(version => version.id === selected) || design?.history.at(-1);
  const stale = Boolean(design && design.outlineRevision !== revision);
  const pending = !error && design?.status !== "failed" && Boolean(posting || design && (running || stale || project.brief.visualDesign?.id !== design.id));
  useEffect(() => { onPendingChange(pending); return () => onPendingChange(false); }, [pending, onPendingChange]);
  useEffect(() => {
    let stopped = false;
    const id = localStorage.getItem(savedKey) || project.brief.visualDesign?.id;
    if (!id) { setReady(true); return; }
    api<VisualDesign>(`/api/visual-designs/${id}`).then(value => {
      if (stopped) return;
      if (value.projectId === project.id) { setDesign(value); setSelected(value.history.at(-1)?.id || null); startedRevision.current = value.outlineRevision || null; }
    }).catch(() => { if (!stopped) setError("The saved preview could not be loaded. Generate a new one."); }).finally(() => { if (!stopped) setReady(true); });
    return () => { stopped = true; };
  }, [project.id, savedKey]);
  async function generate(force = false) {
    if (lock.current || disabled || design?.status === "running") return;
    lock.current = true; setPosting(true); setError(""); startedRevision.current = revision;
    try {
      const document = project.highLevelDesign!.document;
      const prompt = `Render the confirmed app design for ${document.title}. ${document.summary} Appearance: ${document.appearance}. Follow its current features and screens.`.slice(0, 3000);
      const value = await api<VisualDesign>("/api/visual-designs", { requestKey: crypto.randomUUID(), force, projectId: project.id, outlineRevision: revision, prompt, ...(design?.history.at(-1) ? { parentId: design.history.at(-1)!.id } : {}) });
      setDesign(value); setSelected(null); localStorage.setItem(savedKey, value.id);
    } catch (e) { setError((e as Error).message); }
    finally { lock.current = false; setPosting(false); }
  }
  useEffect(() => {
    if (ready && design && !disabled && !running && startedRevision.current !== revision) void generate();
  }, [ready, design?.id, disabled, running, revision]);
  useEffect(() => {
    if (design?.status !== "running") return;
    let stopped = false, timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try { const value = await api<VisualDesign>(`/api/visual-designs/${design.id}`); if (stopped) return; setDesign(value); if (value.status === "succeeded") setSelected(value.id); }
      catch (e) { if (!stopped) setError((e as Error).message); }
      if (!stopped) timer = setTimeout(poll, 500);
    };
    timer = setTimeout(poll, 250); return () => { stopped = true; clearTimeout(timer); };
  }, [design?.id, design?.status]);
  useEffect(() => {
    if (!design || design.status !== "succeeded" || design.outlineRevision !== revision || disabled || project.brief.visualDesign?.id === design.id || attaching.current === design.id) return;
    const image = design.history.at(-1); if (!image) return;
    attaching.current = design.id;
    void (async () => {
      try {
        await api(`/api/visual-designs/${design.id}/approve`, {});
        if (current.current.highLevelDesign?.revision !== design.outlineRevision) return;
        await save.current({ id: image.id, sha256: image.sha256 });
      } catch (e) { setError((e as Error).message); }
    })();
  }, [design?.id, design?.status, revision, disabled, project.brief.visualDesign?.id]);
  return <section className="design-preview-panel" aria-label="Design preview">
    <header><p className="studio-eyebrow">PREVIEW YOUR DESIGN</p><h2>Your app, at a glance.</h2><p>Generate an optional visual preview of the current design.</p></header>
    <div className="visual-stage">{latest ? <img className="visual-preview" src={`/api/visual-designs/${latest.id}/image`} alt="Generated static app design preview" /> : <div className="visual-placeholder"><span>YOUR APP, TAKING SHAPE</span><div /><div /><div /><p>Generate a preview to see the screens.</p></div>}</div>
    {design?.status === "running" ? <VisualProgress createdAt={design.createdAt} progress={design.progress} estimatedSeconds={design.estimatedSeconds} /> : posting && <p role="status">Preparing your preview…</p>}
    {(error || design?.error) && <p role="alert" className="studio-error">{error || design?.error}</p>}
    {stale && !running && <p className="visual-caption">Updating the image to match your latest design.</p>}
    {latest && <div className="visual-history" aria-label="Design versions">{design?.history.map((version, index) => <button key={version.id} aria-pressed={latest.id === version.id} onClick={() => setSelected(version.id)}>v{index + 1}</button>)}</div>}
    <div className="preview-footer"><span>Static UI preview</span><button className="studio-text-button" disabled={disabled || running || !ready} onClick={() => { attaching.current = null; void generate(true); }}>{design?.status === "failed" || error ? "Retry preview" : design ? "Regenerate" : "Generate preview"}</button></div>
  </section>;
}
