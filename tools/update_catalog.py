#!/usr/bin/env python3
"""Make docs/catalog.json for the Browse page from the library's catalog.

Run:  python3 tools/update_catalog.py   (tools/nightly.sh runs it and publishes any change)

The books repo rebuilds catalog_full.csv after every merge; it carries each work's source page
and license, which the Browse page links to. That repo is private, so it is read from the local
clone ($COL_BOOKS). If that fails, the public catalog.csv in the .github repo is used (no source links then).
Rows keep the catalog's order (by author's last name).

Also written:
- a short display title for each work: cut at its first natural break, and for books from before
  1700 in modern spelling (u/v, i/j, final e and the like only; names are left alone). The spelling
  table is the connector's (~/library-connector, or $COL_CONNECTOR); without it titles keep their
  old spelling. Searching still matches the old spelling too.
- each author's dates and a one-line note, from the books repo's authors.csv.
- each work's tradition, for the Browse filter (see work_tradition below), and each author's year of death, so
  the Browse page can put a later edition or translation in its writer's century.
- one name for a writer the library files under two or three (SAME_WRITER below).
- each work's id in the live library, so the Browse page can search inside a book, and only the works that are live: the
  catalog is read as it was when the live build was made (the connector's data/deployed-office.json), so books added to
  the books repo are listed here once they can be searched and read. The connector's deploy/shelves.py makes the search
  server's shelves from this file: run it with each batch of new books.
- whether each work's text was read from a scan by computer, so Browse can say to expect wrong words.
- docs/titles.json: each work's full title as printed, loaded only when someone opens a book.
- docs/readers/: the e-book of each work, for "Send to my e-reader".
- docs/scans.json: the archive.org scans of the library's works, and those its typed-up works were found in (the private
  scan-pages repo's work_scans.csv), the only ones a page link opens.
"""
import collections, csv, hashlib, io, json, os, pathlib, re, sqlite3, subprocess, sys, urllib.request

# The books repo is read from the local clone's origin/main ($COL_BOOKS, default ~/library-work/books), fetched first.
BOOKS = pathlib.Path(os.environ.get("COL_BOOKS", pathlib.Path.home() / "library-work/books"))
def books_file(name, commit="origin/main"):
    return ["git", "-C", str(BOOKS), "show", f"{commit}:{name}"]
CONNECTOR = pathlib.Path(os.environ.get("COL_CONNECTOR", pathlib.Path.home() / "library-connector"))
PUBLIC = "https://raw.githubusercontent.com/Christian-open-library/.github/main/catalog.csv"
AUTHORS = books_file("authors.csv")
OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "catalog.json"
TITLES = OUT.with_name("titles.json")
SCANS = OUT.with_name("scans.json")
WRITERS = OUT.with_name("writers.json")
READERS = OUT.with_name("readers")
READERS_FROM = "https://read.christianopenlibrary.org/books.json"
LICENSES = {"public-domain": "Public domain", "cc0": "Public domain (CC0)", "cc-by-sa": "CC BY-SA 4.0", "cc-by": "CC BY"}

def live():
    """(the books repo commit the live build was made from, {file path: work id} of the works in it, the ids of those whose text was read
    from a scan by computer, {file path: source address}), or ("origin/main", {}, set(), {}) where the connector's build isn't here."""
    try:
        d = json.loads((CONNECTOR / "data/deployed-office.json").read_text(encoding="utf-8"))
        build, commit = d["build"], d["repo_commit"]
        if not re.fullmatch(r"[0-9]{8}-[0-9]{6}", build) or not re.fullmatch(r"[0-9a-f]{40}", commit):
            raise ValueError("build or commit")
        db = sqlite3.connect(f"file:{CONNECTOR / 'data/build' / build / 'library.sqlite'}?mode=ro", uri=True)
        try:
            return commit, dict(db.execute("SELECT key, id FROM works")), {i for i, in db.execute("SELECT id FROM works WHERE ocr")}, \
                dict(db.execute("SELECT key, source_url FROM works WHERE source_url LIKE 'http%'"))
        finally:
            db.close()
    except (OSError, ValueError, KeyError, TypeError, sqlite3.Error) as e:
        print(f"note: no live build to match ({type(e).__name__}: {e}); works carry no ids", file=sys.stderr)
        return "origin/main", {}, set(), {}

