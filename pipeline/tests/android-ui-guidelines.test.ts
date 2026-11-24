import { describe, it, expect } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadAndroidUiGuidelines, pinAndroidUiGuidelines, androidUiGuidanceInstructions } from '../src/android-ui-guidelines.js';

describe('reviewed Android UI guidance', () => {
  it('provides official, bounded checks without overruling the base or toolchain', async () => {
    const policy = await loadAndroidUiGuidelines();
    expect(policy.rules.map(rule => rule.id)).toContain('touch-targets');
    expect(policy.rules.map(rule => rule.id)).toContain('window-adaptation');
    expect(policy.rules.map(rule => rule.id)).toContain('navigation-and-back');
    expect(policy.rules.find(rule => rule.id === 'touch-targets')?.guidance).toContain('48dp');
    expect(policy.sources.every(source => new URL(source.url).hostname === 'developer.android.com')).toBe(true);
    expect(androidUiGuidanceInstructions).toContain('Preserve the approved base UI');
    expect(androidUiGuidanceInstructions).toContain('SDK 35');
  });
  it('pins a build and rejects changes instead of mixing rules during recovery', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'meld-ui-policy-'));
    try {
      const policy = await loadAndroidUiGuidelines();
      await pinAndroidUiGuidelines(directory, policy);
      await expect(pinAndroidUiGuidelines(directory, policy)).resolves.toEqual(policy);
      await writeFile(path.join(directory, 'android-ui-guidelines.json'), JSON.stringify({ ...policy, reviewedAt: '2030-01-01' }));
      await expect(pinAndroidUiGuidelines(directory, policy)).rejects.toThrow('changed');
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
  it('rejects broken source references and misleading official-source links', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'meld-ui-invalid-'));
    try {
      const { fingerprint: _, ...policy } = await loadAndroidUiGuidelines();
      const file = path.join(directory, 'policy.json');
      await writeFile(file, JSON.stringify({ ...policy, rules: [{ ...policy.rules[0], sourceIds: ['missing'] }] }));
      await expect(loadAndroidUiGuidelines(file)).rejects.toThrow();
      await writeFile(file, JSON.stringify({ ...policy, sources: [{ id: 'mobile', url: 'https://developer.android.com.attacker.test/design' }] }));
      await expect(loadAndroidUiGuidelines(file)).rejects.toThrow();
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
});
