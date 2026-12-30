// Browse page: loads catalog.json (served from this site), then searches, filters
// and lists it in the browser. Nothing is sent anywhere.
// Sorted by author, the list reads like shelves: a letter, each author with their works under them. A work opens
// into a card in place (editions, full titles, where the text came from). Order and filters fold into one menu
// that grows out of the icon in the box.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var input = $('q'), toggle = $('opts-toggle'), bar = document.querySelector('.finder-bar'), menu = $('opts');
  var list = $('works'), count = $('count'), more = $('more'), az = $('az'), onChips = $('on-chips');
  var headEls = [], pinnedH = 0;
  var clearBtn = $('q-clear'), suggest = $('suggest'), cards = $('authors'), notice = $('notice'), inbooks = $('inbooks'), startEl = $('start'), bookEl = $('book'), whenEl = $('when'), also = $('also'), modeEl = $('mode'), box = document.querySelector('.fd-box');
  var PAGE = 150;
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').concat('#');
  var TYPES = { book: 'Books', commentary: 'Commentaries', creed: 'Creeds', confession: 'Confessions', catechism: 'Catechisms', hymnal: 'Hymnals' };
  var KIND = { commentary: 'Commentary', creed: 'Creed', confession: 'Confession', catechism: 'Catechism', hymnal: 'Hymnal' };
  var SORTS = [['best', 'Best match'], ['author', 'By author'], ['title', 'By title'], ['year', 'Oldest'], ['year-desc', 'Newest']];
  // When the writer wrote: a later edition or translation counts in its writer's century (Augustine in an 1887
  // translation is "Before 600"), from the year the writer died in the catalog's author notes.
  var PERIODS = [
    ['ancient', 'Before 600', function (y) { return y < 600; }],
    ['medieval', '600 to 1500', function (y) { return y >= 600 && y < 1500; }],
    ['1500', '1500s', function (y) { return y >= 1500 && y < 1600; }],
    ['1600', '1600s', function (y) { return y >= 1600 && y < 1700; }],
    ['1700', '1700s', function (y) { return y >= 1700 && y < 1800; }],
    ['1800', '1800s', function (y) { return y >= 1800 && y < 1900; }],
    ['1900', '1900s', function (y) { return y >= 1900; }],
    ['none', 'No year', null]
  ];
  // Each work's tradition as the catalog gives it, in rough order of history. Works with none show under no chip.
  var TRADS = ['Church Fathers', 'Medieval', 'Catholic', 'Orthodox and Eastern', 'Lutheran', 'Reformed', 'Anglican',
    'Puritan', 'Presbyterian', 'Congregational', 'Baptist', 'Anabaptist', 'Moravian', 'Quaker', 'Methodist', 'Holiness',
    'Pentecostal', 'Restorationist', 'Brethren', 'Unitarian', 'Other Christian', 'Jewish', 'Philosophy and classics', 'Other'];
  var MAIN_TRADS = ['Church Fathers', 'Catholic', 'Lutheran', 'Reformed', 'Anglican', 'Puritan', 'Presbyterian', 'Baptist',
    'Methodist'];
  // Each work's subject as the catalog gives it. The eight largest show; the rest wait behind "More".
  var SUBJS = ['Sermons', 'Theology', 'Bible commentary', 'Devotion and prayer', 'Church history and lives',
    'Controversy and apologetics', 'Christian life and society', 'Hymns and poetry', 'Creeds and catechisms',
    'Church records and order', 'Bibles and study helps', 'Literature and philosophy', 'Other'];
  var MAIN_SUBJS = SUBJS.slice(0, 8);
  var SPRING = 'cubic-bezier(.25, .9, .3, 1)', EASE = 'cubic-bezier(.22, .9, .25, 1)';
  var OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
  var MAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg>';
  var BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/></svg>';
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // works: one row of the catalog per edition. units: what the list shows, one per work, with
  // its editions (same author, kind and title) folded together.
  var works = [], authorNotes = {}, titlesVersion = '';
  var units = [];
  var authorCount = {}, authorKey = {}, surnameKey = {}, authorNames = [];
  var vocab = Object.create(null), vocabList = [];   // folded word -> { n, word }, for "did you mean"
  var matches = [], items = [], shown = 0, words = [], scores = null;
  var authorFilter = '', sortChosen = false, corrected = '';
  // Where the words are looked for: 'titles' (this list, in the browser) or 'in' (the text of the books, by the server).
  // Words that match no title go inside the books by themselves (modeAuto); a tap on the switch settles it.
  var mode = 'titles', modeAuto = false, bookFilter = -1, bookIds = {}, before = null;
  var sortV = 'author', typeV = '', periodV = '', tradV = '', subjV = '';

  // A light tap on phones that have one. Android: a short vibration (ms; longer is firmer). iPhone (Safari 18+): the
  // tick a switch gives when it flips; one hidden switch is kept and flipped, so a fast drag down the letters can
  // tick on every one without building anything. Nothing on computers.
  // The switch is built when the page loads: built inside the first touch on the letters, an iPhone dropped that touch.
  var tick = null;
  if (!calm && !navigator.vibrate && matchMedia('(pointer: coarse)').matches) {
    try {
      tick = document.createElement('label');
      var sw = document.createElement('input');
      sw.type = 'checkbox'; sw.setAttribute('switch', ''); sw.tabIndex = -1;
      tick.setAttribute('aria-hidden', 'true');
      tick.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      tick.appendChild(sw); document.body.appendChild(tick);
    } catch (e) { tick = null; }
  }
  function buzz(ms) {
    if (calm) return;
    try {
      if (navigator.vibrate) { navigator.vibrate(ms || 8); return; }
      if (tick) tick.click();
    } catch (e) { /* no tap */ }
  }

  // ---------- text matching ----------
  // Lower case, no accents, and the usual old-spelling variants folded together:
  // vv = w, v = u, j = i, doubled letters single (not in a volume's number: II is not I), and a final e dropped.
  // Folded a word at a time, and each word only once while the list is prepared: the same words come back in title
  // after title, and folding whole titles kept a phone busy for seconds before it could show anything.
  var folded = new Map();
  function fold(s) {
    var out = '', toks = String(s).split(/\s+/);
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (!t) continue;
      var f = folded.get(t);
      if (f === undefined) { f = foldWord(t); folded.set(t, f); }
      if (f) out += out ? ' ' + f : f;
    }
    return out;
  }
  function foldWord(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9Ͱ-Ͽ֐-׿]+/g, ' ')
      .replace(/vv/g, 'w').replace(/v/g, 'u').replace(/j/g, 'i')
      .replace(/\b[iux]+\b|([a-z])\1+/g, function (m, c) { return c || m; })
      .replace(/(\w{3,})e\b/g, '$1').trim();
  }
  // Every word of the query must begin a word of the text ("sin" finds "sinners", not "business").
  function has(key, w) { return key.indexOf(' ' + w) >= 0; }
  // A word names an author when it is a whole word of the name, or five letters or more of one:
  // "owen" and "spurg" name authors; "sin" does not name Elsie Singmaster.
  // The start of a well-represented author's surname counts too: "bax" names Richard Baxter.
  function names(author, w) {
    var k = authorKey[author];
    return k.indexOf(' ' + w + ' ') >= 0 || (w.length >= 5 && has(k, w)) ||
      (w.length >= 3 && authorCount[author] >= 5 && has(surnameKey[author], w));
  }
  function num(n) { return n.toLocaleString('en-US'); }
  function plural(n, one, many) { return num(n) + ' ' + (n === 1 ? one : many); }
  // A name that is only initials ("B. A.") is filed under Other, not at the front of the list.
  function initial(s) {
    if (/^([^\s.]\.)*[^\s.]\.?$/.test(s)) return '#';
    var c = s.normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase();
    return c >= 'A' && c <= 'Z' ? c : '#';
  }
  function noArticle(s) { return s.replace(/^(the|a|an)\s+/i, ''); }
  // The catalog sorts authors by last name, ignoring brackets and Jr/Sr (books repo tools/build_catalog.py).
  // A church, a government or a society is filed by the first word of its name (the catalog says which they are).
  var bodies = {};
  function surnameOf(author) {
    if (bodies[author]) return author.replace(/^The /, '');
    var toks = author.replace(/\(.*?\)/g, '').replace(/\b(Jr|Sr)\.?$/, '').trim().split(/\s+/);
    return toks.length ? toks[toks.length - 1] : '';
  }
  function shownTitle(i) { return works[i][6] || works[i][1]; }
  // The volume or part a title names and its short title leaves out, as "Volume II", or null.
  // Its key gives the number in figures: Volume 1 and Volume I are the same volume.
  function volumeIn(title, short) {
    var m = /\b(vol|part|tome)(?:ume|\.)?\s*0*(\d+|[ivxl]+)\b/i.exec(title);
    if (!m || /\b(vol(ume)?|part|tome)\b/i.test(short)) return null;
    var kind = ({ v: 'Volume ', p: 'Part ', t: 'Tome ' })[m[1].charAt(0).toLowerCase()], no = m[2].toUpperCase(), R = { I: 1, V: 5, X: 10, L: 50 }, n = 0;
    if (/\d/.test(no)) n = +no;
    else for (var j = 0; j < no.length; j++) n += R[no[j]] < R[no[j + 1]] ? -R[no[j]] : R[no[j]];
    return { label: kind + no, key: kind + n };
  }
  function letterOf(u) { return sortV === 'title' ? initial(noArt(units[u])) : units[u].letter; }
  // The title without its "The" or "A", worked out when first asked for.
  function noArt(u) { return u.titleNoArt === undefined ? (u.titleNoArt = noArticle(u.title)) : u.titleNoArt; }
  var byTitle = (function () {
    var c = window.Intl && Intl.Collator ? new Intl.Collator().compare : function (a, b) { return a.localeCompare(b); };
    return function (a, b) { return c(noArt(units[a]), noArt(units[b])); };
  })();
  function periodOfYear(y) {
    for (var k = 0; k < PERIODS.length; k++) {
      if (PERIODS[k][2] === null ? isNaN(y) : (!isNaN(y) && PERIODS[k][2](y))) return PERIODS[k][0];
    }
    return 'none';
  }

  // Wrap the words that matched in <mark>, by folding each word of the text.
  function highlighted(text, ws) {
    ws = ws || words;
    var frag = document.createDocumentFragment();
    if (!ws.length) { frag.appendChild(document.createTextNode(text)); return frag; }
    text.split(/(\s+)/).forEach(function (part) {
      var toks = fold(part).trim().split(' ');
      var hit = toks[0] && ws.some(function (w) { return toks.some(function (t) { return t.indexOf(w) === 0; }); });
      if (hit) { var m = document.createElement('mark'); m.textContent = part; frag.appendChild(m); }
      else frag.appendChild(document.createTextNode(part));
    });
    return frag;
  }

  // ---------- building the units ----------
  var vocabSeen = new Map();
  function addVocab(text) {
    text.split(/[^\wÀ-ɏ'-]+/).forEach(function (raw) {
      var v = vocabSeen.get(raw);
      if (v === undefined) {
        v = null;
        var w = raw.replace(/^['-]+|['-]+$/g, '').toLowerCase();
        if (w.length >= 3 && !/\d/.test(w)) {
          var f = foldWord(w);
          if (f && f.indexOf(' ') < 0) v = vocab[f] || (vocab[f] = { n: 0, word: w });
        }
        vocabSeen.set(raw, v);
      }
      if (v) v.n++;
    });
  }
  // First only what the list needs to be drawn: the editions of a work folded together, its writer, year and letter.
  // The search words of each work (index) come after, a slice at a time, so the page is on screen and scrolls at once.
  function build(data) {
    works = data.works;
    authorNotes = data.authors || {};
    (data.bodies || []).forEach(function (a) { bodies[a] = true; });
    titlesVersion = data.titles || '';
    var byKey = new Map(), surnames = {}, letters = {}, keys = [], vols = [], volOf = new Map(), i, k;
    // Works whose short titles are the same but whose titles name different volumes (Müller's Narrative, parts 1 to 4)
    // are not editions of one book: each keeps its volume in its title.
    for (i = 0; i < works.length; i++) {
      k = keys[i] = works[i][0] + '|' + works[i][3] + '|' + fold(noArticle(shownTitle(i).replace(/…$/, '')));
      var v = vols[i] = works[i][6] ? volumeIn(works[i][1], works[i][6]) : null;
      if (v) volOf.set(k, volOf.has(k) && volOf.get(k) !== v.key ? '*' : v.key);
    }
    for (i = 0; i < works.length; i++) {
      var w = works[i], t = shownTitle(i);
      k = keys[i];
      if (vols[i] && volOf.get(k) === '*') { k += '|' + vols[i].key; t += ', ' + vols[i].label; }
      var at = byKey.get(k);
      if (at === undefined) {
        byKey.set(k, at = units.length);
        units.push({ ed: [], author: w[0] || 'Unknown author', title: t, type: w[3], years: [], periods: {}, ids: [] });
      }
      units[at].ed.push(i);
    }
    units.forEach(function (u, ui) {
      var died = (authorNotes[u.author] || [])[2], lo = Infinity, hi = -Infinity;
      u.trad = works[u.ed[0]][7] || '';
      if (u.trad === 'Roman Catholic') u.trad = 'Catholic'; // a catalog.json cached from before 2026-12-18
      u.subj = works[u.ed[0]][8] || '';
      u.ed.forEach(function (i) {
        var y = parseInt(works[i][2], 10), id = works[i][9];
        u.years.push(y);
        if (y < lo) lo = y;
        if (y > hi) hi = y;
        // A later edition, or one with no year, counts in the writer's lifetime.
        u.periods[periodOfYear(typeof died === 'number' && (isNaN(y) || y > died) ? died : y)] = true;
        if (id) { u.ids.push(id); bookIds[id] = ui; }
      });
      u.year = lo === Infinity ? NaN : lo;
      u.yearText = lo === Infinity ? '' : hi > lo ? lo + '+' : String(lo);
      if (!authorCount.hasOwnProperty(u.author)) {
        authorCount[u.author] = 0;
        letters[u.author] = initial(surnames[u.author] = surnameOf(u.author));
      }
      authorCount[u.author]++;
      u.last = surnames[u.author];
      u.letter = letters[u.author];
    });
    authorNames = Object.keys(authorCount);
  }
  // The words of each work, for searching. Done in slices once the list is on screen; the first search finishes what
  // is left at once.
  var indexed = 0, indexTimer = 0;
  function indexUnit(u) {
    if (authorKey[u.author] === undefined) {
      var fa = fold(u.author);   // "J. C. Ryle" is found by "JC Ryle" too
      authorKey[u.author] = ' ' + fa + ' ' + (/\b[a-z] [a-z]\b/.test(fa) ? fa.replace(/\b([a-z]) (?=[a-z]\b)/g, '$1') + ' ' : '');
      surnameKey[u.author] = ' ' + fold(u.last);
    }
    u.aKey = authorKey[u.author];
    u.surname = surnameKey[u.author];
    var titles = '', years = '';
    u.ed.forEach(function (i) { titles += shownTitle(i) + ' ' + works[i][1] + ' '; years += works[i][2] + ' '; });
    u.tKey = ' ' + fold(titles) + ' ';
    u.key = u.aKey + u.tKey + ' ' + fold(years + u.type) + ' ';
    u.titleKey = ' ' + fold(noArt(u)) + ' ';
  }
  function index() {
    if (indexed >= units.length) return;
    clearTimeout(indexTimer);
    while (indexed < units.length) indexUnit(units[indexed++]);
    folded.clear();
    indexTimer = setTimeout(vocabSlice, 600);
  }
  function indexSlice() {
    if (indexed >= units.length) return;
    var till = performance.now() + 10;
    while (indexed < units.length && performance.now() < till) for (var n = 0; n < 40 && indexed < units.length; n++) indexUnit(units[indexed++]);
    if (indexed >= units.length) { folded.clear(); indexTimer = setTimeout(vocabSlice, 50); return; }
    indexTimer = setTimeout(indexSlice, 6);
  }
  // Every word in the list, for "did you mean": after the index, in slices too; a search that finds nothing before
  // then finishes it.
  var worded = 0;
  function addWork(i) { addVocab(works[i][0] + ' ' + shownTitle(i) + ' ' + works[i][1]); }
  function vocabDone() { if (!vocabList.length) { vocabList = Object.keys(vocab); vocabSeen = null; } }
  function vocabSlice() {
    if (vocabList.length) return;
    var till = performance.now() + 10;
    while (worded < works.length && performance.now() < till) for (var n = 0; n < 40 && worded < works.length; n++) addWork(worded++);
    if (worded >= works.length) vocabDone(); else setTimeout(vocabSlice, 6);
  }
  function allWords() {
    while (worded < works.length) addWork(worded++);
    vocabDone();
  }

  // ---------- scoring ----------
  // Higher is better: the author's own books first, then titles that begin with or contain the words.
  function score(u, ws) {
    var s = 0, inAuthor = 0;
    ws.forEach(function (w) {
      if (names(u.author, w)) {
        inAuthor++; s += 30; if (has(u.surname, w)) s += 10;
      } else if (has(u.tKey, w) || has(u.aKey, w)) s += 10;
    });
    // An author's own books come in title order, those with more editions in the library (usually
    // the better known) a little ahead. Other matches: the words as a phrase, then the shorter title.
    if (inAuthor === ws.length) return s + 100 + Math.min(u.ed.length - 1, 3);
    var phrase = ' ' + ws.join(' ');
    if (u.titleKey.indexOf(phrase) === 0) s += 40;
    else if (ws.length > 1 && u.titleKey.indexOf(phrase) >= 0) s += 25;
    return s - Math.min(u.title.length, 200) / 50;
  }

  // ---------- "did you mean" ----------
  // Edit distance (a swap of neighbours counts as one), giving up once it passes max.
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = [], prev = [], cur;
    for (var j = 0; j <= b.length; j++) prev[j] = j;
    for (var i = 1; i <= a.length; i++) {
      cur = [i];
      var best = i;
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v;
        if (v < best) best = v;
      }
      if (best > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }
  function knownPrefix(w) {
    for (var k = 0; k < vocabList.length; k++) if (vocabList[k].indexOf(w) === 0) return true;
    return false;
  }
  // The query with each unknown word replaced by the nearest word in the list, or '' if none.
  // The first try leaves alone any word that begins a known word; the second (strict) try
  // only words that are known words ("mathew henri" -> "mathew henry").
  // No guess at a word under five letters ("UMC" is not "vice"), and of words equally near, a writer's name first.
  var nameWords = null;
  function inNames(c) {
    if (!nameWords) {
      nameWords = new Map();
      authorNames.forEach(function (n) {
        if (n !== 'Unknown author') fold(n).split(' ').forEach(function (x) { nameWords.set(x, (nameWords.get(x) || 0) + authorCount[n]); });
      });
    }
    return nameWords.get(c) || 0;
  }
  function correction(raw, strict) {
    allWords();
    var changed = false;
    var out = raw.trim().split(/\s+/).map(function (part) {
      var w = fold(part).trim();
      if (!w || w.indexOf(' ') >= 0 || w.length < 5 || (strict ? vocab[w] : knownPrefix(w))) return part;
      var max = w.length <= 7 ? 1 : 2, best = null, bestD = max + 1;
      vocabList.forEach(function (c) {
        if (c === w) return;
        var d = distance(w, c, bestD);
        if (d < bestD || (d === bestD && best && (inNames(c) - inNames(best) || vocab[c].n - vocab[best].n) > 0)) { bestD = d; best = c; }
      });
      if (!best || bestD > max) return part;
      changed = true;
      return vocab[best].word;
    });
    return changed ? out.join(' ') : '';
  }
  // Last try: change one word at a time to a near, common word, keeping the change that finds
  // the most ("mathew henri": both are words, but no work has both).
  function correctionOne(raw) {
    var parts = raw.trim().split(/\s+/), best = '', bestN = 0;
    for (var k = 0; k < parts.length; k++) {
      var w = fold(parts[k]).trim();
      if (w.length < 5 || w.indexOf(' ') >= 0) continue;
      var max = w.length <= 7 ? 1 : 2;
      var near = vocabList.filter(function (c) { return c !== w && Math.abs(c.length - w.length) <= max && distance(w, c, max) <= max; })
        .sort(function (a, b) { return vocab[b].n - vocab[a].n; }).slice(0, 5);
      for (var j = 0; j < near.length; j++) {
        var tryParts = parts.slice();
        tryParts[k] = vocab[near[j]].word;
        var n = textMatches(fold(tryParts.join(' ')).split(/\s+/).filter(Boolean)).length;
        if (n > bestN) { bestN = n; best = tryParts.join(' '); }
      }
    }
    return best;
  }

  // ---------- rendering ----------
  function cell(cls, content) {
    var s = document.createElement('span');
    s.className = cls;
    if (typeof content === 'string') s.textContent = content; else s.appendChild(content);
    return s;
  }
  function shelves() { return sortV === 'author' && !authorFilter; }
  // A work: its title set like a book's, the year to the right, and under it (when the author isn't already the
  // shelf it sits on) who wrote it, its kind and how many editions.
  function row(ui) {
    var u = units[ui];
    var li = document.createElement('li');
    li.className = 'w';
    li.appendChild(cell('w-t', highlighted(u.title)));
    li.appendChild(cell('w-year', u.yearText || '–'));
    var by = document.createElement('span');
    by.className = 'w-by';
    var bits = [];
    if (!shelves() && !authorFilter) by.appendChild(cell('w-who-n', highlighted(u.author)));
    if (KIND[u.type] && !typeV) bits.push(KIND[u.type]);
    if (u.ed.length > 1) bits.push(u.ed.length + ' editions');
    if (bits.length) by.appendChild(document.createTextNode((by.firstChild ? ' · ' : '') + bits.join(' · ')));
    if (by.firstChild) li.appendChild(by);
    li.dataset.u = ui;
    li.tabIndex = -1;
    li.setAttribute('aria-expanded', 'false');
    return li;
  }
  function header(L) {
    var li = document.createElement('li');
    li.className = 'letter';
    li.id = 'letter-' + (L === '#' ? 'other' : L);
    li.dataset.l = L;
    li.textContent = L === '#' ? 'Other' : L;
    return li;
  }
  // The start of an author's shelf: the name (which shows only their works), their dates, how many works.
  function shelf(it) {
    var name = it.a, li = document.createElement('li');
    li.className = 'shelf';
    li.dataset.l = it.L;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sh-name';
    b.dataset.author = name;
    b.textContent = name;
    b.setAttribute('aria-label', name + ': show only these works');
    li.appendChild(b);
    var note = authorNotes[name];
    if (note && note[0]) li.appendChild(cell('sh-dates', note[0]));
    if (authorCount[name] > 1) li.appendChild(cell('sh-n', authorCount[name] + ' works'));
    return li;
  }
  // On one author's shelf the letters say nothing (they are all the author's), so they go.
  // The page keeps room for the rows still to come, so it has its full length from the start and the scrollbar
  // never jumps back. Rows are drawn as you scroll, just ahead of you, on computers too: with the whole list on the
  // page (about 9,000 rows) every book opened made the browser lay out and repaint all of it, a quarter of a second
  // on a fast computer and a whole second on a slow one.
  // Watches the last row drawn; when it nears the screen, the next rows are drawn.
  var ahead = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    if (!dragging && es[es.length - 1].isIntersecting && shown < items.length) showMore();
  }, { rootMargin: '2000px 0px' }) : null;
  function grouped() { return sortV === 'title' || (sortV === 'author' && !authorFilter); }
  // The list is drawn as a window: items[start] to items[shown - 1] are on the page; room is kept above and below
  // for the rest, estimated from the average height of each kind of row drawn so far (letters, author names, works).
  // A letter far away is drawn from that letter on, not from the top: thousands of rows on the page make every
  // scroll and every jump slow in Safari. Rows above are drawn as you scroll back up to them.
  var KINDS = ['s', 'o', 'n'], hSum, hCnt, pre, headAt, start = 0;
  function kindOf(it) { return typeof it === 'string' ? 's' : typeof it === 'object' ? 'o' : 'n'; }
  // When the items change: counts of each kind up to each place, and the letter heading each item sits under.
  function resetMeasure() {
    if (!hSum) { hSum = { s: 0, o: 0, n: 0 }; hCnt = { s: 0, o: 0, n: 0 }; }   // averages carry over between searches
    pre = { s: new Int32Array(items.length + 1), o: new Int32Array(items.length + 1), n: new Int32Array(items.length + 1) };
    headAt = new Int32Array(items.length);
    var h = -1;
    for (var k = 0; k < items.length; k++) {
      var c = kindOf(items[k]);
      KINDS.forEach(function (x) { pre[x][k + 1] = pre[x][k] + (x === c ? 1 : 0); });
      if (c === 's') h = k;
      headAt[k] = h;
    }
  }
  function measure(kids) {   // rows just drawn
    for (var k = 0; k < kids.length; k++) { var c = kids[k].dataset.kind; if (c) { hSum[c] += kids[k].offsetHeight; hCnt[c]++; } }
  }
  function avgRow() { return hCnt && hCnt.n ? hSum.n / hCnt.n : 40; }
  function avgOf(c) { return hCnt[c] ? hSum[c] / hCnt[c] : (c === 's' ? 60 : avgRow()); }
  function span(a, b) {   // estimated height of items[a] to items[b - 1]
    return KINDS.reduce(function (h, c) { return h + (pre[c][b] - pre[c][a]) * avgOf(c); }, 0);
  }
  function rest() { return span(shown, items.length); }
  // The item at a height into the list (estimated): for a jump made with the scroll bar.
  function itemAtHeight(y) {
    var lo = 0, hi = items.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (span(0, mid + 1) <= y) lo = mid + 1; else hi = mid; }
    return Math.min(lo, items.length - 1);
  }
  function make(k) {
    var it = items[k], el = typeof it === 'string' ? header(it) : typeof it === 'object' ? shelf(it) : row(it);
    el.dataset.kind = kindOf(it);
    return el;
  }
  // Room below for the rows not drawn. The room above is set when the window starts afresh (rewindow) and is then
  // kept exact by the rows drawn above (showBefore) and let go (trim), so what is on screen never shifts.
  function pads() {
    list.style.paddingBottom = shown < items.length && shown ? Math.round(rest()) + 'px' : '';
  }
  // The window is kept to about this many rows. Rows well off screen are let go and their height kept as room,
  // so a long scroll doesn't pile thousands of rows onto the page again.
  function firstRow(el) { while (el && el.classList.contains('letter')) el = el.nextElementSibling; return el; }
  // Each side is trimmed only as rows are drawn on the other: rows just drawn ahead are never let go.
  var KEEP = 700, OFF = 3000;
  // Rows far under the screen, after scrolling up (from a far jump).
  function trimBelow() {
    if (dragging || shown - start <= KEEP) return;
    var kids = list.children, gone = [];
    for (var k = kids.length - 1; k > KEEP / 2 && kids[k].getBoundingClientRect().top > innerHeight + OFF; k--) gone.push(kids[k]);
    if (!gone.length) return;
    gone.forEach(function (el) { el.remove(); });
    shown -= gone.length;
    pads();
    if (ahead && list.lastElementChild) { ahead.disconnect(); ahead.observe(list.lastElementChild); }
    more.hidden = false;
    more.textContent = 'Show more (' + num(items.length - shown) + ' left)';
    headEls = Array.prototype.slice.call(list.querySelectorAll('li.letter'));
  }
  // Rows far over the screen, after scrolling down. Letter headings are skipped in the measuring (a pinned heading
  // reports where it sticks, not where it sits), and the heading of the letter on screen stays, as it is pinned.
  function trimAbove() {
    if (dragging || shown - start <= KEEP) return;
    var kids = list.children, n = kids.length, k;
    for (k = 0; k < n - KEEP / 2; k++) if (!kids[k].classList.contains('letter') && kids[k].getBoundingClientRect().bottom > -OFF) break;
    var cut = start + k;
    if (headAt[cut] >= start) cut = headAt[cut];
    if (cut - start < PAGE) return;
    var anchor = firstRow(kids[cut - start]);
    if (!anchor) return;
    var before = anchor.getBoundingClientRect().top, oldPad = parseFloat(list.style.paddingTop) || 0, h = 0;
    for (k = 0; k < cut - start; k++) h += kids[k].getBoundingClientRect().height;
    for (k = cut - start; k > 0; k--) list.firstElementChild.remove();
    start = cut;
    list.style.paddingTop = (oldPad + h) + 'px';
    var off = anchor.getBoundingClientRect().top - before;   // margins the heights left out
    if (Math.abs(off) > .5) list.style.paddingTop = (oldPad + h - off) + 'px';
    headEls = Array.prototype.slice.call(list.querySelectorAll('li.letter'));
  }
  // Start the window afresh at item k (a far jump).
  function rewindow(k, n) {
    k = Math.max(0, k);
    if (headAt[k] >= 0 && k - headAt[k] <= 300) k = headAt[k];   // from its letter, when near, so the letter is pinned
    list.textContent = '';
    start = shown = k;
    showMore(n);
    list.style.paddingTop = start > 0 ? Math.round(span(0, start)) + 'px' : '';
  }
  // Rows above the window, drawn as you scroll up to them. The page is moved by any difference between the room
  // that was kept and the rows' real height, so what is on screen stays still.
  function showBefore(n) {
    if (start <= 0) return;
    var s0 = Math.max(0, start - (n || PAGE)), frag = document.createDocumentFragment(), made = [];
    if (headAt[s0] >= 0 && s0 - headAt[s0] <= 300) s0 = headAt[s0];   // from its letter, when near, so the letter is pinned
    for (var k = s0; k < start; k++) { var el = make(k); made.push(el); frag.appendChild(el); }
    // A row already drawn holds the page still (not a letter heading: a pinned one reports where it sticks).
    // Heights are read unrounded: offsetHeight rounds each row, and over hundreds of rows that adds up.
    var anchor = firstRow(list.firstElementChild), before = anchor ? anchor.getBoundingClientRect().top : 0;
    var oldPad = parseFloat(list.style.paddingTop) || 0;
    list.insertBefore(frag, list.firstChild);
    measure(made);
    var h = made.reduce(function (t, el) { return t + el.getBoundingClientRect().height; }, 0);
    start = s0;
    var pad = start > 0 ? Math.max(0, oldPad - h) : 0;
    list.style.paddingTop = pad ? pad + 'px' : '';
    var moved = anchor ? anchor.getBoundingClientRect().top - before : pad + h - oldPad;
    if (Math.abs(moved) > .5) window.scrollBy(0, moved);
    headEls = Array.prototype.slice.call(list.querySelectorAll('li.letter'));
    trimBelow();
  }
  function showMore(n) {
    var frag = document.createDocumentFragment();
    // A page at a time in every order: thousands of rows on the page make every scroll slow on phones. The A to Z
    // bar draws as far as its letter when it is used (jump), and more is drawn as the list nears its end.
    var end = Math.min(shown + (n || PAGE), items.length), made = [];
    for (var k = shown; k < end; k++) { var el = make(k); made.push(el); frag.appendChild(el); }
    list.appendChild(frag);
    headEls = Array.prototype.slice.call(list.querySelectorAll('li.letter'));
    shown = end;
    measure(made);
    more.hidden = shown >= items.length;
    // Room is kept for the rows not drawn, so the page has its full length from the start.
    pads();
    if (ahead && list.lastElementChild) { ahead.disconnect(); if (shown < items.length) ahead.observe(list.lastElementChild); }
    trimAbove();
    more.textContent = 'Show more (' + num(items.length - shown) + ' left)';
    var first = list.querySelector('li[data-u]');
    if (first && !list.querySelector('li[tabindex="0"]')) first.tabIndex = 0;
  }

  // Where each book's text came from, named for people rather than as a web address.
  var SOURCES = [
    [/quod\.lib\.umich\.edu/, 'EEBO-TCP', 'Read it at EEBO-TCP (University of Michigan)'],
    [/ccel\.org/, 'CCEL', 'Read it at the Christian Classics Ethereal Library'],
    [/archive\.org/, 'Internet Archive', 'See the scanned book at the Internet Archive'],
    [/gutenberg\.org/, 'Project Gutenberg', 'Read it at Project Gutenberg'],
    [/standardebooks\.org/, 'Standard Ebooks', 'Read it at Standard Ebooks'],
    [/wikisource\.org/, 'Wikisource', 'Read it at Wikisource'],
    [/sefaria\.org/, 'Sefaria', 'Read it at Sefaria'],
    [/romans45\.org|spurgeon/, 'Spurgeon Archive', 'Read it at the Spurgeon Archive'],
    [/docsouth\.unc\.edu/, 'DocSouth', 'Read it at DocSouth (UNC)'],
    [/crosswire\.org/, 'CrossWire', 'Source: The CrossWire Bible Society'],
    [/tertullian\.org/, 'Tertullian Project', 'Read it at the Tertullian Project'],
    [/github\.com\/OpenGreekAndLatin/, 'Open Greek and Latin', 'Copied from the Open Greek and Latin project (files on GitHub)'],
    [/github\.com\/PerseusDL/, 'Perseus', 'Copied from the Perseus Digital Library (files on GitHub)'],
    [/github\.com\/srophe/, 'Digital Syriac Corpus', 'Copied from the Digital Syriac Corpus (files on GitHub)'],
    [/github\.com\/textcreationpartnership/, 'Text Creation Partnership', 'Copied from the Text Creation Partnership (files on GitHub)'],
    [/textcreationpartnership\.org/, 'Text Creation Partnership', 'Copied from the Text Creation Partnership, whose site this opens'],
    [/github\.com|githubusercontent/, 'GitHub', 'Source file on GitHub (for the technically minded)']
  ];
  // Addresses with no page to read the book on: a project's front page, a list of files, a download.
  var ONLY_FROM = /textcreationpartnership|sefaria\.org\/?$|github\.com|githubusercontent|crosswire\.org|\.docx?$/i;
  // [short name for the link, longer name for the tooltip and screen readers]
  function sourceLabel(url) {
    for (var k = 0; k < SOURCES.length; k++) if (SOURCES[k][0].test(url)) return [SOURCES[k][1], SOURCES[k][2]];
    var host = url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    return [host, 'Source: ' + host];
  }

  // Full titles as printed are in titles.json, fetched the first time a book is opened.
  var fullTitles = null, fullWaiting = null;
  function loadFullTitles() {
    if (fullTitles || !titlesVersion) return Promise.resolve(fullTitles);
    if (!fullWaiting) {
      fullWaiting = fetch('titles.json?v=' + encodeURIComponent(titlesVersion)).then(function (r) { return r.json(); })
        .then(function (d) { if (d.version === titlesVersion) fullTitles = d.full; return fullTitles; })
        .catch(function () { fullWaiting = null; return null; });
    }
    return fullWaiting;
  }
  function edition(i, u, many, whole) {
    var w = works[i], box = document.createElement('div');
    box.className = 'w-ed';
    box.dataset.w = w[9];
    if (many) box.appendChild(cell('w-ed-year', w[2] || 'No year'));
    var full = cell('w-full', '');
    var fill = function () {
      var t = (fullTitles && fullTitles[i]) || w[1];
      if (!many && t === u.title) t = '';
      full.textContent = t;
      full.hidden = !t;
    };
    fill();
    if (!fullTitles) loadFullTitles().then(fill);
    box.appendChild(full);
    if (w[10]) {
      box.dataset.ocr = '1';   // send.js marks it in My books too
      box.appendChild(cell('w-ocr', 'Read from a scan by computer. Expect some wrong words.'));
    }
    var links = document.createElement('div');
    links.className = 'w-links';
    var src = String(w[4] || '').trim().split(/\s/)[0];   // the address only, without any file list after it
    if (/^https?:\/\//i.test(src)) {   // web links only, as lookup.js does
      var a = document.createElement('a');
      a.href = src;
      a.target = '_blank';
      a.rel = 'noopener';
      a.className = 'w-src';
      var lab = sourceLabel(src);
      a.innerHTML = OPEN;
      a.appendChild(document.createTextNode((ONLY_FROM.test(src) ? 'Copied from ' + (/^(Text|Tert|Digital|CrossWire)/.test(lab[0]) ? 'the ' : '') : whole ? 'Read the whole book at ' : 'Read at ') + lab[0]));
      a.title = lab[1];
      links.appendChild(a);
    }
    if (w[5]) links.appendChild(cell('w-lic', w[5]));
    box.appendChild(links);
    return box;
  }
  function details(ui, whole) {
    var u = units[ui], box = document.createElement('div');
    box.className = 'w-more';
    var note = authorNotes[u.author];
    var who = document.createElement('p');
    who.className = 'w-who';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'w-auth';
    b.dataset.author = u.author;
    b.textContent = u.author;
    b.setAttribute('aria-label', u.author + ': show only these works');
    who.appendChild(b);
    if (note && note[0]) who.appendChild(cell('w-dates', note[0]));
    if (note && note[1]) who.appendChild(cell('w-note', note[1]));
    box.appendChild(who);
    var many = u.ed.length > 1;
    u.ed.slice().sort(function (a, b) { return (parseInt(works[a][2], 10) || 9999) - (parseInt(works[b][2], 10) || 9999); })
      .forEach(function (i) { box.appendChild(edition(i, u, many, whole)); });
    if (!whole && u.ids.length) {
      var s = document.createElement('button');
      s.type = 'button';
      s.className = 'w-src w-in';
      s.innerHTML = MAG;
      s.appendChild(document.createTextNode('Search inside this book'));
      s.addEventListener('click', function (e) { e.stopPropagation(); buzz(); openBook(ui, true); });
      box.querySelector('.w-links').insertBefore(s, box.querySelector('.w-links').firstChild);
    }
    return box;
  }

  // One book open at a time. The one open before closes at once; if it was above, the page is moved by what it
  // gave back, so the book just clicked stays under the pointer.
  function closeOthers(li) {
    Array.prototype.forEach.call(list.querySelectorAll('li.w.open'), function (o) {
      if (o === li) return;
      var above = o.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING, before = li.getBoundingClientRect().top;
      o.classList.remove('open');
      o.setAttribute('aria-expanded', 'false');
      if (above) { var moved = li.getBoundingClientRect().top - before; if (Math.abs(moved) > .5) window.scrollBy(0, moved); }
    });
  }
  // Opening a work turns its row into a card in place: the details rise in under the title and the rows below
  // glide down to make room (moved with transforms, so the long list is not laid out again on every frame).
  function toggleRow(li, open) {
    var was = li.classList.contains('open');
    if (open === undefined) open = !was;
    if (open === was) return;
    if (open) closeOthers(li);
    var still = calm || !li.animate, below = [], h0 = 0;
    if (!still) {
      // The rows below that are on screen; they all move by the same amount, so one measure is enough.
      var bottom = window.innerHeight;
      for (var n = li.nextElementSibling, k = 0; n && k < 30; n = n.nextElementSibling, k++) {
        below.push(n);
        if (n.getBoundingClientRect().top > bottom) break;
      }
      h0 = li.offsetHeight + parseFloat(getComputedStyle(li).marginTop) + parseFloat(getComputedStyle(li).marginBottom);
    }
    if (open && !li.querySelector('.w-more')) li.appendChild(details(+li.dataset.u));
    li.classList.toggle('open', open);
    li.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (still) return;
    var cs = getComputedStyle(li), d = h0 - (li.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom));
    if (Math.abs(d) > 1) below.forEach(function (n) {
      n.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 280, easing: EASE });
    });
    if (open) {
      li.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 200, easing: EASE });
      li.querySelector('.w-more').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, delay: 40, easing: EASE, fill: 'backwards' });
    }
  }

  // ---------- author cards ----------
  // Authors the words name ("owen"), or with loose set, whose names the words merely begin ("bax").
  function authorsMatching(ws, loose) {
    if (!ws.length || ws.join('').length < (loose ? 2 : 3)) return [];
    index();
    return authorNames.filter(function (a) {
      return ws.every(function (w) { return has(authorKey[a], w); }) && (loose || ws.some(function (w) { return names(a, w); }));
    }).sort(function (a, b) { return authorCount[b] - authorCount[a]; });
  }
  // An author the search names, as the front of their shelf: name, dates, who they were, how many works.
  // The arrow shows only their works; once on their shelf, the cross goes back to everyone.
  function card(name, on) {
    var box = document.createElement(on ? 'div' : 'button');
    box.className = 'author-card' + (on ? ' on' : '');
    if (!on) {
      box.type = 'button';
      box.setAttribute('aria-label', 'Show only the works of ' + name);
      box.addEventListener('click', function () { buzz(); setAuthor(name); });
    }
    var text = document.createElement('span');
    text.className = 'ac-text';
    var h = cell('ac-name', on ? document.createTextNode(name) : highlighted(name));
    var note = authorNotes[name];
    if (note && note[0]) h.appendChild(cell('ac-dates', note[0]));
    text.appendChild(h);
    text.appendChild(cell('ac-note', (note && note[1] ? note[1] + ' · ' : '') + plural(authorCount[name], 'work', 'works')));
    box.appendChild(text);
    if (on) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ac-btn';
      b.innerHTML = CLOSE;
      b.setAttribute('aria-label', 'Show all authors');
      b.title = 'Show all authors';
      b.addEventListener('click', function () { buzz(); if (history.state && history.state.pick) history.back(); else setAuthor(''); });
      box.appendChild(b);
    } else {
      box.appendChild(cell('ac-btn', ''));
      box.lastChild.innerHTML = ARROW;
    }
    return box;
  }
  function showCards(ws) {
    cards.textContent = '';
    if (authorFilter) { cards.appendChild(card(authorFilter, true)); cards.hidden = false; return; }
    if (inside()) { cards.hidden = true; return; }
    var found = authorsMatching(ws);
    // Only when the search clearly names someone: one, two or three authors, not "john".
    if (!found.length || found.length > 3) { cards.hidden = true; return; }
    found.slice(0, 2).forEach(function (a) { cards.appendChild(card(a, false)); });
    cards.hidden = false;
  }
  function setAuthor(name, keep) {
    if (name) index();
    if (name && !keep && name !== authorFilter) step();
    authorFilter = name;
    bookFilter = -1;
    if (name && !keep) setMode('titles');
    if (name && !keep) {
      // The words that found the author have done their work; keep only any that narrow the list.
      input.value = input.value.split(/\s+/).filter(function (p) {
        var w = fold(p).trim();
        return w && !has(authorKey[name], w);
      }).join(' ');
    }
    closeSuggest();
    update();
    if (!name && !inside()) input.focus();
  }

  // ---------- one book ----------
  // A book opened from the shelf, a passage or the list: its title page and details at the top, and the box searches
  // inside it. The cross (or Back) returns to the page as it was.
  function openBook(ui, focus) {
    var u = units[ui];
    if (!u) return;
    if (bookFilter < 0) {
      before = { q: input.value, mode: mode, auto: modeAuto, author: authorFilter, type: typeV, period: periodV, trad: tradV, subj: subjV, y: window.scrollY, asked: inside() };
      step({ book: 1 });
    }
    if (!inside()) input.value = '';   // words that found a title say nothing inside it; words asked of the books are kept
    bookFilter = ui; authorFilter = ''; typeV = periodV = tradV = subjV = '';
    setMenu(false); closeSuggest();
    drawBook(ui);
    update();
    window.scrollTo(0, 0);
    if (focus && !matchMedia('(pointer: coarse)').matches) input.focus({ preventScroll: true });
  }
  function closeBook() {
    if (bookFilter < 0) return;
    var b = before || { q: '', mode: 'titles', y: 0 };
    bookFilter = -1; before = null;
    input.value = b.q; mode = b.mode; modeAuto = !!b.auto; authorFilter = b.author || ''; typeV = b.type || ''; periodV = b.period || ''; tradV = b.trad || ''; subjV = b.subj || '';
    update(true);
    window.scrollTo(0, b.y);
  }
  function drawBook(ui) {
    var u = units[ui];
    bookEl.textContent = '';
    var pic = u.ids.map(function (id) { return startEl.querySelector('[data-book="' + id + '"] img'); }).filter(Boolean)[0];
    if (pic) {
      var im = document.createElement('img');
      im.src = pic.src; im.width = 300; im.height = 468; im.className = 'bk-pic'; im.alt = 'Title page';
      bookEl.appendChild(im);
    }
    var text = document.createElement('div');
    text.className = 'bk-text';
    var h = document.createElement('h2');
    h.textContent = u.title.replace(/…$/, '');
    text.appendChild(h);
    text.appendChild(details(ui, true));
    bookEl.appendChild(text);
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'ac-btn'; x.innerHTML = CLOSE; x.title = 'Back to all the books';
    x.setAttribute('aria-label', 'Back to all the books');
    x.addEventListener('click', function () { buzz(); if (history.state && history.state.book) history.back(); else closeBook(); });
    bookEl.appendChild(x);
    bookEl.dataset.ids = u.ids.join(',');
  }
  bookEl.addEventListener('click', function (e) { var who = e.target.closest('[data-author]'); if (who) { buzz(); input.value = ''; setAuthor(who.dataset.author); } });
  window.addEventListener('popstate', function (e) {
    if (!units.length) return;
    if (bookFilter >= 0 && before && !(e.state && e.state.book)) { closeBook(); return; }
    if (location.search === savedQs) return;   // the search panel's own step, not this page's
    authorFilter = typeV = periodV = tradV = subjV = ''; bookFilter = -1; sortV = 'author'; sortChosen = false;
    setMode('titles'); setMenu(false); closeSuggest();
    loadState(); update(true);
    window.scrollTo(0, (e.state && e.state.y) || 0);
  });
  // Opening a book, a writer or a subject is a step Back undoes: the list as it was, at the place it was left.
  function step(s) {
    try {
      history.replaceState(Object.assign({}, history.state, { y: Math.round(window.scrollY) }), '');
      history.pushState(s || { pick: 1 }, '');
    } catch (e) { /* the crosses still work */ }
  }

  // ---------- titles, or inside the books ----------
  function inside() { return mode === 'in' || bookFilter >= 0; }
  function setMode(m, auto) { mode = m; modeAuto = !!auto; }
  modeEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mode]');
    if (!b || b.dataset.mode === mode) return;
    buzz(); setMode(b.dataset.mode); closeSuggest(); setMenu(false); update();
    if (!input.value && !matchMedia('(pointer: coarse)').matches) input.focus();
  });
  function drawMode() {
    var on = inside(), first = authorFilter && authorFilter.length < 28 ? authorFilter : '';
    Array.prototype.forEach.call(modeEl.children, function (b) { b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'); });
    modeEl.hidden = bookFilter >= 0;
    document.body.classList.toggle('br-book', bookFilter >= 0);
    input.placeholder = bookFilter >= 0 ? 'Search inside this book' : first ? (on ? 'Search inside ' + first + '’s books' : 'A title by ' + first) : on ? 'A topic or a line you remember' : 'An author or a title';
    startEl.hidden = on || !!(input.value.trim() || authorFilter || typeV || periodV || tradV || subjV || sortV !== 'author');
    bookEl.hidden = bookFilter < 0;
  }
  // The centuries as a row over the passages: one tap asks the same words of another time.
  function drawWhen(pc) {
    whenEl.hidden = !(mode === 'in' && bookFilter < 0 && !authorFilter && input.value.trim().length >= 3);
    var at = whenEl.scrollLeft;
    whenEl.textContent = '';
    if (whenEl.hidden) return;
    whenEl.appendChild(chip('Any time', null, !periodV, false, function () { periodV = ''; update(); }));
    PERIODS.forEach(function (p) {
      if (p[0] === 'none') return;
      whenEl.appendChild(chip(p[1], null, periodV === p[0], !pc[p[0]] && periodV !== p[0], function () { periodV = p[0]; update(); }));
    });
    whenEl.scrollLeft = at;
  }
  // With titles found, the same words can still be looked for inside the books: one line above the list.
  function drawAlso() {
    var raw = input.value.trim();
    also.hidden = inside() || raw.length < 3 || !matches.length;
    also.textContent = '';
    if (also.hidden) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = BOOK;
    var t = cell('', 'Look inside the books for ');
    t.appendChild(cell('sg-q', '“' + raw + '”'));
    b.appendChild(t);
    b.addEventListener('click', function () { buzz(); setMode('in'); update(); });
    also.appendChild(b);
  }

  // ---------- filtering ----------
  function sorted(arr) {
    var mode = sortV;
    var copy = arr.slice();
    if (mode === 'best' && scores) {
      copy.sort(function (a, b) { return (scores[b] - scores[a]) || byTitle(a, b); });
    } else if (mode === 'title') {
      copy.sort(byTitle);
    } else if (mode === 'year' || mode === 'year-desc') {
      var dir = mode === 'year' ? 1 : -1;
      copy.sort(function (a, b) {
        var ya = units[a].year, yb = units[b].year;
        if (isNaN(ya) && isNaN(yb)) return a - b;
        if (isNaN(ya)) return 1;
        if (isNaN(yb)) return -1;
        return ((ya - yb) * dir) || (a - b);
      });
    }
    // Kept together by letter, in the order of the strip: a writer the catalog has under another letter (Anselm of
    // Canterbury among the A's) would start a second C there. Names and titles that don't start with a letter go last.
    if (mode === 'author' || mode === 'title') {
      var by = {};
      copy.forEach(function (u) { var L = letterOf(u); (by[L] || (by[L] = [])).push(u); });
      copy = [].concat.apply([], LETTERS.map(function (L) { return by[L] || []; }));
    }
    return copy;
  }
  // Typing on ("owe", "owen") only narrows what the letters before found, so only those are looked through.
  var last = null;
  function textMatches(ws) {
    var hits = [], from = null, n = units.length;
    if (ws.length) {
      index();
      if (last && last.author === authorFilter && last.ws.length <= ws.length && last.ws.every(function (w, i) { return ws[i].indexOf(w) === 0; })) {
        from = last.hits; n = from.length;
      }
    }
    for (var i = 0; i < n; i++) {
      var u = from ? from[i] : i;
      if (authorFilter && units[u].author !== authorFilter) continue;
      var k = units[u].key, ok = true;
      for (var j = 0; j < ws.length; j++) { if (!has(k, ws[j])) { ok = false; break; } }
      if (ok) hits.push(u);
    }
    if (ws.length) last = { ws: ws, author: authorFilter, hits: hits };
    return hits;
  }
  function inPeriod(u, pd) { return !pd || units[u].periods[pd]; }
  function inTrad(u, t) { return !t || units[u].trad === t; }
  function inSubj(u, s) { return !s || units[u].subj === s; }
  function defaultSort() { return words.length ? 'best' : 'author'; }

  // ---------- the menu: order, kind and period as chips ----------
  var chipsSort = $('c-sort'), chipsType = $('c-type'), chipsPeriod = $('c-period'), chipsTrad = $('c-trad'), chipsSubj = $('c-subj');
  function chip(label, n, on, off, act) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fd-chip' + (on ? ' on' : '');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = label;
    if (n != null) b.appendChild(cell('fd-chip-n', num(n)));
    b.disabled = !!off;
    b.addEventListener('click', function () { buzz(); act(); });
    return b;
  }
  // Counts beside each kind, period and tradition, so a choice never leads to an empty list.
  var lastHits = [], tradMore = false, subjMore = false;
  function drawMenu(hits) {
    lastHits = hits;
    toggle.hidden = bookFilter >= 0;
    if (menuOpen || inside()) drawChips(hits); else whenEl.hidden = true;
    drawOn();
  }
  // The chips and their counts: only while the menu is open, or over the passages (the centuries).
  function drawChips(hits) {
    var tc = {}, pc = {}, rc = {}, sc = {};
    hits.forEach(function (u) {
      var okType = !typeV || units[u].type === typeV, okPeriod = inPeriod(u, periodV), okTrad = inTrad(u, tradV),
        okSubj = inSubj(u, subjV);
      if (okPeriod && okTrad && okSubj) tc[units[u].type] = (tc[units[u].type] || 0) + 1;
      if (okType && okTrad && okSubj) Object.keys(units[u].periods).forEach(function (p) { pc[p] = (pc[p] || 0) + 1; });
      if (okType && okPeriod && okSubj && units[u].trad) rc[units[u].trad] = (rc[units[u].trad] || 0) + 1;
      if (okType && okPeriod && okTrad && units[u].subj) sc[units[u].subj] = (sc[units[u].subj] || 0) + 1;
    });
    chipsSort.textContent = '';
    chipsSort.hidden = inside();
    chipsPeriod.hidden = mode === 'in' && !authorFilter;   // the row over the passages has the centuries
    drawWhen(pc);
    SORTS.forEach(function (s) {
      if (s[0] === 'best' && !words.length) return;
      chipsSort.appendChild(chip(s[1], null, sortV === s[0], false, function () { sortV = s[0]; sortChosen = true; update(); }));
    });
    chipsType.textContent = '';
    Object.keys(TYPES).forEach(function (k) {
      if (!typesSeen[k]) return;
      chipsType.appendChild(chip(TYPES[k], tc[k] || 0, typeV === k, !tc[k] && typeV !== k, function () { typeV = typeV === k ? '' : k; update(); }));
    });
    chipsSubj.textContent = '';
    SUBJS.forEach(function (s) {
      if (!subjsSeen[s] || (!subjMore && MAIN_SUBJS.indexOf(s) < 0 && subjV !== s)) return;
      chipsSubj.appendChild(chip(s, sc[s] || 0, subjV === s, !sc[s] && subjV !== s, function () { subjV = subjV === s ? '' : s; update(); }));
    });
    if (SUBJS.some(function (s) { return subjsSeen[s] && MAIN_SUBJS.indexOf(s) < 0; })) {
      var moreS = chip(subjMore ? 'Fewer' : 'More', null, false, false, function () { subjMore = !subjMore; drawMenu(lastHits); });
      moreS.classList.add('fd-chip-more');
      moreS.setAttribute('aria-expanded', subjMore ? 'true' : 'false');
      chipsSubj.appendChild(moreS);
    }
    chipsSubj.hidden = !chipsSubj.firstChild;
    chipsPeriod.textContent = '';
    PERIODS.forEach(function (p) {
      // "No year" only shows while some work in the library has no year.
      if (p[0] === 'none' && periodV !== 'none' && !units.some(function (u) { return u.periods.none; })) return;
      chipsPeriod.appendChild(chip(p[1], pc[p[0]] || 0, periodV === p[0], !pc[p[0]] && periodV !== p[0], function () { periodV = periodV === p[0] ? '' : p[0]; update(); }));
    });
    chipsTrad.textContent = '';
    // The nine largest show; the rest wait behind "More" (one that is on always shows).
    TRADS.forEach(function (t) {
      if (!tradsSeen[t] || (!tradMore && MAIN_TRADS.indexOf(t) < 0 && tradV !== t)) return;
      chipsTrad.appendChild(chip(t, rc[t] || 0, tradV === t, !rc[t] && tradV !== t, function () { tradV = tradV === t ? '' : t; update(); }));
    });
    if (TRADS.some(function (t) { return tradsSeen[t] && MAIN_TRADS.indexOf(t) < 0; })) {
      var more = chip(tradMore ? 'Fewer' : 'More', null, false, false, function () { tradMore = !tradMore; drawMenu(lastHits); });
      more.classList.add('fd-chip-more');
      more.setAttribute('aria-expanded', tradMore ? 'true' : 'false');
      chipsTrad.appendChild(more);
    }
    chipsTrad.hidden = !chipsTrad.firstChild;
  }
  // Under the box, what is on, each with a cross to take it off.
  function drawOn() {
    onChips.textContent = '';
    var on = [];
    if (typeV) on.push([TYPES[typeV], function () { typeV = ''; }]);
    if (periodV && whenEl.hidden) on.push([PERIODS.filter(function (p) { return p[0] === periodV; })[0][1], function () { periodV = ''; }]);
    if (subjV) on.push([subjV, function () { subjV = ''; }]);
    if (tradV) on.push([tradV, function () { tradV = ''; }]);
    on.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'on-chip';
      b.textContent = o[0];
      b.insertAdjacentHTML('beforeend', CLOSE);
      b.setAttribute('aria-label', o[0] + ': take off');
      b.addEventListener('click', function () { buzz(); o[1](); update(); });
      onChips.appendChild(b);
    });
  }
  var menuOpen = false;
  function setMenu(open) {
    if (open === menuOpen) return;
    menuOpen = open;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    bar.classList.toggle('open', open);
    if (open) {
      drawChips(lastHits);
      menu.hidden = false;
      if (!calm && menu.animate) {
        // It grows out of the icon.
        var r = toggle.getBoundingClientRect(), m = menu.getBoundingClientRect();
        menu.style.transformOrigin = (r.left + r.width / 2 - m.left) + 'px ' + (r.top + r.height / 2 - m.top) + 'px';
        menu.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE });
      }
    } else if (!calm && menu.animate) {
      var a = menu.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 140, easing: EASE });
      a.onfinish = function () { if (!menuOpen) menu.hidden = true; };
    } else menu.hidden = true;
  }
  toggle.addEventListener('click', function () { buzz(); setMenu(!menuOpen); });
  document.addEventListener('pointerdown', function (e) { if (menuOpen && !menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false); });

  function update(keepScroll, typing) {
    if (!units.length) return;   // the list isn't here yet: words typed now are searched when it is
    if (modeAuto && typing) setMode('titles');   // the words changed: titles first again
    // Inside the books the list below only says how many books the search looks in.
    words = inside() ? [] : fold(input.value).split(/\s+/).filter(Boolean);
    corrected = '';
    var hits = textMatches(words);
    // Nothing at all: try the nearest spelling of each unknown word ("spurgen" -> "spurgeon").
    // Not for a sentence: trying every word of one held the page up for seconds, and it is looked for in the books anyway.
    if (!hits.length && words.length && words.length < 6) {
      [false, true, 'one'].some(function (how) {
        var fix = how === 'one' ? correctionOne(input.value) : correction(input.value, how);
        if (!fix) return false;
        var fw = fold(fix).split(/\s+/).filter(Boolean), fh = textMatches(fw);
        if (fh.length) { corrected = fix; words = fw; hits = fh; }
        return fh.length > 0;
      });
    }
    // While searching, best matches come first unless another order was chosen.
    if (!words.length && sortV === 'best') { sortV = 'author'; sortChosen = false; }
    if (words.length && !sortChosen) sortV = 'best';
    clearBtn.hidden = !input.value;
    hasWords();

    scores = null;
    if (words.length) { scores = {}; hits.forEach(function (u) { scores[u] = score(units[u], words); }); }
    drawMenu(hits);
    matches = sorted(hits.filter(function (u) { return (!typeV || units[u].type === typeV) && inPeriod(u, periodV) && inTrad(u, tradV) && inSubj(u, subjV); }));
    // No title has the words: look inside the books.
    if (!inside() && !matches.length && input.value.trim().length >= 3 && (typing || !settledOnce)) { setMode('in', true); return update(keepScroll); }
    settledOnce = true;
    drawMode();
    drawAlso();
    items = [];
    if (inside()) return showInside(keepScroll);
    hideBooks();
    list.hidden = false;
    var last = null, lastA = null, g = grouped(), sh = shelves();
    matches.forEach(function (u) {
      if (g) {
        var L = letterOf(u);
        if (L !== last) { items.push(L); last = L; lastA = null; }
      }
      if (sh && units[u].author !== lastA) { items.push({ a: units[u].author, L: last }); lastA = units[u].author; }
      items.push(u);
    });
    list.textContent = '';
    list.classList.remove('loading');
    list.classList.toggle('shelved', sh);
    list.removeAttribute('aria-busy');
    shown = 0; start = 0;
    list.style.paddingTop = '';
    resetMeasure();

    notice.textContent = '';
    if (corrected) {
      notice.appendChild(document.createTextNode('Nothing matches “' + input.value.trim() + '”. Showing '));
      var b = document.createElement('strong');
      b.textContent = corrected;
      notice.appendChild(b);
      notice.appendChild(document.createTextNode('. '));
      var use = document.createElement('button');
      use.type = 'button';
      use.className = 'linkish';
      use.textContent = 'Use this spelling';
      use.addEventListener('click', function () { input.value = corrected; update(); input.focus(); });
      notice.appendChild(use);
    }
    notice.hidden = !corrected;
    showCards(words);

    var filtered = words.length || typeV || periodV || tradV || subjV || authorFilter;
    var total = units.length;
    if (!filtered) count.textContent = plural(total, 'title', 'titles');
    else if (!matches.length) count.textContent = 'No titles match';
    else count.textContent = plural(matches.length, 'title', 'titles');
    // With no titles, words long enough are looked for in the books; the note shows only if they find nothing too.
    $('empty').hidden = matches.length > 0;
    showMore();
    if (!keepScroll) settle(matches.slice(0, 8).join() + '|' + (authorFilter || ''), typing);
    buildIndex();
    saveState();
    setPinned();
    placeIndex();
    var active = (typeV ? 1 : 0) + (periodV ? 1 : 0) + (tradV ? 1 : 0) + (subjV ? 1 : 0) + (sortV !== defaultSort() ? 1 : 0);
    var n = toggle.querySelector('.opts-n');
    if (n.textContent !== String(active || '')) { n.textContent = active || ''; n.hidden = !active; }
    toggle.setAttribute('aria-label', active ? 'Order and filters, ' + active + ' on' : 'Order and filters');
    if (!keepScroll) toTop();
  }

  var settledOnce = false;
  function showInside(keepScroll) {
    list.textContent = ''; list.hidden = true; list.classList.remove('loading'); list.removeAttribute('aria-busy');
    list.style.paddingTop = list.style.paddingBottom = '';
    shown = start = 0; headEls = []; resetMeasure();
    notice.hidden = true; more.hidden = true; az.hidden = true; $('empty').hidden = true;
    showCards([]);
    count.textContent = bookFilter >= 0 ? '' : authorFilter || typeV || periodV || tradV || subjV ? 'in ' + plural(matches.length, 'title', 'titles') : '';
    var n = toggle.querySelector('.opts-n'), active = (typeV ? 1 : 0) + (tradV ? 1 : 0) + (subjV ? 1 : 0) + (periodV && whenEl.hidden ? 1 : 0);
    n.textContent = active || ''; n.hidden = !active;
    saveState(); setPinned();
    if (!keepScroll) toTop();
    scheduleBooks();
  }
  // If the page has been scrolled, go back to its top, just under the pinned search bar.
  function toTop() {
    var anchor = $('list-top').getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(bar).top);
    if (window.scrollY > anchor) window.scrollTo(0, anchor);
  }

  // After a search or a filter, the first rows rise into place, one after another.
  var settled = null;
  // Not while typing: the list follows each letter at once, and moving rows would only flicker.
  function settle(sig, typing) {
    if (sig === settled) return;   // same rows as before: nothing moves
    settled = sig;
    if (typing || calm || !list.animate) return;
    var rows = Array.prototype.slice.call(cards.children).concat(Array.prototype.slice.call(list.children, 0, 10));
    rows.forEach(function (el, k) {
      el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, delay: Math.min(k, 8) * 15, easing: EASE, fill: 'backwards' });
    });
  }
  // Nothing stays pinned in a very short window (style.css).
  function pinnedHeight() { var c = getComputedStyle(bar); return c.position === 'sticky' ? parseFloat(c.top) + bar.getBoundingClientRect().height : 0; }
  // Edges are measured to the fraction of a pixel and overlap by one, so no hairline of the list shows between the bars.
  function setPinned() { var hd = document.querySelector('header.site'); if (hd) document.documentElement.style.setProperty('--head', (hd.getBoundingClientRect().height - 1) + 'px'); pinnedH = pinnedHeight(); document.documentElement.style.setProperty('--pinned', pinnedH + 'px'); }
  window.addEventListener('resize', setPinned);

  // ---------- the A to Z bar ----------
  // The letter you are in stays pinned under the box (the browser's own sticky headings, no script while scrolling).
  // The A to Z bar shows once the list reaches the box, so it never covers the page heading, and marks the same
  // letter, found with a few position reads (a binary search over the letter headings).
  var curL = null, scrollFrame = 0;
  function placeIndex() {
    var line = pinnedH + 2, lo = 0, hi = headEls.length - 1, at = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (headEls[mid].getBoundingClientRect().top <= line) { at = mid; lo = mid + 1; } else hi = mid - 1;
    }
    az.classList.toggle('on', list.getBoundingClientRect().top <= line);
    var above = start > 0 && headAt && headAt[start] >= 0 ? items[headAt[start]] : null;
    if (!az.hidden && !dragging) markLetter(at >= 0 ? headEls[at].dataset.l : above || (headEls[0] && headEls[0].dataset.l));
  }
  function markLetter(L) {
    if (L === curL) return;
    curL = L;
    Array.prototype.forEach.call(az.children, function (b) { b.classList.toggle('cur', b.dataset.letter === L); });
  }
  // While scrolling: rows above the window are drawn as they come near. A jump with the scroll bar or the End key
  // can land far outside the window, where the watcher on the last row never sees it: then the window starts again
  // where the page now is (or is drawn on, if that is close). A letter drag draws its own rows.
  function fill() {
    if (dragging || list.hidden || !items.length || !list.firstElementChild) return false;
    // Where the drawn rows begin, from the list's own edge: the first row is often a letter heading, which sticks.
    var first = { top: list.getBoundingClientRect().top + (parseFloat(list.style.paddingTop) || 0) }, last = list.lastElementChild.getBoundingClientRect();
    var far = 400 * avgRow();
    if (start > 0 && first.top > innerHeight + far) { rewindow(itemAtHeight(-list.getBoundingClientRect().top)); return true; }
    if (shown < items.length && last.bottom < -far) { rewindow(itemAtHeight(-list.getBoundingClientRect().top)); return true; }
    if (start > 0 && first.top > -1500) { showBefore(); return true; }
    if (shown < items.length && last.bottom < innerHeight) { showMore(Math.max(PAGE, Math.ceil((innerHeight - last.bottom + 1500) / avgRow()))); return true; }
    return false;
  }
  // Keep going, a frame at a time, until the rows reach the screen.
  function onScrollFrame() { scrollFrame = 0; if (fill()) { scrollFrame = requestAnimationFrame(onScrollFrame); return; } placeIndex(); }
  window.addEventListener('scroll', function () {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(onScrollFrame);
  }, { passive: true });

  function buildIndex() {
    az.hidden = !grouped() || matches.length < 30;
    list.classList.toggle('no-az', az.hidden);
    if (az.hidden) return;
    var have = {};
    items.forEach(function (it) { if (typeof it === 'string') have[it] = true; });
    az.textContent = '';
    curL = null;
    LETTERS.forEach(function (L) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = L;
      b.dataset.letter = L;
      if (!have[L]) b.className = 'empty';
      b.setAttribute('aria-label', L === '#' ? 'Other' : L);
      az.appendChild(b);
    });
  }
  function jump(L) {
    var idx = -1;
    for (var k = LETTERS.indexOf(L); k < LETTERS.length && idx < 0; k++) idx = items.indexOf(LETTERS[k]);
    if (idx < 0) return;
    // Under a moving finger only the screen is drawn; the rest is filled in when the finger lifts.
    var upTo = Math.min(idx + (dragging ? DRAG_ROWS : 80), items.length);
    if (idx < start || idx > shown + (dragging ? 0 : 400)) rewindow(idx, dragging ? DRAG_ROWS : 0);   // far away: draw from the letter, not everything before it
    if (shown < upTo) showMore(upTo - shown);
    var head = list.children[idx - start], first = list.children[idx - start + 1];
    if (!head || !first) return;
    // Letter headings stay pinned once scrolled past, so their place on screen says nothing about where they
    // sit in the list. Measure from the row under the heading instead.
    window.scrollTo(0, Math.max(0, window.scrollY + first.getBoundingClientRect().top - pinnedH - head.offsetHeight + 1));
    placeIndex();
  }
  // Tap or drag on the bar. Touch events are used on phones (Safari), pointer events elsewhere. Under the finger the
  // letters swell like a magnifier that follows it smoothly (the nearest most, its neighbours less), the big letter
  // in the middle rolls to the new one, and each letter that has authors gives a light tap.
  var bubble = document.createElement('div');
  bubble.className = 'az-bubble';
  bubble.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bubble);
  var bubbleTimer, lastL = null, lastY = null, restTimer = 0, buzzAt = 0, dragging = false;
  // The bar's layout, from the bar itself and the letters' offsets (which the magnifier's transforms don't move).
  // Heights unrounded: offsetHeight gives 17 for 16.8, and by Z that put the magnifier 5px off the pointer.
  function azRows() {
    var btns = az.children;
    if (!btns.length) return null;
    var h = parseFloat(getComputedStyle(btns[0]).height) || btns[0].offsetHeight;
    return { btns: btns, top: az.getBoundingClientRect().top + az.clientTop + (parseFloat(getComputedStyle(az).paddingTop) || 0), h: h };
  }
  // The letter under a point on the bar, from its fixed layout (not from what is drawn there).
  function letterAtY(y) {
    var r = azRows();
    if (!r) return null;
    var k = Math.max(0, Math.min(r.btns.length - 1, Math.floor((y - r.top) / r.h)));
    return r.btns[k].dataset.letter;
  }
  // The magnifier: each letter swells and leans out by how close it is to the finger, on a smooth curve, and the
  // letters around it slide apart to make room (so the letter under the finger stays under it).
  // It is drawn afresh every frame where the pointer is (no easing behind it, so it stays on the pointer), and
  // grows in over a moment when the pointer arrives.
  // Under a finger the big letters also lean out to the left, clear of the thumb. Under a mouse they grow out from
  // the bar's edge instead (as a Dock does), so the letter under the pointer stays under it.
  var lensY = null, lensFrame = 0, lensFrom = 0, lensTouch = false, LENS_C = 3.2, LENS_M = .75, LENS_IN = 160;
  function erf(x) {   // Abramowitz and Stegun 7.1.26, close enough for moving letters
    var t = 1 / (1 + .3275911 * Math.abs(x));
    var y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x);
    return x < 0 ? -y : y;
  }
  function lens(y) {
    if (calm) return;
    if (lensY === null) lensFrom = performance.now();
    lensY = y;
    if (!lensFrame) lensFrame = requestAnimationFrame(drawLens);
  }
  function drawLens() {
    lensFrame = 0;
    var r = azRows();
    if (!r || lensY === null) return;
    var t = Math.min(1, (performance.now() - lensFrom) / LENS_IN), a = 1 - Math.pow(1 - t, 3), m = LENS_M * a, lean = lensTouch ? 1.1 * a : 0;
    az.classList.toggle('lens-mouse', !lensTouch);
    for (var k = 0; k < r.btns.length; k++) {
      var e = (r.top + (k + .5) * r.h - lensY) / r.h;   // letters from the pointer, + below
      var w = Math.exp(-e * e / LENS_C);
      var dy = m * Math.sqrt(Math.PI * LENS_C) / 2 * erf(e / Math.sqrt(LENS_C)) * r.h;
      r.btns[k].style.transform = 'translate(' + (-w * lean).toFixed(3) + 'rem, ' + dy.toFixed(2) + 'px) scale(' + (1 + w * m).toFixed(3) + ')';
    }
    if (t < 1) lensFrame = requestAnimationFrame(drawLens);
  }
  function unlens() {
    lensY = null;
    if (lensFrame) { cancelAnimationFrame(lensFrame); lensFrame = 0; }
    Array.prototype.forEach.call(az.children, function (b) { b.style.transform = ''; });
  }
  var shownL = null;
  function show(L) {
    bubble.textContent = L === '#' ? '#' : L;
    bubble.classList.add('show');
    // The big letter rolls in from the side the finger came from, like a counter turning.
    var dir = shownL ? (LETTERS.indexOf(L) > LETTERS.indexOf(shownL) ? 1 : -1) : 0;
    var same = L === shownL;
    shownL = L;
    if (!same && !calm && bubble.animate) bubble.animate(dir
      ? [{ transform: 'translate(-50%, calc(-50% + ' + (dir * 14) + 'px)) scale(.96)', opacity: .5 }, { transform: 'translate(-50%, -50%)', opacity: .95 }]
      : [{ transform: 'translate(-50%, -50%) scale(.9)', opacity: 0 }, { transform: 'translate(-50%, -50%)', opacity: .95 }],
      { duration: dir ? 170 : 220, easing: EASE });
    clearTimeout(bubbleTimer);
    Array.prototype.forEach.call(az.children, function (b) { b.classList.toggle('touch', b.dataset.letter === L); });
    markLetter(L);
  }
  // While a finger slides, the letters and the big letter follow it at once, and the list goes to a letter when the
  // finger rests on it for a moment. Moving the list for every letter passed (27 jumps of up to two million pixels
  // in half a second, since the library passed 30,000 books) made Safari on an iPhone close the page (2026-12-21).
  var REST = 90, DRAG_ROWS = 40;
  function pick(y) {
    lastY = y;
    lens(y);
    var L = letterAtY(y);
    if (!L || L === lastL) return;
    lastL = L;
    var b = az.querySelector('[data-letter="' + L + '"]');
    if (b && !b.classList.contains('empty') && performance.now() - buzzAt > 40) { buzzAt = performance.now(); buzz(6); }
    show(L);
    clearTimeout(restTimer);
    restTimer = setTimeout(function () { jump(L); }, REST);
  }
  // On release, the letter under the finger wins; check again once the page has settled.
  function release(y, keepLens) {
    if (typeof y !== 'number') y = lastY;
    var L = typeof y === 'number' ? letterAtY(y) : lastL;
    clearTimeout(restTimer);
    if (L && dragging) buzz(14);   // landed: a firmer tap (on iPhone the lift is when Safari allows one for sure)
    dragging = false;
    if (ahead && list.lastElementChild) { ahead.disconnect(); ahead.observe(list.lastElementChild); }   // it was quiet during the drag
    if (L) { show(L); jump(L); setTimeout(function () { if (!dragging) jump(L); }, 120); }
    lastL = null; lastY = null;
    az.classList.remove('held');
    if (keepLens) lens(y); else unlens();
    Array.prototype.forEach.call(az.children, function (b) { b.classList.remove('touch'); });
    bubbleTimer = setTimeout(function () { bubble.classList.remove('show'); shownL = null; }, 450);
  }
  function hold() { dragging = true; az.classList.add('held'); }
  az.addEventListener('touchstart', function (e) { e.preventDefault(); lensTouch = true; hold(); lastL = null; pick(e.touches[0].clientY); }, { passive: false });
  az.addEventListener('touchmove', function (e) { e.preventDefault(); pick(e.touches[0].clientY); }, { passive: false });
  az.addEventListener('touchend', function (e) { e.preventDefault(); release(e.changedTouches.length ? e.changedTouches[0].clientY : undefined); }, { passive: false });
  az.addEventListener('touchcancel', function () { release(); });
  var mouseDown = false;
  az.addEventListener('mousedown', function (e) { mouseDown = true; lensTouch = false; hold(); pick(e.clientY); e.preventDefault(); });
  document.addEventListener('mousemove', function (e) { if (mouseDown) pick(e.clientY); });
  document.addEventListener('mouseup', function (e) { if (mouseDown) { mouseDown = false; release(e.clientY, az.contains(e.target)); } });
  az.addEventListener('mousemove', function (e) { if (!mouseDown) { lensTouch = false; lens(e.clientY); } });
  az.addEventListener('mouseleave', function () { if (!mouseDown) unlens(); });
  az.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.letter) { e.preventDefault(); jump(e.target.dataset.letter); }
  });

  // ---------- suggestions under the search box ----------
  var options = [], active = -1;
  function closeSuggest() {
    suggest.hidden = true;
    suggest.textContent = '';
    options = []; active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function openSuggest() {
    var raw = input.value.trim();
    var ws = words;     // as the list has them, with any spelling correction

    if (raw.length < 2 || !ws.length || inside() || document.activeElement !== input) { closeSuggest(); return; }
    // Authors the words name come first; authors whose names they only begin come after a few titles.
    var strong = authorFilter ? [] : authorsMatching(ws).slice(0, 3);
    var weak = authorFilter ? [] : authorsMatching(ws, true).filter(function (a) { return strong.indexOf(a) < 0; }).slice(0, 2);
    var hits = textMatches(ws).slice(), sc = scores || {};
    hits.forEach(function (u) { if (sc[u] === undefined) sc[u] = score(units[u], ws); });
    hits.sort(function (a, b) { return (sc[b] - sc[a]) || byTitle(a, b); });
    var titles = hits.slice(0, 6 - strong.length - Math.min(weak.length, 6 - strong.length - Math.min(hits.length, 3)));
    var picks = strong.map(function (a) { return { author: a }; });
    titles.slice(0, 3).forEach(function (u) { picks.push({ unit: u }); });
    weak.forEach(function (a) { if (picks.length < 6) picks.push({ author: a }); });
    titles.slice(3).forEach(function (u) { if (picks.length < 6) picks.push({ unit: u }); });
    // Last: the same words looked for in the books.
    if (window.bookSearch) picks.push({ inside: raw });
    if (!picks.length) { closeSuggest(); return; }
    suggest.textContent = '';
    options = picks;
    active = -1;
    picks.forEach(function (p, k) {
      var li = document.createElement('li');
      li.id = 'sg-' + k;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      if (p.inside) {
        li.className = 'sg-inside';
        li.innerHTML = BOOK;
        var t = cell('sg-main', 'Search inside the books for ');
        t.appendChild(cell('sg-q', '“' + p.inside + '”'));
        li.appendChild(t);
      } else if (p.author) {
        li.className = 'sg-author';
        var m = cell('sg-main', highlighted(p.author, ws));
        var note = authorNotes[p.author];
        if (note && note[0]) m.appendChild(cell('sg-dates', note[0]));
        li.appendChild(m);
        li.appendChild(cell('sg-sub', plural(authorCount[p.author], 'work', 'works')));
      } else {
        var u = units[p.unit];
        li.className = 'sg-title';
        li.appendChild(cell('sg-main', highlighted(u.title, ws)));
        li.appendChild(cell('sg-sub', u.author + (u.yearText ? ', ' + u.yearText : '')));
      }
      li.addEventListener('mousedown', function (e) { e.preventDefault(); choose(k); });
      suggest.appendChild(li);
    });
    suggest.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }
  function highlight(k) {
    active = k;
    Array.prototype.forEach.call(suggest.children, function (li, j) {
      li.classList.toggle('active', j === k);
      li.setAttribute('aria-selected', j === k ? 'true' : 'false');
    });
    if (k >= 0) input.setAttribute('aria-activedescendant', 'sg-' + k);
    else input.removeAttribute('aria-activedescendant');
  }
  function hasWords() { box.classList.toggle('fd-has', input.value.trim() !== ''); }

  // ---------- in the books: passages on the page, as you type ----------
  // The words, and what narrows them (a century, a tradition, a subject, a writer or one book), are asked of the
  // server once typing pauses, or at once on Enter or a tap. The server allows each visitor a few searches a minute, and
  // the page never asks twice for the same thing.
  var inQ = '', inTimer = 0, inGen = 0, inCache = {};
  // After the server says "too many", the page stops asking by itself until the wait is over (for the rest of the
  // visit, if the day's limit is reached); Enter still asks, and shows the server's message.
  var holdUntil = 0;
  var HOLD = { visitor_minute: 60, minute: 60, busy: 5, unavailable: 60, visitor_day: Infinity, day: Infinity };
  var bookFull = {};   // books this visitor has searched as often as a day allows
  function wanted() {
    var w = {};
    if (bookFilter >= 0) w.works = units[bookFilter].ids;
    if (authorFilter) w.author = authorFilter;
    if (periodV) w.period = periodV;
    if (tradV) w.tradition = tradV;
    if (subjV) w.subject = subjV;
    if (typeV) w.type = typeV;
    return w;
  }
  function hideBooks() { clearTimeout(inTimer); inGen++; inQ = ''; inbooks.hidden = true; inbooks.textContent = ''; box.classList.remove('fd-busy'); }
  var typed = false;   // the last change was a keystroke: wait for the pause
  function scheduleBooks() {
    clearTimeout(inTimer);
    var raw = input.value.trim(), key = JSON.stringify([raw, wanted()]), wait = typed || modeAuto;
    typed = false;
    if (raw.length < 3) { hideBooks(); drawTries(); return; }
    if (key === inQ) return;   // already being looked for, or shown
    if (wait && (Date.now() < holdUntil || bookFull[bookFilter])) return;   // the server asked for a pause: Enter still asks
    inbooks.classList.add('stale');
    inTimer = setTimeout(booksFor, inCache[key] ? 0 : wait ? pause() : 60);
  }
  // How long to wait after the last letter: short, unless this visitor's typing has already asked several times in
  // the last minute (the server allows 12), so that Enter always has a search left.
  var asked = [];
  function pause() {
    var now = Date.now();
    asked = asked.filter(function (t) { return now - t < 60000; });
    return asked.length < 6 ? 650 : 1800;
  }
  function booksFor() {
    clearTimeout(inTimer);
    var raw = input.value.trim(), w = wanted(), key = JSON.stringify([raw, w]);
    if (raw.length < 3 || !window.bookSearch || !window.bookSearch.find) return;
    if (bookFilter >= 0 && !units[bookFilter].ids.length) { inQ = ''; drawBooks({ message: 'This book can\u2019t be searched yet.' }); return; }
    if (key === inQ && !inbooks.hidden && !inbooks.classList.contains('stale')) return;
    inQ = key;
    var gen = ++inGen;
    if (inCache[key]) { box.classList.remove('fd-busy'); drawBooks(inCache[key]); return; }
    box.classList.add('fd-busy');
    asked.push(Date.now());
    if (inbooks.hidden || !inbooks.querySelector('.lk-hit')) {   // nothing to look at yet: the shape of what is coming
      inbooks.textContent = ''; inbooks.classList.remove('stale');
      inbooks.appendChild(window.bookSearch.waiting()); inbooks.hidden = false;
    }
    window.bookSearch.find(raw, w).then(function (d) {
      if (gen !== inGen) return;
      box.classList.remove('fd-busy');
      inCache[key] = d;
      drawBooks(d);
    }, function (e) {
      if (gen !== inGen) return;
      box.classList.remove('fd-busy');
      inQ = '';
      if (e && e.limit === 'visitor_book' && bookFilter >= 0) bookFull[bookFilter] = true;
      if (e && HOLD[e.limit]) holdUntil = Date.now() + HOLD[e.limit] * 1000;
      drawBooks({ error: e && e.say ? e.say : 'The books didn\u2019t answer. Try again in a moment.' });
    });
  }
  // Nothing typed yet: a few searches to start from.
  var TRIES = ['assurance of salvation', 'why does God seem silent when I pray', 'raising children in the faith', 'facing death without fear'];
  var BOOK_TRIES = ['prayer', 'suffering', 'the love of God'];
  function tryList(words) {
    var ul = document.createElement('ul');
    ul.className = 'ib-try';
    words.forEach(function (t) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = t;
      b.addEventListener('click', function () { buzz(); input.value = t; if (bookFilter < 0) setMode('in'); update(); });
      li.appendChild(b); ul.appendChild(li);
    });
    return ul;
  }
  function drawTries() {
    if (authorFilter || (bookFilter >= 0 && !units[bookFilter].ids.length)) return;
    inbooks.textContent = '';
    inbooks.classList.remove('stale');
    if (bookFilter >= 0) inbooks.appendChild(cell('ib-note', 'What does this book say about'));
    inbooks.appendChild(tryList(bookFilter >= 0 ? BOOK_TRIES : TRIES));
    inbooks.hidden = false;
  }
  // On this page a passage's writer and title lead on: the writer to the same words in that writer's books, the title to the book.
  function lead(a, hit) {
    var who = a.querySelector('.lk-who'), cite = a.querySelector('.lk-work cite');
    var ui = bookIds[+String(hit.ref || '').slice(1, -5)];
    var link = function (el, label, act) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ib-to'; b.setAttribute('aria-label', label);
      while (el.firstChild) b.appendChild(el.firstChild);
      b.addEventListener('click', function () { buzz(); act(); });
      el.appendChild(b);
    };
    if (who && authorCount[hit.author] && !authorFilter && bookFilter < 0) link(who, 'Search inside the books of ' + hit.author, function () { periodV = tradV = subjV = typeV = ''; setAuthor(hit.author, true); });
    if (cite && ui !== undefined && bookFilter < 0) link(cite, 'Open ' + hit.title, function () { openBook(ui); });
    return a;
  }
  function drawBooks(d) {
    inbooks.textContent = '';
    inbooks.classList.remove('stale');
    var hits = (d && d.hits) || [], a;
    if (modeAuto && hits.length) inbooks.appendChild(cell('ib-note', 'No title has these words. They were found inside these books.'));
    if (d && d.error) inbooks.appendChild(cell('ib-msg', d.error));
    else if (!hits.length) inbooks.appendChild(cell('ib-msg', d && d.message ? d.message : 'Nothing close ' + (bookFilter >= 0 ? 'in this book.' : 'in these books.')));
    else if (d.note) inbooks.appendChild(cell('ib-note', d.note));
    if (d && !hits.length && d['try'] && d['try'].length) inbooks.appendChild(tryList(d['try']));
    var shownHits = hits.map(function (hit) { a = lead(window.bookSearch.passage(hit), hit); inbooks.appendChild(a); return a; });
    inbooks.hidden = false;
    rise(shownHits);
  }
  // Passages rise in one after another, then the found words are marked as with a highlighter.
  function rise(els) {
    els.forEach(function (a, i) {
      var sweep = function () { a.classList.add('lk-swept'); };
      if (calm || !a.animate) { sweep(); return; }
      a.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 360, delay: 40 + i * 60, easing: EASE, fill: 'backwards' }).onfinish = sweep;
    });
  }
  function choose(k) {
    var p = options[k];
    closeSuggest();
    if (!p) return;
    if (p.inside) { setMode('in'); update(); return; }
    if (p.author) { setAuthor(p.author); return; }
    // A title: list it, open it and move to it.
    var u = units[p.unit];
    input.value = u.title.replace(/…$/, '');
    update();
    var li = list.querySelector('li[data-u="' + p.unit + '"]');
    if (li) { toggleRow(li, true); focusRow(li); }
  }

  // ---------- keyboard: search box, suggestions and list ----------
  function rows() { return list.querySelectorAll('li[data-u]'); }
  function focusRow(li) {
    var old = list.querySelector('li[tabindex="0"]');
    if (old && old !== li) old.tabIndex = -1;
    li.tabIndex = 0;
    li.focus({ preventScroll: true });
    li.scrollIntoView({ block: 'nearest' });
  }
  input.addEventListener('keydown', function (e) {
    var open = !suggest.hidden;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (open) highlight(Math.min(active + 1, options.length - 1));
      else { var first = rows()[0]; if (first) focusRow(first); }
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault();
      highlight(active - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // A chosen suggestion opens it; otherwise Enter shows what the words find at once.
      if (open && active >= 0) choose(active);
      else {
        closeSuggest();
        clearTimeout(timer);
        update();
        if (inside()) booksFor();
        // On a phone, Enter (Search) puts the keyboard away so the results can be seen.
        if (matchMedia('(pointer: coarse)').matches) input.blur();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (open) closeSuggest();
      else if (menuOpen) setMenu(false);
      else if (input.value || authorFilter) { input.value = ''; authorFilter = ''; update(); }
      else if (bookFilter >= 0) closeBook();
    }
  });
  list.addEventListener('keydown', function (e) {
    var li = e.target;
    if (!li.dataset || !li.dataset.u) return;
    var go = function (dir) {
      var n = li;
      do { n = dir > 0 ? n.nextElementSibling : n.previousElementSibling; } while (n && !n.dataset.u);
      if (!n && dir > 0 && !more.hidden) { showMore(); n = li.nextElementSibling; while (n && !n.dataset.u) n = n.nextElementSibling; }
      if (!n && dir < 0 && start > 0) { showBefore(); n = li.previousElementSibling; while (n && !n.dataset.u) n = n.previousElementSibling; }
      return n;
    };
    if (e.key === 'ArrowDown') { e.preventDefault(); var n = go(1); if (n) focusRow(n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); var p = go(-1); if (p) focusRow(p); else input.focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleRow(li); }
    else if (e.key === 'Escape') { e.preventDefault(); if (li.classList.contains('open')) toggleRow(li, false); else input.focus(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuOpen && document.activeElement !== input) { setMenu(false); toggle.focus(); }
  });

  // ---------- address bar: the search can be shared, and Back works ----------
  var savedQs = '';
  function saveState() {
    var p = new URLSearchParams();
    if (input.value.trim()) p.set('q', input.value.trim());
    if (authorFilter) p.set('author', authorFilter);
    if (sortV !== defaultSort()) p.set('sort', sortV);
    if (typeV) p.set('type', typeV);
    if (periodV) p.set('period', periodV);
    if (subjV) p.set('subject', subjV);
    if (tradV) p.set('tradition', tradV);
    if (mode === 'in' && !modeAuto) p.set('in', 'books');
    if (bookFilter >= 0 && units[bookFilter].ids.length) p.set('book', units[bookFilter].ids[0]);
    var qs = p.toString();
    try { history.replaceState(history.state, '', qs ? '?' + qs : location.pathname); } catch (e) { /* the page works without it */ }
    savedQs = location.search;
  }
  function loadState(first) {
    var p = new URLSearchParams(location.search);
    input.value = p.get('q') || (first ? input.value : '');   // what was typed while the list loaded stays
    // A name the list no longer uses ("Jean Calvin", now with John Calvin): its last word finds him.
    if (authorCount.hasOwnProperty(p.get('author'))) authorFilter = p.get('author');
    else if (p.get('author') && !input.value) input.value = surnameOf(p.get('author'));
    var s = p.get('sort');
    if (s && SORTS.some(function (o) { return o[0] === s; })) { sortV = s; sortChosen = true; }
    if (TYPES[p.get('type')]) typeV = p.get('type');
    if (PERIODS.some(function (o) { return o[0] === p.get('period'); })) periodV = p.get('period');
    var t = p.get('tradition') === 'Roman Catholic' ? 'Catholic' : p.get('tradition'); // links from before 2026-12-18
    if (TRADS.indexOf(t) >= 0) tradV = t;
    if (SUBJS.indexOf(p.get('subject')) >= 0) subjV = p.get('subject');
    if (p.get('in') === 'books') mode = 'in';
    var b = /^\d+$/.test(p.get('book') || '') ? bookIds[p.get('book')] : undefined;
    if (b !== undefined) { bookFilter = b; drawBook(b); }
  }

  // ---------- events ----------
  var timer;
  input.addEventListener('input', function () {
    clearBtn.hidden = !input.value;
    hasWords();
    clearTimeout(timer);
    timer = setTimeout(function () { typed = true; update(false, true); typed = false; openSuggest(); }, 60);
  });
  input.addEventListener('focus', function () { if (window.bookSearch) window.bookSearch.warm(); setMenu(false); if (input.value.trim().length >= 2) openSuggest(); });
  input.addEventListener('blur', function () { setTimeout(closeSuggest, 100); });
  clearBtn.addEventListener('click', function () { input.value = ''; closeSuggest(); if (modeAuto) setMode('titles'); update(); input.focus(); });
  function resetAll() {
    input.value = ''; typeV = ''; periodV = ''; tradV = ''; subjV = ''; authorFilter = ''; sortChosen = false; sortV = 'author';
    setMode('titles'); update(); input.focus();
  }
  $('empty-clear').addEventListener('click', resetAll);
  $('empty-in').addEventListener('click', function () { buzz(); setMode('in'); update(); });
  more.addEventListener('click', function () { showMore(); });
  // The start of the page: title pages, writers, and doors into the filters.
  // Subject, tradition and when written stay closed until one is opened; opening another closes it.
  var tabs = Array.prototype.slice.call(startEl.querySelectorAll('.door-tabs button'));
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-expanded') !== 'true';
      buzz();
      tabs.forEach(function (t) {
        var open = on && t === b;
        t.setAttribute('aria-expanded', String(open));
        $(t.getAttribute('aria-controls')).hidden = !open;
      });
    });
  });
  startEl.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !units.length || b.hasAttribute('aria-expanded')) return;
    var d = b.dataset;
    if (d.turn) { var tp = $('tp'); tp.scrollBy({ left: d.turn * tp.clientWidth * .8, behavior: calm ? 'auto' : 'smooth' }); return; }
    if (b.hasAttribute('data-topic')) { window.bookSearch(b.textContent, b); return; }   // its passages, in the search panel (lookup.js)
    buzz();
    if (d.book) { if (bookIds[d.book] !== undefined) openBook(bookIds[d.book]); return; }
    if (d.author) { setAuthor(d.author); window.scrollTo(0, 0); return; }
    step();
    if (d.subject) subjV = d.subject;
    if (d.tradition) tradV = d.tradition;
    if (d.period) periodV = d.period;
    update();
    window.scrollTo(0, 0);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { if (!dragging && entries[0].isIntersecting && !more.hidden) showMore(); }, { rootMargin: '1600px' }).observe(more);
  }
  // Tap or click a book: who wrote it, its full title, its editions and where its text came from.
  // Tap an author's name (on a shelf or in a card): only their works.
  list.addEventListener('click', function (e) {
    var who = e.target.closest('[data-author]');
    if (who) { buzz(); setAuthor(who.dataset.author); return; }
    if (e.target.closest('a')) return;
    if (window.getSelection && String(window.getSelection()).length) return;   // selecting text, not opening
    var li = e.target.closest('li[data-u]');
    if (!li) return;
    toggleRow(li);
    var old = list.querySelector('li[tabindex="0"]');
    if (old && old !== li) old.tabIndex = -1;
    li.tabIndex = 0;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== input && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); input.select(); }
  });

  // ---------- start ----------
  // A reload, or coming back from another page, returns to the same place in the list. The browser can't do it alone: the list isn't
  // drawn yet when it tries.
  try { history.scrollRestoration = 'manual'; } catch (e) { /* an old browser */ }
  window.addEventListener('pagehide', function () { try { sessionStorage.setItem('browse-y', location.search + '|' + Math.round(window.scrollY)); } catch (e) { /* private window */ } });
  var typesSeen = {}, tradsSeen = {}, subjsSeen = {};
  fetch('catalog.json').then(function (r) { return r.json(); }).then(function (data) {
    build(data);
    works.forEach(function (w) { typesSeen[w[3]] = true; });
    units.forEach(function (u) { if (u.trad) tradsSeen[u.trad] = true; if (u.subj) subjsSeen[u.subj] = true; });
    loadState(true);
    update(true);
    var nav = (performance.getEntriesByType('navigation')[0] || {}).type, was = '';
    try { was = sessionStorage.getItem('browse-y') || ''; } catch (e) { /* private window */ }
    if (nav !== 'navigate' && was.indexOf(location.search + '|') === 0 && !window.scrollY) window.scrollTo(0, +was.split('|').pop());
    indexTimer = setTimeout(indexSlice, 300);
    // A link with words in it looks in the books by itself (update has asked for it), but not inside another site's frame or in a window
    // another page opened: there the visitor's Enter (or a keystroke) asks, as with lookup.js's shared searches.
    // Otherwise a page could make its visitors run searches against their own daily limit.
    var sent = false;
    try { sent = window.top !== window.self || !!window.opener; } catch (e) { sent = true; }
    if (sent) { clearTimeout(inTimer); inbooks.classList.remove('stale'); }
    // The full printed titles (a large file) are asked for at the first touch of the list, not by every visitor.
    list.addEventListener('pointerdown', loadFullTitles, { once: true });
  }).catch(function (err) {
    list.classList.remove('loading');
    list.textContent = '';
    count.textContent = 'The list could not be loaded. Try reloading the page.';
    if (window.console) console.error(err);
  });
})();
