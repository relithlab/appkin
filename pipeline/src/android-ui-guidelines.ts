import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promises as fs } from 'node:fs';
import { z } from 'zod';
import { sha, write, exists, json } from './storage.js';

const Source = z.object({ id: z.string().min(1).max(60), url: z.string().url().refine(url => new URL(url).hostname === 'developer.android.com') }).strict();
const Rule = z.object({ id: z.string().min(1).max(60), sourceIds: z.array(z.string()).min(1).max(3), guidance: z.string().min(1).max(700), verification: z.string().min(1).max(500) }).strict();
const Guidelines = z.object({ version: z.literal(1), reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), sources: z.array(Source).min(1).max(15), rules: z.array(Rule).min(1).max(20) }).strict().superRefine((value, ctx) => {
  if (new Set(value.sources.map(source => source.id)).size !== value.sources.length || new Set(value.rules.map(rule => rule.id)).size !== value.rules.length || value.rules.some(rule => rule.sourceIds.some(id => !value.sources.some(source => source.id === id)))) ctx.addIssue({ code: 'custom', message: 'Guidelines must use unique IDs and valid official source references.' });
});
function defaultFile() {
  const parent = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  return path.join(path.basename(parent) === 'dist' ? path.dirname(parent) : parent, 'config/android-ui-guidelines.json');
}
export const androidUiGuidanceInstructions = 'Apply the supplied Android UI guidance in design, implementation and review. Preserve the approved base UI structure and explicit product choices; record necessary accessibility/adaptive changes instead of silently redesigning it. This is a reviewed rules snapshot, not live browsing or proof of compliance. Use the existing SDK 35/Compose dependencies; guidance does not authorize Navigation 3, dependency upgrades or new features. Turn applicable verification items into concrete review checks; distinguish source inspection, screenshot evidence and untested device scenarios.';
export async function loadAndroidUiGuidelines(file = defaultFile()) {
  if ((await fs.lstat(file)).isSymbolicLink()) throw new Error('Android UI guidelines cannot be a symbolic link');
  const text = await fs.readFile(file, 'utf8');
  if (text.length > 20000) throw new Error('Android UI guidance exceeds its context budget');
  const content = Guidelines.parse(JSON.parse(text));
  return { fingerprint: sha(JSON.stringify(content)), ...content };
}
export async function pinAndroidUiGuidelines(directory: string, snapshot: Awaited<ReturnType<typeof loadAndroidUiGuidelines>>) {
  const file = path.join(directory, 'android-ui-guidelines.json');
  if (await exists(file)) {
    if ((await fs.lstat(file)).isSymbolicLink()) throw new Error('Pinned Android UI guidance cannot be redirected');
    const prior = await json(file), { fingerprint, ...content } = prior;
    if (fingerprint !== snapshot.fingerprint || sha(JSON.stringify(content)) !== snapshot.fingerprint) throw new Error('Android UI guidance changed during this build. Start a new build to use the updated rules.');
  } else await write(file, snapshot);
  return snapshot;
}
