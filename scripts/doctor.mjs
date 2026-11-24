import { existsSync } from 'node:fs';
import { access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { workflowEnvironment } from '../shared/runtime-environment.ts';
const root = new URL('../', import.meta.url);
if (existsSync(new URL('frontend/.env.local', root))) process.loadEnvFile(new URL('frontend/.env.local', root));
const checks = [{ name: 'Node 24+', required: true, ok: Number(process.versions.node.split('.')[0]) >= 24 }];
for (const [name, file] of [['pipeline dependencies', 'pipeline/node_modules/tsx/dist/loader.mjs'], ['compiled pipeline', 'pipeline/dist/src/integration.js'], ['website build', 'frontend/dist/index.html']]) {
  let ok = true; try { await access(new URL(file, root)); } catch { ok = false; }
  checks.push({ name, required: true, ok });
}
const runtime = workflowEnvironment(process.env, fileURLToPath(new URL('frontend/', root)));
for (const [name, executable, args] of [['Codex CLI', process.env.MELD_CODEX_BIN || 'codex', ['--version']], ['Java', runtime.JAVA_HOME ? path.join(runtime.JAVA_HOME, 'bin/java') : 'java', ['-version']], ['Android device bridge', process.env.REA_ADB_PATH || (runtime.MELD_ANDROID_SDK ? path.join(runtime.MELD_ANDROID_SDK, 'platform-tools/adb') : 'adb'), ['version']]]) {
  const result = spawnSync(executable, args, { timeout: 5000, stdio: 'ignore', cwd: fileURLToPath(root) });
  checks.push({ name, required: false, ok: result.status === 0 });
}
if (process.argv.includes('--url')) {
  const url = process.argv[process.argv.indexOf('--url') + 1];
  for (const route of ['/api/health', '/api/ready', '/api/status', '/']) {
    let ok = false;
    try { const r = await fetch(new URL(route, url), { signal: AbortSignal.timeout(5000) }); const type = r.headers.get('content-type') || ''; ok = r.ok && (route === '/' ? type.includes('text/html') : type.includes('application/json')); if (ok && route === '/api/status') ok = (await r.json()).service === 'meld-project-api'; } catch {}
    checks.push({ name: route, required: true, ok });
  }
}
if (process.argv.includes('--url')) {
  const base = process.argv[process.argv.indexOf('--url') + 1];
  let codexAvailable = false;
  try {
    const response = await fetch(new URL('/api/account/status', base), { signal: AbortSignal.timeout(5000) });
    const status = await response.json();
    codexAvailable = response.ok && status.connections?.codex_cli?.installed === true;
  } catch {}
  checks.push({ name: 'Codex CLI available to server', required: true, ok: codexAvailable });
  let ok = false;
  try {
    const response = await fetch(new URL('/api/workflow/import', base), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(5000) });
    const result = await response.json();
    ok = response.status === 400 && result.error?.code === 'handoff_failed';
  } catch {}
  checks.push({ name: 'reference-to-project handoff route', required: true, ok });
}
for (const c of checks) console.log(`${c.ok ? 'PASS' : c.required ? 'FAIL' : 'SETUP'}  ${c.name}`);
console.log('Setup: npm run setup && npm run build. Start: npm start. Optional tools enable generation and Android builds.');
if (checks.some(c => c.required && !c.ok)) process.exitCode = 1;
