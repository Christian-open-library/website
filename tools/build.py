#!/usr/bin/env python3
"""Wrap each src/*.html fragment in the shared layout and write docs/*.html.

A fragment starts with one line:  <!-- title: Page title | desc: One sentence. -->
Everything before the line  <!-- body -->  is the page heading; the rest is the page.
Run from anywhere:  python3 tools/build.py
"""
import hashlib, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "src", ROOT / "docs"

NAV = [("index", "Home"), ("setup", "Set it up"), ("browse", "Browse"), ("download", "Download"), ("organizations", "For organizations"),
       ("privacy", "Privacy"), ("terms", "Terms"), ("copyright", "Copyright"), ("accuracy", "Accuracy"), ("check-ai", "Is your AI right?"), ("corrections", "Corrections"), ("support", "Give")]
# The menu at the top shows only these; the footer lists every page.
TOP = ("index", "setup", "browse", "download", "organizations", "support")

LAYOUT = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
{head_extra}
<meta name="color-scheme" content="light dark">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#121315">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Christian Open Library">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://christianopenlibrary.org/img/{og}?v={og_v}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{og_alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://christianopenlibrary.org/img/{og}?v={og_v}">
<meta name="twitter:image:alt" content="{og_alt}">
<link rel="preload" href="fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css?v={css_v}">
</head>
<body class="page-{name}">
<a class="skip" href="#main">Skip to the page</a>
<header class="site">
  <div class="bar">
    <a class="brand" href="index.html"><img src="img/icon.svg" width="34" height="34" alt=""><span>Christian Open Library</span></a>
    <nav class="nav-desktop" aria-label="Main">
      <ul>
{nav}
      </ul>
    </nav>
    <details class="nav-mobile">
      <summary><span class="burger" aria-hidden="true"></span><span class="sr">Menu</span></summary>
      <nav aria-label="Main">
        <ul>
{nav}
        </ul>
      </nav>
    </details>
  </div>
</header>
<main id="main">
{main}
</main>
<footer class="site">
  <div class="foot">
    <p class="foot-brand"><img src="img/icon.svg" width="28" height="28" alt=""> Christian Open Library</p>
    <nav aria-label="Footer">
      <ul>
{footnav}
      </ul>
    </nav>
    <p>Questions, corrections or a missing book: <a href="mailto:hello@christianopenlibrary.org">hello@christianopenlibrary.org</a>.</p>
    <p>On <a href="https://github.com/Christian-open-library">GitHub</a> (<a href="https://github.com/Christian-open-library/.github/issues/new?template=request-library-access.yml">ask to join</a>), on X as <a href="https://x.com/openlibraryall">@openlibraryall</a> and on <a href="https://www.facebook.com/christianopenlibrary/">Facebook</a>.</p>
    <p class="foot-small">An independent Christian library. Not a ministry of any church, presbytery or denomination. No ads, trackers or cookies.</p>
  </div>
</footer>
<script src="site.js?v={js_v}" defer></script>
<script src="lookup.js?v={lk_v}" defer></script>
</body>
</html>
"""

# Link-preview pictures (shown when a page is linked on X, Facebook or in a message). The home page's og.png is drawn by
# tools/icons.js and redrawn each night with the work count; each other page here has its own og-<page>.png from
# tools/cards.js. Pages not listed (404, page) use og.png.
OG_HOME_ALT = ("Christian Open Library. Every quotation comes with its source. An AI answer quoting Spurgeon on Psalm 23 beside "
               "the scanned page it came from, with the words highlighted.")
OG_ALT = {
    "setup": "Add the library to the AI app you already use: Claude, ChatGPT, Gemini, Grok or another app, with the connector's address.",
    "browse": "Browse the library: authors with their dates and works, such as Augustine, Richard Baxter, Thomas Brooks and John Bunyan.",
    "download": "Download the books: the top of a book file, G. K. Chesterton's Orthodoxy, as plain text with its source and license.",
    "organizations": "Your official source in every AI app: a page of the 1925 Book of Church Order with a quotation from it marked.",
    "check-ai": "How do you know your AI is right? A Spurgeon line found word for word, beside page 89 of The Salt-Cellars with the words marked.",
    "accuracy": "Accuracy: every quotation comes with a link to its source. A scanned page with the quoted words marked.",
    "privacy": "What happens to your question: who sees what and what each keeps, from your AI app to the library's connector.",
    "terms": "Terms of use: the rules for using the library's website, AI connector and book files.",
    "copyright": "Copyright: every book here is public domain in the United States, openly licensed or shared by permission. The 1889 title page of The Salt-Cellars.",
    "corrections": "Corrections log: errors found and fixed in the books, the connector and the library's public pages.",
    "support": "Supporting the library: free, with no ads. What gifts pay for, and how to give through Buy Me a Coffee or with Bitcoin.",
}

# Long pages with a list of their sections down the side (on a phone, a bar that opens the list).
SIDE = ("accuracy",)

def side_nav(body):
    """Give every h2 an id (keeping any it has) and make the side list from them, so the two can't drift."""
    links, used = [], set()
    def one(m):
        attrs, text = m.group(1), m.group(2)
        label = re.sub(r"<[^>]+>", "", text).strip()
        mid = re.search(r'\bid="([^"]+)"', attrs)
        if mid:
            hid = mid.group(1)
        else:
            hid = re.sub(r"[^a-z0-9]+", "-", label.lower().replace("'", "")).strip("-")
            attrs = f' id="{hid}"' + attrs
        assert hid not in used, f"two sections called {hid}"
        used.add(hid)
        links.append(f'    <li><a href="#{hid}">{label}</a></li>')
        return f"<h2{attrs}>{text}</h2>"
    body = re.sub(r"<h2([^>]*)>(.*?)</h2>", one, body, flags=re.S)
    chev = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
    nav = ('<nav class="side" aria-label="On this page">\n'
           f'  <button class="side-now" type="button" aria-expanded="false" hidden><span></span>{chev}</button>\n'
           '  <ol>\n' + "\n".join(links) + '\n  </ol>\n</nav>')
    return body, nav

