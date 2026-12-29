// Every list on every screen: labels start on one line, values and switches end on one line, the
// highlighted row does not move, and the raised edge starts on the strip's lower line and is one piece all the way around the corner.
import assert from 'node:assert/strict';
import { withPage } from './harness.mjs';

const SETTINGS = ['steam', 'down', 'down', 'a'], CONSOLE = ['steam', 'down', 'down', 'down', 'down', 'down', 'a'];
const SCREENS = {
  live: ['down'], games: ['right', 'down', 'down', 'down'], media: ['right', 'right', 'down', 'down'], system: ['right', 'right', 'right', 'down'], store: ['left', 'down', 'down', 'down', 'down', 'down'],
  library: ['right', 'down', 'a', 'down', 'down'], achievements: ['right', 'down', 'down', 'a', 'down'], messages: ['steam', 'a', 'a', 'down'], friends: ['down', 'down', 'a', 'down'],
  spotlight: ['left', 'a', 'down'], game: ['right', 'down', 'a', 'x', 'down'], trophies: ['right', 'down', 'a', 'x', 'down', 'a', 'down'], settings: [...SETTINGS, 'down'], sounds: [...SETTINGS, 'a', 'down', 'down'], look: [...SETTINGS, 'down', 'down', 'down', 'a', 'down'],
  music: ['right', 'right', 'down', 'a', 'down'], pictures: ['right', 'right', 'down', 'down', 'a', 'down'], 'game options': ['right', 'down', 'down', 'down', 'down', 'down', 'y', 'down'],
  'guide console': [...CONSOLE, 'down'], 'guide recent': [...CONSOLE, 'down', 'a', 'down'], 'guide friends': ['steam', 'down', 'a', 'down'], quick: ['qam', 'down', 'down'], 'sign out': ['x', 'down'],
};
const measure = () => {
  const px = n => Math.round(n * 100) / 100, visible = l => { const r = l.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth && getComputedStyle(l).visibility === 'visible' && !l.closest('[aria-hidden=true]'); };
  return [...document.querySelectorAll('.b5-list')].filter(visible).map(list => {
    const box = list.querySelector('.b5-list-scroll').getBoundingClientRect();
    const rows = [...list.querySelectorAll('.b5-row')].filter(r => { const b = r.getBoundingClientRect(); return b.top >= box.top - 1 && b.bottom <= box.bottom + 3; });
    const label = r => r.querySelector('.b5-row-label').getBoundingClientRect().left, end = r => { const e = r.querySelector('.b5-switch') ?? r.querySelector('.b5-row-value'); return e && px(e.getBoundingClientRect().right); };
    const art = r => { const a = r.querySelector('.b5-row-icon svg, .b5-thumb, .b5-trophy'); if (!a) return null; const b = a.getBoundingClientRect(); return px(b.left + b.width / 2); };
    const picked = rows.find(r => r.getAttribute('aria-selected') === 'true'), strip = list.querySelector('.b5-strip').getBoundingClientRect(), at = picked?.getBoundingClientRect();
    const down = list.querySelector('.b5-ledge i[data-end=down]')?.getBoundingClientRect(), rule = list.querySelector('.b5-rows').getBoundingClientRect();
    return { focused: list.dataset.focused, rows: rows.length, labels: [...new Set(rows.map(r => px(label(r))))], ends: [...new Set(rows.map(end).filter(Boolean))], art: [...new Set(rows.map(art).filter(Boolean))],
      strip: at && px(strip.top + 2 - at.top), foot: at && down && px(down.top - (at.bottom - 2) + 2), joint: down && !(down.left <= rule.left && down.right > rule.right + 6) };
  });
};

// ALIGN_BREAK=1 moves the highlighted row's text on purpose, to show that this test notices.
const breakIt = () => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.b5-row[aria-selected=true] .b5-row-label{margin-left:3px!important}.b5-strip{top:2px!important}'; document.documentElement.append(s); });

const names = Object.keys(SCREENS).filter(n => !process.argv[2] || n.includes(process.argv[2])), problems = [];
async function check(name, height) {
  await withPage({ viewport: { width: 1280, height }, query: { nogl: 1 }, init: process.env.ALIGN_BREAK ? breakIt : undefined }, async ({ page, press }) => {
    await page.waitForTimeout(400);
    for (const k of SCREENS[name]) { await press(k); await page.waitForTimeout(k === 'a' || k === 'x' || k === 'left' || k === 'right' ? 420 : 70); }
    // Wait in drawn frames, not milliseconds: on a busy computer 300 ms can pass without a single frame.
    const still = await page.evaluate(() => new Promise(done => {
      const t0 = performance.now(); let same = 0, last = '';
      const look = () => {
        const moving = [...document.querySelectorAll('.b5-strip,.b5-ledge-at,.b5-blade,.b5-panel')].some(e => e.getAnimations().some(a => a.playState === 'running'));
        const now = [...document.querySelectorAll('.b5-list')].map(l => { const s = l.querySelector('.b5-strip').getBoundingClientRect(); return `${s.left},${s.top},${l.querySelector('.b5-list-scroll').scrollTop}`; }).join();
        same = now && now === last && !moving ? same + 1 : 0; last = now;
        if (same >= 12) done(true); else if (performance.now() - t0 > 30000) done(false); else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    }));
    const lists = await page.evaluate(measure);
    const say = t => problems.push(`${name} @${height}: ${t}`);
    if (!still) say('still moving after 30 seconds');
    if (!lists.length) say('no list found');
    for (const l of lists) {
      if (l.labels.length > 1) say(`labels start at ${l.labels.join(' / ')}`);
      if (l.ends.length > 1) say(`values end at ${l.ends.join(' / ')}`);
      if (l.art.length > 1 && Math.max(...l.art) - Math.min(...l.art) > 1) say(`icons centre on ${l.art.join(' / ')}`);
      if (l.focused === 'false') continue;
      if (l.strip === undefined) say('highlighted row is not fully visible'); else if (Math.abs(l.strip) > 0.6) say(`strip is ${l.strip}px off its row`);
      if (l.foot !== undefined && l.foot !== null && Math.abs(l.foot) > 0.6) say(`raised edge starts ${l.foot}px off the strip's lower line`);
      if (l.joint) say('the raised edge is not one piece from the left of the list to past the ends of the rules');
    }
  });
}
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number), jobs = names.flatMap(n => [[n, 720], [n, 800]]).filter((_, i) => i % parts === part - 1), count = jobs.length, next = async () => { for (let j; (j = jobs.shift());) await check(...j).catch(e => problems.push(`${j.join(' @')}: ${String(e).slice(0, 400)}`)); };
await Promise.all(Array.from({ length: 3 }, next));
console.log(problems.length ? problems.join('\n') : `PASS align: ${count} screens, all aligned`);
assert.equal(problems.length, 0, `${problems.length} alignment problems`);
