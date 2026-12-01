import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// npm start also supervises the server on hosts without a user systemd session.
export async function supervise(args, { cwd, env = process.env, signal, delay = 1000, log = console.error } = {}) {
  let restarts = [];
  while (!signal?.aborted) {
    const child = spawn(process.execPath, args, { cwd, env, stdio: 'inherit' });
    let timer;
    const stop = () => { child.kill('SIGTERM'); timer = setTimeout(() => child.kill('SIGKILL'), 8000); timer.unref(); };
    signal?.addEventListener('abort', stop, { once: true });
    if (signal?.aborted) stop();
    let code;
    try { code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('exit', resolve); }); }
    finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
    if (signal?.aborted || code === 0) return;
    restarts = restarts.filter(time => Date.now() - time < 60000);
    if (restarts.length >= 4) throw new Error('Appkin stopped after five failures in one minute. Run npm run doctor and inspect the server log.');
    restarts.push(Date.now());
    log(`Appkin server exited (${code}); restarting in ${delay}ms.`);
    try { await pause(delay, undefined, { signal }); } catch (error) { if (!signal?.aborted) throw error; }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const controller = new AbortController();
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => controller.abort());
  try {
    for (const file of ['frontend/dist/index.html', 'pipeline/dist/src/integration.js', 'pipeline/node_modules/tsx/dist/loader.mjs']) await access(path.join(root, file));
    await supervise(['--import', './pipeline/node_modules/tsx/dist/loader.mjs', 'backend/src/server.ts'], {
      cwd: root, env: { ...process.env, MELD_SERVE_FRONTEND: 'true', MELD_API_PORT: process.env.MELD_API_PORT || process.env.MELD_PORT || '4173' }, signal: controller.signal,
    });
  } catch (error) { console.error(error.message, '\nRun npm run setup && npm run build, then npm start.'); process.exitCode = 1; }
}
