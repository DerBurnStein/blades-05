// The preview: `npm run preview` prints an address to open in a browser (keys and options: preview/host.tsx).
//   node preview/serve.mjs [--port 8780] [--entry path/to/theme.tsx] [--package folder]
// The theme is rebuilt on every page load. Its files come from a second address, as in ThemeHub,
// where the local media server has another origin than Steam's page.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundle, hostModules } from '../tools/build.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.opus': 'audio/ogg', '.flac': 'audio/flac', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp4': 'video/mp4', '.webm': 'video/webm' };

/** The theme as a factory body. Any other entry than the real one is a test fixture. */
export async function bundleEntry(entry) {
  if (!entry) return bundle();
  const r = await build({ absWorkingDir: root, entryPoints: [entry], bundle: true, write: false, format: 'iife', globalName: 'Fixture', jsx: 'transform', target: 'es2020', plugins: [hostModules], logLevel: 'silent' });
  return r.outputFiles[0].text + '\nreturn Fixture.default;\n';
}

const listen = (server, port = 0) => new Promise((ok, no) => server.once('error', no).listen(port, '127.0.0.1', () => ok(server.address().port)));
const reply = (res, code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };

/** Serves `folders` ({ themeId: path }) at /<token>/t/<id>/..., with the headers ThemeHub's media server sends. */
export async function serveThemeFiles(folders) {
  const token = createHash('sha256').update(String(Math.random())).digest('hex').slice(0, 24);
  const server = createServer((req, res) => {
    const base = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Range', 'Access-Control-Expose-Headers': 'Content-Length, Content-Range', 'Cache-Control': 'private, no-cache' };
    if (req.method === 'OPTIONS') { res.writeHead(204, base); return res.end(); }
    try {
      const [, t, kind, id, ...rest] = new URL(req.url, 'http://x').pathname.split('/').map(decodeURIComponent);
      const folder = t === token && kind === 't' && folders[id], path = folder && resolve(folder, ...rest);
      if (!path || !path.startsWith(resolve(folder) + sep) || rest.some(x => x.startsWith('.'))) throw 0;
      const { size, mtimeMs } = statSync(path), etag = `"${mtimeMs.toString(16)}-${size.toString(16)}"`;
      if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ...base, ETag: etag }); return res.end(); }
      const m = /^bytes=(\d+)-(\d*)/.exec(req.headers.range ?? ''), start = m ? Number(m[1]) : 0, end = m?.[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      res.writeHead(m ? 206 : 200, { ...base, ETag: etag, 'Accept-Ranges': 'bytes', 'Content-Type': TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': Math.max(0, end - start + 1), ...(m ? { 'Content-Range': `bytes ${start}-${end}/${size}` } : {}) });
      if (!size || req.method === 'HEAD') return res.end();
      createReadStream(path, { start, end }).on('error', () => res.destroy()).pipe(res);
    } catch { res.writeHead(404, { ...base, 'Content-Length': 0 }); res.end(); }
  });
  const port = await listen(server);
  return { base: `http://127.0.0.1:${port}/${token}/t`, close: () => { server.closeAllConnections(); server.close(); } };
}

export async function startPreview({ port = 0, entry, packageDir = resolve(root, 'package') } = {}) {
  const manifest = JSON.parse(readFileSync(join(packageDir, 'theme.json'), 'utf8'));
  // ThemeHub replaces the id on install, so nothing may depend on the one in theme.json.
  const id = 'community-0123456789abcdef01234567';
  const theme = { schema: 1, id, name: manifest.name, layout: 'native', author: manifest.author, description: manifest.description, company: 'Community', slots: manifest.slots, native: { api: 1, entry: 'native.js', sha256: '0'.repeat(64) }, source: 'user', revision: 'preview' };
  const files = await serveThemeFiles({ [id]: packageDir });
  const hostJs = {}, buildHost = async mode => (await build({ absWorkingDir: root, entryPoints: ['preview/host.tsx'], bundle: true, write: false, format: 'iife', jsx: 'transform', target: 'es2021', define: { 'process.env.NODE_ENV': JSON.stringify(mode) }, logLevel: 'silent' })).outputFiles[0].text;
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'), path = url.pathname;
    try {
      if (path === '/') {
        // React's development build reports mistakes in the console; ?prod=1 is for measuring speed.
        const cfg = JSON.stringify({ theme, assets: files.base }).replace(/</g, '\\u003c');
        return reply(res, 200, TYPES['.html'], `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><body><div id="root"></div><script>window.__previewConfig=${cfg}</script><script src="/host.js${url.searchParams.has('prod') ? '?prod' : ''}"></script></body></html>`);
      }
      if (path === '/host.js') { const mode = url.searchParams.has('prod') ? 'production' : 'development'; return reply(res, 200, TYPES['.js'], await (hostJs[mode] ??= buildHost(mode).catch(e => { delete hostJs[mode]; throw e; }))); }
      if (path === '/native.js') return reply(res, 200, TYPES['.js'], await bundleEntry(entry));
      const photo = /^\/photo\/([\w-]+\.jpg)$/.exec(path);
      if (photo) { res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=3600' }); return res.end(readFileSync(join(root, '.cache/photos', photo[1]))); }
      if (path.startsWith('/missing/')) return setTimeout(() => reply(res, 404, 'text/plain', 'missing on purpose'), path.includes('/slow-') ? 1500 : 0);
      reply(res, 404, 'text/plain', 'not found');
    } catch (e) { reply(res, 500, 'text/plain; charset=utf-8', `Build failed\n\n${e?.message ?? e}`); }
  });
  const at = await listen(server, port).catch(e => { files.close(); throw e; });
  return { url: `http://127.0.0.1:${at}/`, themeId: id, close: () => { files.close(); server.closeAllConnections(); server.close(); } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const arg = name => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const { url } = await startPreview({ port: Number(arg('port')) || 0, entry: arg('entry'), packageDir: arg('package') && resolve(arg('package')) });
  console.log(`Blades '05 preview: ${url}
  Arrows, Enter = A, Escape = B, X, Y, M = menu, Q / E = L1 / R1, F1 = Steam button, F2 = "..." button, F9 = recorded calls
  Options: ?games=2000  ?games=0  ?slow=1  ?fail=1  ?empty=1  ?still=1  (combine with &)
  Reload the page after a change. Ctrl+C stops the server.`);
}
