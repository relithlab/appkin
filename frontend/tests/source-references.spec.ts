import { test, expect } from '@playwright/test';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { prepareSourceReferences, referenceCapabilities } from '../../backend/src/source-references';
import { pipelineRoot, json, write, semanticHash } from '../../pipeline/dist/src/integration.js';
import { sha } from '../../pipeline/dist/src/storage.js';

// Synthetic source files test selection and provenance, not Android behavior.
async function fixture() {
  const root = await fs.mkdtemp(path.join(tmpdir(), 'meld-source-learning-'));
  const directory = path.join(root, 'catalog'), cacheDirectory = path.join(root, 'cache');
  await fs.cp(path.join(pipelineRoot, '../backend/reference-sources'), directory, { recursive: true });
  const catalog = await json(path.join(directory, 'catalog.json'));
  const contents = new Map<string, string>();
  for (const repo of catalog.repositories) for (const file of repo.files) {
    const content = ['/* Synthetic Apache-2.0 fixture, not actual upstream source. */', ...file.spans.flatMap((span: any) => [span.anchor, ...Array.from({ length: 38 }, (_, i) => `// fixture line ${i}`)])].join('\n');
    file.sha256 = sha(content); contents.set(file.path, content);
  }
  await write(path.join(directory, 'catalog.json'), catalog);
  let requests = 0, failing = false;
  const fetcher: typeof fetch = async input => {
    requests++;
    if (failing) throw new Error('Synthetic network unavailable');
    const url = String(input), key = [...contents.keys()].find(file => new URL(url).pathname.endsWith('/' + file));
    if (!key) return new Response('', { status: 404 });
    const source = contents.get(key)!;
    return new Response(url.includes('format=TEXT') ? Buffer.from(source).toString('base64') : source);
  };
  return { root, catalog, contents, options: { catalogDirectory: directory, cacheDirectory, fetch: fetcher }, requests: () => requests, fail: () => { failing = true; }, build: (name: string) => path.join(root, name), close: () => fs.rm(root, { recursive: true, force: true }) };
}
const focus = { developer_design: { features: [{ id: 'focus', title: 'Focus timer', behavior: 'Start, pause, save and restore the countdown timer.' }, { id: 'tasks', title: 'Study tasks', behavior: 'Create and complete a task.' }] } };
const budget = { developer_design: { features: [{ id: 'ledger', title: 'Budget and ledger', behavior: 'Record a transaction; preview the projected balance before purchase confirmation.' }] } };

test('only approved capabilities select references; image previews and unrelated listing text do not select a cart or timer', () => {
  expect(referenceCapabilities({ brief: { timer: 'Unselected timer listing' } }).capabilities).toEqual([]);
  expect(referenceCapabilities({ developer_design: { features: [{ title: 'Photo preview' }] } }).capabilities).toEqual(['theme']);
  const outline = { document: { features: [{ title: 'Budget preview', steps: ['Preview a purchase before saving the expense'] }] } };
  const selected = referenceCapabilities(focus, outline).capabilities;
  expect(selected).toContain('purchase-preview'); expect(selected).not.toContain('timer');
});

test('focus and budget receive different bounded code excerpts with pinned commits and license notices', async () => {
  const f = await fixture();
  try {
    const timer = await prepareSourceReferences(f.build('focus'), focus, undefined, f.options);
    const ledger = await prepareSourceReferences(f.build('budget'), budget, undefined, f.options);
    expect(timer.bundle.status).toBe('ready'); expect(ledger.bundle.status).toBe('ready');
    expect(timer.bundle.references.some(repo => repo.id === 'aosp-deskclock')).toBe(true);
    expect(ledger.bundle.references.some(repo => repo.id === 'aosp-deskclock')).toBe(false);
    const cart = ledger.bundle.references.flatMap(repo => repo.snippets).find(snippet => snippet.path.endsWith('CartViewModel.kt'))!;
    expect(cart.adaptation).toContain('not a non-destructive ledger sandbox');
    expect(timer.notices).toContain('Apache');
    for (const repo of timer.bundle.references) {
      expect(repo.commit).toMatch(/^[a-f0-9]{40}$/);
      for (const snippet of repo.snippets) {
        const lines = f.contents.get(snippet.path)!.split('\n');
        expect(snippet.code).toBe(lines.slice(snippet.startLine - 1, snippet.endLine).join('\n'));
        expect(snippet.url).toContain(repo.commit);
      }
    }
    expect(JSON.stringify(timer.bundle.references).length).toBeLessThan(20000);
  } finally { await f.close(); }
});

