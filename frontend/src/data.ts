import type { MarketApp } from "./market";
export type Feature = {
  id: string;
  name: string;
  description: string;
  icon: string;
  recommended?: boolean;
  flow: string;
  // From a completed summary of the app's store listing.
  listed?: boolean;
};
export type ReferenceApp = {
  id: string;
  name: string;
  domain: string;
  tagline: string;
  description: string;
  icon: string;
  color: string;
  bg: string;
  label: string;
  features: Feature[];
  // Present for apps that came from a live market scan.
  market?: MarketApp;
  // Other chosen domains whose scans also ranked this app.
  alsoIn?: string[];
};
export const domains = [
  { name: "Notes & lists", icon: "NotebookPen", description: "Small notebooks, checklists and to-do apps", color: "#a85038", bg: "#f8e8df" },
  { name: "Focus & habits", icon: "Timer", description: "Timers, daily check-ins and simple progress", color: "#53745d", bg: "#e9eee4" },
  { name: "Journals & diaries", icon: "Smile", description: "Private entries, moods and a daily history", color: "#816d97", bg: "#eee8f3" },
  { name: "Flashcards", icon: "Layers", description: "Make your own cards and practice offline", color: "#826342", bg: "#f4eddd" },
  { name: "Reading lists", icon: "BookOpen", description: "Track books, reading status and progress", color: "#536f87", bg: "#e7edf2" },
  { name: "Counters & tallies", icon: "CirclePlus", description: "Tap to count, set targets and save totals", color: "#927048", bg: "#f5ebdd" },
  {
    name: "Productivity",
    icon: "Sparkles",
    description: "Make room for your best work",
    color: "#a85038",
    bg: "#f8e8df",
  },
  {
    name: "Wellness",
    icon: "Flower2",
    description: "A little more peace of mind",
    color: "#53745d",
    bg: "#e9eee4",
  },
  {
    name: "Learning",
    icon: "BookOpen",
    description: "Stay curious. Keep growing.",
    color: "#826342",
    bg: "#f4eddd",
  },
  {
    name: "Finance",
    icon: "Wallet",
    description: "Feel good about your money",
    color: "#536f87",
    bg: "#e7edf2",
  },
  {
    name: "Fitness",
    icon: "Activity",
    description: "Build a rhythm that lasts",
    color: "#927048",
    bg: "#f5ebdd",
  },
  {
    name: "Creativity",
    icon: "Palette",
    description: "Give your ideas a place to go",
    color: "#816d97",
    bg: "#eee8f3",
  },
];
// Free text stays as typed (whitespace tidied); only a suggested domain's own
// name, in any case, becomes that suggested domain.
export function canonicalDomain(value: string) {
  const clean = value.trim().replace(/\s+/g, " ");
  return (
    domains.find((d) => d.name.toLowerCase() === clean.toLowerCase())?.name ||
    clean
  );
}
