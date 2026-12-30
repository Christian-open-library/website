// Search the library: one box on every page. On a computer it floats at the bottom right and grows into a panel;
// on a phone it is a round button that opens into a full-screen sheet. On the home page it starts as the big box
// under the heading and drops into the corner when that scrolls away. Everything else on the site works without it.
(function () {
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 40rem)');
  var SPRING = 'cubic-bezier(.2, 1.1, .3, 1)';
  var EASE = 'cubic-bezier(.22, .9, .25, 1)';
  var MAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg>';
  var OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  var LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>';
  var SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.5V3.5M7.5 8L12 3.5 16.5 8M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2"/></svg>';
  var XLOGO = '<svg viewBox="0 0 24 24" aria-hidden="true" class="lk-fill"><path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77zm-1.08 16.18h1.7L7.4 4.73H5.58z"/></svg>';
  var FB = '<svg viewBox="0 0 24 24" aria-hidden="true" class="lk-fill"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.87.25-1.46 1.5-1.46h1.6V4.46a21 21 0 0 0-2.3-.16c-2.3 0-3.8 1.4-3.8 3.96v2.24H8v3h2.5V21z"/></svg>';
  var MAIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4zM4.5 6.5L12 12.5l7.5-6"/></svg>';
  var DONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
  var PAGE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14 3v5h5M9 12.5h7M9 16h7"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ZOOM_IN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20M8 10.5h5M10.5 8v5"/></svg>';
  var ZOOM_OUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20M8 10.5h5"/></svg>';
  var QUOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 15.5c0-4.2 1.9-7.2 5-8.8M13 15.5c0-4.2 1.9-7.2 5-8.8"/><circle class="lk-dot" cx="7.3" cy="15.3" r="2.8"/><circle class="lk-dot" cx="15.8" cy="15.3" r="2.8"/></svg>';
  var HINT = 'Search the library: a topic or a line you remember';

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  // The CSS cubic-bezier() curve as a function of time, for motion driven frame by frame.
  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return function (t) {
      var u = t;
      for (var i = 0; i < 8; i++) {
        var d = ((ax * u + bx) * u + cx) * u - t, dd = (3 * ax * u + 2 * bx) * u + cx;
        if (Math.abs(d) < 1e-5 || Math.abs(dd) < 1e-6) break;
        u -= d / dd;
      }
      u = Math.max(0, Math.min(1, u));
      return ((ay * u + by) * u + cy) * u;
    };
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function buzz() {
    if (calm || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    try {
      if (navigator.vibrate) { navigator.vibrate(10); return; }
      var lb = el('label'), sw = el('input');
      sw.type = 'checkbox'; sw.setAttribute('switch', '');
      lb.setAttribute('aria-hidden', 'true');
      lb.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      lb.appendChild(sw); document.body.appendChild(lb); lb.click();
      setTimeout(function () { lb.remove(); }, 50);
    } catch (e) { /* no tap */ }
  }

  // The pieces: a launcher, a shade over the page, and the panel the launcher grows into.
  var launch = el('button', 'lk-launch', MAG + '<span class="lk-launch-text">Search the library</span><kbd>/</kbd>');
  launch.type = 'button';
  launch.setAttribute('aria-label', 'Search the library');
  launch.setAttribute('aria-keyshortcuts', '/');
  var shade = el('div', 'lk-shade');
  var panel = el('div', 'lk-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Search the library');
  panel.innerHTML =
    '<div class="lk-inner">' +
      '<form class="lk-form" role="search">' + MAG +
        '<label for="lk-q" class="sr">Search the library</label>' +
        '<input id="lk-q" type="search" dir="auto" autocomplete="off" spellcheck="false" enterkeyhint="search" maxlength="500" placeholder="' + HINT + '">' +
        '<button type="submit" class="lk-go" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
        '<button type="button" class="lk-close" aria-label="Close"><kbd>esc</kbd>' + CLOSE + '</button>' +
      '</form>' +
      '<div class="lk-body" aria-live="polite"></div>' +
    '</div>';
  var inner = panel.querySelector('.lk-inner');
  var form = panel.querySelector('.lk-form');
  var input = panel.querySelector('input');
  var body = panel.querySelector('.lk-body');
  var closeBtn = panel.querySelector('.lk-close');
  var ghost = el('div', 'lk-ghost', MAG + '<span class="lk-gt"><span class="lk-gt-a"></span><span class="lk-gt-b"></span></span>' +
    '<kbd class="lk-gk">/</kbd><span class="lk-gg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>');
  ghost.setAttribute('aria-hidden', 'true');
  document.body.appendChild(launch);
  document.body.appendChild(ghost);
  document.body.appendChild(shade);
  document.body.appendChild(panel);

  var hero = document.querySelector('form.lk-hero');
  var heroInput = hero && hero.querySelector('input');
  // Phones get a shorter hint, so it isn't cut off.
  function hints() { var t = phone.matches ? 'Search the library' : HINT; input.placeholder = t; if (heroInput) heroInput.placeholder = 'Search inside the books'; }
  hints();
  if (phone.addEventListener) phone.addEventListener('change', hints);
  var isOpen = false, busy = false, from = null, lastQ = '', hidden = null;

  function radius(node) { return getComputedStyle(node).borderRadius; }
  function box(r) { return { top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px' }; }
  function frame(r, rad) { var b = box(r); b.borderRadius = rad; return b; }

  // Where the panel comes from and goes back to: the home page's big box while it is on screen, else the launcher.
  function source() { return hero && (!launch.classList.contains('lk-here') || launch.classList.contains('lk-band')) ? hero : launch; }

  function open(q, el, quiet) {
    if (isOpen) return;
    isOpen = true;
    if (!quiet && panel.classList.contains('lk-solo')) { ask++; viewing = null; panel.classList.remove('lk-solo', 'lk-viewing'); }
    from = el || source();
    var r0 = from.getBoundingClientRect(), rad0 = radius(from);
    document.documentElement.classList.add('lk-lock');
    document.body.classList.add('lk-open');
    if (q != null) input.value = q;
    has(form, input);
    if (!quiet) input.focus({ preventScroll: true });
    try { history.pushState({ lk: 1 }, ''); } catch (e) { /* the page keeps working without it */ }
    if (calm) return;
    var r1 = panel.getBoundingClientRect();
    panel.animate([frame(r0, rad0), frame(r1, radius(panel))], { duration: phone.matches ? 460 : 420, easing: SPRING });
    inner.animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], { duration: 420, easing: 'linear' });
    shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: EASE });
    // What it grew from stays hidden until the panel has gone back into it.
    if (hidden) hidden.cancel();
    hidden = from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  }

  function close(viaBack) {
    if (!isOpen) return;
    isOpen = false;
    if (!viaBack && history.state && history.state.lk) { try { history.go(history.state.lk === 2 ? -2 : -1); } catch (e) { /* fine */ } }
    var to = from && from !== hero && from !== launch && from.isConnected ? from : source();
    var done = function () {
      if (hidden) { hidden.cancel(); hidden = null; }
      document.body.classList.remove('lk-open');
      document.documentElement.classList.remove('lk-lock');
      if (to === hero && heroInput) heroInput.value = input.value;
      // Keyboard focus goes back to where the panel came from, not to the top of the page.
      if (!panel.contains(document.activeElement) && document.activeElement !== document.body) return;
      var back = to === hero ? heroInput : to;
      if (back && back.focus) back.focus({ preventScroll: true });
    };
    if (calm) { done(); return; }
    var r1 = panel.getBoundingClientRect(), r0 = to.getBoundingClientRect();
    // The words and the shade stay faded until the panel is back in place (letting them go earlier made them flash
    // back for a moment); then everything is let go at once.
    var fades = [
      inner.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }),
      shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: EASE, fill: 'forwards' })
    ];
    var a = panel.animate([frame(r1, radius(panel)), frame(r0, radius(to))], { duration: 340, easing: EASE, fill: 'forwards' });
    a.onfinish = function () {
      if (!isOpen) done();   // opened again meanwhile: leave it open
      a.cancel();
      fades.forEach(function (f) { f.cancel(); });
    };
  }

  // The panel grows to fit what lands in it, instead of jumping.
  function grow(change) {
    var h0 = panel.getBoundingClientRect().height;
    change();
    if (calm || phone.matches) return;
    var h1 = panel.getBoundingClientRect().height;
    if (Math.abs(h1 - h0) > 2) panel.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 380, easing: SPRING });
  }

  function setBusy(on) { busy = on; form.classList.toggle('lk-busy', on); }

  // The library's server answers (POST /search). Plain text, so the browser sends it without asking first; the
  // server answers this website only.
  // more: what narrows it, from the browse page (period, tradition, subject, type, author, works).
  function search(q, more) {
    // Give up after 30 seconds if the server stalls.
    var stop = window.AbortController ? new AbortController() : null;
    var timer = stop ? setTimeout(function () { stop.abort(); }, 30000) : 0;
    return fetch('https://mcp.christianopenlibrary.org/search', {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(Object.assign({ q: q }, more)),
      signal: stop ? stop.signal : undefined
    }).then(function (r) {
      clearTimeout(timer);
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.ok) return d;
        var e = new Error(String(r.status));
        e.say = typeof d.error === 'string' ? d.error : '';
        e.limit = typeof d.limit === 'string' ? d.limit : '';
        throw e;
      });
    });
  }

  // The connection to the server is opened as soon as someone goes to a search box, so the first search doesn't wait for it.
  var warmed = false;
  function warm() {
    if (warmed) return;
    warmed = true;
    var l = el('link'); l.rel = 'preconnect'; l.href = 'https://mcp.christianopenlibrary.org'; l.crossOrigin = 'anonymous';
    document.head.appendChild(l);
    if (!document.body.classList.contains('page-browse')) loadWriters();
  }
  // Three empty passages in the shape of what is coming, faded in only if the answer takes a moment.
  function waiting() {
    var w = el('div', 'lk-ph', '<div><i></i><i></i><i></i><b></b></div><div><i></i><i></i><b></b></div><div><i></i><i></i><i></i><b></b></div>');
    w.setAttribute('aria-hidden', 'true');
    return w;
  }
  // Writers by name, those with the most books first (writers.json, made with the catalog): when the words are a
  // writer's name, the way to their books shows at once, over the passages.
  var writers = null, writersAsked = null;
  function plain(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function loadWriters() {
    if (!writersAsked) writersAsked = fetch('writers.json').then(function (r) { return r.json(); }).then(function (d) {
      writers = d.map(function (w) { return { name: w[0], dates: w[1], key: plain(w[0].replace(/\(.*?\)/g, '')).split(' ') }; });
    }).catch(function () { writersAsked = null; });
    return writersAsked;
  }
  function writersNamed(q) {
    var ws = plain(q).split(' ').filter(Boolean);
    if (!writers || !ws.length || ws.length > 5) return [];
    return writers.filter(function (w) {
      return ws.indexOf(w.key[w.key.length - 1]) >= 0 && ws.every(function (x) { return w.key.some(function (k) { return k.indexOf(x) === 0; }); });
    }).slice(0, 2);
  }
  function writerRows(q) {
    var found = document.body.classList.contains('page-browse') ? [] : writersNamed(q), box = el('div', 'lk-writers');
    found.forEach(function (w) {
      box.appendChild(el('a', 'lk-writer', '<span class="lk-who">' + esc(w.dates ? w.name.replace(/\s*\([^)]*\d{3}[^)]*\)/, '') : w.name) + '</span>' + (w.dates ? ' <span class="lk-dates">' + esc(w.dates) + '</span>' : '') +
        '<span class="lk-wgo">See the books' + ARROW + '</span>')).href = 'browse.html?author=' + encodeURIComponent(w.name);
    });
    return found.length ? box : null;
  }

  // Browse's "Start with a topic": passages chosen for each, kept in topics.json. The same word typed here, or in a
  // shared link, shows them too, so nothing is asked of the server.
  var TOPICS = ['Assurance', 'Facing death', 'Fear', 'Forgiveness', 'Grief', 'Prayer', 'Suffering', 'Temptation'], topics = null;
  function topicOf(q) { var p = plain(q); return TOPICS.filter(function (t) { return plain(t) === p; })[0]; }
  function chosen(topic, q) {
    if (!topics) {
      topics = fetch('topics.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      topics.catch(function () { topics = null; });
    }
    return topics.then(function (t) { return { hits: t[topic].slice() }; }).catch(function () { return search(q); });
  }

  var turn = 0, answers = {};   // answers already shown on this page: the same words show them again at once
  function run(q) {
    q = (q || '').trim();
    if (!q || (busy && q === lastQ)) return;
    lastQ = q;
    var mine = ++turn;   // new words while the last are still being looked for: only the newest answer is shown
    if (answers[q]) { setBusy(false); render(answers[q]); return; }
    setBusy(true);
    if (viewing || panel.classList.contains('lk-viewing')) { ask++; viewing = null; panel.classList.remove('lk-viewing', 'lk-solo'); }
    grow(function () {
      body.innerHTML = '';
      var rows = writerRows(q);
      if (rows) body.appendChild(rows);
      body.appendChild(waiting());
    });
    if (!writers && writersAsked) writersAsked.then(function () {
      var rows = mine === turn && !body.querySelector('.lk-writers') && writerRows(q);
      if (rows) body.insertBefore(rows, body.firstChild);
    });
    var topic = topicOf(q);
    (topic ? chosen(topic, q) : search(q)).then(function (d) { return mine === turn ? sharedFirst(q, d) : d; }).then(function (d) { if (mine !== turn) return; answers[q] = d; setBusy(false); render(d); buzz(); }, function (e) {
      if (mine !== turn) return;
      setBusy(false);
      var say = e && e.say ? esc(e.say) : 'The search didn&rsquo;t answer. Try again in a moment.';
      grow(function () { body.innerHTML = '<p class="lk-msg">' + say + '</p>'; });
    });
  }

  // A shared link names the passage it was made from (&p=): that one comes first. When the search doesn't bring it up
  // (it was shared from inside one book, or the library has grown since), its own book is asked for it.
  var sent = null;
  function sharedFirst(q, d) {
    var s = sent;
    if (!s || s.q !== q || !d) return d;
    sent = null;
    var is = function (h) { return h.ref === s.ref; }, not = function (h) { return !is(h); };
    var hits = d.hits || [], found = hits.filter(is);
    if (found.length) return Object.assign({}, d, { hits: found.concat(hits.filter(not)) });
    return search(q, { works: [+s.ref.slice(1, -5)] }).then(function (b) { return (b.hits || []).filter(is); }, function () { return []; }).then(function (own) {
      if (own.length) return Object.assign({}, d, { hits: own.concat(hits) });
      return hits.length ? Object.assign({}, d, { note: 'The passage you were sent didn\u2019t come up. These are the closest.' }) : d;
    });
  }

  // Syriac, Hebrew and Arabic read right to left. A passage is set that way only when most of its letters are in
  // those scripts (an English commentary that opens with a Hebrew word stays left to right), and is tagged with
  // its language so a screen reader uses the right voice.
  function textDir(t) {
    t = String(t || '');
    // letters only, not the vowel points
    var syr = (t.match(/[\u0710-\u072F\u074D-\u074F]/g) || []).length, heb = (t.match(/[\u05D0-\u05EA]/g) || []).length,
      ara = (t.match(/[\u0620-\u064A\u0671-\u06D3]/g) || []).length;
    var ltr = (t.match(/[A-Za-z\u00C0-\u024F\u0386-\u03FF\u1F00-\u1FFF\u0400-\u04FF]/g) || []).length;
    var rtl = syr + heb + ara;
    if (rtl <= ltr) return ' dir="ltr"';
    return ' dir="rtl" lang="' + (syr >= heb && syr >= ara ? 'syr' : heb >= ara ? 'he' : 'ar') + '"';
  }

  // The year, unless there is none or the title already ends with it: "The Doctrines of the Salvation Army (1911)".
  function yearOf(h) { return h.year && String(h.title).slice(-6) !== '(' + h.year + ')' ? h.year : ''; }

  // A passage reads like a page of the book: the words, then who wrote it and where to see it.
  function passage(h) {
    // Some sources give the address followed by a list of files: link the address only.
    var link = String(h.link || '').trim().split(/\s/)[0];
    var text = esc(h.text).replace(/\[\[/g, '<mark>').replace(/\]\]/g, '</mark>').replace(/\*(.+?)\*/g, '<i>$1</i>');
    var where = ['<cite>' + esc(h.title) + '</cite>'];
    if (yearOf(h)) where.push(esc(h.year));
    if (h.page) where.push(esc(h.page));
    var a = el('article', 'lk-hit');
    a.innerHTML =
      '<blockquote class="lk-text"' + textDir(h.text) + '>' + (h.cut_start ? '&hellip;' : '') + text + (h.cut_end && !/[.?!"”]$/.test(h.text) ? '&hellip;' : '') + '</blockquote>' +
      '<div class="lk-cite">' +
        '<p><span class="lk-who">' + esc(h.author) + '</span>' + (h.dates ? ' <span class="lk-dates">' + esc(h.dates) + '</span>' : '') +
        '<br><span class="lk-work">' + where.join(' · ') + '</span></p>' +
        '<div class="lk-acts"><span class="lk-ways"></span>' + (!/^https?:\/\//i.test(link) || scanIds(h).length ? '' : '<a class="lk-icon lk-open-src" href="' + esc(link) + '" target="_blank" rel="noopener" title="' + (h.scan ? 'Open the scan' : 'Open the source') + '" aria-label="' + (h.scan ? 'Open the scan' : 'Open the source') + '">' + OPEN + '</a>') +
        '<button type="button" class="lk-icon lk-copy" title="Copy the quote and link" aria-label="Copy the quote and a link">' + LINK + '</button>' +
        '<button type="button" class="lk-icon lk-share" title="Share" aria-label="Share this passage" aria-expanded="false">' + SHARE + '</button></div>' +
      '</div>';
    var ia = scanIds(h);
    if (ia.length) {
      var see = el('button', 'lk-see', PAGE + '<span>See the page</span>');
      see.type = 'button';
      see.addEventListener('click', function () {
        buzz();
        // On the browse page the passage sits on the page itself, not in the panel: the page opens over it on its
        // own, as a page link does, and closing it goes back to the browse page.
        if (!panel.contains(a)) { if (!isOpen) open(null, see, true); panel.classList.add('lk-solo'); showPage(h, null); return; }
        showPage(h, a);
      });
      a.querySelector('.lk-cite').after(see);
    }
    a.querySelector('.lk-share').addEventListener('click', function () { share(a, this, h); });
    a.querySelector('.lk-copy').addEventListener('click', function () { copyIt(this, h); });
    return a;
  }

  // The printed page: a result from an Internet Archive scan opens its page, with the words marked. The library's
  // server says where the words are printed (scanpage.js), and the picture comes from archive.org, straight to the
  // reader's browser. Nothing is fetched until someone opens a page.
  function scanIds(h) {
    if (h.scan_ids && h.scan_ids.length) return h.scan_ids;
    var m = /^https:\/\/archive\.org\/details\/([A-Za-z0-9][A-Za-z0-9._-]*)/.exec(String(h.link || ''));
    return m ? [m[1]] : [];
  }
  function phraseOf(h) {
    var m = /[?&]q=([^&]+)/.exec(String(h.link || ''));
    try { return m ? decodeURIComponent(m[1]).replace(/^"|"$/g, '') : ''; } catch (e) { return ''; }
  }
  // The page or pages as the library's copy records them ("490", "194–195"), or "".
  function pageNo(h) { return String(h.page || '').replace(/^pp?\.\s*/, '').trim(); }
  // The page number on the scan. A typed copy's scan link (h.scan) opens another printing, whose pages are numbered
  // differently: its number comes from the scan's own record instead.
  function scanNo(h) { return h.scan ? '' : pageNo(h); }
  var scanJs = null;
  function needScan() {
    if (window.ScanPage) return Promise.resolve();
    if (!scanJs) scanJs = new Promise(function (ok, no) {
      var t = el('script'); t.src = 'scanpage.js?v=6bdaa3b2'; t.onload = ok; t.onerror = no; document.head.appendChild(t);
    });
    return scanJs;
  }
  var view = el('section', 'lk-view');
  view.setAttribute('aria-label', 'The printed page');
  view.innerHTML =
    '<div class="lk-vbar"><button type="button" class="lk-icon lk-back" aria-label="Back to the results">' + BACK + '</button>' +
      '<p class="lk-vtitle"></p><button type="button" class="lk-icon lk-vclose" aria-label="Close the page">' + CLOSE + '</button></div>' +
    '<div class="lk-vpage" tabindex="0" role="group" aria-label="Scanned page"></div>' +
    '<div class="lk-vfoot"><button type="button" class="lk-citebtn">' + QUOTE + '<span>Cite</span></button><button type="button" class="lk-icon lk-zoom" aria-label="Zoom in" aria-pressed="false">' + ZOOM_IN + '</button>' +
      '<a class="lk-ia" target="_blank" rel="noopener">Internet Archive' + OPEN + '</a></div>' +
    '<div class="lk-citecard" hidden></div>';
  inner.appendChild(view);
  var vTitle = view.querySelector('.lk-vtitle'), vPage = view.querySelector('.lk-vpage'), vIa = view.querySelector('.lk-ia');
  var vCite = view.querySelector('.lk-citecard'), vZoom = view.querySelector('.lk-zoom'), viewing = null, ask = 0;
  // Up to a small laptop the page covers the results; wider, it sits beside them.
  var narrow = window.matchMedia('(max-width: 60rem)');
  var vCiteBtn = view.querySelector('.lk-citebtn');
  function uncite() { vCite.hidden = true; vCiteBtn.setAttribute('aria-expanded', 'false'); view.classList.remove('lk-citing'); }

  function showPage(h, card) {
    // On a phone the page covers the results, so it is a step of its own: Back returns to them.
    if (card && !viewing && narrow.matches) { try { history.pushState({ lk: 2 }, ''); } catch (e) { /* the arrow still works */ } }
    var mine = ++ask;
    viewing = { h: h, card: card, found: null, sheet: null, col: null,
      book: { author: h.author || '', title: h.title || '', year: h.year || '', vol: '', no: scanNo(h) } };
    body.querySelectorAll('.lk-hit.lk-on').forEach(function (x) { x.classList.remove('lk-on'); });
    if (card) card.classList.add('lk-on');
    var no = scanNo(h);
    zotero(null);
    heading();
    view.querySelector('.lk-back').setAttribute('aria-label', panel.classList.contains('lk-solo') ? 'Close the page' : 'Back to the results');
    vIa.href = h.link;
    uncite();
    view.className = 'lk-view lk-loading';
    vPage.innerHTML = '<div class="lk-wait"><p>Finding the page&hellip;</p><div class="lk-sheet lk-blank"></div></div>';
    zoomed(false);
    vPage.scrollTop = vPage.scrollLeft = 0;
    grow(function () { panel.classList.add('lk-viewing'); });
    var back = narrow.matches ? view.querySelector('.lk-back') : vPage;
    var say = {};
    (h.solo ? ours(h) : Promise.resolve()).then(needScan).then(function () { return ScanPage.find(scanIds(h), h.text, phraseOf(h), say); }).then(function (f) {
      if (mine !== ask) return;
      if (!f) { notFound(h, say.why === 'archive error'); return; }
      viewing.found = f;
      var first = (/^\d+/.exec(no) || [''])[0];
      vIa.href = 'https://archive.org/details/' + f.id + (first && f.id === scanIds(h)[0] ? '/page/' + first : '') + '/mode/1up?q=' + encodeURIComponent('"' + f.phrase + '"');
      describe(h, f, mine);
      var dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.min(1600, Math.ceil(vPage.clientWidth * (narrow.matches ? 1.6 : 1) * dpr / 200) * 200 || 1000);
      var sheet = el('div', 'lk-sheet');
      sheet.style.aspectRatio = f.w + ' / ' + f.h;
      var img = el('img');
      img.alt = 'Scan of the printed page' + (no ? ' ' + no : '') + (h.title ? ' of ' + h.title : '');
      img.decoding = 'async';
      sheet.appendChild(img);
      img.onload = function () {
        if (mine !== ask) return;
        var marks = ScanPage.refine(img, f.marks), col = ScanPage.column(img, marks);
        marks.forEach(function (m, i) {
          var mk = el('i', 'lk-mark' + (i === 0 && !f.start ? ' lk-from' : '') + (i === marks.length - 1 && !f.end ? ' lk-on-to' : ''));
          mk.style.cssText = 'left:' + (m[0] * 100 - .4) + '%;top:' + (m[1] * 100 - .25) + '%;width:' + (m[2] * 100 + .8) + '%;height:' + (m[3] * 100 + .5) + '%;--d:' + (i * 90) + 'ms';
          sheet.appendChild(mk);
        });
        // A pencil line in the margin beside the marked lines, so they can be found at a glance on the whole page.
        var top = marks[0][1], end = marks[marks.length - 1][1] + marks[marks.length - 1][3], left = col ? col[0] : Math.min.apply(null, marks.map(function (m) { return m[0]; }));
        var bar = el('i', 'lk-bar');
        bar.style.cssText = 'left:max(1px, calc(' + (left * 100) + '% - 9px));top:' + (top * 100 - .25) + '%;height:' + ((end - top) * 100 + .5) + '%';
        sheet.appendChild(bar);
        viewing.sheet = sheet; viewing.col = col; viewing.marks = marks;
        view.classList.remove('lk-loading');
        view.classList.add('lk-shown');
        vPage.innerHTML = ''; vPage.appendChild(sheet);
        fit();
        toMark();
      };
      img.onerror = function () { if (mine === ask) notFound(h, true); };
      img.crossOrigin = 'anonymous';   // so the page can look at the ink to fit the marks to the lines
      img.src = ScanPage.picture(f.id, f.leaf, w, f.w, f.rot);
    }, function (e) { if (mine === ask) notFound(h, true, e && e.foreign); });
    // Keyboard focus moves to the page, except when it opened by itself (a page link arriving).
    if (!h.arrived) setTimeout(function () { back.focus({ preventScroll: true }); }, 50);
  }
  // The bar above the page: the book's title and the page.
  function heading() {
    var b = viewing.book, no = b.no ? (/[–-]/.test(b.no) ? 'pp. ' : 'p. ') + b.no : '';
    vTitle.innerHTML = b.title ? '<cite>' + esc(b.title) + '</cite>' + (b.vol ? '<span>&middot; vol. ' + esc(b.vol) + '</span>' : '') +
      (no ? '<span>&middot; ' + esc(no) + '</span>' : '') : '<span>The printed page</span>';
  }
  // Where the library's own record can't say (a page link carries no title; the words were found in another volume;
  // the library's copy has no page number), the Internet Archive's record of the scan fills in the book, its volume
  // and the number printed on the page. Nothing is guessed: what neither has is left out.
  function describe(h, f, mine) {
    var b = viewing.book, same = f.id === scanIds(h)[0];
    if (!same) b.no = '';
    var jobs = [ScanPage.about(f.id), b.no ? null : ScanPage.printed(f.id, f.leaf)];
    Promise.all(jobs).then(function (got) {
      if (mine !== ask) return;
      // The book from the archive's record: for a page link, all of it; otherwise a later printing the scan is of, and
      // the volume where the library's own record isn't for this scan (the words found in another volume).
      ScanPage.edition(b, got[0], { solo: h.solo, volume: !same });
      if (got[1]) b.no = got[1];
      var n = (/^\d+/.exec(b.no) || [''])[0];
      if (n) vIa.href = 'https://archive.org/details/' + f.id + '/page/' + n + '/mode/1up?q=' + encodeURIComponent('"' + f.phrase + '"');
      heading();
      zotero(b, f);
      if (!vCite.hidden) fillCite();
    });
  }
  // Zotero's browser button saves the book on show: a COinS record of it (the standard Zotero and other reference
  // managers read from a page), the same book and scan link as Cite gives. The page changes without loading again,
  // so Zotero is told to look again each time (ZoteroItemUpdated), and the record goes when the page is put away.
  function zotero(b, f) {
    var old = document.getElementById('lk-coins');
    if (old) old.parentNode.removeChild(old);
    if (b && b.title && f) {
      var first = (/^\d+/.exec(String(b.no || '')) || [''])[0], year = (/\d{4}/.exec(b.printed || b.year) || [''])[0];
      var kv = [['ctx_ver', 'Z39.88-2004'], ['rft_val_fmt', 'info:ofi/fmt:kev:mtx:book'], ['rft.genre', 'book'], ['rft.btitle', String(b.title).replace(/\s+/g, ' ')],
        ['rft.date', year], ['rft.volume', b.vol],
        ['rft_id', 'https://archive.org/details/' + f.id + (first ? '/page/' + first : f.leaf ? '/page/leaf' + f.leaf : '')]];
      // The writers as Cite names them: a person as "Last, First", a body (an assembly, a church) whole.
      ScanPage.people(b.author).list.forEach(function (p) {
        kv.push(p.whole ? ['rft.aucorp', p.whole] : ['rft.au', p.last + (p.first ? ', ' + p.first : '')]);
      });
      var span = el('span', 'Z3988');
      span.id = 'lk-coins';
      span.title = kv.filter(function (x) { return x[1]; }).map(function (x) { return x[0] + '=' + encodeURIComponent(x[1]); }).join('&');
      document.body.appendChild(span);
    }
    if (old || document.getElementById('lk-coins')) {
      try { document.dispatchEvent(new Event('ZoteroItemUpdated', { bubbles: true, cancelable: true })); } catch (e) { /* an old browser */ }
    }
  }
  // How wide the page is drawn. Where the page covers the results it opens with its printed column across the
  // screen, so whole lines show; zoomed, half as big again. Beside the results it opens whole; zoomed, 170%.
  function fit() {
    var v = viewing, z = 1;
    if (!v || !v.sheet) return;
    var zoom = view.classList.contains('lk-zoomed');
    if (narrow.matches) {
      var c = v.col || [0, 1];
      z = Math.min(2.4, Math.max(1, 1 / (c[1] - c[0] + .05)));
      if (zoom) z *= 1.5;
    } else if (zoom) z = 1.7;
    v.sheet.style.width = z === 1 ? '' : (z * 100).toFixed(1) + '%';
    v.sheet.style.maxWidth = z === 1 ? '' : 'none';
  }
  // Bring the marked lines into view, a third of the way down, with the column's left edge (and the pencil line)
  // at the left of the screen.
  function toMark() {
    var v = viewing, mk = vPage.querySelector('.lk-mark');
    if (!v || !v.sheet || !mk) return;
    var r = mk.getBoundingClientRect(), box = vPage.getBoundingClientRect(), sh = v.sheet.getBoundingClientRect();
    vPage.scrollTop += r.top - box.top - box.height / 3;
    if (vPage.scrollWidth <= vPage.clientWidth + 1) return;
    var zoom = view.classList.contains('lk-zoomed') && narrow.matches;
    var x = zoom ? Math.min.apply(null, v.marks.map(function (m) { return m[0]; })) : (v.col ? v.col[0] : 0);
    vPage.scrollLeft += sh.left + x * sh.width - box.left - (zoom ? 14 : 18);
  }
  function zoomed(on) {
    view.classList.toggle('lk-zoomed', on);
    vZoom.setAttribute('aria-pressed', on ? 'true' : 'false');
    vZoom.setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in');
    vZoom.innerHTML = on ? ZOOM_OUT : ZOOM_IN;
    fit();
    toMark();
  }
  narrow.addEventListener('change', function () { if (viewing) { fit(); toMark(); } });
  vZoom.addEventListener('click', function () { uncite(); zoomed(!view.classList.contains('lk-zoomed')); });
  // With a mouse an enlarged page is dragged about, as with a finger.
  vPage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  vPage.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button || !e.target.closest('.lk-sheet')) return;
    var x = e.clientX, y = e.clientY, l = vPage.scrollLeft, t = vPage.scrollTop;
    var move = function (m) { vPage.scrollLeft = l + x - m.clientX; vPage.scrollTop = t + y - m.clientY; };
    var up = function () { ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { window.removeEventListener(n, up); }); window.removeEventListener('pointermove', move); };
    window.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { window.addEventListener(n, up); });
  });
  // A tap on the page puts the citation away.
  vPage.addEventListener('click', function () { uncite(); });
  function notFound(h, broke, foreign) {
    view.classList.remove('lk-loading');
    view.classList.add('lk-missing');
    vPage.innerHTML = '<div class="lk-miss"><p>' + (foreign === 'not ours' ? 'This link names a scan that isn&rsquo;t one of the library&rsquo;s books, so no page is shown here.' :
      foreign ? 'The library&rsquo;s list of its scans didn&rsquo;t load just now, so no page is shown.' :
      broke ? 'The Internet Archive didn&rsquo;t answer just now.' :
      'These words weren&rsquo;t found on the scan, so no page is shown.') + '</p>' +
      '<p><a href="' + esc(h.link) + '" target="_blank" rel="noopener">Open the scan at the Internet Archive</a> and look there.</p></div>';
  }
  function hidePage(viaBack) {
    if (viaBack !== true && history.state && history.state.lk === 2) { history.back(); return; }
    ask++;
    viewing = null;
    zotero(null);
    if (panel.classList.contains('lk-solo')) { close(); return; }
    var seen = body.querySelector('.lk-hit.lk-on .lk-see');
    body.querySelectorAll('.lk-hit.lk-on').forEach(function (x) { x.classList.remove('lk-on'); });
    grow(function () { panel.classList.remove('lk-viewing'); });
    if (seen) seen.focus({ preventScroll: true });   // the keyboard goes back to the passage it came from
  }
  view.querySelector('.lk-back').addEventListener('click', hidePage);
  view.querySelector('.lk-vclose').addEventListener('click', hidePage);

  // Cite: the book as a footnote would give it, with a link to the scanned page, and BibTeX, RIS and this page's link
  // (ScanPage.cite, the same as the AI apps' page card). No page number is made up: one is given only when the
  // library's copy or the Internet Archive's record of the scan has it.
  function citation(h) {
    var f = viewing && viewing.found, b = viewing.book;
    return ScanPage.cite({ author: b.author, title: b.title, year: b.year, vol: b.vol, no: b.no, printed: b.printed,
      id: f ? f.id : scanIds(h)[0], leaf: f ? f.leaf : 0, phrase: f ? f.phrase : '', text: h.text });
  }
  // The button keeps its width while it says so: the row doesn't move, so a second press lands on the same button.
  function said(b, label) {
    b.style.cssText = 'width:' + b.getBoundingClientRect().width + 'px;padding:0';
    b.textContent = 'Copied'; buzz();
    clearTimeout(b.back); b.back = setTimeout(function () { b.style.cssText = ''; b.textContent = label; }, 1800);
  }
  // Copy plain text, and say so on the button for a moment.
  function copyText(b, text, label) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(function () { said(b, label); }, function () {});
  }
  view.querySelector('.lk-citebtn').addEventListener('click', function () {
    if (!viewing) return;
    if (!vCite.hidden) { uncite(); return; }
    vCite.innerHTML = '<p class="lk-ctext"></p><p class="lk-cnote lk-nopage">The page number isn&rsquo;t recorded. Add it from the scan.</p>' +
      '<p class="lk-cbtns"><button type="button" class="lk-ccopy">Copy</button>' +
      '<button type="button" class="lk-cmore" data-k="bib">BibTeX</button><button type="button" class="lk-cmore" data-k="ris">RIS</button>' +
      '<button type="button" class="lk-cmore" data-k="here">Page link</button></p>';
    fillCite();
    vCite.hidden = false;
    vCiteBtn.setAttribute('aria-expanded', 'true');
    view.classList.add('lk-citing');
    // On a phone the card covers the lower half of the page: keep the marked lines above it.
    var mks = vPage.querySelectorAll('.lk-mark'), mk = mks[mks.length - 1];
    if (mk) {
      var r = mk.getBoundingClientRect(), card = vCite.getBoundingClientRect();
      if (r.bottom > card.top - 12) vPage.scrollTo({ top: vPage.scrollTop + r.bottom - card.top + 28, behavior: calm ? 'auto' : 'smooth' });
    }
    vCite.querySelector('.lk-ccopy').addEventListener('click', function () {
      var b = this, c = citation(viewing.h);
      if (!navigator.clipboard) return;
      var put = window.ClipboardItem ? navigator.clipboard.write([new ClipboardItem({
        'text/plain': new Blob([c.text], { type: 'text/plain' }), 'text/html': new Blob([c.html.replace(/<span class="lk-url">|<\/span>|<wbr>/g, '')], { type: 'text/html' }) })])
        : navigator.clipboard.writeText(c.text);
      put.then(function () { said(b, 'Copy'); }, function () {});
    });
    vCite.querySelectorAll('.lk-cmore').forEach(function (b) {
      var label = b.textContent;
      b.addEventListener('click', function () { copyText(b, citation(viewing.h)[b.getAttribute('data-k')], label); });
    });
  });
  // The citation as it stands. The archive's record of the scan (the page number, a later printing) may come in after
  // the card opens: describe() fills it again then, and the buttons copy what is known when they are pressed.
  function fillCite() {
    vCite.querySelector('.lk-ctext').innerHTML = citation(viewing.h).html;
    vCite.querySelector('.lk-nopage').hidden = !!viewing.book.no;
  }

  // Share: on a phone, the phone's own share sheet (messages, mail, Facebook, X...). Elsewhere the share icon turns
  // into a close mark and the ways to share spring out beside it. What is shared is the book's own words with the
  // book named, and a link back to this search.
  var sharing = null;
  function unshare() {
    if (!sharing) return;
    sharing.card.classList.remove('lk-sharing');
    sharing.btn.innerHTML = SHARE;
    sharing.btn.setAttribute('aria-expanded', 'false');
    sharing.btn.setAttribute('aria-label', 'Share this passage');
    sharing = null;
  }
  function shareText(h) {
    var m = String(h.text).match(/\[\[(.+?)\]\]/);
    var words = (m ? m[1] : h.text).replace(/\*/g, '').replace(/\s+/g, ' ').trim();
    var inside = [yearOf(h), h.page].filter(Boolean).join(', '), where = h.title + (inside ? ' (' + inside + ')' : '');
    return { quote: '“' + words + '”', cite: h.author + ', ' + where };
  }
  // The home page opens it, whatever page it was shared from: everything after the # stays in the browser.
  function linkTo(h) { return location.origin + '/#q=' + encodeURIComponent(lastQ) + '&p=' + encodeURIComponent(h.ref || ''); }
  function copyIt(btn, h) {
    var t = shareText(h);
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(t.quote + '\n' + t.cite + '\n' + linkTo(h)).then(function () {
      btn.innerHTML = DONE; btn.classList.add('lk-ok'); buzz();
      setTimeout(function () { btn.innerHTML = LINK; btn.classList.remove('lk-ok'); }, 1800);
    }, function () {});
  }
  function share(card, btn, h) {
    var url = linkTo(h);
    var t = shareText(h), text = t.quote + '\n' + t.cite;
    if (navigator.share && phone.matches) { buzz(); navigator.share({ text: text, url: url }).catch(function () {}); return; }
    if (sharing && sharing.card === card) { unshare(); return; }
    unshare();
    var ways = card.querySelector('.lk-ways');
    var post = text.length > 230 ? t.quote.slice(0, 200).replace(/\s+\S*$/, '') + '…”\n' + t.cite : text;
    ways.innerHTML =
      '<a class="lk-icon" target="_blank" rel="noopener" title="Post on X" aria-label="Post on X" href="https://x.com/intent/post?text=' + encodeURIComponent(post) + '&url=' + encodeURIComponent(url) + '">' + XLOGO + '</a>' +
      '<a class="lk-icon" target="_blank" rel="noopener" title="Share on Facebook" aria-label="Share on Facebook" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">' + FB + '</a>' +
      '<a class="lk-icon" title="Email" aria-label="Email" href="mailto:?subject=' + encodeURIComponent(h.author + ', ' + h.title) + '&body=' + encodeURIComponent(text + '\n\n' + url) + '">' + MAIL + '</a>';
    card.classList.add('lk-sharing');
    btn.innerHTML = CLOSE;
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close sharing');
    sharing = { card: card, btn: btn };
    buzz();
  }
  // Only a person's own click puts it away: buzz() clicks a hidden switch, and Safari sent that click here too.
  document.addEventListener('click', function (e) { if (e.isTrusted && sharing && document.contains(e.target) && !sharing.card.contains(e.target)) unshare(); });

  // A Bible reference: the verse, then the writers on it by name. A name goes to that writer's passage below.
  function verse(d) {
    var v = d.verse, box = el('section', 'lk-v'), texts = v.texts || [];
    box.appendChild(el('h2', 'lk-v-ref', esc(v.label)));
    var said = el('p', 'lk-v-text'), one = function (t) { return t.verses.length === 1 && t.of === 1; };
    var put = function (t) {
      said.innerHTML = t.verses.map(function (r) { return (one(t) ? '' : '<sup>' + esc(r[0]) + '</sup>') + esc(r[1]); }).join(' ') +
        (t.of > t.verses.length ? ' <span class="lk-v-more">Verses ' + esc(t.verses[0][0]) + '–' + esc(t.verses[t.verses.length - 1][0]) + ' of ' + esc(t.of) + '</span>' : '');
    };
    if (texts.length) { put(texts[0]); box.appendChild(said); }
    if (texts.length > 1) {
      var pick = el('p', 'lk-v-pick');
      pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Translation');
      texts.forEach(function (t, i) {
        var b = el('button', null, esc(t.name));
        b.type = 'button'; b.setAttribute('aria-pressed', String(!i));
        b.addEventListener('click', function () {
          buzz(); grow(function () { put(t); });
          pick.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        });
        pick.appendChild(b);
      });
      box.appendChild(pick);
    }
    if (d.hits && d.hits.length > 1) {
      box.appendChild(el('h3', 'lk-v-h', 'Who wrote on it'));
      var ul = el('ul', 'lk-v-by');
      d.hits.forEach(function (h, i) {
        var li = el('li'), b = el('button', null, esc(h.author.replace(/\s*\([^)]*\)/g, '')));
        b.type = 'button';
        b.addEventListener('click', function () {
          var to = body.querySelectorAll('.lk-hit')[i];
          if (!to) return;
          buzz();
          body.scrollTo({ top: body.scrollTop + to.getBoundingClientRect().top - body.getBoundingClientRect().top, behavior: calm ? 'auto' : 'smooth' });
          var on = to.querySelector('.lk-see, .lk-copy');
          if (on) on.focus({ preventScroll: true });
        });
        li.appendChild(b); ul.appendChild(li);
      });
      box.appendChild(ul);
    }
    return box;
  }

  function render(d) {
    if (viewing || panel.classList.contains('lk-viewing')) { ask++; viewing = null; panel.classList.remove('lk-viewing', 'lk-solo'); }
    grow(function () {
      body.innerHTML = '';
      var rows = !d.verse && writerRows(lastQ);
      if (rows) body.appendChild(rows);
      if (d.verse) body.appendChild(verse(d));
      if (d.note) body.appendChild(el('p', 'lk-note', esc(d.note)));
      if (!d.hits || !d.hits.length) {
        body.appendChild(el('p', 'lk-msg', d.verse ? 'No writer in the books was found on this one.' : d.message ? esc(d.message) : 'Nothing in the books for that. Try other words.'));
        if (d.try) {
          var ul = el('ul', 'lk-try');
          d.try.forEach(function (t) {
            var li = el('li'), b = el('button', null, esc(t));
            b.type = 'button';
            b.addEventListener("click", function () { input.value = t; has(form, input); run(t); });
            li.appendChild(b); ul.appendChild(li);
          });
          body.appendChild(ul);
        }
        if (!document.body.classList.contains('page-browse'))
          body.appendChild(el('p', 'lk-next', 'Or look for an author or title in <a href="browse.html?q=' + encodeURIComponent(lastQ) + '">Browse</a>.'));
        return;
      }
      var list = el('div', 'lk-hits');
      d.hits.forEach(function (h) { list.appendChild(passage(h)); });
      body.appendChild(list);
      if (!document.body.classList.contains('page-browse'))
        body.appendChild(el('p', 'lk-next', 'Narrow these by century, tradition or writer in <a href="browse.html?in=books&amp;q=' + encodeURIComponent(lastQ) + '">Browse</a>.'));
      body.appendChild(el('p', 'lk-next', 'Ask your AI app, with these books behind it. <a href="setup.html">Set it up</a>'));
    });
    body.scrollTop = 0;
    var hits = body.querySelectorAll('.lk-hit');
    hits.forEach(function (a, i) {
      var sweep = function () { a.classList.add('lk-swept'); };
      if (calm) { sweep(); return; }
      var an = a.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 460, delay: 60 + i * 70, easing: SPRING, fill: 'backwards' });
      an.onfinish = sweep;
    });
  }

  // Wiring
  launch.addEventListener('click', function () { buzz(); open(); });
  closeBtn.addEventListener('click', function () { close(); });
  shade.addEventListener('click', function () { close(); });
  // As soon as there is something to search, the arrow springs up; it settles back if the box is cleared.
  function has(f, i) { f.classList.toggle('lk-has', i.value.trim() !== ''); }
  input.addEventListener('input', function () { has(form, input); });
  input.addEventListener('focus', warm);
  if (heroInput) heroInput.addEventListener('focus', warm);
  launch.addEventListener('pointerenter', warm);
  if (heroInput) heroInput.addEventListener('input', function () { has(hero, heroInput); });
  form.addEventListener('submit', function (e) { e.preventDefault(); input.blur(); run(input.value); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !phone.matches) { e.preventDefault(); run(input.value); } });
  window.addEventListener('popstate', function (e) {
    if (!isOpen) return;
    if (e.state && e.state.lk === 1) { if (viewing) hidePage(true); return; }
    close(true);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sharing) { unshare(); return; }
    if (e.key === 'Escape' && viewing && !vCite.hidden) { uncite(); return; }
    if (e.key === 'Escape' && viewing) { hidePage(); return; }
    if (e.key === 'Escape' && isOpen) { e.preventDefault(); close(); return; }
    // While the panel is open, Tab goes round inside it (the page behind is covered).
    if (e.key === 'Tab' && isOpen) {
      var f = Array.prototype.filter.call((viewing && narrow.matches ? view : panel).querySelectorAll('a[href], button, input, [tabindex="0"]'), function (n) { return n.offsetParent !== null && !n.disabled; });
      if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
    }
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName) || (document.activeElement && document.activeElement.isContentEditable);
    if (!isOpen && ((e.key === '/' && !typing && !own) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)))) { e.preventDefault(); open(); }
  });
  if (hero) hero.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = heroInput.value.trim();
    if (!q) { heroInput.focus(); return; }
    buzz(); open(q); run(q);
  });

  // Home page: the big box and the launcher are the same thing. When the box scrolls away it drops into the
  // corner; scroll back up and it flies back. Not on touch screens: there the page scrolls ahead of any script, so a
  // box that follows it is always a step behind and shakes. The box stays in the page and the round button fades in.
  if (hero) {
    var first = true, touch = window.matchMedia('(hover: none), (pointer: coarse), (max-width: 40rem)');
    // The box in flight follows where both ends are on every frame, so it lands exactly on the box even while the
    // page is still scrolling. It carries the words, the arrow and the colours of both ends and blends them, so
    // when the real one takes its place in the same frame nothing appears, vanishes or jumps.
    var glide = bezier(.25, .85, .3, 1), flight = 0, cur = null;
    var gText = ghost.querySelector('.lk-gt'), gHead = ghost.querySelector('.lk-gt-a'), gTail = ghost.querySelector('.lk-gt-b');
    var gGo = ghost.querySelector('.lk-gg'), gIcon = ghost.querySelector('svg'), gKey = ghost.querySelector('.lk-gk');
    var heroGo = hero.querySelector('.lk-go'), launchText = launch.querySelector('.lk-launch-text'), launchKey = launch.querySelector('kbd');
    var px = function (v) { return parseFloat(v) || 0; };
    var scaleOf = function (t) { var m = /matrix\(([^,]+),\s*([^,]+)/.exec(t); return m ? Math.hypot(px(m[1]), px(m[2])) : 1; };
    var lineOf = function (cs) { return px(cs.borderTopWidth) ? cs.borderTopColor : cs.backgroundColor; };
    // Everything the box looks like at one end, read from the page so phone, computer and dark mode all match.
    var look = function (e) {
      var r = e.getBoundingClientRect(), cs = getComputedStyle(e), icon = px(getComputedStyle(e.querySelector('svg')).width);
      var shadow = phone.matches ? [10, 26, -8, .45] : [12, 32, -12, .28];
      var o = { top: r.top, left: r.left, width: r.width, height: r.height, rad: Math.min(px(cs.borderTopLeftRadius), r.height / 2),
        bg: cs.backgroundColor, line: lineOf(cs), fg: cs.color, icon: icon, gap: px(cs.columnGap) };
      if (e === hero) {
        var is = getComputedStyle(heroInput), gs = getComputedStyle(heroGo), typed = heroInput.value !== '';
        o.pad = px(cs.paddingLeft); o.indent = px(is.paddingLeft); o.fs = px(is.fontSize); o.fw = 400;
        o.ink = typed ? is.color : getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || is.color;
        o.head = typed ? 1 : .85; o.tail = typed ? 0 : .85; o.go = px(gs.opacity); o.goScale = scaleOf(gs.transform);
        o.goSize = heroGo.getBoundingClientRect().width; o.goRight = px(cs.paddingRight); o.shadow = [10, 30, -18, .3]; o.key = 0;
      } else {
        var ls = getComputedStyle(launchText), shown = ls.display !== 'none';
        o.pad = shown ? px(cs.paddingLeft) : (r.width - icon) / 2; o.indent = 0; o.fs = px(ls.fontSize); o.fw = 500; o.ink = cs.color;
        o.head = shown ? 1 : 0; o.tail = 0; o.go = 0; o.goScale = .4; o.goSize = phone.matches ? 40 : 43; o.goRight = 7; o.shadow = shadow;
        o.key = getComputedStyle(launchKey).display === 'none' ? 0 : 1;
      }
      return o;
    };
    var blend = function (a, b, k) {
      var m = function (x, y) { return x + (y - x) * k; }, c = function (x, y) { return x === y ? x : 'color-mix(in srgb, ' + x + ' ' + (100 - k * 100).toFixed(1) + '%, ' + y + ')'; };
      var o = {};
      ['top', 'left', 'width', 'height', 'rad', 'icon', 'gap', 'pad', 'indent', 'fs', 'fw', 'head', 'tail', 'go', 'goScale', 'goSize', 'goRight', 'key'].forEach(function (n) { o[n] = m(a[n], b[n]); });
      ['bg', 'line', 'fg', 'ink'].forEach(function (n) { o[n] = c(a[n], b[n]); });
      o.shadow = a.shadow.map(function (v, i) { return m(v, b.shadow[i]); });
      return o;
    };
    var place = function (o) {
      var g = ghost.style, s = o.shadow;
      g.top = o.top + 'px'; g.left = o.left + 'px'; g.width = o.width + 'px'; g.height = o.height + 'px'; g.borderRadius = Math.max(0, o.rad) + 'px';
      g.background = o.bg; g.borderColor = o.line; g.color = o.fg; g.paddingLeft = o.pad + 'px'; g.gap = o.gap + 'px';
      g.boxShadow = '0 1px 2px rgba(0, 0, 0, .05), 0 ' + s[0] + 'px ' + s[1] + 'px ' + s[2] + 'px rgba(0, 0, 0, ' + s[3].toFixed(3) + ')';
      gIcon.style.width = gIcon.style.height = o.icon + 'px';
      gText.style.paddingLeft = o.indent + 'px'; gText.style.fontSize = o.fs + 'px'; gText.style.fontWeight = Math.round(o.fw); gText.style.color = o.ink;
      gHead.style.opacity = Math.max(0, Math.min(1, o.head)); gTail.style.opacity = Math.max(0, Math.min(1, o.tail));
      gKey.style.opacity = Math.max(0, Math.min(1, o.key * o.key));
      var gg = gGo.style;
      gg.width = gg.height = o.goSize + 'px'; gg.right = o.goRight + 'px'; gg.opacity = Math.max(0, Math.min(1, o.go)); gg.transform = 'translateY(-50%) scale(' + o.goScale + ')';
    };
    var settle = function (e, cls) { e.style.transition = 'none'; e.classList.remove(cls); void e.offsetWidth; e.style.transition = ''; };
    var fly = function (from, to, after) {
      var start = flight && cur ? cur : null;   // turned round mid-flight: start from where the box is now
      if (flight) cancelAnimationFrame(flight);
      flight = 0;
      if (calm) { ghost.classList.remove('lk-flying'); after(); return; }
      var typed = heroInput.value;
      // The box and the button say different things: the words change over once, early on the way, while they are faint.
      var says = function (e) { return typed || (e === hero ? heroInput.placeholder : 'Search the library'); }, w0 = start ? gHead.textContent : says(from), w1 = says(to);
      gHead.textContent = w0;
      gTail.textContent = '';
      var t0 = performance.now(), dur = 460, a0 = start || look(from);
      var step = function (now) {
        var t = Math.min(1, (now - t0) / dur);
        // The far end moves with the page, so it is read again on every frame; the near end stays where it was.
        cur = blend(a0, look(to), glide(t));
        place(cur);
        if (w0 !== w1) { gHead.textContent = t < .3 ? w0 : w1; gHead.style.opacity = cur.head * Math.min(1, Math.abs(t - .3) / .3); }
        if (t < 1) { flight = requestAnimationFrame(step); return; }
        flight = 0; cur = null;
        after();
        ghost.classList.remove('lk-flying');
      };
      step(t0);   // placed before it is shown, so it never appears where the last flight left it
      ghost.classList.add('lk-flying');
    };
    // The home page's dark band holds the set-up box: the launcher stays out of the way while the band is on
    // screen (on a phone it would sit on the copy button), and comes in once the band has gone.
    var band = document.querySelector('.hero');
    if (band) new IntersectionObserver(function (es) {
      launch.classList.toggle('lk-band', es[es.length - 1].isIntersecting);
    }, { rootMargin: '-56px 0px 0px 0px' }).observe(band);
    new IntersectionObserver(function (es) {
      var seen = es[es.length - 1].isIntersecting;
      if (first) { first = false; launch.classList.toggle('lk-here', !seen); return; }
      // While the launcher is out of the way there is nothing to fly from or to.
      if (touch.matches || isOpen || launch.classList.contains('lk-band')) { launch.classList.toggle('lk-here', !seen); return; }
      if (!seen && !launch.classList.contains('lk-here')) {
        launch.classList.add('lk-here', 'lk-wait');
        hero.classList.add('lk-wait');
        fly(hero, launch, function () { settle(launch, 'lk-wait'); settle(hero, 'lk-wait'); });
      } else if (seen && launch.classList.contains('lk-here')) {
        launch.classList.add('lk-wait');
        launch.classList.remove('lk-here');
        hero.classList.add('lk-wait');
        fly(launch, hero, function () { settle(hero, 'lk-wait'); settle(launch, 'lk-wait'); });
      }
    }, { rootMargin: '-56px 0px 0px 0px' }).observe(hero);
  } else {
    launch.classList.add('lk-here');
  }

  // Other pages can open the panel from their own button, with words already in it (the browse page does).
  // Such a page keeps "/" for its own box and hides the floating launcher.
  var own = document.body.classList.contains('page-browse');
  window.bookSearch = function (q, el) { q = (q || '').trim(); buzz(); open(q, el); if (q) run(q); };
  // The browse page shows passages on the page itself as you type: it asks through here, and builds each passage
  // the way the panel does (share and copy included).
  window.bookSearch.find = function (q, more) { lastQ = q; return search(q, more); };
  window.bookSearch.passage = passage;
  window.bookSearch.warm = warm;
  window.bookSearch.waiting = waiting;

  // A page link: the printed page on its own, from a link that names the scan (id: more than one for a work in
  // volumes), the sentence to mark (w) and five of its words (q). page.html opens one at once; on any other page a
  // link to page.html opens it over the page. The book's name comes from the Internet Archive's record of the scan.
  // Nothing in the link is shown as text: marks appear only where the archive finds those words on the page.
  function pageLink(href) {
    var i = String(href).indexOf('#'), o = {};
    if (i < 0) return null;
    String(href).slice(i + 1).split('&').forEach(function (kv) {
      var j = kv.indexOf('=');
      if (j > 0) try { o[kv.slice(0, j)] = decodeURIComponent(kv.slice(j + 1).replace(/\+/g, ' ')); } catch (e) { /* left out */ }
    });
    var ids = String(o.id || '').split(',').filter(function (x) { return /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(x); }).slice(0, 8);
    var w = String(o.w || '').replace(/\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 1200), q = String(o.q || '').replace(/["\s]+/g, ' ').trim().slice(0, 200);
    return ids.length && (w || q) ? { ids: ids, w: w, q: q } : null;
  }
  // A page link opens only the library's own scans (scans.json, written with the catalog each night). A link can name
  // any archive.org item, and the page would mark its words and cite it under the library's name.
  var ownScans = null;
  function libraryScans() {
    if (!ownScans) {
      var got = ownScans = fetch('scans.json', { credentials: 'omit' }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (d) { var s = {}; (d.ids || []).forEach(function (x) { s[x] = true; }); return s; });
      got.catch(function () { if (ownScans === got) ownScans = null; });   // asked again next time
    }
    return ownScans;
  }
  function ours(h) {
    var fail = function (why) { var e = new Error(why); e.foreign = why; throw e; };
    return libraryScans().then(function (own) {
      var ids = h.scan_ids.filter(function (x) { return own[x] === true; });
      if (!ids.length) fail('not ours');
      if (ids[0] !== h.scan_ids[0]) h.link = h.link.replace(/details\/[^?]+/, 'details/' + ids[0]);
      h.scan_ids = ids;
    }, function () { fail('unchecked'); });
  }
  function solo(p, from) {
    var h = { solo: true, arrived: !from, scan_ids: p.ids, text: p.w ? '[[' + p.w + ']]' : '', title: '', author: '', year: '', page: '',
      link: 'https://archive.org/details/' + p.ids[0] + (p.q ? '?q=' + encodeURIComponent('"' + p.q + '"') : '') };
    if (!isOpen) open(null, from, true);
    panel.classList.add('lk-solo');
    showPage(h, null);
  }
  var onPage = document.body.classList.contains('page-page');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="page.html#"]');
    if (!a || panel.contains(a) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var p = pageLink(a.getAttribute('href'));
    if (!p) return;
    e.preventDefault();
    buzz();
    solo(p, a);
  });
  if (onPage) {
    var again = document.querySelector('.pg-open'), p1 = pageLink(location.href);
    document.body.classList.add(p1 ? 'pg-ok' : 'pg-bad');
    if (again && p1) again.addEventListener('click', function () { buzz(); solo(p1, again); });
    if (p1) solo(p1);
  }

  // A shared link opens the search it was made from, with the passage that was shared first.
  // Inside another site's frame, or in a window another page opened, it waits for a click: otherwise a page could
  // make its visitors run searches against their own daily limit.
  var m = location.hash.match(/^#q=([^&]+)/);
  if (m) {
    var q0 = '';
    try { q0 = decodeURIComponent(m[1]).slice(0, 500); } catch (e) { q0 = ''; }
    var p0 = /&p=(P\d{6,14})(?:&|$)/.exec(location.hash), held = false;
    try { held = window.top !== window.self || !!window.opener; } catch (e) { held = true; }
    if (p0 && q0.trim()) sent = { q: q0.trim(), ref: p0[1] };
    if (q0) { open(q0); if (!held) run(q0); }
  }
})();
