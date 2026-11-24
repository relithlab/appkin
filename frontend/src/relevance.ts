import type { ReferenceApp } from "./data";
import type { SearchPlan } from "./intent";

const normalize = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const gameWords = /\b(platformer|platform game|arcade|puzzle|runner game|side scroller|jumping game|video game|mobile game)\b/i;
function isGamePlan(plan: SearchPlan) {
  return plan.topics.some(topic => gameWords.test(topic.domain)) || gameWords.test(plan.summary);
}
function isGameListing(app: ReferenceApp) {
  const market = app.market;
  return /^GAME(?:_|$)/i.test(market?.genreId || "") || /^GAME(?:_|$)/i.test(market?.storeCategory || "") || gameWords.test(`${app.name} ${market?.summary || ""}`);
}
function exactReference(app: ReferenceApp, plan: SearchPlan) {
  return (plan.referenceApps || []).some(name => normalize(name) === normalize(app.name));
}
export function featureMatches(app: ReferenceApp, plan?: SearchPlan | null) {
  if (!plan || !app.market) return [];
  const listing = ` ${normalize(`${app.name} ${app.market.summary} ${app.market.description || ""}`)} `;
  return plan.features.filter(f => f.terms.some(term => {
    const words = normalize(term);
    return words.length >= 2 && listing.includes(` ${words} `);
  })).map(f => f.name);
}
export function rankForIntent(apps: ReferenceApp[], plan?: SearchPlan | null) {
  if (!plan) return apps;
  return apps.filter(app => exactReference(app, plan) || !isGamePlan(plan) || isGameListing(app))
    .sort((a, b) => Number(exactReference(b, plan)) - Number(exactReference(a, plan)) ||
      featureMatches(b, plan).length - featureMatches(a, plan).length ||
      (b.market?.score || 0) - (a.market?.score || 0));
}
