// The Steam / "..." button hook, against MenuStore shapes Steam might have.
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const r = await build({ entryPoints: ['src/input/steamMenus.ts'], bundle: true, write: false, format: 'esm', external: ['react'], absWorkingDir: new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
  plugins: [{ name: 'no-react', setup(b) { b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'x' })); b.onLoad({ filter: /.*/, namespace: 'x' }, () => ({ contents: 'export const useEffect=()=>{},useRef=v=>({current:v});' })); } }] });
const { bindMenuStore, homeOnScreen } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));

class MenuStore { // methods on the prototype, inner calls through `this`, like a compiled Steam class
  m_eOpenSideMenu = 0; log = [];
  OpenMainMenu() { this.log.push('main'); this.OpenSideMenu(1); }
  OpenQuickAccessMenu(tab) { this.log.push('qam:' + tab); this.OpenSideMenu(2); }
  OpenSideMenu(n) { this.log.push('open:' + n); this.m_eOpenSideMenu = n; }
  ToggleSideMenu(n) { this.log.push('toggle:' + n); this.m_eOpenSideMenu = this.m_eOpenSideMenu === n ? 0 : n; }
}
const setup = (take = () => true) => { const s = new MenuStore(), taken = []; const b = bindMenuStore(s, side => { taken.push(side); return take(side); }); return { s, taken, b }; };
let n = 0; const test = (name, f) => { f(); n++; console.log('  ok', name); };

test('every way of opening each menu is taken, and nothing reaches Steam', () => {
  const { s, taken } = setup();
  s.OpenMainMenu(); s.OpenSideMenu(1); s.ToggleSideMenu(1); s.OpenQuickAccessMenu(); s.OpenSideMenu(2); s.ToggleSideMenu(2);
  assert.deepEqual(taken, ['left', 'left', 'left', 'right', 'right', 'right']); assert.deepEqual(s.log, []);
});
test('a refused press runs Steam\'s own code exactly once, inner calls included', () => {
  const { s, taken } = setup(() => false);
  s.OpenMainMenu(); assert.deepEqual(s.log, ['main', 'open:1']); assert.deepEqual(taken, ['left']);
});
test('each side can be refused on its own', () => {
  const { s } = setup(side => side === 'left');
  s.ToggleSideMenu(1); s.ToggleSideMenu(2); assert.deepEqual(s.log, ['toggle:2']);
});
test('unknown menus and closing pass through', () => {
  const { s, taken } = setup();
  s.OpenSideMenu(0); s.OpenSideMenu(7); assert.deepEqual(s.log, ['open:0', 'open:7']); assert.deepEqual(taken, []);
});
test('native() reaches Steam\'s menus, with the Decky tab, and the button then closes them', () => {
  const { s, b, taken } = setup();
  b.native('left'); assert.equal(s.m_eOpenSideMenu, 1);
  s.ToggleSideMenu(1); assert.equal(s.m_eOpenSideMenu, 0); assert.deepEqual(taken, []);
  b.native('right', 999); assert.ok(s.log.includes('qam:999')); assert.deepEqual(taken, []);
  s.m_eOpenSideMenu = 0; s.ToggleSideMenu(1); assert.deepEqual(taken, ['left'], 'hook is live again');
});
test('an error in our panel falls back to Steam', () => {
  const { s } = setup(() => { throw new Error('boom'); });
  s.ToggleSideMenu(1); assert.deepEqual(s.log, ['toggle:1']);
});
test('dispose restores prototype methods and own properties', () => {
  const { s, b } = setup(); b.dispose();
  assert.ok(!Object.hasOwn(s, 'OpenMainMenu')); assert.equal(s.OpenMainMenu, MenuStore.prototype.OpenMainMenu);
  const own = { OpenMainMenu() {} }, f = own.OpenMainMenu; bindMenuStore(own, () => true).dispose(); assert.equal(own.OpenMainMenu, f);
});
test('a plugin that wrapped us keeps its wrapper; ours turns inert', () => {
  const { s, b, taken } = setup(), ours = s.ToggleSideMenu, seen = [];
  s.ToggleSideMenu = function (x) { seen.push(x); return ours.call(this, x); };
  b.dispose(); s.ToggleSideMenu(1);
  assert.deepEqual(seen, [1]); assert.deepEqual(taken, []); assert.deepEqual(s.log, ['toggle:1']);
});
test('read-only and missing methods are skipped, not fatal', () => {
  const s = Object.freeze({ OpenMainMenu() { return 'steam'; } });
  const b = bindMenuStore(s, () => true); assert.equal(s.OpenMainMenu(), 'steam'); b.dispose();
});
test('only the home routes count as on screen', () => {
  const at = path => { globalThis.SteamUIStore = { WindowStore: { GamepadUIMainWindowInstance: { m_history: { location: { pathname: path } } } } }; return homeOnScreen(); };
  assert.ok(at('/library/home')); assert.ok(at('/deck-home-themes')); assert.ok(!at('/apprunning')); assert.ok(!at('/library/app/400')); assert.ok(!at('/settings'));
});
console.log(`PASS menus: ${n} checks`);
