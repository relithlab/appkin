import { useState } from "react";
import { Icon } from "./icons";
import { sizedImage } from "./market";
import type { ReferenceMatch } from "../../shared/market";
import type { ReferenceApp } from "./data";

function ReferenceIcon({ name, url }: { name: string; url?: string }) {
  const [failed, setFailed] = useState(false);
  return <span className="studio-reference-icon" aria-hidden="true">{url && !failed
    ? <img src={sizedImage(url, "s128")} alt="" referrerPolicy="no-referrer" decoding="async" onError={() => setFailed(true)} />
    : name.trim().slice(0, 1).toUpperCase()}</span>;
}

export default function ReferenceApps({ apps, additionalApps, automatic }: {
  apps: ReferenceApp[];
  additionalApps: ReferenceMatch[];
  automatic: boolean;
}) {
  return <>
    <div className={`studio-reference-grid${automatic ? " studio-reference-shortlist" : ""}`}>{apps.map(app => (
      <article className="studio-market-app studio-reference-card" key={app.id} aria-label={`Reference app: ${app.name}`}>
        <div className="studio-reference-toggle">
          <ReferenceIcon name={app.name} url={app.market?.iconUrl} />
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
    ))}</div>
    {automatic && additionalApps.length > 0 && <section className="studio-reference-more" aria-label="More references">
      <h3>More references</h3>
      <div className="studio-reference-grid">
        {additionalApps.map(app => <details className="studio-details studio-reference-extra" key={app.appId}>
          <summary>
            <ReferenceIcon name={app.title} url={app.iconUrl} />
            <span><strong>{app.title}</strong><small>{app.developer}</small></span>
          </summary>
          {app.summary && <p>{app.summary}</p>}
          <a className="studio-text-button" href={`https://play.google.com/store/apps/details?id=${encodeURIComponent(app.appId)}`} target="_blank" rel="noreferrer">
            View on Google Play <Icon name="ExternalLink" size={15} />
          </a>
        </details>)}
      </div>
    </section>}
  </>;
}

export function FullVersionFeatures() {
  return <div className="studio-reference-upgrade">
    <div><strong>Choose the features that fit your idea.</strong><p>Pick individual features from reference apps before generating your design in the full version of Appkin.</p></div>
    <a className="studio-text-button" href="https://appkin.relithlab.com/" target="_blank" rel="noreferrer">Explore the full version <Icon name="ExternalLink" size={15} /></a>
  </div>;
}
