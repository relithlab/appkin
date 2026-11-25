import path from 'node:path';
import { fileSha, write, exists } from './storage.js';

export async function stage(run: string, state: any, name: string, outputs: string[], work: () => Promise<void>, validate?: () => Promise<string[]>) {
  if (state.stages[name]) {
    for (const [rel, digest] of Object.entries(state.stages[name].outputs)) if (!(await exists(path.join(run, rel))) || await fileSha(path.join(run, rel)) !== digest) throw new Error(`Completed stage ${name} output changed: ${rel}. Preserve this run and create a new run.`);
    const errors = validate ? await validate() : [];
    if (errors.length) throw new Error(`Completed stage ${name} no longer validates: ${errors.join('; ')}`);
    console.log(`Resume: ${name} already validated`); return;
  }
  state.active_stage = name; state.status = 'running'; await write(path.join(run, 'run.json'), state);
  await work();
  const errors = validate ? await validate() : [];
  if (errors.length) throw new Error(`Stage ${name} validation failed: ${errors.join('; ')}`);
  const hashes: Record<string, string> = {};
  for (const rel of outputs) hashes[rel] = await fileSha(path.join(run, rel));
  state.stages[name] = { completed_at: new Date().toISOString(), fingerprint: state.fingerprint.digest, outputs: hashes };
  await write(path.join(run, 'run.json'), state);
  console.log(`Completed: ${name}`);
  if (process.env.MVP_STOP_AFTER_STAGE === name) throw new Error(`Intentional stage interruption after ${name}`);
}