def fetch(commit):
    subprocess.run(["git", "-C", str(BOOKS), "fetch", "-q", "origin"], capture_output=True, timeout=600)
    try:
        out = subprocess.run(books_file("catalog_full.csv", commit), capture_output=True, timeout=180, check=True).stdout.decode("utf-8")
        if out.startswith("Author,Title,"):
            return out, "books repo"
    except Exception:
        pass
    return urllib.request.urlopen(PUBLIC, timeout=60).read().decode("utf-8"), "public catalog"

WORKS_TRAD = books_file("work_traditions.csv")
# Labels waiting for the next full build (a push to main would start one): best guesses for works that had none (Matt,
# 2026-12-24: "Make sure you get a label on everything, make your best educated guesses").
LABELS = "origin/browse-labels"
VAGUE = {"Other", "Other Christian"}
# Writers the library files under more than one name, each checked to be one person (the same dates in authors.csv, the
# same surname): the name shown -> the others. The search server answers to and with the shown name (deploy/shelves.py).
SAME_WRITER = {
    "Al-Ghazzali": ["Ghazzali"],
    "Alfred Plummer": ["A. Plummer"],
    "Ambrose of Milan": ["Ambrose"],
    "Anselm of Canterbury": ["Anselm"],
    "Armand Jean du Plessis Richelieu": ["Armand Jean de Plessis Richelieu"],
    "Charles Spurgeon": ["Charles H. Spurgeon"],
    "Christina Rossetti": ["Christina Georgina Rossetti"],
    "E. M. Bounds": ["Edward McKendree Bounds"],
    "Ellen G. White": ["Ellen Gould Harmon White"],
    "Ernst Wilhelm Hengstenberg": ["E. W. Hengstenberg"],
    "Eusebius of Caesarea": ["Eusebius"],
    "François Fénelon": ["François de Salignac de La Mothe- Fénelon"],
    "François La Rochefoucauld": ["François duc de La Rochefoucauld"],
    "Fyodor Dostoevsky": ["Fyodor Dostoyevsky"],
    "Handley C. G. Moule": ["H. C. G. Moule", "Handley Moule"],
    "Henry Elias Dosker": ["Henry E. Dosker"],
    "Jacques-Bénigne Bossuet": ["Jacques Bénigne Bossuet"],
    "James A. Wylie": ["J. A. Wylie"],
    "James Barnett Taylor": ["James B. Taylor"],
    "James Hudson Taylor": ["J. Hudson Taylor"],
    "James W. Alexander": ["James Waddell Alexander"],
    "Jean d'Espagne": ["Jean d' Espagne"],
    "John Amos Comenius": ["Johann Amos Comenius"],
    "John Calvin": ["Jean Calvin"],
    "John R. Macduff": ["John Ross Macduff"],
    "Margaret Fell Fox": ["Margaret Askew Fell Fox"],
    "Matthew Gregory Lewis": ["M. G. Lewis"],
    "Robert S. Candlish": ["Robert Candlish"],
    "Samuel M. Janney": ["Samuel McPherson Janney"],
    "Sir Hardress Waller": ["Sir Waller Hardress"],
    "Thomas Browne": ["Sir Thomas Browne"],
    "Thomas More": ["Sir Thomas More"],
    "Ulrich Zwingli": ["Huldreich Zwingli"],
    "Vladimir Soloviev": ["Vladimir Sergeyevich Solovyov"],
    "W. G. Blaikie": ["W. Garden Blaikie"],
    "William Hetherington": ["William Maxwell Hetherington"],
}
SHOWN = {other: shown for shown, others in SAME_WRITER.items() for other in others}

