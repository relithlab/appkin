import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { servingMiddleware } from '../../backend/src/serving';

test('production serves website and API together, reports readiness and protects static paths', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'recast-serving-'));
  const frontend = path.join(root, 'frontend');
  await fs.mkdir(frontend);
  const handler = servingMiddleware(frontend, true);
  const server = createServer((req, res) => { void handler(req, res, () => { res.writeHead(404, { 'Content-Type': 'application/json' }); res.end('{}'); }); });
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${(server.address() as {port:number}).port}`;
  try {
    expect((await fetch(url + '/api/health')).status).toBe(200);
    expect((await fetch(url + '/api/ready')).status).toBe(503);
    await fs.mkdir(path.join(frontend, 'dist/assets'), { recursive: true });
    await fs.mkdir(path.join(frontend, '.meld-cache'));
    await fs.mkdir(path.join(root, 'pipeline/dist/src'), { recursive: true });
    await fs.writeFile(path.join(root, 'pipeline/dist/src/integration.js'), '');
    await fs.writeFile(path.join(frontend, 'dist/index.html'), '<html>Recast</html>');
    await fs.writeFile(path.join(frontend, 'dist/assets/main.js'), 'console.log(1)');
    await fs.writeFile(path.join(root, 'secret.txt'), 'private');
    await fs.symlink(path.join(root, 'secret.txt'), path.join(frontend, 'dist/leak.txt'));
    expect((await fetch(url + '/api/ready')).status).toBe(200);
    expect(await (await fetch(url + '/workspace')).text()).toBe('<html>Recast</html>');
    expect((await fetch(url + '/assets/main.js')).headers.get('cache-control')).toContain('immutable');
    expect((await fetch(url + '/missing.js')).status).toBe(404);
    expect((await fetch(url + '/leak.txt')).status).toBe(404);
    expect((await fetch(url + '/api/missing')).headers.get('content-type')).toBe('application/json');
    expect(await (await fetch(url + '/', { method: 'HEAD' })).text()).toBe('');
  } finally { server.closeAllConnections(); await new Promise<void>(r => server.close(() => r())); await fs.rm(root, { recursive: true, force: true }); }
});

test('actual production entry registers the reference-to-project handoff as well as HTML and project APIs', async () => {
  test.setTimeout(60000);
  const { spawn } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const reservation = createServer();
  await new Promise<void>(r => reservation.listen(0, '127.0.0.1', r));
  const port = (reservation.address() as {port: number}).port;
  await new Promise<void>(r => reservation.close(() => r()));
  const child = spawn(process.execPath, ['--import', './pipeline/node_modules/tsx/dist/loader.mjs', 'backend/src/server.ts'], {
    cwd: root, env: { ...process.env, MELD_API_PORT: String(port), MELD_SERVE_FRONTEND: 'true' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; }); child.stderr.on('data', chunk => { output += chunk; });
  const url = `http://127.0.0.1:${port}`;
  try {
    await expect.poll(async () => {
      if (child.exitCode !== null) throw new Error(output);
      try { return (await fetch(url + '/api/ready', { signal: AbortSignal.timeout(1000) })).status; } catch { return 0; }
    }, { timeout: 45000 }).toBe(200);
    const handoff = await fetch(url + '/api/workflow/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    expect(handoff.status).toBe(400);
    expect((await handoff.json()).error.code).toBe('handoff_failed');
    expect((await fetch(url + '/')).headers.get('content-type')).toContain('text/html');
    expect((await (await fetch(url + '/api/status')).json()).service).toBe('meld-project-api');
  } finally {
    const exited = new Promise<void>(r => child.once('exit', () => r()));
    child.kill('SIGTERM'); const timer = setTimeout(() => child.kill('SIGKILL'), 8000); timer.unref();
    await exited; clearTimeout(timer);
  }
});

test('production and development share macOS SDK/JDK discovery while explicit settings take priority', async () => {
  const { workflowEnvironment } = await import('../server/workflow');
  const home = '/Users/recast-test';
  const sdk = home + '/Library/Android/sdk';
  const java = '/Applications/Android Studio.app/Contents/jbr/Contents/Home';
  const host = { home, exists: (file: string) => [sdk, java + '/bin/java'].includes(file) };
  expect(workflowEnvironment({}, '/repo/frontend', host)).toMatchObject({ MELD_ANDROID_SDK: sdk, JAVA_HOME: java });
  expect(workflowEnvironment({ MELD_ANDROID_SDK: '/custom/sdk', JAVA_HOME: '/custom/java' }, '/repo/frontend', host)).toMatchObject({ MELD_ANDROID_SDK: '/custom/sdk', JAVA_HOME: '/custom/java' });
});
