import { test, expect } from '@playwright/test';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { VisualDesignService } from '../../backend/src/visual-designs';
import { projectServer, idea } from './project-fixtures';
import type { UserDocument } from '../../shared/contracts';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9AAAAABJRU5ErkJggg==', 'base64');
async function finish(service: VisualDesignService, id: string) { let record = await service.get(id); for (let i = 0; i < 100 && record.status === 'running'; i++) { await new Promise(r => setTimeout(r, 10)); record = await service.get(id); } return record; }

test('a changed approved preview reaches the next build without mutating the saved functional design or deleting the APK', async () => {
  const fixture = await projectServer(); let generation = 0;
  const visuals = new VisualDesignService(path.join(fixture.root, 'visual-designs'), async () => ({ bytes: Buffer.concat([png, Buffer.from(String(generation++))]) }));
  try {
    let p = await fixture.service.create({ requestKey: randomUUID(), brief: idea, exampleId: 'notes' });
    const before = await fixture.service.buildInput(p.id);
    const first = await finish(visuals, (await visuals.start({ requestKey: randomUUID(), prompt: 'First target' })).id); await visuals.approve(first.id);
    const ref = { id: first.id, sha256: first.history.at(-1)!.sha256 };
    const buildId = 'job-' + randomUUID();
    await fixture.service.mutate(p.id, current => {
      current.brief.visualDesign = ref;
      current.latestBuild = { id: buildId, revision: p.currentDesignRevision!, designHash: before.designHash, status: 'succeeded', artifacts: [{ name: 'app.apk', url: '/fixture.apk', sha256: 'a'.repeat(64) }], validation: { build: true, unitTests: true, lint: true, runtimeVerified: false, conceptVerified: true, conceptSha256: ref.sha256, limitations: ['Synthetic binding fixture only'] } };
    });
    expect((await fixture.service.get(p.id)).visualBuildRequired).toBe(false);
    expect(((await fixture.service.buildInput(p.id)).brief.market_signals as any).approved_concept).toMatchObject(ref);
    const next = await finish(visuals, (await visuals.start({ requestKey: randomUUID(), prompt: 'Second target' })).id); await visuals.approve(next.id);
    await fixture.service.mutate(p.id, current => { current.brief.visualDesign = { id: next.id, sha256: next.history.at(-1)!.sha256 }; });
    p = await fixture.service.get(p.id);
    expect(p.visualBuildRequired).toBe(true); expect(p.latestBuild!.id).toBe(buildId);
    const input = await fixture.service.buildInput(p.id);
    expect((input.brief.market_signals as any).approved_concept).toMatchObject({ id: next.id, sha256: next.history.at(-1)!.sha256 });
    expect(input.developer_design).toEqual(before.developer_design);
    expect(input.designHash).toBe(before.designHash);
    const saved = await fixture.service.options.designs.store.revision(p.designId!, p.currentDesignRevision!);
    expect((saved.data.brief.market_signals as any)?.approved_concept).toBeUndefined();
  } finally { await fixture.close(); }
});

