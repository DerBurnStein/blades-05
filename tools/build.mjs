// Bundles src/theme.tsx into package files ThemeHub can install (dist/package/).
// Output contract: a factory body that returns { Home, pages, dispose } and gets `host`
// from ThemeHub (docs/NATIVE-THEMES.md). React always comes from the host.
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const hostModules = {
  name: 'themehub-host-modules',
  setup(b) {
    b.onResolve({ filter: /^(react|themehub\/native)$/ }, a => ({ path: a.path, namespace: 'host' }));
    b.onLoad({ filter: /.*/, namespace: 'host' }, a => ({ contents: a.path === 'react' ? 'module.exports = host.React;' : 'module.exports = host;' }));
    // `import source from './x?bundled'`: a worker, built on its own and carried along as text.
    // Its path stays relative: esbuild writes it into the package, and a full one would name this PC's user.
    b.onResolve({ filter: /\?bundled$/ }, a => ({ path: relative(root, resolve(a.resolveDir, a.path.replace('?bundled', '.ts'))).replaceAll('\\', '/'), namespace: 'bundled' }));
    b.onLoad({ filter: /.*/, namespace: 'bundled' }, async a => ({ loader: 'text', contents: (await build({ absWorkingDir: root, entryPoints: [a.path], bundle: true, write: false, format: 'iife', target: 'es2020', legalComments: 'none' })).outputFiles[0].text }));
    b.onResolve({ filter: /^react-dom/ }, () => ({ errors: [{ text: 'A native theme must not create its own React root.' }] }));
  },
};

export async function bundle({ minify = false } = {}) {
  const r = await build({
    absWorkingDir: root, entryPoints: ['src/theme.tsx'], bundle: true, write: false, minify, legalComments: 'none',
    format: 'iife', globalName: 'BladesTheme', jsx: 'transform', target: 'es2020', plugins: [hostModules],
  });
  return r.outputFiles[0].text + '\nreturn BladesTheme.default;\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = resolve(root, 'dist/package');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(resolve(root, 'package'), out, { recursive: true });
  const js = await bundle();
  writeFileSync(resolve(out, 'native.js'), js);
  console.log(`dist/package/native.js ${(js.length / 1024).toFixed(0)} KB`);
}
