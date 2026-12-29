// Writes package/assets/icons/<spot>.svg: standalone copies of the icon set under ThemeHub's own spot names.
// package/assets/orb-<brand>.svg for the launch screen, and package/assets/steam/*.svg for Steam's settings pages. Each file carries only the gradients it uses. Run: node tools/export-icons.mjs [outDir]
import { build } from 'esbuild';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** ThemeHub spot -> icon in src/icons/glyphs.ts or extra.ts. */
export const SPOTS = {
  home: 'home', game: 'controller', library: 'joystick', apps: 'themes', store: 'coin', friends: 'person', user: 'person',
  psn: 'controller', gear: 'setup', palette: 'themes', power: 'power', download: 'download', search: 'search', bell: 'messages',
  trophy: 'trophy', globe: 'globe', photo: 'picture', music: 'music', video: 'video', tv: 'display', folder: 'games', disc: 'album',
  card: 'memory', cloud: 'cloud', wifi: 'network', network: 'network', sound: 'sound', clock: 'clock', steam: 'console',
  info: 'news', play: 'play', dots: 'dots', plus: 'plus', back: 'back',
};

/** Bundles the icon sources for node and returns their exports plus a markup renderer. */
export async function loadIcons() {
  const outfile = path.join(root, '.cache/icons/export.bundle.mjs');
  await build({
    stdin: { contents: "export * from './icons/icons'; export { EXTRA } from './icons/extra'; export { BLADES } from './config/theme'; export { PAGE_ICONS, PAD_ICONS } from './native/pageSkin';", resolveDir: path.join(root, 'src'), loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', external: ['react'], outfile, logLevel: 'error',
  });
  const icons = await import(`${pathToFileURL(outfile)}?t=${Date.now()}`);
  const { createElement } = (await import('react')).default;
  const { renderToStaticMarkup: render } = await import('react-dom/server');
  return { ...icons, h: createElement, render };
}

export async function exportIcons(outDir = path.join(root, 'package/assets/icons')) {
  const { Icon, IconDefs, Orb, Brand, PadButton, BLADES, PAGE_ICONS, PAD_ICONS, h, render } = await loadIcons();
  const defs = new Map([...render(h(IconDefs)).matchAll(/<(linear|radial)Gradient id="([^"]+)".*?<\/\1Gradient>/g)].map((m) => [m[2], m[0]]));
  // On their own the files cannot take colours from the page, so the stand-ins are written out.
  const inner = (svg, own = {}) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/var\(--(\w+),(#\w+)\)/g, (_, name, color) => own[name] ?? color);
  await mkdir(outDir, { recursive: true });
  for (const old of await readdir(outDir)) if (old.endsWith('.svg') && !SPOTS[old.slice(0, -4)]) await rm(path.join(outDir, old));
  const save = async (file, art) => {
    const used = [...new Set([...art.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]))];
    const missing = used.filter((id) => !defs.has(id));
    if (missing.length) throw new Error(`${file}: unknown gradients ${missing}`);
    await writeFile(path.join(outDir, `${file}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="-1.5 -1.5 67 67"><defs>${used.map((id) => defs.get(id)).join('')}</defs>${art}</svg>\n`);
  };
  for (const [spot, name] of Object.entries(SPOTS)) {
    if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(spot)) throw new Error(`bad spot name: ${spot}`);
    await save(spot, inner(render(h(Icon, { name, size: 64 }))));
  }
  for (const brand of ['xbox', 'plain']) await save(`../orb-${brand}`, inner(render(h(Brand.Provider, { value: brand }, h(Orb, { size: 200 })))));
  const [pale, cast] = BLADES.system.color.icon;
  await mkdir(path.join(outDir, '../steam'), { recursive: true });
  for (const name of new Set(Object.values(PAGE_ICONS))) await save(`../steam/${name}`, inner(render(h(Icon, { name, size: 38 })), { pale, cast }));
  for (const btn of PAD_ICONS) await save(`../steam/pad-${btn}`, inner(render(h(PadButton, { btn, size: 32 }))));
  return Object.keys(SPOTS);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const names = await exportIcons(process.argv[2] && path.resolve(process.argv[2]));
  console.log(`exported ${names.length} icons`);
}
