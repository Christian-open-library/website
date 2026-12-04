# Christian Open Library website

Plain static site, served by GitHub Pages from `/docs` on `main`. All links are relative.

- Edit the page text in `src/*.html`, then run `python3 tools/build.py` to rebuild `docs/`.
- Write plainly: short sentences, one comma where you can, no clause tacked on with ", and it" / ", with" / ", so". `python3 tools/plainspeak.py` lists sentences that need another look (the build prints the count). Lists of names are fine.
- `docs/style.css`, `docs/site.js`, `docs/lookup.js`, `docs/scanpage.js`, `docs/img/` and `docs/fonts/` are edited directly.
- The search box on every page is `docs/lookup.js`. Its "See the page" view opens the printed page of a result at the Internet Archive with the words marked. `docs/scanpage.js` finds where they are: it runs in the reader's browser and asks archive.org directly, so the library's server does no work. The connector keeps a copy of `scanpage.js`, so change both together.
- `src/page.html` is what a page link opens: `page.html#id=<archive ids>&w=<sentence>&q=<five words>`. The quote links on the home, AI-check and organizations pages are page links. The page shows the book's details from archive.org's record and never prints `w` or `q`. It is kept out of search engines.
- Fonts (Geist, Geist Mono) are served from `docs/fonts/` under the SIL Open Font License; no outside requests.
- No trackers, analytics, cookies or outside fonts. Keep it that way: the privacy page says so.
- Live at https://christianopenlibrary.org (custom domain set on GitHub Pages; Cloudflare: apex and www CNAME to christian-open-library.github.io, DNS only).
- This site is the one kept copy of the Privacy, Accuracy and Corrections pages; the `.github` repo's files point here. Add new corrections to `src/corrections.html`.
- The Browse page reads `docs/catalog.json`, made from the books repo's catalog and authors.csv by `tools/update_catalog.py` (short display titles in modern spelling via the connector's spelling table in `~/library-connector`, author dates and notes); full printed titles are in `docs/titles.json`, loaded when a book is opened. Search runs in the browser (`docs/browse.js`): best-match order, editions combined, author cards, suggestions, spelling correction. `tools/nightly.sh` refreshes and publishes it every night (homebox cron, 05:37), and redraws the link-preview card `docs/img/og.png` (`tools/icons.js --og`, "Over N works" from catalog.json, new `?v=` when it changes); it skips if this clone has uncommitted changes. Log: `~/.local/state/website-catalog.log`.
- When the site's wording, rules, counts or contact change, update GitHub to match in the same session: the `.github` repo (profile/README.md, SECURITY.md, issue forms), the books repo's README, HOW-TO and AGENTS, the Connector README (via `~/library-connector/deploy/publish_public.py`), and the org and repo descriptions.
- `src/llms.txt` is a plain-text guide for AI tools (llmstxt.org); the build writes `docs/llms.txt` with the works count from the home page. `docs/4295348fffadcff1574a7804b0c08bba.txt` is the IndexNow key: to ask Bing and others to recrawl, POST the page list to https://api.indexnow.org/indexnow with that key.
