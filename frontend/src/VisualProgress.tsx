import { useEffect, useState } from "react";
import type { VisualDesign } from "../../shared/visual-design";

export default function VisualProgress({ createdAt, progress, estimatedSeconds }: { createdAt: string; progress?: VisualDesign["progress"]; estimatedSeconds?: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [createdAt]);
  const started = Date.parse(createdAt), elapsed = Number.isFinite(started) ? Math.max(0, Math.floor((now - started) / 1000)) : 0;
  const label = progress?.stage === "finalizing" ? "Finishing your preview" : progress?.stage === "generating" ? "Creating your preview" : "Preparing your design";
  return <div className="visual-progress" aria-busy="true">
    <div className="visual-progress-heading"><strong>{label}</strong><span aria-hidden="true">{elapsed}s elapsed</span></div>
    <div className="visual-progress-track" role="progressbar" aria-label="Generating your app preview" aria-valuetext={label}><span /></div>
    <p role="status">{estimatedSeconds ? `Recent previews took about ${estimatedSeconds} seconds. Your request is saved.` : "Your request is saved. You can return to this page while it runs."}</p>
  </div>;
}
