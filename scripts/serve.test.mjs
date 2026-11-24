import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { supervise } from './production.mjs';

test('server supervision restarts crashes, stops clean exits and bounds repeated failures', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'recast-supervisor-'));
  try {
    const worker = path.join(root, 'worker.cjs');
    await writeFile(worker, `const fs=require('node:fs');const file='attempt';const n=fs.existsSync(file)?Number(fs.readFileSync(file)):0;fs.writeFileSync(file,String(n+1));process.exit(n===0?1:0);`);
    await supervise([worker], { cwd: root, delay: 1, log() {} });
    assert.equal(await readFile(path.join(root, 'attempt'), 'utf8'), '2');
    await writeFile(worker, 'process.exit(1)');
    await assert.rejects(supervise([worker], { cwd: root, delay: 1, log() {} }), /five failures/);
    await writeFile(worker, 'setInterval(()=>{},100)');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 200);
    await supervise([worker], { cwd: root, signal: controller.signal });
    clearTimeout(timer);
  } finally { await rm(root, { recursive: true, force: true }); }
});
