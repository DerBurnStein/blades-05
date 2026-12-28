// Where the ThemeHub reference checkout is, and running its installer on our ZIP.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cache, root } from '../harness.mjs';

export const hub = resolve(process.env.THEMEHUB || resolve(root, '../_reference/benderthemes'));
if (!existsSync(resolve(hub, 'py_modules/community_themes.py'))) throw new Error(`No ThemeHub checkout at ${hub}. Set THEMEHUB to one.`);
export const themeHubFile = path => pathToFileURL(resolve(hub, path)).href;

/** The ZIPs under test, in the folder BLADES_PACKED (`npm test` packs once) or packed into dist now. */
export async function zips() {
  const dist = process.env.BLADES_PACKED || resolve(root, 'dist');
  if (!process.env.BLADES_PACKED) { const { pack } = await import('../../tools/pack.mjs'); await pack({ out: dist, synth: true }); process.env.BLADES_PACKED = dist; }
  return { dist, zip: resolve(dist, 'blades-05.zip'), synth: resolve(dist, 'blades-05-synth.zip'), catalog: resolve(dist, 'themehub-catalog.json') };
}

/** Installs into a fresh folder under .cache/harness/<name> and returns the installer's report. */
export function install(name, args) {
  const work = resolve(cache, name);
  rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true });
  const r = spawnSync(process.env.PYTHON || 'python', ['-I', '-B', resolve(root, 'tests/lib/install.py'), hub, work, ...args], { cwd: work, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`ThemeHub's installer refused the package:\n${r.stderr || r.error}`);
  return JSON.parse(r.stdout);
}
