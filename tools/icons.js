// Render the PNG icons and the link-preview image from docs/img/icon.svg.
// Run from anywhere:  NODE_PATH=~/Projects/node_modules node tools/icons.js [--og]   (needs Playwright + Chromium)
// --og redraws only the link-preview card (the nightly does this, so the work count stays current).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DOCS = path.resolve(__dirname, '..', 'docs');
const svg = fs.readFileSync(path.join(DOCS, 'img/icon.svg'), 'utf8');
const icon = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(DOCS, 'fonts/libre-franklin-latin-wght-normal.woff2')).toString('base64');

// Link-preview card in the site's own look: the home page's headline, an example answer next to the scanned page it
// came from, and the facts row. The work count comes from docs/catalog.json, shown as "Over N" with N the hundred
// below it (7,632 -> Over 7,600; exactly 7,600 -> Over 7,500), so the nightly can redraw it and it is always true.
const works = JSON.parse(fs.readFileSync(path.join(DOCS, 'catalog.json'), 'utf8')).works.length;
const over = (Math.floor((works - 1) / 100) * 100).toLocaleString('en-US');
const scan = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(DOCS, 'img/mtp53-p490-page.jpg')).toString('base64');
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const card = `<!doctype html><style>
@font-face { font-family: "Libre Franklin"; src: url(${font}) format("woff2"); font-weight: 100 900; }
html, body { margin: 0; }
body { width: 1200px; height: 630px; background: #fff; font-family: "Libre Franklin", sans-serif; color: #1a1a1a; padding: 50px 64px 0; box-sizing: border-box; position: relative; }
header { display: flex; align-items: center; gap: 16px; font-size: 30px; font-weight: 650; letter-spacing: -.02em; }
header img { width: 50px; height: 50px; }
h1 { font-size: 60px; line-height: 1.05; letter-spacing: -.022em; word-spacing: .05em; font-weight: 700; margin: 24px 0 0; white-space: nowrap; }
.demo { display: grid; grid-template-columns: 50% 1fr; margin-top: 32px; border: 1.5px solid #d4d4d4; border-radius: 18px; overflow: hidden; height: 296px; }
.a { background: #f4f4f1; padding: 26px 30px; display: flex; flex-direction: column; justify-content: center; gap: 16px; }
.me { align-self: flex-start; margin: 0; background: #1a1a1a; color: #fff; border-radius: 16px 16px 16px 4px; padding: 10px 18px; font-size: 23px; white-space: nowrap; font-weight: 600; }
blockquote { margin: 0; padding-left: 18px; border-left: 5px solid #e2bc62; font: 28px/1.36 'Liberation Serif', 'DejaVu Serif', serif; }
.src { font-size: 18px; color: #555; line-height: 1.35; }
.scan { position: relative; overflow: hidden; background: #d9c9b3; border-left: 1.5px solid #d4d4d4; }
.scan .pg { position: absolute; width: 1100px; height: 1774px; left: -2px; top: -598px; transform: scale(.49); transform-origin: 0 0; }
.scan img { display: block; width: 1100px; height: 1774px; }
.hl { position: absolute; background: rgba(226, 188, 98, .55); mix-blend-mode: multiply; border-radius: 2px; }
.bar { position: absolute; left: 0; right: 0; top: 0; background: rgba(26,26,26,.86); color: #fff; font-size: 17px; padding: 9px 16px; }
ul { list-style: none; display: flex; justify-content: space-between; margin: 0; padding: 0; position: absolute; left: 64px; right: 64px; bottom: 36px; font-size: 22px; font-weight: 500; color: #333; white-space: nowrap; }
li { display: flex; align-items: center; gap: 9px; }
li svg { width: 24px; height: 24px; }
</style>
<header><img src="${icon}">Christian Open Library</header>
<h1>Every quotation comes with its source.</h1>
<div class="demo"><div class="a">
<p class="me">What did Spurgeon say about Psalm 23?</p>
<blockquote>“Walk up and down it, Christian; lie down upon it, it will do for thy pillow…”</blockquote>
<div class="src">Charles Spurgeon, <i>Metropolitan Tabernacle Pulpit</i>, vol. 53 (1908), p. 490</div></div>
<div class="scan"><div class="pg"><img src="${scan}"><i class="hl" style="left:333px;top:1516px;width:734px;height:32px"></i><i class="hl" style="left:145px;top:1549px;width:352px;height:30px"></i></div>
<div class="bar">archive.org · <i>Metropolitan Tabernacle Pulpit</i>, p. 490</div></div></div>
<ul>
<li>${ic('<path d="M3 5.5h6a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H3zM21 5.5h-6a3 3 0 0 0-3 3V20a2.5 2.5 0 0 1 2.5-2.5H21z"/>')}Over ${over} works</li>
<li>${ic('<path d="M12 2v5M10 4h4M5 21V12l7-5 7 5v9M10 21v-4a2 2 0 0 1 4 0v4"/>')}80+ denominations</li>
<li>${ic('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>')}Human-made texts</li>
<li>${ic('<circle cx="11" cy="11" r="7"/><path d="M16 16l4.5 4.5"/>')}Free to search</li>
</ul>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  const ogOnly = process.argv.includes('--og');
  if (!ogOnly) for (const [name, size] of [['favicon.png', 48], ['apple-touch-icon.png', 180], ['icon-512.png', 512]]) {
    await p.setViewportSize({ width: size, height: size });
    // apple-touch-icon: square, iOS rounds the corners itself
    const bg = name === 'apple-touch-icon.png' ? 'background:#1a1a1a' : 'background:transparent';
    await p.setContent(`<body style="margin:0;${bg}"><img src="${icon}" width="${size}" height="${size}" style="display:block"></body>`);
    await p.screenshot({ path: path.join(DOCS, 'img', name), omitBackground: name !== 'apple-touch-icon.png' });
  }
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(card);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(DOCS, 'img/og.png') });
  await b.close();
  console.log(ogOnly ? `wrote og.png (over ${over} works)` : `wrote favicon.png, apple-touch-icon.png, icon-512.png, og.png (over ${over} works)`);
})();