def asset_version(name):
    """Short hash of a file, added to its link so browsers fetch a changed file at once."""
    return hashlib.sha256((OUT / name).read_bytes()).hexdigest()[:8]

def stamp_scanpage():
    """lookup.js loads scanpage.js when a page is first opened: name its version there too, so a browser holding an
    older scanpage.js fetches the new one with the new lookup.js."""
    lk = OUT / "lookup.js"
    text = lk.read_text(encoding="utf-8")
    new = re.sub(r"'scanpage\.js(?:\?v=[0-9a-f]{8})?'", "'scanpage.js?v=" + asset_version("scanpage.js") + "'", text)
    if new != text:
        lk.write_text(new, encoding="utf-8")

def build():
    stamp_scanpage()
    for key, _ in NAV:
        assert (SRC / f"{key}.html").exists(), key
    for src in sorted(SRC.glob("*.html")):
        text = src.read_text(encoding="utf-8")
        m = re.match(r"<!--\s*title:\s*(.*?)\s*\|\s*desc:\s*(.*?)\s*-->\s*", text, re.S)
        if not m:
            raise SystemExit(f"{src.name}: missing title/desc line")
        title, desc, rest = m.group(1), m.group(2), text[m.end():]
        if "<!-- body -->" not in rest:
            raise SystemExit(f"{src.name}: missing <!-- body --> line")
        head, body = rest.split("<!-- body -->", 1)
        name = src.stem
        full = title if name == "index" else f"{title} · Christian Open Library"
        items = []
        for key, label in NAV:
            if key not in TOP:
                continue
            cur = ' aria-current="page"' if key == name else ""
            cls = ' class="nav-give"' if key == "support" else ""
            items.append(f'        <li{cls}><a href="{key}.html"{cur}>{label}</a></li>')
        foot = [f'        <li><a href="{k}.html">{l}</a></li>' for k, l in NAV]
        if name in ("index", "organizations", "check-ai"):
            # The home page's heading is a full-width band with its own layout (the hero), not the usual page head.
            # The organizations page uses the same band, with its own example in the phone.
            main = f'{head.strip()}\n<div class="wrap prose">\n{body.strip()}\n</div>'
        elif name in SIDE:
            body, nav = side_nav(body)
            main = (f'<div class="side-page">\n{nav}\n<div class="side-main">\n<div class="page-head">\n{head.strip()}\n</div>\n'
                    f'<div class="prose">\n{body.strip()}\n</div>\n</div>\n</div>')
        else:
            main = (f'<div class="page-head">\n  <div class="wrap">\n{head.strip()}\n  </div>\n</div>\n'
                    f'<div class="wrap prose">\n{body.strip()}\n</div>')
        url = "https://christianopenlibrary.org/" + ("" if name == "index" else f"{name}.html")
        # GitHub Pages serves each page at /name, /name.html (and / as /index.html): name the one to index.
        head_extra = f'<link rel="canonical" href="{url}">'
        if name in ("404", "page"):
            # page.html shows nothing of its own without a page link: not for search engines.
            head_extra = '<meta name="robots" content="noindex">'
        og = f"og-{name}.png" if name in OG_ALT else "og.png"
        assert (OUT / "img" / og).exists(), f"no preview picture {og}: run tools/cards.js"
        og_alt = OG_ALT.get(name, OG_HOME_ALT)
        html = LAYOUT.format(title=full, desc=desc, name=name, url=url, head_extra=head_extra, og=og, og_alt=og_alt, og_v=asset_version("img/" + og), nav="\n".join(items),
                             footnav="\n".join(foot), main=main,
                             css_v=asset_version("style.css"), js_v=asset_version("site.js"), lk_v=asset_version("lookup.js")).replace('src="browse.js"', 'src="browse.js?v=' + asset_version("browse.js") + '"')
        if name == "404":
            # Served at any missing address, however deep, so links must start from the site root.
            html = re.sub(r'(href|src)="(?![a-z]+:|/|#)', r'\1="/', html)
        (OUT / f"{name}.html").write_text(html, encoding="utf-8")
        print("wrote", f"docs/{name}.html")
    urls = "".join(f"  <url><loc>https://christianopenlibrary.org/{'' if k == 'index' else k + '.html'}</loc></url>\n" for k, _ in NAV)
    (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "</urlset>\n", encoding="utf-8")
    print("wrote docs/sitemap.xml")
    # llms.txt: a plain-text guide for AI tools (llmstxt.org). The works count is taken from the home page's description.
    count = re.search(r"desc: ((?:Over )?[\d,]+)", (SRC / "index.html").read_text(encoding="utf-8")).group(1).lower()
    (OUT / "llms.txt").write_text((SRC / "llms.txt").read_text(encoding="utf-8").replace("{count}", count), encoding="utf-8")
    print("wrote docs/llms.txt")

if __name__ == "__main__":
    build()
    # Plain speech: flag comma-chained, long or AI-sounding sentences (see tools/plainspeak.py).
    import sys; sys.path.insert(0, str(ROOT / "tools")); import plainspeak
    flagged = [(f.name, s) for f in sorted(SRC.glob("*.html")) for s in plainspeak.sentences(f) if plainspeak.problems(s)]
    if flagged:
        print(f"plain speech: {len(flagged)} sentence(s) to look at; run python3 tools/plainspeak.py")
