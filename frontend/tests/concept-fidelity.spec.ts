import { test, expect } from '@playwright/test';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pinConceptFidelity, reviewConceptFidelity, fidelityReviewPassed, referenceCaptureSize, withConceptViewport, verifyPackagedConceptAsset } from '../../backend/src/concept-fidelity';
import { fileSha } from '../../pipeline/dist/src/integration.js';
import { sourceReuseChanges } from '../../backend/src/build';
import { prepareConceptScene } from '../../backend/src/concept-scene';

// Synthetic images/model replies verify gate orchestration, not live fidelity.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=', 'base64');
const design = { sceneId: 'home-ready', state: 'Ready to plant', elements: [{ id: 'plant', role: 'control', bounds: { x: .1, y: .8, width: .8, height: .1 }, requiredInViewport: true, treatment: 'Green native button' }], illustrations: [{ id: 'tree', bounds: { x: .2, y: .2, width: .6, height: .5 }, treatment: 'Reuse approved pixels' }], palette: [{ role: 'surface', color: '#F2FAF5' }, { role: 'primary', color: '#205E4C' }], typography: [{ role: 'timer', sizeToWidth: .12, weight: 700 }], adaptations: [] };
const pass = { verdict: 'pass' as const, scores: { layout: 90, artwork: 95, palette: 90, typography: 90, controls: 90 }, requiredControlsVisible: true, criticalMismatches: [], repairInstructions: [], observations: ['Synthetic fixture only'] };
test('scene preparation uses bounded native input and preserves APK provenance', async () => {
  const f = await fixture(), calls: string[][] = []; let sceneInstructions = '';
  const packageId = 'com.meld.apps.pabcdef';
  const command = (async (_bin: string, args: string[]) => {
    calls.push(args);
    return { stdout: args.includes('activities') ? `mResumedActivity: ${packageId}/generated.MainActivity` : args.includes('screencap') ? png : '<hierarchy />' };
  }) as any;
  try {
    const contract = await pinConceptFidelity(path.join(f.root, 'build'), path.join(f.root, 'source'), f.concept, 'design', (async () => design) as any);
    let step = 0;
    const ask = (async (...args: any[]) => { sceneInstructions = args[2]; return step++ === 0 ? { ready: false, reason: 'Create sample', actions: [{ type: 'tap', x: .5, y: .5 }, { type: 'text', text: 'Study task' }] } : { ready: true, reason: 'State ready', actions: [] }; }) as any;
    const capture = { path: f.concept.path, apkSha256: await fileSha(f.apk), sceneId: design.sceneId, origin: 'cold-start' as const };
    const result = await prepareConceptScene('/fixture/adb', 'emulator-5580', packageId, contract!, capture, path.join(f.root, 'scene'), ask, command, async () => {});
    expect(result).toMatchObject({ apkSha256: capture.apkSha256, sceneId: design.sceneId, origin: 'native-scenario' });
    expect(sceneInstructions).toContain("today's date make a pictured count impossible");
    expect(await readFile(result.path)).toEqual(png);
    expect(calls.some(args => args.slice(-2).join(' ') === 'text Study%stask')).toBe(true);
    await expect(prepareConceptScene('/fixture/adb', 'device-123', packageId, contract!, capture, f.root, ask, command)).rejects.toMatchObject({ code: 'concept_capture_configuration' });
    await expect(prepareConceptScene('/fixture/adb', 'emulator-5580', packageId, contract!, capture, f.root, (async () => ({ ready: false, reason: 'Unsafe', actions: [{ type: 'text', text: '$(id)' }] })) as any, command)).rejects.toThrow();
    const outside = (async () => ({ stdout: 'mResumedActivity: com.android.launcher/.Home' })) as any;
    await expect(prepareConceptScene('/fixture/adb', 'emulator-5580', packageId, contract!, capture, f.root, ask, outside)).rejects.toMatchObject({ code: 'concept_scene_unavailable' });
  } finally { await f.close(); }
});
test('incremental review cannot exempt changed or removed production logic', () => {
  const before = [{ path: 'Logic.kt', content: 'old' }, { path: 'UI.kt', content: 'same' }, { path: 'Deleted.kt', content: 'old' }];
  expect(sourceReuseChanges(before, [{ path: 'Logic.kt', content: 'modified' }, { path: 'UI.kt', content: 'same' }, { path: 'Added.kt', content: 'new' }])).toEqual({ unchangedFiles: ['UI.kt'], changedFiles: ['Logic.kt', 'Added.kt', 'Deleted.kt'] });
});
test('reference capture preserves aspect ratio without requesting unbounded emulator dimensions', () => {
  expect(referenceCaptureSize({ width: 940, height: 1672 })).toEqual({ width: 940, height: 1672 });
  expect(referenceCaptureSize({ width: 4000, height: 8000 })).toEqual({ width: 1024, height: 2048 });
});
test('viewport is restored even when the capture fails', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'meld-viewport-')); const calls: string[][] = [];
  const command = (async (_bin: string, args: string[]) => { calls.push(args); return { stdout: 'Physical size: 480x960\nOverride size: 600x1000\n' }; }) as any;
  try {
    await expect(withConceptViewport('/fixture/adb', 'emulator-5582', { width: 940, height: 1672 }, root, async () => { throw new Error('capture failed'); }, command)).rejects.toThrow('capture failed');
    expect(calls.map(call => call.at(-1))).toEqual(['size', '940x1672', '600x1000']);
  } finally { await rm(root, { recursive: true, force: true }); }
});
async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'meld-concept-'));
  const image = path.join(root, 'target.png'); await writeFile(image, png);
  const concept = { id: randomUUID(), path: image, sha256: await fileSha(image), role: 'approved_generated_concept' as const };
  const apk = path.join(root, 'test.apk'); await writeFile(apk, 'synthetic fixture, not an APK');
  return { root, concept, apk, close: () => rm(root, { recursive: true, force: true }) };
}
test('pins exact artwork bytes and reuses only the approved-image contract cache', async () => {
  const f = await fixture(); let calls = 0;
  const ask = (async () => { calls++; return design; }) as any;
  try {
    const first = await pinConceptFidelity(path.join(f.root, 'build1'), path.join(f.root, 'source1'), f.concept, 'design1', ask);
    expect(await readFile(path.join(f.root, 'source1', first!.asset.path))).toEqual(png);
    const second = await pinConceptFidelity(path.join(f.root, 'build2'), path.join(f.root, 'source2'), f.concept, 'design2', ask);
    expect(calls).toBe(1); expect(second!.designHash).toBe('design2');
    await expect(pinConceptFidelity(path.join(f.root, 'build1'), path.join(f.root, 'source1'), f.concept, 'changed', ask)).rejects.toMatchObject({ code: 'concept_changed' });
    await writeFile(f.concept.path, Buffer.concat([png, Buffer.from('tamper')]));
    await expect(pinConceptFidelity(path.join(f.root, 'build2'), path.join(f.root, 'source2'), f.concept, 'design2', ask)).rejects.toThrow('integrity');
  } finally { await f.close(); }
});
test('rejects screenshot-as-illustration contracts instead of packaging fake UI', async () => {
  const f = await fixture();
  try { await expect(pinConceptFidelity(path.join(f.root, 'build'), path.join(f.root, 'source'), f.concept, 'design', (async () => ({ ...design, illustrations: [{ id: 'screen', bounds: { x: 0, y: 0, width: 1, height: 1 }, treatment: 'entire UI' }] })) as any)).rejects.toMatchObject({ code: 'concept_asset_invalid' }); }
  finally { await f.close(); }
});
test('checks the actual APK asset bytes, not merely the source-folder copy', async () => {
  const f = await fixture();
  try {
    const contract = await pinConceptFidelity(path.join(f.root, 'build'), path.join(f.root, 'source'), f.concept, 'design', (async () => design) as any);
    const zip = (body: string) => execFileSync('python3', ['-c', 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1],"w"); z.write(sys.argv[2],"assets/meld-approved-concept.png"); z.close()', f.apk, body]);
    zip(f.concept.path);
    expect((await verifyPackagedConceptAsset(contract!, f.apk)).sha256).toBe(f.concept.sha256);
    const changed = path.join(f.root, 'changed.png'); await writeFile(changed, Buffer.concat([png, Buffer.from('modified')])); zip(changed);
    await expect(verifyPackagedConceptAsset(contract!, f.apk)).rejects.toMatchObject({ code: 'concept_asset_changed' });
  } finally { await f.close(); }
});
test('a model pass cannot override poor artwork, hidden controls or critical mismatches', () => {
  expect(fidelityReviewPassed(pass)).toBe(true);
  expect(fidelityReviewPassed({ ...pass, scores: { ...pass.scores, artwork: 89 } })).toBe(false);
  expect(fidelityReviewPassed({ ...pass, scores: { ...pass.scores, layout: 84 } })).toBe(false);
  expect(fidelityReviewPassed({ ...pass, requiredControlsVisible: false })).toBe(false);
  expect(fidelityReviewPassed({ ...pass, criticalMismatches: ['Daily goal missing'] })).toBe(false);
  expect(fidelityReviewPassed({ ...pass, verdict: 'unknown' })).toBe(false);
});
test('compares target first and actual APK capture second, and binds the report to their hashes', async () => {
  const f = await fixture();
  try {
    const contract = await pinConceptFidelity(path.join(f.root, 'build'), path.join(f.root, 'source'), f.concept, 'design', (async () => design) as any);
    const capture = path.join(f.root, 'candidate.png'); await writeFile(capture, png);
    let arguments_: any[] = [];
    const ask = (async (...args: any[]) => { arguments_ = args; return pass; }) as any;
    const report = await reviewConceptFidelity(contract!, f.apk, { path: capture, apkSha256: await fileSha(f.apk), sceneId: 'home-ready', origin: 'native-scenario' }, path.join(f.root, 'comparison'), ask);
    expect(report.passed).toBe(true); expect(report.apkSha256).toBe(await fileSha(f.apk));
    expect(report.screenshotSha256).toBe(await fileSha(capture));
    expect(arguments_.at(-1)).toEqual([f.concept.path, capture]);
    await writeFile(f.apk, 'a different candidate');
    await expect(reviewConceptFidelity(contract!, f.apk, { path: capture, apkSha256: report.apkSha256, sceneId: 'home-ready', origin: 'native-scenario' }, path.join(f.root, 'comparison'), ask)).rejects.toMatchObject({ code: 'concept_evidence_mismatch' });
  } finally { await f.close(); }
});
test('a mismatched viewport stops verification before a model can approve it', async () => {
  const f = await fixture();
  try {
    const contract = await pinConceptFidelity(path.join(f.root, 'build'), path.join(f.root, 'source'), f.concept, 'design', (async () => design) as any);
    const wider = Buffer.from(png); wider.writeUInt32BE(2, 16);
    const capture = path.join(f.root, 'different-viewport.png'); await writeFile(capture, wider);
    let called = false;
    await expect(reviewConceptFidelity(contract!, f.apk, { path: capture, apkSha256: await fileSha(f.apk), sceneId: 'home-ready', origin: 'native-scenario' }, path.join(f.root, 'comparison'), (async () => { called = true; return pass; }) as any)).rejects.toMatchObject({ code: 'concept_viewport_mismatch' });
    expect(called).toBe(false);
  } finally { await f.close(); }
});