# Each work's tradition, as the Browse page names it. Taken from, in order: the books repo's work_traditions.csv
# (one row per work, for "Various", "Anonymous", writers who share a name and authors with no tradition); the
# church tradition in a church record's folder (Denominations/<tradition>/<body>/); the author's row in authors.csv.
TRADITIONS = {"Church Father": "Church Fathers", "Medieval": "Medieval", "Roman Catholic": "Catholic",
              "Catholic": "Catholic", "Eastern Orthodox": "Orthodox and Eastern", "Orthodox": "Orthodox and Eastern",
              "Lutheran": "Lutheran", "Reformed": "Reformed", "Anglican": "Anglican", "Puritan": "Puritan",
              "Presbyterian": "Presbyterian", "Congregationalist": "Congregational", "Congregational": "Congregational",
              "Baptist": "Baptist", "Anabaptist": "Anabaptist", "Quaker": "Quaker", "Moravian": "Moravian",
              "Methodist": "Methodist", "Holiness": "Holiness", "Pentecostal": "Pentecostal",
              "Restorationist": "Restorationist", "Brethren": "Brethren", "Unitarian": "Unitarian",
              "Other Christian": "Other Christian", "Jewish": "Jewish", "Philosopher": "Philosophy and classics",
              "Classical": "Philosophy and classics", "Other": "Other"}

def fetch_work_traditions():
    """File path -> tradition (Browse name) from the books repo's work_traditions.csv, or {}. A label on the
    browse-labels branch fills in where main has none, or only "Other"; any other label on main wins."""
    out = {}
    for cmd in (WORKS_TRAD, books_file("work_traditions.csv", LABELS)):
        try:
            text = subprocess.run(cmd, capture_output=True, timeout=120, check=True).stdout.decode("utf-8")
        except Exception:
            continue
        for r in csv.DictReader(io.StringIO(text)) if text.startswith("File,") else []:
            f, t = (r.get("File") or "").strip(), (r.get("Tradition") or "").strip()
            if f and t in TRADITIONS and out.get(f, "Other") in VAGUE:
                out[f] = TRADITIONS[t]
    return out

# Each work's subject, for the Browse page's Subject chips: the books repo's work_subjects.csv (one row per work), and the
# same file on its browse-subjects branch while that waits to be merged (a change there would start a full build).
WORK_SUBJ = [books_file("work_subjects.csv", LABELS), books_file("work_subjects.csv", "origin/browse-subjects"),
             books_file("work_subjects.csv")]
SUBJECTS = ["Sermons", "Theology", "Bible commentary", "Devotion and prayer", "Church history and lives",
            "Controversy and apologetics", "Christian life and society", "Hymns and poetry", "Creeds and catechisms",
            "Church records and order", "Bibles and study helps", "Literature and philosophy", "Other"]

def fetch_work_subjects():
    """File path -> subject from the books repo's work_subjects.csv, or {} if it can't be read."""
    subjects = {}
    for cmd in WORK_SUBJ:       # main last: a subject corrected there wins
        try:
            out = subprocess.run(cmd, capture_output=True, timeout=120, check=True).stdout.decode("utf-8")
        except Exception:
            continue
        if out.startswith("File,"):
            subjects.update({r["File"].strip(): r["Subject"].strip() for r in csv.DictReader(io.StringIO(out))
                             if r.get("File") and (r.get("Subject") or "").strip() in SUBJECTS})
    return subjects

# The scan lists live in Matt's private repo mattm4444/scan-pages since 2026-12-09 (out of the books repo, which every
# library member can read): read from its clone on homebox, else through gh.
SCAN_CLONE = pathlib.Path(os.environ.get("COL_SCANS", str(pathlib.Path.home() / "library-work/scan-pages")))
WORK_SCANS = ["gh", "api", "-H", "Accept: application/vnd.github.raw",
              "repos/mattm4444/scan-pages/contents/work_scans.csv"]

