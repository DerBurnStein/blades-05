// Draws package/assets/brushed.png, the brushed metal of the side panels: node tools/brushed.mjs
// It used to be a live SVG filter. That looks the same, but the noise was worked out again
// whenever a piece of a panel was redrawn, which a handheld feels.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const W = 640, H = 320;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .62" numOctaves="2" seed="5" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.1 -.42"/></filter><rect width="${W}" height="${H}" filter="url(#n)" opacity=".55"/></svg>`;
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(`<style>body{margin:0}</style>${svg}`);
  const png = await page.screenshot({ omitBackground: true });
  writeFileSync(new URL('../package/assets/brushed.png', import.meta.url), png);
  console.log(`brushed.png: ${W}x${H}, ${Math.round(png.length / 1024)} KB`);
} finally { await browser.close(); }
