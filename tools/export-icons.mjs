// Writes package/assets/icons/<spot>.svg: standalone copies of the icon set under ThemeHub's own spot names.
// Each file carries only the gradients it uses. Run: node tools/export-icons.mjs [outDir]
import { build } from 'esbuild';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** ThemeHub spot -> icon in src/icons/icons.tsx, or '+name' for one in extra.tsx. */
export const SPOTS = {
  home: 'home', game: 'controller', library: 'library', apps: '+apps', store: 'store', friends: 'friends', user: 'profile',
  psn: 'buttons', gear: 'settings', palette: 'palette', power: 'power', download: 'download', search: 'search', bell: 'bell',
  trophy: 'trophy', globe: 'globe', photo: 'picture', music: 'music', video: 'video', tv: 'display', folder: 'folder', disc: 'disc',
  card: '+card', cloud: '+cloud', wifi: '+wifi', network: '+network', sound: 'sound', clock: 'recent', steam: 'steam-menu',
  info: 'info', play: 'play', dots: '+dots', plus: '+plus', back: '+back',
};

/** Bundles the icon sources for node and returns their exports plus a markup renderer. */
export async function loadIcons() {
  const outfile = path.join(root, '.cache/icons/export.bundle.mjs');
  await build({
    stdin: { contents: "export * from './icons'; export { EXTRA } from './extra'; export { draw } from './kit';", resolveDir: path.join(root, 'src/icons'), loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', external: ['react'], outfile, logLevel: 'error',
  });
  const icons = await import(`${pathToFileURL(outfile)}?t=${Date.now()}`);
  const { createElement } = (await import('react')).default;
  const { renderToStaticMarkup: render } = await import('react-dom/server');
  return { ...icons, h: createElement, render };
}

export async function exportIcons(outDir = path.join(root, 'package/assets/icons')) {
  const { Icon, IconDefs, EXTRA, draw, h, render } = await loadIcons();
  const defs = new Map([...render(h(IconDefs)).matchAll(/<(linear|radial)Gradient id="([^"]+)".*?<\/\1Gradient>/g)].map((m) => [m[2], m[0]]));
  const inner = (svg) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  await mkdir(outDir, { recursive: true });
  for (const old of await readdir(outDir)) if (old.endsWith('.svg') && !SPOTS[old.slice(0, -4)]) await rm(path.join(outDir, old));
  for (const [spot, name] of Object.entries(SPOTS)) {
    if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(spot)) throw new Error(`bad spot name: ${spot}`);
    const art = name[0] === '+' ? render(draw(`x-${name}`, 64, EXTRA[name.slice(1)])) : inner(render(h(Icon, { name, size: 64 })));
    const used = [...new Set([...art.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]))];
    const missing = used.filter((id) => !defs.has(id));
    if (missing.length) throw new Error(`${spot}: unknown gradients ${missing}`);
    await writeFile(path.join(outDir, `${spot}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="-1.5 -1.5 67 67"><defs>${used.map((id) => defs.get(id)).join('')}</defs>${art}</svg>\n`);
  }
  return Object.keys(SPOTS);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const names = await exportIcons(process.argv[2] && path.resolve(process.argv[2]));
  console.log(`exported ${names.length} icons`);
}