def fetch_work_scans():
    """The archive.org scans of printed editions that typed-up works were found in, word for word (the scan-pages
    repo's work_scans.csv, Scans column), as a set of ids; None if the list can't be read (the page keeps the ids it
    has, so page links never stop because the list was out of reach). Other sites' ids are left out."""
    out = ""
    try:
        out = (SCAN_CLONE / "work_scans.csv").read_text(encoding="utf-8")
    except OSError:
        try:
            out = subprocess.run(WORK_SCANS, capture_output=True, timeout=120, check=True).stdout.decode("utf-8")
        except Exception:
            return None
    if not out.startswith("File,"):
        return None
    return {i for r in csv.DictReader(io.StringIO(out)) for i in (r.get("Scans") or "").split()
            if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,150}", i)}

def work_tradition(r, by_file, authors):
    f = (r.get("File") or "").strip()
    if f in by_file:
        return by_file[f]
    m = re.match(r"Denominations/([^/]+)/", f)
    if m and m.group(1) in TRADITIONS:
        return TRADITIONS[m.group(1)]
    return TRADITIONS.get(authors.get(r["Author"].strip(), ["", "", ""])[2], "")

def died(dates):
    """The last year in an author's dates ("1483–1546" -> 1546, "428–348 BC" -> -348), or None."""
    ys = [int(y) for y in re.findall(r"\d{2,4}", dates or "")]
    if not ys or re.match(r"\s*b\.", dates):  # "b. 1970": still living, no year died
        return None
    return -min(ys) if re.search(r"\bB\.?C", dates) else max(ys)

def fetch_authors():
    """Author -> [dates, note, tradition, year died], or {} if the books repo can't be read."""
    try:
        out = subprocess.run(AUTHORS, capture_output=True, timeout=120, check=True).stdout.decode("utf-8")
    except Exception:
        return {}
    if not out.startswith("Author,"):
        return {}
    notes = {}
    for r in csv.DictReader(io.StringIO(out)):
        name, dates, note = (r.get("Author") or "").strip(), (r.get("Dates") or "").strip(), (r.get("Note") or "").strip()
        trad = (r.get("Tradition") or "").strip()
        # Said of the tradition, which the page shows only as a filter: nothing about the writer.
        note = note.replace("Tradition is a best guess.", "").strip()
        if name and (dates or note or trad):
            notes[name] = [dates[:40], note[:160], trad, died(dates)]
    return notes

# ---------- short display titles ----------
# A title is cut at its first natural break once it is long: a full stop, colon or semicolon, or "or".
BREAK = re.compile(r"\. |: |; |,? [Oo]r,? (?=[A-Z])")
ABBREV = {"dr", "mr", "mrs", "st", "viz", "no", "vol", "rev", "esq", "tho", "wm", "jo", "jno", "geo", "phil", "rom",
          "cor", "gal", "eph", "heb", "matt", "ps", "isa", "gen", "exod", "rich", "chap", "cap", "ch", "ed", "tr", "sr", "jr",
          "prov", "joh", "john", "luk", "luke", "mar", "mark", "mat", "act", "acts", "ver", "vers", "deut", "lev", "num",
          "josh", "judg", "sam", "chron", "neh", "esth", "eccl", "eccles", "cant", "jer", "ezek", "dan", "hos", "mic",
          "hab", "zech", "zach", "mal", "thess", "tim", "tit", "pet", "jam", "apoc", "psal", "esa", "ier", "iohn",
          "col", "capt", "lieut", "lievt", "lt", "maj", "hon", "gov", "bp", "abp", "prof", "messrs", "serj", "sergt", "mons"}

def natural_break(title):
    """Where the title's first natural break is (at least 15 letters in), or None."""
    for m in BREAK.finditer(title):
        if m.start() < 15:
            continue
        if title[m.start()] == ".":
            before = re.search(r"([^\W_]+)$", title[:m.start()])
            w = before.group(1) if before else ""
            # Not after an initial, an abbreviation or a numeral: "Tho. Adams", "Dr. Owen", "V. Bookes".
            if len(w) <= 1 or w.lower() in ABBREV or re.fullmatch(r"[IVXLCivxlc]+|\d+", w):
                continue
        if title[m.end():m.end() + 1].isdigit():
            continue                  # "Prov. 19. 14", "Ps. 23"
        return m.start()
    return None
