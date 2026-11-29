import { useEffect, useState } from "react";
import { api } from "./api";
export default function BuildReadiness() {
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    const check = () => api<{ buildAvailable?: boolean }>("/api/status")
      .then(value => { if (active) setReady(value.buildAvailable ?? null); }).catch(() => {});
    void check();
    const timer = window.setInterval(() => { void check(); }, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  if (ready === null) return null;
  return <div className="studio-card" role="status">
    <strong>{ready ? "Ready to build" : "Set up Android builds"}</strong>
    {!ready && <><p>In your Appkin folder, run this once and follow the setup prompts.</p>
      <code>docker compose run --rm appkin setup</code>
      <p>This page updates when setup is complete.</p></>}
  </div>;
}
