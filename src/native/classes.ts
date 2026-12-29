// Steam's class names are hashes that change with every restructuring of its files. They can be worked out
// from the readable names: base64(xxh64("<scss path>\0<key>")), so nothing here has to be updated by hand.
const g = globalThis as any;

const STEAM = 'src/js/steampal/', SHARED = '../shared/js/ui/';
const FILES = {
  mainMenu: STEAM + 'home/mainmenu/mainmenu.module.scss',
  appRunning: STEAM + 'home/mainmenu/apprunningcontrols.module.scss',
  quickAccess: STEAM + 'home/quickaccess/quickaccessmenu.module.scss',
  controls: SHARED + 'gamepadui/quickaccesscontrols.module.scss',
  glass: STEAM + 'components/backgroundglass.module.scss',
  footer: STEAM + 'home/footer.module.scss',
  hint: STEAM + 'home/actionbuttonlegenditem.module.scss',
  dialog: SHARED + 'dialogs/gamepaddialog.module.scss',
  slider: SHARED + 'dialogs/gamepadslider.module.scss',
  paged: SHARED + 'dialogs/gamepadpagedsettings.module.scss',
  menu: SHARED + 'contextmenu/gamepadcontextmenu.module.scss',
};
export type ClassFile = keyof typeof FILES;

const MASK = (1n << 64n) - 1n, P1 = 0x9E3779B185EBCA87n, P2 = 0xC2B2AE3D27D4EB4Fn, P3 = 0x165667B19E3779F9n, P4 = 0x85EBCA77C2B2AE63n, P5 = 0x27D4EB2F165667C5n;
const turn = (x: bigint, r: bigint) => ((x << r) | (x >> (64n - r))) & MASK, mul = (a: bigint, b: bigint) => (a * b) & MASK;
const round = (acc: bigint, v: bigint) => mul(turn((acc + mul(v, P2)) & MASK, 31n), P1);
export function xxh64(bytes: Uint8Array): bigint {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), size = bytes.length;
  let i = 0, h = P5;
  if (size >= 32) {
    const v = [(P1 + P2) & MASK, P2, 0n, (MASK + 1n - P1) & MASK];
    for (; i + 32 <= size; i += 32) for (let k = 0; k < 4; k++) v[k] = round(v[k], view.getBigUint64(i + k * 8, true));
    h = (turn(v[0], 1n) + turn(v[1], 7n) + turn(v[2], 12n) + turn(v[3], 18n)) & MASK;
    for (const x of v) h = (mul(h ^ round(0n, x), P1) + P4) & MASK;
  }
  h = (h + BigInt(size)) & MASK;
  for (; i + 8 <= size; i += 8) h = (mul(turn(h ^ round(0n, view.getBigUint64(i, true)), 27n), P1) + P4) & MASK;
  if (i + 4 <= size) { h = (mul(turn(h ^ mul(BigInt(view.getUint32(i, true)), P1), 23n), P2) + P3) & MASK; i += 4; }
  for (; i < size; i++) h = mul(turn(h ^ mul(BigInt(bytes[i]), P5), 11n), P1);
  h = mul(h ^ (h >> 33n), P2); h = mul(h ^ (h >> 29n), P3);
  return h ^ (h >> 32n);
}
export function className(file: ClassFile, key: string): string {
  const h = xxh64(new TextEncoder().encode(`${FILES[file]}\0${key}`));
  let raw = '';
  for (let i = 7n; i >= 0n; i--) raw += String.fromCharCode(Number((h >> (i * 8n)) & 255n));
  const s = btoa(raw).replace(/[+/]/g, '-').slice(0, 11);
  return `${/^(-?\d|--)/.test(s) ? '_' : ''}${s}-`;
}

/** Every class named in the document's stylesheets, or null when none can be read. Works in small bites: Steam has some 20,000 rules. */
export async function classesIn(doc: Document): Promise<Set<string> | null> {
  const found = new Set<string>(), queue: any[] = [];
  const add = (from: () => CSSRuleList) => { try { queue.push(...Array.from(from())); } catch { /* from another origin */ } };
  for (const sheet of Array.from(doc.styleSheets)) add(() => sheet.cssRules);
  let since = performance.now();
  for (let r; (r = queue.pop());) {
    if (r.selectorText) for (const m of r.selectorText.matchAll(/\.((?:\\.|[\w-])+)/g)) found.add(m[1].replace(/\\3(\d) ?/g, '$1').replace(/\\/g, ''));
    if (r.cssRules) add(() => r.cssRules);
    if (performance.now() - since > 5) { await new Promise(next => setTimeout(next, 12)); since = performance.now(); }
  }
  return found.size > 200 ? found : null;
}

/** Decky's own table, for a Steam client that names its classes in another way. */
const DECKY: Partial<Record<ClassFile, string>> = { appRunning: 'mainMenuAppRunningClasses', quickAccess: 'quickAccessMenuClasses', controls: 'quickAccessControlsClasses', dialog: 'gamepadDialogClasses', slider: 'gamepadSliderClasses' };

/**
 * Turns `{file.Key}` into real selectors. A name Steam does not know gives null, so that a part is
 * either restyled completely or left as Steam draws it: half a skin could be unreadable.
 */
export function expand(css: string, known: Set<string> | null): string | null {
  let complete = true;
  const out = css.replace(/\{(\w+)\.([\w-]+)\}/g, (_, file: ClassFile, key: string) => {
    let name = className(file, key);
    if (known && !known.has(name)) {
      const other = DECKY[file] && g.DFL?.[DECKY[file]!]?.[key];
      if (typeof other === 'string' && known.has(other)) name = other; else complete = false;
    }
    return `.${CSS.escape(name)}`;
  });
  return complete ? out : null;
}