DANGLING = re.compile(r"(?:[\s,;:]+(?:written|preached|delivered|published|set|made|by|the|of|and|in|into|to|a|an|with|for|at|from|on|upon|unto|that|or|wherein|whereunto|being|as|his|her|their|its|this|these|which|who|viz|together|concerning|touching|against|before|after|between|vpon|vnto|&))+\.?$", re.I)
def was_cut(title, full):
    """True when the catalog stopped the title short of the title as printed (it does at ~80 letters)."""
    a, b = (re.sub(r"[^a-z0-9]+", "", x.lower()) for x in (title, full or ""))
    return len(b) > len(a) + 3 and b.startswith(a[:max(10, len(a) - 12)])

def without_sic(title, full):
    """The library's titles carry an editor's "[sic]" as a word ("The Holiness of Chrisian Sic Churches"): taken out, as many times as the
    title as printed has it in brackets. The full title keeps it."""
    n = len(re.findall(r"\[sic\b", full, re.I))
    return re.sub(r"[ ,][Ss]ic\b", "", title, count=n).rstrip(" ,;:") if n else title

ENDS_SHORT = re.compile(r"\b(?:Rev|Col|Capt|Lieut|Lt|Maj|Hon|Gov|Prof|Dr|Mr|Mrs|St|[A-Z])$")
def carried_on(title, full):
    """A title that stops at the full stop of an abbreviation ("The Life of Rev") goes on, from the title as printed, to the end of the
    name: "The Life of Rev. John Jasper"."""
    if not ENDS_SHORT.search(title) or not re.match(r"\.[ \w]", full[len(title):len(title) + 2]) or not full.startswith(title):
        return title
    for m in re.finditer(r"[,;:(\"]| -|\.(?= |$)", full[len(title) + 1:]):
        end = len(title) + 1 + m.start()
        said = full[len(title) + 1:end]
        last = re.search(r"([^\W_]+)$", said)
        if m.group() == "." and last and (len(last.group(1)) <= 1 or last.group(1).lower() in ABBREV):
            continue                  # "Rev. L. R. Ferebee"
        if re.search(r"[^\W\d_]{3,}", said):
            return DANGLING.sub("", full[:end].rstrip()) if end <= 90 else title
    return title

def short_title(title, cut_short):
    if len(title) > 55:
        cut = natural_break(title)
        if cut is not None:
            return title[:cut].rstrip(" ,;:.")
    if cut_short:
        trimmed = DANGLING.sub("", title).rstrip(" ,;:.")
        return trimmed + "\u2026" if len(trimmed) >= 15 else title
    return title

def spelling_modernizer():
    """A function giving a word's modern spelling, or None if the connector's table isn't here."""
    root = CONNECTOR
    try:
        sys.path.insert(0, str(root))
        from indexer import modernize as M
        mod = M.Modernizer(M.load_lexicon())
    except Exception as e:
        print(f"note: titles keep their old spelling ({type(e).__name__}: {e})")
        return None
    finally:
        if sys.path and sys.path[0] == str(root):
            sys.path.pop(0)
    return lambda w: mod.modernize_text(M.fold_chars(w))

def skeleton(w):
    # Old and modern spellings that differ only in the usual printers' ways share a skeleton.
    w = w.lower().replace("vv", "w").replace("v", "u").replace("j", "i").replace("y", "i").replace("ck", "c")
    return re.sub(r"(.)\1+", r"\1", w).replace("e", "")

