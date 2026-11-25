import path from 'node:path';
import { resumeMarketDesignBudget } from './model-recovery.js';
import { promises as fs } from 'node:fs';
import { Claude } from './claude.js';
import { synthesize } from './design.js';
import { exists, json, write, sha } from './storage.js';
import { pipelineRoot } from './integration.js';

async function execute() {
  const options: Record<string, string> = {};
  const args = process.argv.slice(2);
  while (args.length) {
    const name = args.shift()!;
    const value = args.shift();
    if (!['--run', '--brief', '--listings', '--config'].includes(name) || !value) throw new Error('Invalid listing-design argument');
    options[name.slice(2)] = value;
  }
  const run = path.resolve(options.run), brief = await json(options.brief), config = await json(options.config), market = await json(options.listings);
  if (brief.market_signals?.classification !== 'user_supplied_listings' || !brief.market_signals.approved_high_level) throw new Error('Approve the app plan before generating a detailed design.');
  const specs: never[] = [];
  const identity = sha(JSON.stringify({ brief, market, specs, config }));
  await fs.mkdir(run, { recursive: true });
  let state: any;
  if (await exists(path.join(run, 'run.json'))) { state = resumeMarketDesignBudget(await json(path.join(run, 'run.json')), { brief, market, specs, config }); }
  else state = { id: path.basename(run), mode: 'listing_design', status: 'running', created_at: new Date().toISOString(), config, stages: {}, calls: [], fingerprint: { digest: identity } };
  if (state.status === 'failed') await write(path.join(run, 'synthesis', `failed-state-${Date.now()}.json`), state);
  state.status = 'running'; delete state.error;
  await write(path.join(run, 'brief.json'), brief); await write(path.join(run, 'apps.lock.json'), []);
  await write(path.join(run, 'listing-input.json'), market);
  await write(path.join(run, 'run.json'), state);
  const model = new Claude(pipelineRoot, run, state);
  try {
    await synthesize(run, state, model, brief);
    state.status = 'DESIGN_PASSED';
  } catch (error) { state.status = 'failed'; state.error = String(error); throw error; }
  finally { await write(path.join(run, 'run.json'), state); }
}
execute().catch(error => { console.error(String(error)); process.exitCode = 1; });