test('visual versions preserve parents, approve exact hashes, reject tampering and recover interrupted work', async () => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'meld-visual-test-'));
  const seen: { prompt: string; image?: string }[] = [];
  const service = new VisualDesignService(root, async (_directory, prompt, image) => { seen.push({ prompt, image }); return { bytes: png, suggestion: { name: 'Grove', summary: 'A simple study timer.', domain: 'Study timer' } }; });
  try {
    const input = { requestKey: randomUUID(), prompt: 'A study timer' };
    const first = await finish(service, (await service.start(input)).id); expect(first.status).toBe('succeeded');
    expect((await service.start(input)).id).toBe(first.id); expect(seen).toHaveLength(1);
    await expect(service.start({ ...input, prompt: 'Different idea' })).rejects.toThrow('another image');
    const ref = { id: first.id, sha256: first.history[0].sha256 };
    await expect(service.asset(ref, true)).rejects.toThrow('Confirm');
    await service.approve(first.id); expect((await service.asset(ref, true)).sha256).toBe(ref.sha256);
    const edit = await finish(service, (await service.start({ requestKey: randomUUID(), parentId: first.id, prompt: 'Make it navy' })).id);
    expect(edit.history.map(v => v.prompt)).toEqual(['A study timer', 'Make it navy']);
    expect(seen[1].image).toBe(path.join(root, first.id, 'preview.png')); expect(seen[1].prompt).toContain('Edit the attached image');
    expect((await service.get(first.id)).history).toHaveLength(1);
    await fs.appendFile(path.join(root, first.id, 'preview.png'), 'tampered');
    await expect(service.asset(ref, true)).rejects.toThrow('integrity');
    const interrupted = randomUUID(); await fs.mkdir(path.join(root, interrupted)); await fs.writeFile(path.join(root, interrupted, 'design.json'), JSON.stringify({ id: interrupted, status: 'running', history: [], prompt: 'x', signature: 'x' }));
    expect((await new VisualDesignService(root).get(interrupted)).status).toBe('failed');
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test('failed edits retain the previous preview and busy work cannot be duplicated', async () => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'meld-visual-failure-'));
  let release!: () => void;
  const service = new VisualDesignService(root, async () => { await new Promise<void>(r => { release = r; }); throw new Error('Native image unavailable'); });
  try {
    await fs.writeFile(path.join(root, 'timings.json'), JSON.stringify({ samples: [21000, 26000, 90000] }));
    const first = await service.start({ requestKey: randomUUID(), prompt: 'Timer' });
    expect(first.estimatedSeconds).toBe(26);
    await expect(service.start({ requestKey: randomUUID(), prompt: 'Second timer' })).rejects.toThrow('Another image');
    release(); const failed = await finish(service, first.id); expect(failed.status).toBe('failed'); expect(failed.error).toContain('unavailable');
    await expect(service.approve(first.id)).rejects.toThrow();
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test('homepage keeps clarification and previews belong to the second-stage design review', async ({ page }) => {
  const document: UserDocument = { language: 'en', title: 'Study Grove', summary: 'A simple study timer.', audience: 'Students', features: [{ id: 'timer', title: 'Focus timer', summary: 'Track study time.', steps: ['Start timer'], examples: [], caveats: [], refs: [] }], screens: [{ id: 'home', title: 'Timer', purpose: 'Focus on study.', refs: [] }], choices: [], appearance: 'White and navy.', boundaries: ['Offline'] };
  const fixture = await projectServer({ highLevel: async () => ({ document, response: 'Ready.' }) });
  const visuals = new VisualDesignService(path.join(fixture.root, 'visual-designs'), async () => { await new Promise(r => setTimeout(r, 500)); return { bytes: png, suggestion: { name: 'Study Grove', summary: 'White background with navy accents and a prominent timer.', domain: 'Study timer' } }; });
  const inputs: any[] = [];
  try {
    let project = await fixture.service.create({ requestKey: randomUUID(), brief: idea });
    const research = await fixture.service.research(project.id, { requestKey: randomUUID(), expectedVersion: project.version });
    await expect.poll(async () => (await fixture.service.job(research.id)).status).toBe('succeeded'); project = await fixture.service.get(project.id);
    const outline = await fixture.service.design(project.id, { requestKey: randomUUID(), expectedVersion: project.version });
    await expect.poll(async () => (await fixture.service.job(outline.id)).status).toBe('succeeded'); project = await fixture.service.get(project.id);
    await page.route('**/api/**', async route => {
      const request = route.request(), url = new URL(request.url());
      if (url.pathname === '/api/account/status') return route.fulfill({ json: { enabled: true, selection: { provider: 'codex_cli', model: 'gpt-6.1-sol', effort: 'medium' }, connections: { codex_cli: { installed: true, loggedIn: true } } } });
      if (url.pathname.startsWith('/api/visual-designs')) {
        const parts = url.pathname.split('/'); let body;
        if (request.method() === 'POST' && !parts[3]) { const input = request.postDataJSON(); inputs.push(input); body = await visuals.start(input); }
        else if (parts[4] === 'approve') body = await visuals.approve(parts[3]);
        else if (parts[4] === 'image') return route.fulfill({ contentType: 'image/png', body: png });
        else body = await visuals.get(parts[3]);
        return route.fulfill({ json: body });
      }
      // A pooled local connection can close as the test reloads the page.
      // Retry only read requests on ECONNRESET; mutations must execute once.
      const response = await page.request.fetch(fixture.address + url.pathname + url.search, { method: request.method(), maxRetries: request.method() === 'GET' ? 1 : 0, headers: { 'Content-Type': 'application/json', Origin: fixture.address }, data: request.postData() || undefined });
      await route.fulfill({ response });
    });
    await page.goto('/'); await expect(page.getByLabel('What should your app do?', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Regenerate', exact: true })).toHaveCount(0);
    await page.goto(`/?project=${project.id}`); await expect(page.getByLabel('High-level design')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve design and build app' })).toBeEnabled();
    await page.getByRole('button', { name: 'Generate preview', exact: true }).click();
    await expect(page.getByRole('progressbar', { name: 'Generating your app preview' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve design and build app' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Edit App title', exact: true })).toBeEnabled();
    await expect(page.getByAltText('Generated static app design preview')).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Generating your app preview' })).toHaveCount(0);
    await expect(page.getByText('UI FOUNDATION', { exact: true })).toHaveCount(0);
    const documentBox = await page.locator('.outline-review-text').boundingBox(), previewBox = await page.getByRole('region', { name: 'Design preview', exact: true }).boundingBox();
    expect(previewBox!.x).toBeGreaterThan(documentBox!.x);
    await expect.poll(async () => (await fixture.service.get(project.id)).brief.visualDesign?.id).toBe(inputs[0].requestKey);
    await page.getByRole('button', { name: 'Edit Appearance', exact: true }).dblclick(); await page.getByLabel('Appearance', { exact: true }).fill('Use warm orange accents.'); await page.getByLabel('Appearance', { exact: true }).press('Escape');
    // The preview stays visible while the user edits the existing text document.
    await page.getByRole('button', { name: 'Edit App title', exact: true }).dblclick(); await page.getByLabel('App title', { exact: true }).fill('Study Grove Plus'); await page.getByLabel('App title', { exact: true }).press('Enter');
    await expect(page.getByAltText('Generated static app design preview')).toBeVisible();
    await page.getByRole('button', { name: 'Save design edits', exact: true }).click();
    await expect(page.getByRole('button', { name: 'v2', exact: true })).toBeVisible();
    expect(inputs[0].projectId).toBe(project.id); expect(inputs[1].parentId).toBe(inputs[0].requestKey);
    await expect.poll(async () => (await fixture.service.get(project.id)).brief.visualDesign?.id).toBe(inputs[1].requestKey);
    const saved = await fixture.service.get(project.id); expect(saved.needsResearch).toBe(false); expect(saved.references).toEqual(project.references); expect(saved.highLevelDesign!.document.features).toEqual(document.features); expect(saved.highLevelDesign!.document.appearance).toBe('White and navy.'); expect(saved.highLevelDesign!.document.title).toBe('Study Grove Plus');
    expect(inputs).toHaveLength(2);
    expect((await fixture.service.patch(project.id, { expectedVersion: saved.version, visualDesign: saved.brief.visualDesign! })).version).toBe(saved.version);
    const old = await visuals.approve(inputs[0].requestKey);
    await expect(fixture.service.patch(project.id, { expectedVersion: saved.version, visualDesign: { id: old.id, sha256: old.history[0].sha256 } })).rejects.toThrow('design changed');
    await page.reload(); await expect(page.getByAltText('Generated static app design preview')).toBeVisible();
    await expect(page.getByLabel('High-level design')).toBeVisible();
  } finally { await page.unrouteAll({ behavior: 'wait' }); await fixture.close(); }
});

test('native image adapter removes API credentials and rejects image paths outside the fresh CLI thread', async () => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'meld-native-adapter-'));
  const previous = { binary: process.env.MELD_CODEX_BIN, home: process.env.CODEX_HOME, key: process.env.OPENAI_API_KEY, bad: process.env.MELD_FAKE_BAD_PATH };
  try {
    const binary = path.join(root, 'fake-codex.cjs'), home = path.join(root, 'codex-home');
    await fs.writeFile(binary, `#!/usr/bin/env node\nconst fs = require('node:fs'), path = require('node:path');\nif (process.env.OPENAI_API_KEY) process.exit(9);\nconst args=process.argv.slice(2); if(!args.includes('image_generation') || !args.includes('shell_tool') || !args.includes('model_reasoning_effort=\"low\"'))process.exit(8);\nconst thread='10000000-0000-4000-8000-000000000001'; const dir=path.join(process.env.CODEX_HOME,'generated_images',thread);fs.mkdirSync(dir,{recursive:true});\nconst file=path.join(dir,'image.png');fs.writeFileSync(file,Buffer.from('${png.toString('base64')}','base64'));\nfs.writeFileSync(args[args.indexOf('--output-last-message')+1],JSON.stringify({generated:true,image_path:process.env.MELD_FAKE_BAD_PATH || file,summary:'A study timer.',name:'Grove',domain:'Timer'}));\nconsole.log(JSON.stringify({type:'thread.started',thread_id:thread}));console.log(JSON.stringify({type:'turn.completed'}));process.stdin.resume();\n`, { mode: 0o700 });
    process.env.MELD_CODEX_BIN = binary; process.env.CODEX_HOME = home; process.env.OPENAI_API_KEY = 'synthetic-key-must-not-reach-child';
    const { renderCodexImage } = await import('../../backend/src/visual-designs');
    const first = path.join(root, 'first'); await fs.mkdir(first);
    const output = await renderCodexImage(first, 'Study timer'); expect(output.bytes).toEqual(png); expect(output.suggestion.name).toBe('Grove');
    const generation = JSON.parse(await fs.readFile(path.join(first, 'generation.json'), 'utf8'));
    expect(generation.reasoningEffort).toBe('low'); expect(generation.timings.cliThreadStartedMs).toBeGreaterThanOrEqual(0); expect(generation.timings.cliCompletedMs).toBeGreaterThanOrEqual(generation.timings.cliThreadStartedMs);
    const outside = path.join(root, 'outside.png'); await fs.writeFile(outside, png); process.env.MELD_FAKE_BAD_PATH = outside;
    const second = path.join(root, 'second'); await fs.mkdir(second);
    await expect(renderCodexImage(second, 'Study timer')).rejects.toThrow('invalid generated image');
  } finally {
    for (const [key, value] of Object.entries({ MELD_CODEX_BIN: previous.binary, CODEX_HOME: previous.home, OPENAI_API_KEY: previous.key, MELD_FAKE_BAD_PATH: previous.bad })) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('identical content shares running and completed images; force, different inputs and damaged output regenerate', async () => {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'recast-cache-'));
  let calls = 0, release!: () => void;
  const service = new VisualDesignService(root, async (_dir, _prompt, _image, progress) => {
    calls++; progress?.('generating');
    await new Promise<void>(r => { release = r; });
    return { bytes: png, suggestion: { name: 'Timer', summary: 'Study timer', domain: 'Study' } };
  });
  try {
    const first = await service.start({ requestKey: randomUUID(), prompt: 'Timer' });
    await expect.poll(async () => (await service.get(first.id)).progress?.stage).toBe('generating');
    const duplicate = { requestKey: randomUUID(), prompt: 'Timer' };
    expect((await service.start(duplicate)).id).toBe(first.id);
    expect((await service.start(duplicate)).id).toBe(first.id);
    await expect(service.start({ ...duplicate, prompt: 'Changed' })).rejects.toThrow('another image');
    release(); expect((await finish(service, first.id)).progress?.stage).toBe('ready');
    const restarted = new VisualDesignService(root);
    expect((await restarted.start({ requestKey: randomUUID(), prompt: 'Timer' })).id).toBe(first.id);
    expect(calls).toBe(1);
    const forced = await service.start({ requestKey: randomUUID(), prompt: 'Timer', force: true });
    expect(forced.id).not.toBe(first.id); release(); await finish(service, forced.id);
    const changed = await service.start({ requestKey: randomUUID(), prompt: 'Navy timer' });
    release(); await finish(service, changed.id);
    await fs.appendFile(path.join(root, forced.id, 'preview.png'), 'damage');
    const repaired = await service.start({ requestKey: randomUUID(), prompt: 'Timer' });
    expect(repaired.id).not.toBe(forced.id); release(); await finish(service, repaired.id);
    expect(calls).toBe(4);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