test('a build resumes without network calls and another build reuses the verified file cache', async () => {
  const f = await fixture();
  try {
    const first = await prepareSourceReferences(f.build('first'), focus, undefined, f.options);
    const requests = f.requests(); f.fail();
    expect((await prepareSourceReferences(f.build('first'), focus, undefined, f.options)).bundle).toEqual(first.bundle);
    expect((await prepareSourceReferences(f.build('second'), focus, undefined, f.options)).bundle.status).toBe('ready');
    expect(f.requests()).toBe(requests);
  } finally { await f.close(); }
});

test('unavailable references are explicit and cannot be presented as consulted code', async () => {
  const f = await fixture(); f.fail();
  try {
    const result = await prepareSourceReferences(f.build('missing'), focus, undefined, f.options);
    expect(result.bundle.status).toBe('unavailable'); expect(result.bundle.references).toEqual([]); expect(result.bundle.unavailable.length).toBeGreaterThan(0); expect(result.notices).toBe('');
    const count = f.requests();
    expect((await prepareSourceReferences(f.build('missing'), focus, undefined, f.options)).bundle.status).toBe('unavailable');
    expect(f.requests()).toBe(count);
    const none = await prepareSourceReferences(f.build('none'), { developer_design: { title: 'No approved features' } }, undefined, f.options);
    expect(none.bundle.status).toBe('not_applicable'); expect(f.requests()).toBe(count);
  } finally { await f.close(); }
});

test('modified, missing or redirected source files stop recovery before generation', async () => {
  const f = await fixture();
  try {
    const result = await prepareSourceReferences(f.build('first'), focus, undefined, f.options);
    const input = result.bundle.inputs[0], target = path.join(f.build('first'), input.path), content = await fs.readFile(target);
    await fs.appendFile(target, 'tampered');
    await expect(prepareSourceReferences(f.build('first'), focus, undefined, f.options)).rejects.toMatchObject({ code: 'source_reference_changed' });
    await fs.writeFile(target, content); await fs.unlink(target);
    await fs.symlink(path.join(f.options.cacheDirectory, `${input.sha256}.txt`), target);
    await expect(prepareSourceReferences(f.build('first'), focus, undefined, f.options)).rejects.toMatchObject({ code: 'source_reference_changed' });
  } finally { await f.close(); }
});

test('forged line evidence, changed approved scope and missing license bindings cannot resume', async () => {
  const f = await fixture();
  try {
    const result = await prepareSourceReferences(f.build('first'), focus, undefined, f.options);
    await expect(prepareSourceReferences(f.build('first'), budget, undefined, f.options)).rejects.toMatchObject({ code: 'source_reference_changed' });
    const file = path.join(f.build('first'), 'source-references.json');
    const changed = structuredClone(result.bundle); changed.references[0].snippets[0].startLine++;
    const { fingerprint: _, ...body } = changed; changed.fingerprint = semanticHash(body);
    await write(file, changed);
    await expect(prepareSourceReferences(f.build('first'), focus, undefined, f.options)).rejects.toMatchObject({ code: 'source_reference_changed' });
  } finally { await f.close(); }
});

test('the downloader rejects mismatched content and catalogs cannot introduce arbitrary URLs', async () => {
  const f = await fixture();
  try {
    await expect(prepareSourceReferences(f.build('wrong'), focus, undefined, { ...f.options, fetch: async () => new Response('wrong source') })).rejects.toMatchObject({ code: 'source_reference_changed' });
    f.catalog.repositories[0].repository = 'https://attacker.example/source';
    await write(path.join(f.options.catalogDirectory, 'catalog.json'), f.catalog);
    await expect(prepareSourceReferences(f.build('bad-catalog'), focus, undefined, f.options)).rejects.toThrow();
  } finally { await f.close(); }
});
