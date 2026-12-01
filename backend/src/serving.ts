import { promises as fs, constants } from 'node:fs';
import path from 'node:path';
import type { Middleware } from './http';
import { send } from './http';

const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

export function servingMiddleware(frontend: string, production: boolean): Middleware {
  const directory = path.join(frontend, 'dist');
  return async (req, res, next) => {
    let pathname: string;
    try { pathname = decodeURIComponent(new URL(req.url || '/', 'http://local').pathname); }
    catch { return send(res, 400, { error: { code: 'invalid_path', message: 'Invalid URL.' } }); }
    if (req.method === 'GET' && pathname === '/api/health') return send(res, 200, { service: 'appkin', status: 'alive' });
    if (req.method === 'GET' && pathname === '/api/ready') {
      const checks: Record<string, boolean> = {};
      for (const [name, file, mode] of [
        ['web', production ? path.join(directory, 'index.html') : path.join(frontend, 'index.html'), constants.R_OK],
        ['pipeline', path.join(frontend, '../pipeline/dist/src/integration.js'), constants.R_OK],
        ['storage', path.join(frontend, '.meld-cache'), constants.W_OK],
      ] as const) {
        try { await fs.access(file, mode); checks[name] = true; } catch { checks[name] = false; }
      }
      const ready = Object.values(checks).every(Boolean);
      return send(res, ready ? 200 : 503, { service: 'appkin', status: ready ? 'ready' : 'not_ready', checks });
    }
    if (!production || pathname.startsWith('/api/')) return next();
    if (!['GET', 'HEAD'].includes(req.method || '')) { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return; }
    try {
      const root = await fs.realpath(directory);
      let file = path.resolve(root, '.' + pathname);
      if (file !== root && !file.startsWith(root + path.sep)) throw new Error('outside');
      if (!path.extname(pathname)) file = path.join(root, 'index.html');
      file = await fs.realpath(file);
      if (!file.startsWith(root + path.sep)) throw new Error('outside');
      const stat = await fs.stat(file);
      if (!stat.isFile()) throw new Error('not a file');
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream',
        'Content-Length': stat.size, 'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      if (req.method === 'HEAD') return void res.end();
      // Stream large APK-demo assets rather than retaining them in memory.
      const { createReadStream } = await import('node:fs');
      const stream = createReadStream(file);
      stream.on('error', () => res.destroy()); res.on('close', () => stream.destroy()); stream.pipe(res);
    } catch { send(res, 404, { error: { code: 'not_found', message: 'Page not found.' } }); }
  };
}