def modern_title(title, modern, names):
    def fix(m):
        w = m.group(0)
        if len(w) < 4 or w in names or not w.isalpha():
            return w
        cand = re.sub(r"^V[Vv]", "W", w).replace("vv", "w")     # VVorship -> Worship
        new = modern(cand) or cand
        if not new.isalpha() or skeleton(new) != skeleton(w):
            new = cand
        if new.lower() == w.lower():
            return w
        if w.isupper():
            return new.upper()
        return new[0].upper() + new[1:] if w[0].isupper() else new.lower()
    return re.sub(r"[^\W\d_]+", fix, title)

def old_spelling(year, source):
    y = re.match(r"\d{4}", year or "")
    return "umich.edu" in source or (y is not None and int(y.group(0)) < 1700)

# Under "author" in the catalog, with years, but not people.
NOT_PEOPLE = re.compile(r"^(England and Wales|Scotland|Ireland|Great Britain)$|\b(Church of|(Catholic|Presbyterian|Moravian|Episcopal|Reformed|Lutheran) Church"
                        r"|Churches|Assembly|Society|Council|Synod|Parliament)\b")

def write_writers(works, authors):
    """The search box on every page but Browse shows the way to a writer's books when the words are a writer's name:
    people with two works or more, the most works first."""
    n = collections.Counter(w[0] for w in works)
    WRITERS.write_text(json.dumps([[a, authors[a][0]] for a, k in sorted(n.items(), key=lambda t: (-t[1], t[0]))
                                   if k > 1 and authors.get(a, [""])[0] and not NOT_PEOPLE.search(a)],
                                  ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

def write_readers(ids):
    """docs/readers/<thousands>.json: the e-book of each work, for the "Send to my e-reader" link (docs/send.js). The server says which
    books it has. When it can't be asked, the files stay as they were."""
    try:
        with urllib.request.urlopen(urllib.request.Request(READERS_FROM, headers={"User-Agent": "library-website"}), timeout=60) as r:
            made = set(json.load(r))
        if len(made) < 1000:
            raise ValueError(f"only {len(made)} books")
    except (OSError, ValueError) as e:
        print(f"warning: kept docs/readers as it was ({type(e).__name__}: {e})", file=sys.stderr)
        return
    files = collections.defaultdict(dict)
    for key, n in sorted(ids.items(), key=lambda t: t[1]):
        book = hashlib.sha256(key.encode()).hexdigest()[:16]
        if n and book in made:
            files[n // 1000][n] = book
    READERS.mkdir(exist_ok=True)
    for old in READERS.glob("*.json"):
        if int(old.stem) not in files:
            old.unlink()
    for n, some in files.items():
        (READERS / f"{n}.json").write_text(json.dumps(some, separators=(",", ":")), encoding="utf-8")
    print(f"wrote docs/readers: {sum(map(len, files.values()))} books to send")

# Churches, governments, courts and societies are filed under the first word of their name, as library catalogs do, not the last ("Presbyterian
# Church in the U.S.A." under P, "Southern Baptist Convention" under S). Not people ("John Church"), nor pen names ("A Son of the Church of
# England"). The page files them the same way, from the "bodies" list sent with the catalog.
BODY = re.compile(
    r"^(?:England|Great Britain|Scotland|Ireland|United States|Canada|France|Belgium|Ontario|Parliament)\b(?! \w+$)(?!-)"
    r"|^[\w' .-]+ \([^)]*\)\. [A-Z]"                       # "Edinburgh (Scotland). Town Council"
    r"|^(?:Massachusetts|Maryland|Pennsylvania|Virginia|South Carolina|New Hampshire|New Plymouth Colony|Hereford Cathedral"
    r"|Confederate Catholics|Corporation of London|Militia of Mercy|Episcopal Church|Holy Roman Empire|United Provinces of the Netherlands)\."
    r"|^(?:City of London \(England\)|New York \(State\)|England|Great Britain)$"
    r"|\b(?:Catholic|Orthodox|Episcopal|Methodist|Presbyterian|Reformed|Brethren|Holiness|English|Ancient|Moravian|Mennonite|Apostolic|Tewahedo|Lutheran|Christ|Zion|Protestant|Eastern|Baptist|Congregational|Christian|Free|Cathedral|Dutch) (?:Church|Churches)\b|\bChurch(?:es)? (?:of|in|and)\b"
    r"|^(?!.*\b(?:Church|Guild|Fathers)$).*\b(?:Convention|Conference|Association|Synod|Assembly|Society|Council|Presbytery|University|College"
    r"|Congress|Hospital|Company|Commission|Committee|Seminary|Yearly Meeting|Years Meeting|Union|Alliance|Salvation Army|Mission|Press|Tract)\b"
    r"|^(?:Guild of|Watermen and|Paulist Fathers)")
PEN_NAME = re.compile(r"^(?:A|An|One|Some|Several|True|Son|Late|Well|Wel|Worthy|Impartial|Constant|Divine|Gentleman|Minister|Ministers|Member|Officer|Colonell|Friend|Lover|Governor|Governours|Person|Teachers|London apprentice|University pen|Parliament (?:and|Well)|Royall?|Inhabitants?|Citizens?|Student|Students|Mr|Dr|Sir)\b(?! (?:College|African))|^(?:\w\. )|^(?:Joseph|Charles|Frederick|Robert|Alfred|R\.|Benjamin|Henry|John|Virgil|Edward|William|James|George(?! Heriot)|Francis) ")

def filed_as(author):
    """The first words a body is filed under, in small letters, or None for a person."""
    if not BODY.search(author) or PEN_NAME.search(author):
        return None
    return re.sub(r"^the ", "", author.lower())

def last_word(author):
    """What the books repository's catalog sorts writers by (tools/build_catalog.py, surname_key)."""
    toks = re.sub(r"\(.*?\)|\b(Jr|Sr)\.?$", "", author).split()
    return toks[-1].lower() if toks else ""

def main():
    commit, ids, ocr, sources = live()
    text, origin = fetch(commit)
    rows = [r for r in csv.DictReader(io.StringIO(text)) if r.get("Title")]
    if ids:     # a book the live build left out (held back, or no number left: 2,273 on 2026-12-22) is not listed
        rows = [r for r in rows if (r.get("File") or "").strip() in ids]
    modern = spelling_modernizer()
    # Names are left in their own spelling: Andrewes stays Andrewes.
    names = {w for r in rows for w in re.findall(r"[^\W\d_]+", r["Author"])}
    authors, by_file, subj = fetch_authors(), fetch_work_traditions(), fetch_work_subjects()
    works, full = [], []
    for r in rows:
        # The live library's own address first: addresses are corrected there without new books (2026-12-30 and 31), and the
        # catalog of the commit above still has the old ones.
        m = re.match(r"https?://[^\s)]+", (sources.get((r.get("File") or "").strip()) or r.get("Source") or "").strip())
        src = m.group(0).rstrip(".,;") if m else ""
        lic = LICENSES.get((r.get("License") or "").strip().lower(), "")
        title, year = r["Title"].strip(), r["Year"].strip()
        ft = (r.get("Full title") or "").strip()
        cut_short = len(title) >= 60 and was_cut(title, ft)
        title = without_sic(title, ft)
        short = carried_on(short_title(title, cut_short), ft)
        if modern and old_spelling(year, src):
            short = modern_title(short, modern, names)
        writer = r["Author"].strip()
        works.append([SHOWN.get(writer, writer), title, year, r["Type"].strip(), src, lic,
                      "" if short == title else short, work_tradition(r, by_file, authors),
                      subj.get((r.get("File") or "").strip(), ""), wid := ids.get((r.get("File") or "").strip(), 0), int(wid in ocr)])
        full.append("" if ft == title else ft)
    for shown, others in SAME_WRITER.items():   # the fullest note any of his names has
        notes = [authors[n] for n in (shown, *others) if n in authors]
        if notes:
            authors[shown] = max(notes, key=lambda a: (bool(a[0]), len(a[1])))
    # A renamed writer's works move in among the works under the shown name (the list is in order of writers, then titles).
    # They go where the catalog has the shown name, or, if it only has another ("Sir Waller Hardress"), where the shown
    # name's last word belongs: before the first writer that comes after it.
    first = {}
    for i, w in enumerate(works):
        first.setdefault(w[0], i)
    filed = {}
    for i, r in enumerate(rows):
        filed.setdefault(r["Author"].strip(), i)
    for shown in SAME_WRITER:
        if shown in filed:
            first[shown] = filed[shown]
        elif shown in first:
            after = [i for n, i in filed.items() if last_word(n) > last_word(shown)]
            first[shown] = min(after) - .5 if after else len(works)
    order = sorted(range(len(works)), key=lambda i: (first[works[i][0]], works[i][1].lower() if works[i][0] in SAME_WRITER else "", i))
    works, full = [works[i] for i in order], [full[i] for i in order]
    held = {w[0] for w in works}
    # The bodies go in among the writers, before the first whose last name comes after them.
    bodies = {a: k for a in held if (k := filed_as(a))}
    moving = sorted((i for i, w in enumerate(works) if w[0] in bodies), key=lambda i: (bodies[works[i][0]], i), reverse=True)
    order = []
    for i, w in enumerate(works):
        if w[0] not in bodies:
            while moving and bodies[works[moving[-1]][0]] < last_word(w[0]):
                order.append(moving.pop())
            order.append(i)
    order += reversed(moving)
    works, full = [works[i] for i in order], [full[i] for i in order]
    # Sent to the page: dates, note and the year the author died (for the century filter).
    authors = {k: [v[0], v[1], v[3]] for k, v in sorted(authors.items()) if k in held and (v[0] or v[1])}
    version = hashlib.sha256(json.dumps(full, ensure_ascii=False).encode()).hexdigest()[:10]
    OUT.write_text(json.dumps({"fields": ["author", "title", "year", "type", "source", "license", "short", "tradition", "subject", "id", "ocr"],
                               "titles": version, "works": works, "authors": authors, "bodies": sorted(bodies)},
                              ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    TITLES.write_text(json.dumps({"version": version, "full": full}, ensure_ascii=False, separators=(",", ":")),
                      encoding="utf-8")
    write_writers(works, authors)
    if ids:
        write_readers(ids)
    # Page links (page.html#id=...) open only these scans, the library's own archive.org books: a link could name any
    # archive.org item, and the page would mark its words and cite it under the library's name. Left as it was when
    # the catalog came without source links (the public copy), so page links never all stop at once.
    ids = sorted({m.group(1) for w in works
                  if (m := re.fullmatch(r"https://archive\.org/details/([A-Za-z0-9][A-Za-z0-9._-]{0,150})/?", w[4]))})
    if ids:
        # and the scans typed-up works were found in, which their page links open (the connector's Format::scanIds)
        found = fetch_work_scans()
        if found is None:
            try:
                found = set(json.loads(SCANS.read_text(encoding="utf-8"))["ids"])
            except (OSError, ValueError, KeyError, TypeError):
                found = set()
            print("warning: scan list not readable; kept the scans already listed", file=sys.stderr)
        ids = sorted(set(ids) | found)
        SCANS.write_text(json.dumps({"ids": ids}, separators=(",", ":")), encoding="utf-8")
        print(f"wrote {SCANS.relative_to(SCANS.parent.parent)}: {len(ids)} scans")
    print(f"wrote {OUT.relative_to(OUT.parent.parent)}: {len(works)} works, {len(authors)} author notes, "
          f"{sum(1 for w in works if w[6])} short titles, "
          f"{sum(1 for w in works if w[7])} with a tradition, {sum(1 for w in works if w[8])} with a subject, "
          f"{sum(1 for w in works if w[9])} with an id in the live library, {sum(w[10] for w in works)} read by computer, "
          f"from the {origin}")

if __name__ == "__main__":
    main()
