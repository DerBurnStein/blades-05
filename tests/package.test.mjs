// Our release ZIPs through ThemeHub's real installer (py_modules/community_themes.py and
// data_themes.py): as a repository with one release ZIP, and through themehub-catalog.json.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { packageFiles, withoutSounds, zip } from '../tools/pack.mjs';
import { hub, install, zips } from './lib/themehub.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const { dist, zip: main, synth, catalog } = await zips();
const files = await packageFiles();
assert.equal(sha(zip(files)), sha(zip(Object.fromEntries(Object.entries(files).reverse()))), 'packing is deterministic');
// nothing from this PC: neither its folders nor the name of its user (in any way of writing a path)
const plain = text => text.replace(/\\+|\/+/g, '/').toLowerCase(), own = [homedir(), resolve('.')].map(plain);
for (const [name, data] of Object.entries(files)) { const text = plain(Buffer.from(data).toString('latin1')); for (const path of own) assert.ok(!text.includes(path), `${name} contains a folder of this PC`); }

/** What has to be true of every installed build. */
function check(report, key, expected) {
  const { result, files: disk } = report.installed[key], theme = report.listed[result.themeId], shipped = report.after.themes.find(t => t.id === key);
  assert.equal(result.ok, true); assert.match(result.themeId, /^community-[0-9a-f]{24}$/);
  assert.ok(theme, 'ThemeHub lists the installed theme');
  assert.deepEqual([theme.layout, theme.source, theme.nativeInstalled, theme.native.api, theme.native.entry], ['native', 'user', true, 1, 'native.js']);
  assert.equal(theme.nativeSha256, sha(expected['native.js'])); assert.equal(disk['native.js'].sha256, theme.nativeSha256);
  // every packed file arrived unchanged and can be fetched by the theme (ThemeHub rewrites theme.json)
  for (const [name, data] of Object.entries(expected)) { assert.ok(disk[name]?.served, `${name} is served`); if (name !== 'theme.json') assert.equal(disk[name].sha256, sha(data), name); }
  assert.deepEqual(Object.keys(disk).filter(n => !expected[n]).sort(), ['.install.json', '.source'].filter(n => disk[n]));
  assert.deepEqual([shipped.uiOverhaul, shipped.layout, shipped.updateAvailable, shipped.compatible], [true, 'native', false, true]);
  // manifest limits of the frontend (src/engine/manifest.ts)
  assert.ok(theme.name.length <= 64); assert.ok(theme.author.length <= 64); assert.ok(theme.description.length <= 280, `description is ${theme.description.length} characters; ThemeHub cuts it at 280`);
  return theme;
}

const single = install('install-single', [main]);
assert.deepEqual([single.offered.mode, single.offered.themes.length, single.offered.themes[0].compatible], ['single', 1, true]);
assert.deepEqual(single.warnings, []);
const theme = check(single, 'theme', files);

// the sound pack: every mapping names a sound ThemeHub knows and files that exist
const { files: sounds, mappings } = theme.packs.sounds;
const known = [...readFileSync(resolve(hub, 'src/steam.ts'), 'utf8').match(/SOUND_FILES = \{([\s\S]*?)\} as const/)[1].matchAll(/"([\w.]+)"/g)].map(m => m[1]);
assert.ok(sounds.length > 0 && Object.keys(mappings).length > 0);
for (const [cue, list] of Object.entries(mappings)) { assert.ok(known.includes(cue), `${cue} is not a ThemeHub sound`); assert.ok(Array.isArray(list) && list.length); for (const f of list) assert.ok(sounds.includes(f), `${cue} maps to missing ${f}`); }
assert.deepEqual(sounds, Object.keys(files).filter(f => /^sounds\/blades\/.*\.wav$/.test(f)).map(f => f.split('/').pop()).sort());

// importing the ZIP by hand is accepted but, as documented, does not enable native code
assert.equal(single.local.ok, true); assert.deepEqual(single.sideloaded.map(t => t.nativeInstalled), [false]);

// both builds through the catalog
const both = install('install-catalog', [main, catalog, dist]);
assert.deepEqual([both.offered.mode, both.offered.themes.map(t => t.id)], ['catalog', ['blades-05', 'blades-05-synth']]);
check(both, 'blades-05', files);
const quiet = check(both, 'blades-05-synth', withoutSounds(files));
assert.deepEqual([quiet.packs.sounds.files, quiet.packs.sounds.mappings], [[], {}]);
assert.equal(sha(readFileSync(synth)), JSON.parse(readFileSync(catalog, 'utf8')).themes[1].sha256);

if (theme.preview) assert.ok(files[theme.preview], `theme.json names a preview that is not in package/: ${theme.preview}`);
console.log(`PASS package: ThemeHub ${single.themeHub} installs the release ZIP and both catalog entries, marks them native with the right checksum, serves all ${Object.keys(files).length} files and lists ${sounds.length} sounds with ${Object.keys(mappings).length} mappings`);
