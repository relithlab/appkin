import { useEffect, useState } from "react";
import type { Job } from "../../shared/contracts";
import { buildStage, buildStages } from "../../shared/build-progress";
import { Icon } from "./icons";

const labels = {
  prepare: "Getting things ready…",
  create: "Creating your app…",
  build: "Building your Android app…",
  check: "Checking your app…",
};
const steps = { prepare: "Prepare", create: "Create", build: "Build", check: "Check" };

function duration(milliseconds: number) {
  const minutes = Math.max(0, Math.floor(milliseconds / 60000));
  return minutes < 1 ? "less than a minute" : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr${minutes % 60 ? ` ${minutes % 60} min` : ""}`;
}

export default function BuildProgress({ job: latestJob }: { job: Job | null }) {
  const job = latestJob && ["queued", "running"].includes(latestJob.status) ? latestJob : null;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, [job?.id]);
  const building = job?.type === "build";
  const stage = building ? job.buildProgress?.stage || buildStage(job.phase) || "prepare" : "prepare";
  const completed = building ? job.buildProgress?.completed || [] : [];
  const active = job?.status === "running";
  const started = job ? Date.parse(job.createdAt) : NaN;
  const updated = job ? Date.parse(job.buildProgress?.lastActivityAt || job.updatedAt) : NaN;
  return <section className="studio-progress studio-build-progress" aria-label="Build progress">
    <div className="studio-build-status" role="status" aria-live="polite">
      <Icon name="LoaderCircle" size={21} />
      <strong>{job?.status === "queued" ? "Your app is queued…" : labels[stage]}</strong>
    </div>
    {building && <ol className="studio-build-stages" aria-label="Build steps">{buildStages.map(item =>
      <li key={item} aria-current={active && item === stage ? "step" : undefined} className={completed.includes(item) ? "is-complete" : active && item === stage ? "is-current" : ""}>
        <Icon name={completed.includes(item) ? "Check" : "Circle"} size={15} />
        {steps[item]}<span className="sr-only">{completed.includes(item) ? ": complete" : active && item === stage ? ": in progress" : ": upcoming"}</span>
      </li>)}</ol>}
    <p className="studio-build-time">{Number.isFinite(started) && `Elapsed: ${duration(now - started)}.`} {Number.isFinite(updated) && `Last activity: ${duration(now - updated)} ago.`}</p>
    <p>Building an app can take 20 minutes to 2 hours. You can leave this view and come back to your saved project. Keep Appkin running on your computer.</p>
  </section>;
}
