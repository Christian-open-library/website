// Draw a link-preview picture for each page (docs/img/og-<page>.png), shown when a page is linked on X, Facebook and
// in messages. The home page keeps og.png (tools/icons.js). Every quote, title and figure here is copied from the page
// it belongs to or from docs/catalog.json, so check them against the page when the page changes, then run:
//   NODE_PATH=~/Projects/node_modules node tools/cards.js [page ...]     (needs Playwright + Chromium)
//   python3 tools/build.py                                               (gives each page its picture's new address)
// No work counts on these cards: the nightly redraws only og.png, so a count here would go stale.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DOCS = path.resolve(__dirname, '..', 'docs');
const data = (f, type) => `data:${type};base64,` + fs.readFileSync(path.join(DOCS, f)).toString('base64');
const icon = data('img/icon.svg', 'image/svg+xml');
const font = data('fonts/geist-latin-wght-normal.woff2', 'font/woff2');
const catalog = JSON.parse(fs.readFileSync(path.join(DOCS, 'catalog.json'), 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// X lays the page title over the picture's bottom left corner, so nothing important sits there.
const CSS = `
@font-face { font-family: Geist; src: url(${font}) format("woff2"); font-weight: 100 900; }
html, body { margin: 0; }
body { width: 1200px; height: 630px; background: #fff; font-family: Geist, sans-serif; color: #1a1a1a; padding: 50px 64px 0; box-sizing: border-box; position: relative; overflow: hidden; }
header { display: flex; align-items: center; gap: 16px; font-size: 30px; font-weight: 650; letter-spacing: -.02em; }
header img { width: 50px; height: 50px; }
h1 { font-size: 60px; line-height: 1.05; letter-spacing: -.035em; font-weight: 700; margin: 26px 0 0; }
.lead { font-size: 27px; line-height: 1.35; color: #444; margin: 20px 0 0; letter-spacing: -.01em; }
.serif { font-family: 'Liberation Serif', 'DejaVu Serif', serif; }
.two { display: grid; grid-template-columns: 430px 1fr; gap: 44px; margin-top: 4px; }
.two h1 { margin-top: 34px; }
.panel { border: 1.5px solid #d4d4d4; border-radius: 18px; overflow: hidden; background: #fff; }
.hl { position: absolute; background: rgba(226, 188, 98, .55); mix-blend-mode: multiply; border-radius: 2px; }
`;
const page = (body, css = '') => `<!doctype html><style>${CSS}${css}</style><header><img src="${icon}">Christian Open Library</header>${body}`;

// Real rows from the catalog: fails loudly if a title is renamed or removed.
function work(author, title, year) {
  const w = catalog.works.find(r => r[0] === author && r[1] === title && (!year || r[2] === year));
  if (!w) throw new Error(`not in catalog.json: ${author}, ${title}`);
  return w;
}
const life = a => (catalog.authors[a] || [''])[0];

// Newest corrections: each date heading on the corrections page with the bold first line of the first fix under it.
function newest(n) {
  const src = fs.readFileSync(path.join(DOCS, '..', 'src', 'corrections.html'), 'utf8');
  const out = [];
  for (const m of src.matchAll(/<h2 class="log-date">([^<]+)<\/h2>[\s\S]*?<strong>([\s\S]*?)<\/strong>/g)) {
    out.push(`<p class="d">${m[1].trim()}</p><p class="e">${m[2].trim()}</p>`);
    if (out.length === n) break;
  }
  if (out.length < n) throw new Error('could not read the corrections page');
  return out.join('\n');
}

const CARDS = {
  // The home page's look with the check-ai page's own example: the snail line, checked, beside its printed page.
  'check-ai': page(`
<h1>How do you know your AI is right?</h1>
<div class="demo"><div class="a">
<p class="me">Did Spurgeon write this? “By perseverance the snail reached the ark”</p>
<p class="ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Found word for word</p>
<div class="src">Charles Spurgeon, <i>The Salt-Cellars</i>, vol.&nbsp;1 (1889), p.&nbsp;89</div></div>
<div class="scan"><div class="pg"><img src="${data('img/salt-cellars-p89-page.jpg', 'image/jpeg')}">
<i class="hl" style="left:57px;top:1445px;width:629px;height:41px"></i><i class="hl" style="left:112px;top:1488px;width:814px;height:29px"></i><i class="hl" style="left:85px;top:1518px;width:660px;height:33px"></i></div>
<div class="bar">archive.org · <i>The Salt-Cellars</i>, p. 89</div></div></div>`, `
.demo { display: grid; grid-template-columns: 50% 1fr; margin-top: 34px; border: 1.5px solid #d4d4d4; border-radius: 18px; overflow: hidden; height: 330px; }
.a { background: #f4f4f1; padding: 28px 32px; display: flex; flex-direction: column; justify-content: center; gap: 20px; }
.me { align-self: flex-start; margin: 0; background: #1a1a1a; color: #fff; border-radius: 16px 16px 16px 4px; padding: 12px 18px; font-size: 24px; line-height: 1.3; font-weight: 600; }
.ok { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 28px; font-weight: 650; }
.ok svg { width: 30px; height: 30px; fill: none; stroke: #2f7a3b; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.src { font-size: 18px; color: #555; line-height: 1.35; }
.scan { position: relative; overflow: hidden; background: #d9c9b3; border-left: 1.5px solid #d4d4d4; }
.scan .pg { position: absolute; width: 1100px; height: 1782px; left: -14px; top: -652px; transform: scale(.55); transform-origin: 0 0; }
.scan img { display: block; width: 1100px; height: 1782px; }
.bar { position: absolute; left: 0; right: 0; top: 0; background: rgba(26,26,26,.86); color: #fff; font-size: 17px; padding: 9px 16px; }`),

  // The organizations page's "Check it at the source" scene: the PCUS Book of Church Order page with its quote.
  organizations: page(`
<div class="two"><div><h1>Your official source in every AI app</h1>
<p class="lead">Claude, ChatGPT, Gemini and Grok answer from your constitution, policies and minutes.</p></div>
<div class="vis"><div class="scan"><img src="${data('img/org-scan-pcus-1925-p19.jpg', 'image/jpeg')}"><i class="hl" style="left:2%;top:67.2%;width:85%;height:15.4%;opacity:.7"></i></div>
<div class="q serif">“Those who fill this office ought to be blameless in life and sound in the faith…”<small>Presbyterian Church in the U.S., <i>Book of Church Order</i> (1925), p. 19</small></div></div></div>`, `
.two { grid-template-columns: 470px 1fr; }
.vis { position: relative; height: 560px; }
.scan { position: absolute; left: 30px; top: 0; width: 330px; height: 568px; overflow: hidden; border-radius: 6px 6px 0 0; box-shadow: 0 20px 50px -20px rgba(0,0,0,.45); }
.scan img { display: block; width: 100%; }
.q { position: absolute; right: 0; bottom: 70px; width: 300px; padding: 20px 22px; border-radius: 14px; background: #fbfbf9; border: 1.5px solid #e2e2dc; font-size: 24px; line-height: 1.38; box-shadow: 0 24px 50px -24px rgba(0,0,0,.55); }
.q small { display: block; margin-top: 10px; font: 16px/1.35 Geist, sans-serif; color: #555; }`),

  // The setup page's first step, as it looks there: five apps by name (no logos: their owners don't allow it).
  setup: page(`
<h1>Add the library to the AI app you already use.</h1>
<div class="apps">
<div><b>Claude</b><span>From its connector directory</span></div>
<div><b>ChatGPT</b><span>From its plugin directory</span></div>
<div><b>Gemini</b><span>As a custom app</span></div>
<div><b>Grok</b><span>As a custom connector</span></div>
<div class="wide"><b>Another app</b><span>Paste one sentence, or add the address</span></div>
</div>
<p class="addr">https://mcp.christianopenlibrary.org/mcp</p>`, `
h1 { max-width: 1000px; }
.apps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 34px; }
.apps div { border: 1.5px solid #d4d4d4; border-radius: 14px; padding: 18px 22px; display: flex; flex-direction: column; gap: 6px; position: relative; }
.apps div::after { content: "→"; position: absolute; right: 20px; top: 16px; font-size: 24px; color: #555; }
.apps b { font-size: 28px; font-weight: 650; letter-spacing: -.01em; }
.apps span { font-size: 19px; color: #555; }
.apps .wide { grid-column: 1 / -1; flex-direction: row; align-items: baseline; gap: 16px; padding: 16px 22px; }
.addr { position: absolute; right: 64px; bottom: 34px; margin: 0; font: 22px/1 ui-monospace, 'DejaVu Sans Mono', monospace; background: #f4f4f1; border-radius: 10px; padding: 14px 18px; color: #333; }`),

  browse: page(`
<div class="two"><div><h1>Browse the library</h1>
<p class="lead">Every work, by author and title. Filter by tradition, century or subject.</p></div>
<div class="list"><p class="find"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16 16l4.5 4.5"/></svg>Authors, titles or a topic</p>
${[['Augustine', ['Confessions of Saint Augustine']], ['Richard Baxter', ['A Call to the Unconverted', 'A Christian Directory']],
   ['Thomas Brooks', ["Precious Remedies Against Satan's Devices"]], ['John Bunyan', ['Grace Abounding|1666', "The Pilgrim's Progress"]]].map(([a, ts]) =>
  `<p class="au">${esc(a)}<span>${esc(life(a))}</span></p>` + ts.map(t => { const w = work(a, ...t.split('|')); return `<p class="t serif">${esc(w[1])}<span>${esc(w[2])}</span></p>`; }).join('')).join('')}
</div></div>`, `
.two { grid-template-columns: 400px 1fr; }
.list { padding-top: 26px; }
.find { margin: 0 0 16px; display: flex; align-items: center; gap: 12px; border: 1.5px solid #d4d4d4; border-radius: 12px; padding: 13px 18px; font-size: 21px; color: #777; box-shadow: 0 10px 30px -18px rgba(0,0,0,.3); }
.find svg { width: 22px; height: 22px; fill: none; stroke: #1a1a1a; stroke-width: 1.8; stroke-linecap: round; }
.au { margin: 12px 0 3px; font-size: 22px; font-weight: 650; }
.au span { font-weight: 400; color: #666; font-size: 18px; margin-left: 12px; }
.t { margin: 0; padding: 3px 0 3px 18px; font-size: 22px; display: flex; justify-content: space-between; gap: 20px; }
.t span { font: 17px Geist, sans-serif; color: #666; }`),

  // The first lines of a real book file from the books repo (StandardEbooks/G. K. Chesterton - Orthodoxy.md); only the long source address is cut.
  download: page(`
<div class="two"><div><h1>Download the books</h1>
<p class="lead">One book or the whole library, as plain text files. They open in any text editor and in Obsidian.</p></div>
<div class="ed"><p class="name">G. K. Chesterton - Orthodoxy.md</p><pre>---
type: book
title: "Orthodoxy"
author: g-k-chesterton
date: 1908
source: https://standardebooks.org/ebooks/g-k-…
collection: standard-ebooks
license: public-domain
tags: [public-domain-book]
review: true
---

<b># Orthodoxy</b>

<i>*by G. K. Chesterton*</i></pre></div></div>`, `
.two { grid-template-columns: 420px 1fr; }
.ed { margin-top: 26px; border: 1.5px solid #d4d4d4; border-radius: 14px; overflow: hidden; height: 600px; }
.name { margin: 0; padding: 12px 20px; background: #f4f4f1; border-bottom: 1.5px solid #e2e2dc; font-size: 19px; font-weight: 600; color: #333; }
pre { margin: 0; padding: 18px 22px; font: 19px/1.5 ui-monospace, 'DejaVu Sans Mono', monospace; color: #333; }
pre b { color: #1a1a1a; } pre i { font-style: normal; color: #555; }`),

  // The accuracy page's own test table.
  accuracy: page(`
<div class="two"><div><h1>Accuracy</h1>
<p class="lead">Every quotation comes with a link to its source. Check it before you use it.</p></div>
<table><caption>Did the library find the right book?</caption>
<tr><th>Kind of question</th><th>Asked</th><th>Found</th></tr>
<tr><td>A remembered quotation</td><td>19</td><td>19</td></tr>
<tr><td>A paraphrase from memory</td><td>16</td><td>14</td></tr>
<tr><td>A doctrine question</td><td>13</td><td>11</td></tr>
<tr><td>A question in old spelling</td><td>8</td><td>8</td></tr>
<tr><td>A search narrowed by author, year or collection</td><td>13</td><td>12</td></tr>
<tr><td>An exact phrase</td><td>6</td><td>6</td></tr>
<tr class="all"><td>All</td><td>75</td><td>70</td></tr></table></div>`, `
.two { grid-template-columns: 380px 1fr; }
table { margin-top: 30px; border-collapse: collapse; width: 100%; font-size: 21px; }
caption { text-align: left; font-size: 24px; font-weight: 650; padding-bottom: 12px; }
th { text-align: left; font-weight: 500; color: #666; font-size: 18px; padding: 8px 0; border-bottom: 1.5px solid #1a1a1a; }
td { padding: 9px 0; border-bottom: 1px solid #e2e2dc; }
th + th, td + td { text-align: right; width: 76px; }
.all td { font-weight: 650; border-bottom: 0; }`),

  // The privacy page's "Who sees what" table, cut to its first sentences.
  privacy: page(`
<h1>What happens to your question</h1>
<table><tr><th>Who</th><th>Sees</th><th>Keeps</th></tr>
<tr><td>Your AI app</td><td>The whole conversation.</td><td>Whatever its own privacy terms say.</td></tr>
<tr><td>Cloudflare</td><td>The requests your AI app sends to the connector, in transit.</td><td>Its own traffic records.</td></tr>
<tr><td>WorkOS (sign-in)</td><td>Your email address and when you signed in.</td><td>Your sign-in account.</td></tr>
<tr><td>The connector</td><td>The search your AI app sends.</td><td>No search text.</td></tr>
<tr><td>Voyage AI (search)</td><td>The search words and the library passages.</td><td>Nothing.</td></tr></table>`, `
table { margin-top: 24px; border-collapse: collapse; width: 100%; font-size: 22px; }
th { text-align: left; font-weight: 500; color: #666; font-size: 18px; padding: 8px 0; border-bottom: 1.5px solid #1a1a1a; }
td { padding: 10px 24px 10px 0; border-bottom: 1px solid #e2e2dc; vertical-align: top; line-height: 1.3; }
td:first-child { font-weight: 650; width: 250px; }
td:last-child { width: 340px; }`),

  // Whole lines from the terms page, not shortened: these are the rules.
  terms: page(`
<h1>Terms of use</h1>
<div class="cols"><div><h2>You may</h2><ul>
<li>Read, search and quote the library for your own study, teaching, preaching and writing. Give the source when you quote.</li>
<li>Link to any page of this website.</li></ul></div>
<div><h2>You may not, unless a book's own license allows it</h2><ul>
<li>Copy the library in bulk from the website, the search box or the connector, by script, bot or hand.</li>
<li>Use the library's texts, search results, lists or page matches to train an AI or to build a dataset.</li></ul></div></div>`, `
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; margin-top: 30px; }
h2 { font-size: 26px; margin: 0 0 6px; letter-spacing: -.02em; min-height: 64px; display: flex; align-items: flex-end; }
ul { margin: 0; padding: 0; list-style: none; }
li { font-size: 23px; line-height: 1.38; padding: 12px 0; border-top: 1px solid #e2e2dc; color: #333; }`),

  // The title page of the library's scan of The Salt-Cellars (archive.org saltcellars0000chsp), its year marked.
  copyright: page(`
<div class="two"><div><h1>Copyright</h1>
<p class="lead">We work to make sure every book here is public domain in the United States, openly licensed or shared with its owner's permission.</p>
<p class="lead">If you think one of them is yours, tell us. In most cases we take it down while we check.</p></div>
<div class="tp"><div class="pg"><img src="${data('img/salt-cellars-title-1889.jpg', 'image/jpeg')}"><i class="hl" style="left:388px;top:1290px;width:78px;height:42px"></i></div></div></div>`, `
.two { grid-template-columns: 640px 1fr; }
.tp { position: absolute; right: 64px; top: 30px; width: 356px; height: 575px; overflow: hidden; border-radius: 6px; box-shadow: 0 20px 50px -20px rgba(0,0,0,.45); background: #d9c9b3; }
.tp .pg { position: absolute; width: 900px; left: 0; top: 0; transform: scale(.395); transform-origin: 0 0; }
.tp img { display: block; width: 900px; }`),

  // The four newest entries, read from the page itself. The nightly redraws this card, so it follows the log.
  corrections: page(`
<h1>Corrections log</h1>
<p class="lead">Errors found and fixed in the books, the connector and the library's public pages, newest first.</p>
<div class="log">${newest(4)}</div>`, `
.log { margin-top: 30px; display: grid; grid-template-columns: 220px 1fr; row-gap: 0; }
.log p { margin: 0; padding: 15px 0; border-top: 1px solid #e2e2dc; font-size: 25px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.d { color: #666; font-size: 20px !important; padding-top: 18px !important; }
.e { font-weight: 600; }`),

  support: page(`
<h1>Supporting the library</h1>
<p class="lead">Free, with no ads. Gifts pay for:</p>
<ul>
<li><b>The collection.</b> Finding, checking and adding books and church records.</li>
<li><b>Search.</b> Every question and every new book is read by an AI search service.</li>
<li><b>The server.</b> The computer that runs the library around the clock.</li></ul>
<p class="give">Give through Buy Me a Coffee</p>`, `
.give { position: absolute; right: 64px; bottom: 44px; margin: 0; background: #1a1a1a; color: #fff; font-size: 24px; font-weight: 600; border-radius: 12px; padding: 16px 26px; }
ul { margin: 22px 0 0; padding: 0; list-style: none; max-width: 980px; }
li { font-size: 25px; line-height: 1.4; padding: 14px 0; border-top: 1px solid #e2e2dc; color: #444; }
li b { color: #1a1a1a; }`),
};

(async () => {
  const want = process.argv.slice(2);
  for (const n of want) if (!CARDS[n]) throw new Error(`no card for ${n}`);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const [name, html] of Object.entries(CARDS)) {
    if (want.length && !want.includes(name)) continue;
    await p.setContent(html);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(DOCS, 'img', `og-${name}.png`) });
    console.log(`wrote og-${name}.png`);
  }
  await b.close();
})();
