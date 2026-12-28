// Pictures for the README and the ThemeHub card, taken from the preview (its games are made up).
//   node tools/screenshots.mjs [name ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, withPage } from '../tests/harness.mjs';

const SHOTS = { live: ['down'], marketplace: ['left', 'down'], games: ['right', 'down', 'down', 'down', 'down'], media: ['right', 'right', 'down'], system: ['right', 'right', 'right', 'down'],
  library: ['right', 'down', 'a', 'down', 'down'], friends: ['down', 'down', 'a', 'down'], guide: ['steam', 'down'], 'quick-settings': ['qam', 'down', 'down'], sounds: ['x', 'a', 'down', 'down'] };
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS), queue = [...names], out = resolve(root, 'docs/screenshots');
mkdirSync(out, { recursive: true });
await Promise.all(Array.from({ length: 3 }, async () => { for (let n; (n = queue.shift());) await withPage({ viewport: { width: 1280, height: 720 }, query: { avatar: 1 } }, async ({ page, press }) => {
  // Everything that ends has ended, and a dozen frames were drawn after that.
  const still = () => page.evaluate(async () => { const frame = () => new Promise(requestAnimationFrame);
    for (let calm = 0; calm < 12;) { await frame(); calm = document.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity) ? 0 : calm + 1; } });
  await page.waitForTimeout(5000); // past the "signed in" message
  for (const k of SHOTS[n]) { await press(k); await still(); }
  await page.waitForTimeout(500); await still(); const png = await page.screenshot(); writeFileSync(resolve(out, `${n}.png`), png);
  if (n === 'live') writeFileSync(resolve(root, 'package/assets/preview.png'), png);
}); }));
console.log(names.map(n => `docs/screenshots/${n}.png`).join('\n'));
