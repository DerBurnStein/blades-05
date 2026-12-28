// Builds the theme and writes what goes on a GitHub release:
//   dist/blades-05.zip             the installable package (theme.json at the top of the ZIP)
//   dist/blades-05-synth.zip       with --no-sfx: the same without the recorded sounds, so the theme
//                                  plays its own synthesised ones
//   dist/themehub-catalog.json     for the root of the repository's default branch; replace
//                                  OWNER/REPOSITORY, or pass --repo owner/name
// The same input always gives the same bytes.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';
import { bundle } from './build.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
/** The oldest ThemeHub this was tested with. */
const MIN_PLUGIN = '1.10.12';

// ThemeHub refuses a whole package over one unexpected file, so the same rules apply here.
const NAME = /^[\w ()&'+,-][\w .()&'+,-]*$/;
const TYPES = new Set('.css .js .json .txt .md .png .jpg .jpeg .webp .gif .svg .avif .ico .woff .woff2 .ttf .otf .wav .mp3 .ogg .oga .opus .flac .m4a .mp4 .webm .m4v'.split(' '));
const JUNK = /^(\.|Thumbs\.db$|desktop\.ini$)/i;

function collect(folder, prefix = '') {
  return readdirSync(folder, { withFileTypes: true }).filter(f => !JUNK.test(f.name)).flatMap(f => {
    if (!NAME.test(f.name)) throw new Error(`ThemeHub does not accept this file name: ${prefix}${f.name}`);
    if (f.isDirectory()) return collect(join(folder, f.name), `${prefix}${f.name}/`);
    if (!TYPES.has(extname(f.name).toLowerCase())) throw new Error(`ThemeHub does not accept this file type: ${prefix}${f.name}`);
    return [[prefix + f.name, readFileSync(join(folder, f.name))]];
  });
}

/** Everything in the package as { 'path/in/zip': Buffer }. */
export async function packageFiles() {
  const js = Buffer.from(await bundle());
  if (js.length > 8 * 1024 * 1024) throw new Error('native.js is over ThemeHub\'s 8 MB limit');
  return { ...Object.fromEntries(collect(join(root, 'package'))), 'native.js': js };
}

/** The package without recorded sounds. The sound pack stays, empty but valid. */
export function withoutSounds(files) {
  const dir = 'sounds/blades/', out = Object.fromEntries(Object.entries(files).filter(([name]) => !(name.startsWith(dir) && name.endsWith('.wav'))));
  if (out[`${dir}pack.json`]) {
    const pack = JSON.parse(out[`${dir}pack.json`]);
    out[`${dir}pack.json`] = Buffer.from(JSON.stringify({ ...pack, name: `${pack.name} (synthesised)`, author: "Blades '05 contributors", mappings: {} }, null, 2) + '\n');
  }
  out[`${dir}SOURCES.md`] = Buffer.from('# Sounds\n\nThis build contains no recorded sounds. The theme makes its own while it runs.\nAdd your own files here under the names listed in the theme\'s README and they are used instead.\n');
  return out;
}

export function zip(files) {
  const names = Object.keys(files).sort(), body = [], index = []; let at = 0;
  for (const name of names) {
    const data = files[name], path = Buffer.from(name), small = deflateRawSync(data, { level: 9 }), store = small.length >= data.length, packed = store ? data : small;
    const common = Buffer.alloc(26); // from "version needed" to "extra length", the same in both headers
    common.writeUInt16LE(20, 0); common.writeUInt16LE(0x0800, 2); // UTF-8 names
    common.writeUInt16LE(store ? 0 : 8, 4); common.writeUInt16LE(0, 6); common.writeUInt16LE(0x21, 8); // 1980-01-01
    common.writeUInt32LE(crc32(data), 10); common.writeUInt32LE(packed.length, 14); common.writeUInt32LE(data.length, 18); common.writeUInt16LE(path.length, 22);
    const head = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), common, path]);
    const tail = Buffer.alloc(14); tail.writeUInt32LE((0o100644 << 16) >>> 0, 6); tail.writeUInt32LE(at, 10); // a plain file, found at...
    index.push(Buffer.from('PK\x01\x02', 'latin1'), Buffer.from([20, 3]), common, tail, path);
    body.push(head, packed); at += head.length + packed.length;
  }
  const dir = Buffer.concat(index), end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1'); end.writeUInt16LE(names.length, 8); end.writeUInt16LE(names.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...body, dir, end]);
}

export async function pack({ out = join(root, 'dist'), synth = false, repo = 'OWNER/REPOSITORY' } = {}) {
  const files = await packageFiles(), manifest = JSON.parse(files['theme.json']), { id, name, author, description, version } = manifest;
  if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error('theme.json needs a major.minor.patch version');
  const builds = [{ id, name, description, files }, ...(synth ? [{ id: `${id}-synth`, name: `${name} (synthesised sounds)`, description: `${description} This build has no recorded sounds.`, files: withoutSounds(files) }] : [])];
  mkdirSync(out, { recursive: true });
  // Written aside and renamed, so nobody reads half a file.
  const save = (file, data) => { const path = join(out, file), part = `${path}.${process.pid}.tmp`; writeFileSync(part, data); renameSync(part, path); return path; };
  const themes = [], written = [];
  for (const b of builds) {
    const data = zip(b.files), file = `${b.id}.zip`;
    written.push({ path: save(file, data), size: data.length, unpacked: Object.values(b.files).reduce((n, f) => n + f.length, 0), count: Object.keys(b.files).length, native: b.files['native.js'].length });
    themes.push({ id: b.id, name: b.name, author, description: b.description, version, minPluginVersion: MIN_PLUGIN, minSdkVersion: 1, layout: 'native', url: `https://github.com/${repo}/releases/download/v${version}/${file}`, size: data.length, sha256: createHash('sha256').update(data).digest('hex'), assets: [],
      // The Community card shows this picture; ThemeHub only takes it from the repository itself.
      ...(files[manifest.preview] ? { preview: `https://raw.githubusercontent.com/${repo}/main/package/${manifest.preview}` } : {}) });
  }
  written.push({ path: save('themehub-catalog.json', JSON.stringify({ schema: 1, themes, assets: [] }, null, 2) + '\n') });
  return written;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const at = process.argv.indexOf('--repo'), kb = n => `${(n / 1024).toFixed(1)} KB`;
  for (const w of await pack({ synth: process.argv.includes('--no-sfx'), repo: at > 0 ? process.argv[at + 1] : undefined }))
    console.log(w.path + (w.size ? `  ${kb(w.size)} (${w.count} files, ${kb(w.unpacked)} unpacked, native.js ${kb(w.native)})` : ''));
}
