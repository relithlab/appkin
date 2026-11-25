import { useState } from "react";
import { Icon } from "./icons";
import { sizedImage } from "./market";
import type { ReferenceApp } from "./data";

function ReferenceIcon({ app }: { app: ReferenceApp }) {
  const [failed, setFailed] = useState(false);
  const url = app.market?.iconUrl;
  return <span className="studio-reference-icon" aria-hidden="true">{url && !failed
    ? <img src={sizedImage(url, "s128")} alt="" referrerPolicy="no-referrer" decoding="async" onError={() => setFailed(true)} />
    : app.name.trim().slice(0, 1).toUpperCase()}</span>;
}

export default function ReferenceApps({ apps }: { apps: ReferenceApp[] }) {
  return <div className="studio-reference-grid">{apps.map(app => (
    <article className="studio-market-app studio-reference-card" key={app.id} aria-label={`Reference app: ${app.name}`}>
      <div className="studio-reference-toggle">
        <ReferenceIcon app={app} />
        <div className="studio-reference-name"><h3>{app.name}</h3></div>
        <p className="studio-reference-metrics">{app.market?.developer} · Google Play</p>
        <p className="studio-reference-description">{app.market?.recommendationReason || app.tagline}</p>
        {!!app.market?.listedFeatures?.items.length && <details className="studio-details">
          <summary>Features from the listing</summary>
          <ul>{app.market.listedFeatures.items.map(feature => <li key={feature.name}><strong>{feature.name}</strong> {feature.detail}</li>)}</ul>
        </details>}
        {app.market?.storeUrl && <a className="studio-text-button" href={app.market.storeUrl} target="_blank" rel="noreferrer">View on Google Play <Icon name="ExternalLink" size={15} /></a>}
      </div>
    </article>
  ))}</div>;
}
