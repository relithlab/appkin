const blockers: [RegExp, string][] = [
  [/\b(ai|artificial intelligence|chatgpt|generative|language model|handwriting recognition|ocr|speech recognition)\b/i, "AI service"],
  [/\b(collaborat\w*|team workspace|real[ -]time sharing|multiplayer|social network|video calls?|messaging platform|shared (?:journals?|journaling|diary|diaries)|social (?:reading|book tracker)|book clubs?)\b/i, "Shared or real-time service"],
  [/\b(bank sync|bank account|banking|trading|crypto|money transfer|payment (?:processing|gateway)|(?:accept|send|receive|process)(?:ing)? payments?)\b/i, "Financial service"],
  [/\b(streaming|video editor|photo editor|3d|augmented reality|video courses?|content library|meditation library)\b/i, "Media library or advanced rendering"],
  [/\b(wear os|apple watch|smartwatch|bluetooth|gps tracking|health connect|medical|diagnos\w*)\b/i, "Hardware or health integration"],
  [/\b(e[ -]?book readers?|epub|pdf reader|read e[ -]?books?|listen to audiobooks?|online library|book recommendations?|personalized recommendations|shared (?:flashcards?|decks?))\b/i, "Reading service, content library or shared decks"],
  [/\b(pedometers?|step counters?|calorie counters?|object detection|auto(?:matic)?[ -](?:counting|tally)|camera counting|count(?:ing)? (?:things|objects) in photos|auto[ -]?clickers?|nfc|webhooks?|inventory management|point of sale)\b/i, "Sensor, automated counting or business system"],
];
function positiveCapabilities(text: string) {
  return text
    // Pricing and missing features are not implementation dependencies.
    .replace(/\b(?:no|without)\s+(?:an?\s+)?(?:ai|ads?|accounts?|sign[ -]?in|registration|cloud sync|internet|timers?|multiplayer|payments?|3d)(?:\s+(?:required|needed))?\b/gi, "")
    // Pressure-sensitive input and beveled board cells are not 3D rendering.
    .replace(/\b3d touch\b|\b(?:beveled|bevelled) 3d (?:cells?|tiles?|buttons?)\b/gi, "");
}
export function featureFitsScope(name: string, detail: string) {
  const text = positiveCapabilities(`${name} ${detail}`);
  return !blockers.some(([pattern]) => pattern.test(text)) && !/\b(sync|cloud|accounts?|sign[ -]?in|subscription|payments?|ads?|widgets?|wearables?)\b/i.test(text);
}
