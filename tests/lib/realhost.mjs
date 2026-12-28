// ThemeHub's own browser preview: its real Home, NativeLayout, ThemeRoot, Stage, settings and
// services, with its own stand-ins for Decky (preview/stubs) and its sample library.
// The reference checkout is only read; the built page is kept in .cache/harness/realhost.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { cache, root } from '../harness.mjs';
import { hub, themeHubFile } from './themehub.mjs';

// Files the checkout does not have: large sample artwork, and sources ThemeHub generates for other themes.
const ART = "new Proxy({}, { get: (_, name) => typeof name === 'string' ? { portrait: [art(name, 600, 900)], landscape: [art(name, 460, 215)], hero: [art(name, 1920, 620)], logo: [] } : undefined })";
const STUBS = {
  'preview/realGameArt': `const art = (name, w, h) => { const hue = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7); return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><rect width="100%" height="100%" fill="hsl(' + hue + ',45%,38%)"/><circle cx="50%" cy="55%" r="28%" fill="hsl(' + hue + ',60%,62%)"/></svg>'); };\nexport const REAL_GAME_ART = ${ART};`,
  'src/engine/bundledThemes.generated': 'export const bundledThemes = {};',
  'src/engine/bundledStyles.generated': 'export const bundledStyles = {};',
  'src/themes/santaSnow.generated': 'export default class {}',
};

/** ThemeHub's preview as one script; rebuilt only when the checkout or the stubs change. */
export async function themeHubPreview() {
  const head = readFileSync(resolve(hub, '.git/HEAD'), 'utf8').trim(), ref = head.startsWith('ref: ') ? resolve(hub, '.git', head.slice(5)) : '';
  const version = ref && existsSync(ref) ? readFileSync(ref, 'utf8') : head, key = createHash('sha256').update(version + readFileSync(resolve(hub, 'package.json')) + JSON.stringify(STUBS)).digest('hex').slice(0, 16);
  const file = resolve(cache, 'realhost', `themehub-${key}.js`), info = file.replace(/\.js$/, '.json');
  if (existsSync(file) && existsSync(info)) return { file, cached: true, stubbed: JSON.parse(readFileSync(info, 'utf8')) };
  const stubbed = new Set();
  const missing = {
    name: 'stub-missing-files', setup(b) {
      b.onResolve({ filter: /^\.\.?\// }, a => {
        const full = resolve(dirname(a.importer), a.path), name = full.slice(hub.length + 1).replace(/\\/g, '/').replace(/\.tsx?$/, '');
        if (!Object.hasOwn(STUBS, name) || ['.ts', '.tsx', ''].some(x => existsSync(full + x))) return undefined;
        stubbed.add(name); return { path: name, namespace: 'stub' };
      });
      b.onLoad({ filter: /.*/, namespace: 'stub' }, a => ({ contents: STUBS[a.path] }));
    },
  };
  // The same settings as ThemeHub's preview/build.mjs.
  const r = await build({ absWorkingDir: hub, entryPoints: ['preview/main.tsx'], bundle: true, write: false, format: 'iife', jsx: 'automatic', minify: true, logLevel: 'silent', plugins: [missing],
    alias: { '@decky/ui': './preview/stubs/ui.tsx', '@decky/api': './preview/stubs/api.ts' }, define: { 'process.env.NODE_ENV': '"production"' } });
  mkdirSync(dirname(file), { recursive: true });
  const part = `${file}.${process.pid}`; writeFileSync(part, r.outputFiles[0].text); renameSync(part, file); writeFileSync(info, JSON.stringify([...stubbed].sort()));
  return { file, cached: false, stubbed: [...stubbed].sort() };
}

/** Our fake Steam window (native menus, brightness...) as a script to run before ThemeHub's. */
export const fakeSteamScript = async () => (await build({ absWorkingDir: root, bundle: true, write: false, format: 'iife', logLevel: 'silent',
  stdin: { contents: "import { installFakeSteam } from './preview/steam'; const calls = []; window.__steam = { calls, ...installFakeSteam((op, args) => calls.push({ op, args }), 'DeckPlayer') };", resolveDir: root, loader: 'ts' } })).outputFiles[0].text;

/**
 * Serves ThemeHub's page from ThemeHub's own preview server. `themes` and `sources` are what its
 * Python backend reported after installing (its theme list and its Community repositories).
 */
export async function startThemeHub({ base, themes, sources = [] }) {
  const { startPreviewServer } = await import(themeHubFile('preview/server.mjs'));
  const { file, cached, stubbed } = await themeHubPreview(), { server, url } = await startPreviewServer(), at = new URL('blades-realhost.html', url);
  const json = v => JSON.stringify(v).replace(/</g, '\\u003c');
  const seed = `window.__isThemePreview=true;window.__themeCatalog={themes:[]};window.__dataThemes=${json({ base, themes })};window.__communitySources=${json(sources)};window.__testPacks=[];window.__testInventory={ps4:'99.0.0'};window.__testAssets={};window.__testWalls={};`;
  const mine = {
    [at.pathname]: ['text/html; charset=utf-8', `<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><style>html,body{margin:0;background:#0d0f13}</style></head><body><div id="root"></div><script>${seed}</script><script src="themehub.js"></script></body></html>`],
    [new URL('themehub.js', at).pathname]: ['text/javascript; charset=utf-8', readFileSync(file)],
  };
  // In front of ThemeHub's handler, not through page.route: Chrome refuses local requests from pages without a real address.
  const [theirs] = server.listeners('request'); server.removeAllListeners('request');
  server.on('request', (req, res) => {
    const own = mine[new URL(req.url, at).pathname];
    if (!own) return theirs(req, res);
    res.writeHead(200, { 'Content-Type': own[0], 'Cache-Control': 'no-store' }); res.end(own[1]);
  });
  return { cached, stubbed, url: (query = {}) => `${at}?${new URLSearchParams({ embed: '1', skipStartup: '1', theme: 'ps4', ...query })}`, close: () => { server.closeAllConnections(); server.close(); } };
}
