// node serve.mjs DIR [port=8787] - small static server with HTTP Range, only for this computer.
// Serves a packed table, or a whole folder with a web game (subfolders and index.html included).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm'
};
export function serve(dir, port = 8787) {
  const root = path.resolve(dir);
  const srv = http.createServer((q, r) => {
    const fail = (code) => {
      r.statusCode = code;
      r.end();
    };
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    } catch {
      return fail(400);
    }
    let f = path.join(root, pathname);
    if (f !== root && !f.startsWith(root + path.sep) && f !== root + path.sep) return fail(404);
    r.setHeader('Access-Control-Allow-Origin', '*');
    r.setHeader('Access-Control-Allow-Headers', 'Range');
    if (q.method === 'OPTIONS') return r.end();
    if (fs.statSync(f, {throwIfNoEntry: false})?.isDirectory()) {
      if (!pathname.endsWith('/')) {
        r.setHeader('Location', encodeURI(pathname) + '/');
        return fail(301);
      }
      f = path.join(f, 'index.html');
    }
    fs.stat(f, (e, st) => {
      if (e || !st.isFile()) return fail(404);
      r.setHeader('Content-Type', TYPES[path.extname(f).toLowerCase()] ?? 'application/octet-stream');
      r.setHeader('Accept-Ranges', 'bytes');
      const m = /^bytes=(\d+)-(\d+)$/.exec(q.headers.range ?? '');
      if (!m) {
        r.setHeader('Content-Length', st.size);
        return fs.createReadStream(f).pipe(r);
      }
      const a = +m[1], b = Math.min(+m[2], st.size - 1);
      if (a > b) return fail(416);
      r.statusCode = 206;
      r.setHeader('Content-Range', `bytes ${a}-${b}/${st.size}`);
      r.setHeader('Content-Length', b - a + 1);
      fs.createReadStream(f, {start: a, end: b}).pipe(r);
    });
  });
  return new Promise((ok, no) => srv.once('error', no).listen(port, '127.0.0.1', () => ok(srv)));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir = '.', port = '8787'] = process.argv.slice(2);
  if (!fs.existsSync(dir)) throw new Error(`not found: ${dir}`);
  await serve(dir, +port).catch((e) => {
    console.error(e.code === 'EADDRINUSE' ? `port ${port} is busy, write another one: node serve.mjs ${dir} ${+port + 1}` : e);
    process.exit(1);
  });
  console.log(`serving ${path.resolve(dir)} on http://127.0.0.1:${port}  (Ctrl+C to stop)`);
}
