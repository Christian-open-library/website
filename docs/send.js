// "Add to my e-reader" on every book, and the e-reader bubble in the corner with the Send button. Books that were added wait in this browser;
// what was sent is kept by the library's server: <body data-send="its address">, or "" on a page of its own. On the page a link from an
// AI app opens there is one book, and its button sends it at once.
(function () {
  var KEEP = 50, MONTH = 30 * 864e5, me = { to: '', books: [] };   // me.books: the ones already sent
  var ONE = !!document.querySelector('main > .one'), SEND = ONE ? 'Send to my e-reader' : 'Add to my e-reader';
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var SETUP_WRONG = 'That isn’t an e-reader’s address. A Kindle’s ends in @kindle.com and a PocketBook’s in @pbsync.com.';

  // The books added and not sent yet, newest first. Only this browser knows them, for a month.
  // The same goes for the ones whose file was downloaded: the server forgets which they were after a day.
  var CART = 'e-reader-books', cart = [], GOT = 'e-reader-files', got = [];
  function saved(name, now, was) {
    try {
      if (now) localStorage.setItem(name, JSON.stringify(now));
      else {
        var all = JSON.parse(localStorage.getItem(name)) || [];
        now = all.filter(function (b) { return b && b.id && b.at > Date.now() - MONTH; });
        if (now.length < all.length) localStorage.setItem(name, JSON.stringify(now));
      }
    } catch (e) { now = now || was; }
    return now;
  }
  function keep(now) { cart = saved(CART, now, cart); }
  function keepGot(now) { got = saved(GOT, now && now.slice(0, KEEP), got); }
  keep();
  keepGot();
  // On the website nothing is asked of the server until the person has pressed Send once in this browser, or comes from their own page.
  // That is forgotten a month after the last time, as the privacy page says.
  var USED = 'e-reader';
  function used(now) {
    try {
      if (now || localStorage.getItem(USED) === '1') localStorage.setItem(USED, String(Date.now()));      // '1': from before 2026-12-23, when no time was kept
      var yes = +localStorage.getItem(USED) > Date.now() - MONTH;
      if (now === false || !yes) localStorage.removeItem(USED);
      return now !== false && yes;
    } catch (e) { return !!now; }
  }
  var store = (function (base) {
    var files = {};
    function call(path, data) {
      var how = data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {};
      how.credentials = 'include';
      return fetch(base + path, how).then(function (r) {
        if (r.status === 401) keepGot([]);      // somebody else may be at this computer next
        if (r.status === 401 && !base) { location.reload(); return new Promise(function () {}); }   // the sign-in ran out: the page asks for it again
        if (r.status === 401) { used(false); me.out = true; return { out: true, error: 'Your sign-in ran out. Press Send again to sign in.' }; }
        return r.json().then(function (x) { x.only = r.status === 451 || r.status === 404; return x; });   // only: this one book can't go, others can
      }).catch(function () { return { error: 'That didn’t go through. Check your connection and try again.' }; });
    }
    // readers/<thousands>.json: the e-book of each work, by the work's number (tools/update_catalog.py on the website, maker/site.py here).
    function ebook(work) {
      var n = Math.floor(work / 1000);
      if (!files[n]) files[n] = fetch('readers/' + n + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function (e) { delete files[n]; throw e; });
      return files[n].then(function (all) { return all[work] || ''; });
    }
    var nobody = { out: true, to: '', books: [] }, pictures = {};
    return {
      page: base + '/',
      you: base + '/you',
      // { out, to, address, books }, or null when the server can't be reached
      load: function (now) {
        if (base && !now && !used()) return Promise.resolve(nobody);
        return call('/me').then(function (x) {
          if (x.out) return nobody;
          if (x.error) return null;
          if (base) used(true);
          return { to: x.to === 'page' ? 'page' : x.to ? 'mail' : '', address: x.to === 'page' ? '' : x.to || '',
            books: x.sent.map(function (b) { return { id: b.id, t: b.title, by: b.author, y: String(b.year || ''), ocr: b.ocr, at: b.at, how: b.how }; }) };
        });
      },
      book: function (ed) { return ed.dataset.id ? Promise.resolve(ed.dataset.id) : +ed.dataset.w ? ebook(+ed.dataset.w) : Promise.resolve(''); },
      signIn: function () { used(true); location.href = base + '/in'; },   // and back here, with "My books" open
      // The book's file, saved like any download. Asked for here and not by a plain link, so a no can be shown in its place.
      file: function (b) {
        return fetch(base + '/book/' + b.id, { credentials: 'include' }).then(function (r) {
          if (!r.ok) return r.json().then(function (x) { if (r.status === 401) me.out = true; return x; });
          var name = (/filename="([^"]+)"/.exec(r.headers.get('content-disposition')) || [])[1] || 'Book.epub';
          return r.blob().then(function (file) {
            var a = el('a'), at = URL.createObjectURL(file);
            a.href = at;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(at); }, 60000);
            return {};
          });
        }).catch(function () { return { error: 'The download didn’t go through. Check your connection and try again.' }; });
      },
      send: function (b) { return call('/send', { id: b.id }); },
      reader: function (to, address) { return call('/reader', { to: to === 'page' ? 'page' : address }); },
      remove: function (b) { return call('/remove', { id: b.id }); },
      // Asked for once each: over half the books have none, and the browser would ask again every time the list is drawn.
      picture: function (b) {
        if (!b.id || me.out) return Promise.resolve('');
        return pictures[b.id] = pictures[b.id] || new Promise(function (ok) {
          var im = new Image(), at = base + '/cover/' + b.id + '.jpg';
          im.onload = function () { ok(at); };
          im.onerror = function () { ok(''); };
          im.src = at;
        });
      }
    };
  })(document.body.dataset.send || '');
  function key(b) { return b.id; }
  function without(list, b) { return list.filter(function (x) { return x.id !== b.id; }); }
  function has(list, b) { return list.length > without(list, b).length; }
  function drop(b) { me.books = without(me.books, b); }
  // Sent or downloaded, newest first.
  function done() { return got.filter(function (b) { return !has(me.books, b); }).concat(me.books).filter(function (b) { return !has(cart, b); })
    .sort(function (a, b) { return b.at - a.at; }); }
  function went(b, r) { return { id: b.id, t: b.t, by: b.by, y: b.y, ocr: b.ocr, at: Date.now(), how: r.waiting ? 'wait' : r.waits ? 'page' : 'mail' }; }
  function books(n) { return n + (n === 1 ? ' book' : ' books'); }
  function load(now) {
    return store.load(now).then(function (x) {
      if (!x || flying || sending) return;
      me = x;
      keep();
      // Sent, but the page was closed before it could say so.
      var gone = cart.filter(function (b) { return me.books.some(function (y) { return y.id === b.id && y.at > b.at; }); });
      if (gone.length) keep(cart.filter(function (b) { return gone.indexOf(b) < 0; }));
      sync();
    });
  }

  // ---------- covers ----------
  function el(tag, name, text) {
    var e = document.createElement(tag);
    if (name) e.className = name;
    if (text) e.textContent = text;
    return e;
  }
  // The title page from the book's scan where there is one; else a plain cover with its words.
  function cover(book) {
    var c = el('span', 'cover' + (book.t.length > 38 ? ' long' : ''));
    c.appendChild(el('span', 'c-by', book.by));
    c.appendChild(el('span', 'c-t', book.t));
    c.appendChild(el('span', 'c-y', book.y));
    c.ready = store.picture(book).then(function (data) {
      if (!data) return;
      var im = new Image();
      im.alt = '';
      im.draggable = false;
      im.src = data;
      return im.decode().then(function () { c.appendChild(im); }, function () { /* the plain cover stays */ });
    });
    return c;
  }

  // ---------- the bubble ----------
  // A little e-reader in the corner with the last book on its screen, and beside it how many books are waiting to be sent. It shows up
  // with the first book, and opens and closes "My books".
  var bubble = el('button', 'bubble'), panel = el('div', 'device'), said = el('div', 'said'), flying = 0, sending = 0, todo = 0;   // sending: which one of the todo is on its way
  bubble.type = 'button';
  bubble.innerHTML = '<span class="mini"><span class="mini-s"></span></span><span class="n"></span>';
  bubble.setAttribute('aria-expanded', 'false');
  panel.id = 'my-e-reader';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'My e-reader');
  bubble.setAttribute('aria-controls', panel.id);
  said.setAttribute('role', 'status');
  [bubble, panel, said].forEach(function (e) { document.body.appendChild(e); });
  function fill() {
    var n = cart.length, first = cart[0] || done()[0], screen = bubble.querySelector('.mini-s'), top = first ? key(first) : '';
    bubble.hidden = !first && panel.hidden;
    document.body.classList.toggle('has-bubble', !bubble.hidden);
    if (screen.dataset.book !== top) {
      screen.dataset.book = top;
      if (first) screen.replaceChildren(cover(first)); else screen.textContent = '';
    }
    bubble.querySelector('.n').textContent = sending ? 'Sending' : n ? n + ' to send' : '';
    bubble.setAttribute('aria-label', 'My books' + (sending ? ', sending' : n ? ', ' + n + ' to send' : ''));
  }

  // ---------- "My books", opened from the bubble ----------
  var picked = '', taking = false, PAGE = 'read.christianopenlibrary.org';
  function plain(name, act) {
    var b = el('button', 'plain', name);
    b.type = 'button';
    b.addEventListener('click', act);
    return b;
  }
  function tell(text) { var e = panel.querySelector('.under .err'); if (e) e.textContent = text; }
  var WAIT = 'The library has sent all the emails it can today. ', KINDLE = '<a href="https://www.amazon.com/sendtokindle" target="_blank" rel="noopener">amazon.com/sendtokindle</a>';
  // For an emailed book that doesn't show up. Amazon often asks its owner first, by email. Sending it again counts as another book.
  function lost() {
    return ' Not there? ' + (/kindle\.com$/.test(me.address) ? 'Amazon may have emailed you to confirm it. If not, check' : 'Check')
      + ' that you approved books@send.christianopenlibrary.org, then send it again.';
  }
  // The browser inside another app (X, Facebook, Instagram) drops the file without a word, and the page isn't told (a reader on X,
  // 2026-12-24). On an iPhone or iPad every real browser says "Safari/" and those apps mostly don't; on Android they say "wv". One that
  // can't be told from Safari gets the "Not there?" line below. An iPad calls itself a Mac.
  var AGENT = navigator.userAgent, APPLE = /iPhone|iPad|iPod/.test(AGENT) || /Macintosh/.test(AGENT) && navigator.maxTouchPoints > 1;
  var INSIDE = APPLE && !/Safari\//.test(AGENT) && !navigator.standalone || /; wv\)|Twitter|Instagram|\bFB(AN|AV|_IAB)\b|LinkedInApp/.test(AGENT);
  // Where a downloaded file is, as far as the page can know, and how it gets onto the e-reader.
  function found(p, before) {
    place(p, before + (APPLE ? 'Look in the Files app, under Downloads. Not there? Try again in Safari. ' : 'Look in your downloads. '));
  }
  function place(p, before) {
    var cable = 'copy it to your e-reader with a cable';
    p.innerHTML = before + (me.to === 'mail' && /kindle\.com$/.test(me.address) ? 'To put it on your Kindle, add the file at ' + KINDLE + '.'
      : me.to ? 'Open the file on your e-reader, or ' + cable + '.' : 'For a Kindle, add the file at ' + KINDLE + '. For any other, ' + cable + '.');
  }
  // Asked once more before anyone is sent to sign in. No answer (no signal): said here, not by the browser's own error page.
  function signedIn() { return me.out ? store.load(true).then(function (x) { if (x) me = x; return !!x; }) : Promise.resolve(true); }
  function offline() { if (!panel.hidden) { under(); tell('That didn’t go through. Check your connection and try again.'); } }
  function download(book, by) {
    if (INSIDE) { tell('This app’s own browser can’t save files. Open this page in ' + (APPLE ? 'Safari' : 'your browser') + ' and add the book there.'); return; }      // before the server counts it
    by.disabled = true;
    by.textContent = 'Downloading';
    signedIn().then(function (known) {
      if (!known) { offline(); return; }
      if (me.out) { store.signIn(); return; }
      return store.file(book).then(function (r) {
        if (me.out) { store.signIn(); return; }
        if (r.error) { if (!panel.hidden) { under(); tell(r.error); } if (book.how === 'wait') load(); return; }
        var sent = me.books.filter(function (b) { return b.id === book.id; })[0];
        if (sent && sent.how === 'wait') sent.how = 'page';      // it isn't mailed any more
        keep(without(cart, book));
        if (!sent) keepGot([{ id: book.id, t: book.t, by: book.by, y: book.y, ocr: book.ocr, at: Date.now() }].concat(without(got, book)));
        if (!cart.length) taking = false;
        picked = '';
        sync(); fill();
        say('Look for ' + book.t + ' in your downloads.');
        if (!panel.hidden && !panel.classList.contains('changing')) under(function (p) { found(p, ''); });
      });
    });
  }
  function under(news) {
    var u = panel.querySelector('.under'), book = done().filter(function (b) { return key(b) === picked; })[0];
    if (!u) return;
    u.textContent = '';
    var p = el('p'), err = el('p', 'err');
    err.setAttribute('role', 'alert');
    if (book) {
      var row = el('div', 'acts'), file = has(got, book) && !has(me.books, book), all = [];
      var on = function (off) { all.forEach(function (x) { x.disabled = off; }); };
      if (book.how !== 'wait') all.push(plain(file ? 'Send' : 'Send again', function () {
        if (!me.to) { keep([book].concat(cart)); keepGot(without(got, book)); picked = ''; sync(); sendAll(); return; }
        on(true);
        store.send(book).then(function (r) {
          on(false);
          if (r.error) { tell(r.error); return; }
          drop(book); me.books.unshift(went(book, r)); keepGot(without(got, book));
          say(book.t + (r.waiting ? ' goes out by itself, usually within a day.' : me.to === 'mail' ? ' was sent.' : ' is waiting on your page.'));
          if (picked !== book.id || panel.hidden) return;
          picked = '';
          draw(r.waiting ? WAIT + 'This one goes out by itself, usually within a day.' : r.big ? big(r) : me.to === 'mail' ? file ? 'Sent.' : 'Sent again.' : 'It’s at the top of your page.');
        });
      }));
      all.push(plain('Download', function () { on(!INSIDE); download(book, all[all.length - 2]); }));
      all.push(plain('Remove', function () {
        on(true);
        (file ? Promise.resolve({}) : store.remove(book)).then(function (r) {
          on(false);
          if (r.error) { tell(r.error); return; }
          drop(book); keepGot(without(got, book)); picked = '';
          removed(book);
        });
      }));
      var day = new Date(book.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
      if (file) found(p, 'Downloaded ' + day + '. ');
      else if (book.how === 'page' && me.to === 'mail') place(p, 'It’s kept at ' + PAGE + ' for a month. ');
      else p.textContent = book.how === 'wait' ? WAIT + 'This one goes out by itself, usually within a day. If you download it, it isn’t emailed too.'
        : book.how === 'failed' ? 'This one couldn’t be delivered. Check your e-reader’s address, then send it again.' : 'Sent ' + day + '.' + (book.how === 'mail' && me.to === 'mail' && book.at > Date.now() - 3 * 864e5 ? lost() : '');
      all.forEach(function (x) { row.appendChild(x); });
      [p, row, err].forEach(function (x) { u.appendChild(x); });
      return;
    }
    if (cart.length) {
      var b = el('button', 'er-send', !sending ? 'Send ' + books(cart.length) : todo > 1 ? 'Sending ' + sending + ' of ' + todo : 'Sending');
      b.type = 'button';
      b.disabled = !!sending;
      b.addEventListener('click', sendAll);
      u.appendChild(b);
      if (me.out) p.textContent = 'You sign in first, with the account your AI app uses for the library.';
      else if (me.to) p.textContent = me.to === 'mail' ? 'To ' + (me.address || 'your e-reader') : 'They’ll wait at ' + PAGE + '.';
    } else if (me.to === 'mail') p.textContent = 'Sent to ' + (me.address || 'your e-reader') + '.';
    else if (me.to || !got.length) p.innerHTML = 'Open <b>' + PAGE + '</b> on your e-reader and tap a book. <a href="' + store.page + '">See that page</a>';
    if (typeof news === 'function') news(p); else if (news) p.textContent = news;
    if (p.textContent) u.appendChild(p);
    u.appendChild(err);
    // One book is downloaded at once. With more, each gets its own button in the list.
    var more = el('div', 'acts');
    u.appendChild(more);
    if (cart.length && !sending) more.appendChild(plain(taking ? 'Done downloading' : 'Download instead', function (e) {
      if (cart.length === 1 && !taking) { download(cart[0], e.currentTarget); return; }
      taking = !taking;
      draw();
    }));
    if (me.out) return;
    if (me.to) more.appendChild(plain('Change e-reader', function () { changing(); }));
    var you = el('a', 'plain', 'My details');
    you.href = store.you;
    more.appendChild(you);
  }
  function removed(book) {
    sync();
    say(book.t + ' was removed.');
    if (panel.hidden) return;
    if (cart.length || done().length) panel.querySelector('.er-shelf button').focus({ preventScroll: true }); else close();
  }
  // Everything that was added goes out, one after another, and each is marked on the list as it goes. What can't go stays on the list.
  function sendAll() {
    if (sending || !cart.length) return;
    sending = todo = 1;
    under();
    signedIn().then(function (known) {
      sending = 0;
      if (!known) { sync(); fill(); offline(); return; }
      if (me.out) { store.signIn(); return; }
      if (!me.to) { if (panel.hidden) open(); changing(sendAll); return; }
      var line = cart.slice().reverse(), gone = 0, late = 0, slow = 0, wrong = '';
      taking = false;
      sending = 1;
      todo = line.length;
      picked = '';
      sync(); fill();
      return line.reduce(function (before, b, n) {
        return before.then(function (stop) {
          if (stop) return stop;
          sending = n + 1;
          sync();
          return store.send(b).then(function (r) {
            if (r.error) { wrong = r.only ? b.t + ': ' + r.error : r.error; return !r.only; }
            if (r.waiting) slow++; else if (r.big) late++; else gone++;
            keep(without(cart, b));
            drop(b);
            me.books = [went(b, r)].concat(me.books).slice(0, KEEP);
          });
        });
      }, Promise.resolve(false)).then(function () {
        sending = 0;
        var left = cart.length, mail = me.to === 'mail', news = [
          gone && mail && books(gone) + ' sent to ' + (me.address || 'your e-reader') + '. Give it a few minutes.' + lost(),
          gone && !mail && books(gone) + (gone === 1 ? ' is' : ' are') + ' waiting at ' + PAGE + '. Open it on your e-reader.',
          late && books(late) + ' too big to email: open ' + PAGE + ' on your e-reader.',
          slow && WAIT + books(slow) + (slow === 1 ? ' goes out by itself' : ' go out by themselves') + ', usually within a day. Can’t wait? Tap a book to download it.'
        ].filter(Boolean).join(' ');
        sync(); fill();
        if (wrong && left && todo > 1) wrong += left === 1 ? ' One book is still on the list.' : ' ' + left + ' books are still on the list.';
        say(news + ' ' + wrong);
        if (panel.hidden || panel.classList.contains('changing')) return;
        under(news);
        tell(wrong);
      });
    });
  }
  // Which e-reader, on a screen of its own with a way back to the books.
  function changing(then) {
    var saved = false;
    panel.classList.add('changing');
    panel.innerHTML = '<div class="body"><div class="er-screen"><div class="er-top"><button type="button" class="er-back">' + BACK + 'My books</button>' + CLOSE + '</div>'
      + '<div class="er-form"><h2>' + (me.to ? 'Change e-reader' : 'Set up my e-reader') + '</h2></div></div></div>';
    if (me.to === 'mail' && me.address) panel.querySelector('h2').after(el('p', 'er-now', 'Books go to ' + me.address + ' now.'));
    var back = panel.querySelector('.er-back');
    setUp(back, then ? 'Send' : 'Save', function () { saved = true; }, function () {
      if (panel.hidden) return;
      list();
      if (saved && then) { then(); return; }
      if (saved) { under(me.to === 'mail' ? 'Saved. Books now go to ' + me.address + '.' : 'Saved. Your books now wait at ' + PAGE + '.'); say('Saved.'); }
      panel.querySelector('.under button, .under a').focus({ preventScroll: true });
    }, panel.querySelector('.er-form'));
    back.addEventListener('click', function () { shut(panel.querySelector('.drop')); });
    panel.querySelector('.er-x').addEventListener('click', function () { close(true); });
  }
  // While the panel is open the page behind it stays put: iPhones scroll it under a finger that is on something fixed. Only the list of
  // books, and on a small screen the setup form, scroll, and only when there is more of them than fits.
  var shade = el('div', 'er-shade'), ROW = 54;
  // Room for whole rows and half of the next, which says there are more. Set when the panel opens, not as Safari's bars come and go.
  function fit() { panel.querySelector('.er-shelf').style.maxHeight = (Math.max(2, Math.min(7, Math.floor((innerHeight - 320) / ROW))) + .5) * ROW + 'px'; }
  // As tall as the page and part of it, not fixed: Safari shows the page under its own bar too, where nothing fixed reaches.
  function stretch() { shade.style.height = '0'; shade.style.height = document.documentElement.scrollHeight + 'px'; }
  function hold(e) {
    if (e.target.closest && ['.er-shelf', '.device.changing'].some(function (q) {
      var on = e.target.closest(q);
      return on && on.scrollHeight > on.clientHeight;
    })) return;
    if (e.cancelable && !e.ctrlKey && !(e.touches && e.touches.length > 1)) e.preventDefault();
  }
  shade.addEventListener('click', function () { close(); });
  var CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  // First the books still to be sent, each with a cross to take it off, then the ones that were, marked as sent.
  function draw(news) {
    var shelf = panel.querySelector('.er-shelf'), at = shelf.scrollTop;
    shelf.textContent = '';
    cart.concat(done()).forEach(function (b, n) {
      var row = el('div', 'er-row'), c = el('button', 'on-shelf'), k = key(b), words = el('span', 'er-words'), waits = n < cart.length;
      c.type = 'button';
      c.setAttribute('aria-pressed', String(k === picked));
      c.appendChild(cover(b));
      c.firstChild.setAttribute('aria-hidden', 'true');
      words.appendChild(el('span', 's-t', b.t));
      words.appendChild(el('span', 's-by', b.by + (b.by && b.y ? ', ' : '') + b.y));
      if (b.ocr) words.appendChild(el('span', 's-ocr', 'Read from a scan by computer. Expect some wrong words.'));      // shown when the book is picked
      c.appendChild(words);
      if (!waits) {
        var mark = el('span', 'er-sent');
        if (b.how === 'wait') mark.textContent = 'Waiting';
        else if (b.how === 'failed') mark.textContent = 'Not delivered';
        else mark.innerHTML = TICK + (has(me.books, b) && !(b.how === 'page' && me.to === 'mail') ? 'Sent' : 'Saved');
        c.appendChild(mark);
      }
      c.addEventListener('click', function () {
        picked = picked === k ? '' : k;
        shelf.querySelectorAll('.on-shelf').forEach(function (x) { x.setAttribute('aria-pressed', String(x === c && picked === k)); });
        shelf.scrollTop = Math.min(row.offsetTop, Math.max(shelf.scrollTop, row.offsetTop + row.offsetHeight - shelf.clientHeight));
        under();
      });
      row.appendChild(c);
      if (waits && taking) {
        var get = plain('Download', function () { download(b, get); });
        get.setAttribute('aria-label', 'Download: ' + b.t);
        row.appendChild(get);
      } else if (waits) {
        var off = el('button', 'er-off');
        off.type = 'button';
        off.innerHTML = CROSS;
        off.disabled = !!sending;
        off.setAttribute('aria-label', 'Take off the list: ' + b.t);
        off.addEventListener('click', function () { keep(without(cart, b)); if (picked === k) picked = ''; removed(b); });
        row.appendChild(off);
      }
      shelf.appendChild(row);
    });
    shelf.scrollTop = at;
    under(news);
  }
  var BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var CLOSE = '<button type="button" class="er-x" aria-label="Close">' + CROSS + '</button>';
  function list() {
    panel.classList.remove('changing');
    panel.innerHTML = '<div class="body"><div class="er-screen"><div class="er-top"><h2>My books</h2>' + CLOSE + '</div>'
      + '<div class="er-shelf"></div></div></div><div class="under"></div>';
    panel.querySelector('.er-x').addEventListener('click', function () { close(true); });
    fit();
    draw();
  }
  function open(book) {
    picked = book ? key(book) : '';
    taking = false;
    list();
    if (!shade.isConnected) {
      document.body.appendChild(shade);
      stretch();
      ['touchmove', 'wheel'].forEach(function (t) { document.addEventListener(t, hold, { passive: false }); });
    }
    document.body.classList.add('er-open');
    panel.hidden = false;
    bubble.setAttribute('aria-expanded', 'true');
    bubble.classList.remove('down');
    var shelf = panel.querySelector('.er-shelf'), on = shelf.querySelector('[aria-pressed="true"]');
    if (on) shelf.scrollTop = on.parentNode.offsetTop - ROW;
  }
  function close(back) {
    if (panel.hidden) return;
    panel.hidden = true;
    panel.textContent = '';
    shade.remove();
    ['touchmove', 'wheel'].forEach(function (t) { document.removeEventListener(t, hold); });
    document.body.classList.remove('er-open');
    bubble.setAttribute('aria-expanded', 'false');
    fill();
    if (back && !bubble.hidden) bubble.focus();
  }
  bubble.addEventListener('click', function () { if (panel.hidden) open(); else close(); });
  // On a phone the list runs under the bubble, so it steps aside while the person scrolls down and is back when they scroll up.
  var last = 0;
  addEventListener('scroll', function () {
    var y = Math.max(0, scrollY);
    if (Math.abs(y - last) < 12) return;
    bubble.classList.toggle('down', y > last && y > 80 && panel.hidden);
    last = y;
  }, { passive: true });
  // Turned on its side. Not for the height alone: Safari's own bars come and go, and the list would change size under the finger.
  var wide = innerWidth;
  addEventListener('resize', function () {
    if (innerWidth === wide) return;
    wide = innerWidth;
    if (!panel.hidden) { stretch(); if (!panel.classList.contains('changing')) fit(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (e.target.closest && e.target.closest('.drop')) return;   // the dropdown closes itself first
    if (!panel.hidden) { e.stopPropagation(); e.preventDefault(); close(true); }
  }, true);

  // ---------- which e-reader: asked once, as a dropdown under the link that needed it ----------
  var count = 0;
  function shut(box, back, now) {
    if (box.gone) return;
    box.gone = true;
    box.classList.remove('open');
    if (box.by.hasAttribute('aria-expanded')) { box.by.setAttribute('aria-expanded', 'false'); if (back) box.by.focus(); }
    if (box.off) box.off();
    if (now || still.matches) box.remove(); else setTimeout(function () { box.remove(); }, 240);
  }
  function setUp(by, verb, then, off, host) {
    var mine = null;
    document.querySelectorAll('.drop').forEach(function (d) { if (d.by === by && !d.gone) mine = d; shut(d, d.by === by); });
    if (mine) return;
    var box = el('div', 'drop'), id = 's-addr-' + (++count);
    box.by = by;
    box.tabIndex = -1;   // a click on its words keeps the keyboard in here, not on the book's row
    box.off = off;
    box.innerHTML = '<div><div class="in">'
      + '<div class="seg" role="group" aria-label="Your e-reader"><button type="button">Kindle or PocketBook</button><button type="button">Any other e-reader</button></div>'
      + '<form novalidate><label for="' + id + '">Your e-reader’s email address</label>'
      + '<div class="line"><input id="' + id + '" type="email" maxlength="200" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="name@kindle.com"><button class="btn btn-primary">' + verb + '</button></div>'
      + '<p class="err" role="alert"></p>'
      + '<p>For a Kindle, it’s on Amazon under Content &amp; Devices, Preferences, Personal Document Settings.</p><p>Approve <b>books@send.christianopenlibrary.org</b> as a sender.</p></form>'
      + '<div class="other"><p>Your books will wait at <b>read.christianopenlibrary.org</b>. Open that in your e-reader’s web browser, sign in once, and tap a book.</p>'
      + '<p>No browser on yours, like a Nook? Open that page on a computer and copy the book over by cable. The books are plain EPUB files.</p>'
      + '<button type="button" class="btn btn-primary">' + verb + '</button><p class="err" role="alert"></p></div>'
      + (host && me.to ? '' : '<p class="fine">Sending means you agree to the library’s <a href="https://christianopenlibrary.org/terms.html">terms of use</a>. <a href="https://christianopenlibrary.org/privacy.html#e-reader">What we keep</a></p>') + (host ? '' : '<button type="button" class="plain">Cancel</button>') + '</div></div>';
    if (host) host.appendChild(box);
    else {
      (by.closest('.w-links') || by).after(box);
      by.setAttribute('aria-expanded', 'true');
      box.querySelector('.plain').addEventListener('click', function () { shut(box, true); });
    }
    var tabs = box.querySelectorAll('.seg button'), form = box.querySelector('form'), other = box.querySelector('.other'), input = form.querySelector('input'), err = box.querySelector('.err');
    function tab(n) {
      tabs.forEach(function (x, m) { x.setAttribute('aria-pressed', String(m === n)); });
      form.hidden = n === 1;
      other.hidden = n === 0;
    }
    tabs.forEach(function (t, n) { t.addEventListener('click', function () { tab(n); }); });
    tab(me.to === 'page' ? 1 : 0);
    // Clicks and keys in here are not meant for the book's row or the page's own shortcuts.
    box.addEventListener('click', function (e) { e.stopPropagation(); });
    box.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); shut(box, true); }
    });
    var asking = false;
    function choose(to, address) {
      if (asking || box.gone) return;   // a double tap sends once
      asking = true;
      store.reader(to, address).then(function (r) {
        asking = false;
        if (r.error) { (to === 'mail' ? err : box.querySelector('.other .err')).textContent = r.error; return; }
        me.to = to; me.address = address || '';
        if (box.gone) return;   // closed in the meantime
        if (host) then();
        shut(box, false, true);   // out of the way before the book sets off
        if (!host) then();
      });
    }
    input.addEventListener('input', function () { err.textContent = ''; input.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = input.value.trim();
      if (/^[^@\s,;<>"]+@((free\.)?kindle|pbsync)\.com$/i.test(a)) { choose('mail', a.toLowerCase()); return; }
      input.setAttribute('aria-invalid', 'true');
      err.textContent = a ? SETUP_WRONG : 'Type your e-reader’s address first.';
      input.focus();
    });
    other.querySelector('button').addEventListener('click', function () { choose('page'); });
    box.offsetHeight;
    box.classList.add('open');
    setTimeout(function () {
      if (box.gone || !box.isConnected) return;
      if (matchMedia('(hover: hover)').matches && !form.hidden) input.focus({ preventScroll: true });
      if (!host) box.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
    }, 260);
  }

  // ---------- sending ----------
  function say(text) { said.textContent = text; }
  function big(r) { return 'It’s too big to email. Open ' + (r.page || 'your page') + ' on your e-reader to get it.'; }

  // The book hops off its link, over and down into the little e-reader that comes up in the corner, which then shrinks to the bubble. Side
  // to side and up and down are two smooth movements at once, so it never stops on the way. One at a time: a second book waits its turn.
  // A clock runs beside each step, so a hidden window can't leave one hanging.
  var line = Promise.resolve();
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function run(e, steps, how) {
    how.fill = 'both';
    return Promise.race([e.animate(steps, how).finished.catch(function () {}), wait(how.duration + 500)]);
  }
  function fly(from, book, last) {
    if (still.matches || !document.body.animate || document.hidden || !from.isConnected || !from.offsetWidth) return Promise.resolve();
    var a = from.getBoundingClientRect();
    if (a.bottom < 0 || a.top > innerHeight) return Promise.resolve();
    var stage = el('div', 'stage'), pad = el('div', 'pad'), slot = el('div', 'slot'), c = cover(book), across = el('div', 'fly');
    if (last) slot.appendChild(cover(last));
    pad.appendChild(slot); stage.appendChild(pad); across.appendChild(c);
    // Everything is drawn before it moves; a picture that is slow to come doesn't hold the book up for long.
    return Promise.race([c.ready, wait(250)]).then(function () {
      document.body.appendChild(stage); document.body.appendChild(across);
      bubble.classList.add('away');
      var s = slot.getBoundingClientRect(), H = c.offsetHeight;
      var x0 = Math.max(8, Math.min(a.left, innerWidth - 104)), y0 = Math.max(12, Math.min(a.top - 70, innerHeight - H - 12));
      var top = Math.max(-H / 2, Math.min(y0 - 22, s.top - H * .8));   // high enough to come down into the screen from above
      run(pad, [{ transform: 'scale(.24)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' });
      run(across, [{ transform: 'translateX(' + x0 + 'px)' }, { transform: 'translateX(' + s.left + 'px)' }], { duration: 620, delay: 90, easing: 'cubic-bezier(.45,.05,.35,1)' });
      return run(c, [
        { transform: 'translateY(' + (y0 + 14) + 'px) scale(.7)', opacity: 0, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: 'translateY(' + top + 'px)', opacity: 1, offset: .36, easing: 'cubic-bezier(.55,0,.45,1)' },
        { transform: 'translateY(' + s.top + 'px)', opacity: 1 }
      ], { duration: 860 });
    }).then(function () { return wait(140); }).then(function () {
      slot.replaceChildren(c);
      c.getAnimations().forEach(function (x) { x.cancel(); });
      across.remove();
      return run(pad, [{ transform: 'none' }, { transform: 'scale(.24)' }], { duration: 240, easing: 'cubic-bezier(.5,0,.8,.6)' });
    }).then(function () {
      stage.remove();
      bubble.classList.remove('away', 'down');
      bubble.hidden = false;
      bubble.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
    }).catch(function () { across.remove(); stage.remove(); bubble.classList.remove('away'); });
  }

  // ---------- the link on every book ----------
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8.5 7h7M8.5 10.5h7M8.5 14h4"/></svg>';
  var busy = {};
  var DONE = { mail: 'Sent to my e-reader', page: 'Sent to my e-reader', wait: 'Waiting to be sent', failed: 'Not delivered' };
  function state(id) {
    var b = done().filter(function (x) { return x.id === id; })[0];
    return !b ? SEND : b.how === 'page' && me.to === 'mail' ? 'Saved to my page' : DONE[b.how] || 'Downloaded';
  }
  function label(b) {
    var k = key(b.book), text = busy[k] ? 'Sending' : has(cart, b.book) ? 'Added, not sent yet' : state(k);
    b.classList.toggle('sent', text !== SEND);
    if (b.lastChild && b.lastChild.nodeType === 3) b.lastChild.data = text; else b.appendChild(document.createTextNode(text));
  }
  function sync() {
    document.querySelectorAll('.w-send').forEach(label);
    if (!flying) fill();
    if (!panel.hidden && !panel.classList.contains('changing')) draw();
  }
  function note(b, text, wrong) {
    var links = b.closest('.w-links'), old = links && links.parentNode.querySelector('.send-note');
    if (old) old.remove();
    if (!links || !text) return;
    var p = el('p', 'send-note' + (wrong ? ' wrong' : ''), text);
    p.setAttribute('role', wrong ? 'alert' : 'status');
    links.after(p);
  }
  // Added: the book flies into the little e-reader and waits there to be sent.
  function put(b) {
    var book = { id: b.book.id, t: b.book.t, by: b.book.by, y: b.book.y, ocr: b.book.ocr, at: Date.now() }, last = cart[0] || done()[0];
    if (cart.length >= KEEP) { note(b, 'That’s ' + KEEP + ' books. Send those first.', true); return; }
    note(b, '');
    close();
    keep([book].concat(without(cart, book)));
    flying++;
    sync();
    line = line.then(function () { return fly(b, book, last); }).then(function () {
      flying--;
      fill();
      say(book.t + ' was added. ' + books(cart.length) + ' to send.');
    });
  }
  // On the one-book page the book sets off at once and is asked for at the same time. A quick no (a limit) stops it before it leaves; a
  // late one brings it back.
  function go(b) {
    var book = b.book, k = book.id;
    note(b, '');
    if (busy[k]) return;
    busy[k] = true;
    close();
    label(b);
    var asked = store.send(book);
    Promise.race([asked, wait(160)]).then(function (quick) {
      if (quick && quick.error) { delete busy[k]; label(b); note(b, quick.error, true); return; }
      flying++;
      line = line.then(function () { return fly(b, book, cart[0] || done()[0]); }).then(function () { drop(book); book.how = 'mail'; keepGot(without(got, book)); me.books = [book].concat(me.books).slice(0, KEEP); fill(); return asked; }).then(function (r) {
        delete busy[k];
        flying--;
        if (r.error) drop(book); else { keep(without(cart, book)); book.how = went(book, r).how; }
        sync();
        if (flying) bubble.hidden = false;
        if (r.error) { note(b, r.error, true); return; }
        if (r.waiting) note(b, WAIT + 'This book goes out by itself, usually within a day. Can’t wait? Download it from My books, in the corner.');
        else if (r.big) note(b, big(r));
        else if (me.to === 'mail') note(b, 'Sent. Give it a few minutes.' + lost());
        say(book.t + (r.waiting ? ' is waiting to be sent.' : me.to === 'mail' && !r.big ? ' was sent to your e-reader.' : ' is waiting on your page.'));
      });
    });
  }
  function tapped(b) {
    if (has(cart, b.book) || has(done(), b.book)) open(b.book);
    else if (!ONE) put(b);
    else if (me.to) go(b);
    else setUp(b, 'Send', function () { go(b); });
  }
  function add(ed) {
    var links = ed.querySelector('.w-links'), card = ed.closest('li') || ed.closest('.bk-text');
    if (!links || !card) return;
    var text = function (from, sel) { var e = from.querySelector(sel); return e ? e.textContent.trim() : ''; };
    var year = text(ed, '.w-ed-year') || text(card, '.w-year');
    var b = el('button', 'w-src w-in w-send');
    b.type = 'button';
    b.innerHTML = ICON;
    b.book = { id: '', t: text(card, card.tagName === 'LI' ? '.w-t' : 'h2') || 'Untitled', by: text(card, '.w-auth'), y: /\d/.test(year) ? year : '', ocr: ed.dataset.ocr ? 1 : 0, at: 0 };
    label(b);
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!b.book.id || busy[key(b.book)]) return;
      tapped(b);
    });
    links.prepend(b);
    store.book(ed).then(function (id) {
      if (!id) { b.remove(); return; }   // one of the few without a file
      b.book.id = id;
      label(b);
      store.picture(b.book);   // so the book has its cover on when it flies
    }).catch(function () { b.remove(); });
  }
  function look() { document.querySelectorAll('.w-ed:not([data-send])').forEach(function (ed) { ed.dataset.send = '1'; add(ed); }); }
  var asked = location.hash;      // read now: the page tidies its address once its list is in
  load(asked === '#e-reader' || asked === '#my-books').then(function () {
    new MutationObserver(look).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });
    look();
    if (asked !== '#e-reader' && asked !== '#my-books' || me.out) return;
    history.replaceState(null, '', location.pathname);
    if (asked === '#e-reader') { open(); changing(); }       // "Change" on the person's own page (read.christianopenlibrary.org/you)
    else if (cart.length || done().length) open();         // back from signing in
  }).catch(function () { /* the page works without it */ });
  // The person came back to this page, maybe after sending something in another.
  addEventListener('pageshow', function (e) { if (e.persisted) load(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !Object.keys(busy).length) load(); });
  addEventListener('storage', function (e) { if ((e.key === CART || e.key === GOT) && !sending && !flying) { keep(); keepGot(); sync(); } });
})();
