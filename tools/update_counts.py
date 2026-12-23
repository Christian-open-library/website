#!/usr/bin/env python3
"""Keep the library's public counts in step with the books repo (Matt, 2026-12-12: "Keep all this updated in the
future as the library grows").

Run:  python3 -I tools/update_counts.py   (tools/nightly.sh runs it after update_catalog.py)

Reads the books repo's main branch from the local clone ($COL_BOOKS, default ~/library-work/books; only fetched,
never checked out, so the shared clone stays as it is) and rewrites:
- src/index.html: the works count in the page description and the facts row. Since 2026-12-19 this is the
  library's full live count (Matt, 2026-12-09: the exact live count, permission documents included): the works in
  the connector's deployed build ($COL_CONNECTOR, default ~/library-connector, data/deployed-office.json), which is
  the books repo plus the church documents used by permission, less any work the nightly held back. The same number
  goes in the GitHub profile's opening line. COL_HOME_COUNT=books puts back the books repo count; it is also used
  when the build can't be read. Browse, the Download page and the profile's "public-domain" row keep the books count.
- src/download.html: works, files, ZIP size and unzipped size. The ZIP size is an estimate: a fixed sample of 600
  files is compressed the way a ZIP does (deflate, level 6) and the ratio applied to the whole.
- the .github repo ($COL_FRONT_DOOR, default ~/library-work/front-door): catalog.csv copied from the books repo
  without its Folder column, and
  the works count on the profile page. Committed and pushed there when it changed.
Works come from docs/catalog.json (the Browse list update_catalog.py just made from the same books repo).
Prints what changed. Changes nothing if the books repo can't be read.
"""
import csv, io, json, os, pathlib, re, subprocess, sys, zlib

SITE = pathlib.Path(__file__).resolve().parent.parent
BOOKS = pathlib.Path(os.environ.get("COL_BOOKS", pathlib.Path.home() / "library-work/books"))
FRONT = pathlib.Path(os.environ.get("COL_FRONT_DOOR", pathlib.Path.home() / "library-work/front-door"))
CONNECTOR = pathlib.Path(os.environ.get("COL_CONNECTOR", pathlib.Path.home() / "library-connector"))
SAMPLE = 600


def live_works():
    """Works in the connector's deployed build, or None (unreadable, or COL_HOME_COUNT=books)."""
    if os.environ.get("COL_HOME_COUNT") == "books":
        return None
    try:
        import sqlite3
        build = json.loads((CONNECTOR / "data/deployed-office.json").read_text())["build"]
        if not re.fullmatch(r"[0-9]{8}-[0-9]{6}", str(build)):
            return None
        db = CONNECTOR / "data/build" / build / "library.sqlite"
        with sqlite3.connect(f"file:{db}?mode=ro", uri=True) as c:
            n = c.execute("SELECT count(*) FROM works").fetchone()[0]
        return n if n > 0 else None
    except Exception as e:
        print(f"counts: live build not read ({e}); home page keeps the books count")
        return None


def git(repo, *args, text=True):
    return subprocess.run(["git", "-C", str(repo), *args], capture_output=True, check=True, text=text).stdout


def live_ref():
    """The books repo commit the live library was built from, so books that are merged but not live yet stay out of
    the public list and the counts (2026-12-22: 6,313 titles were listed before their build was approved).
    origin/main when that commit can't be read."""
    try:
        sha = json.loads((CONNECTOR / "data/deployed-office.json").read_text())["repo_commit"]
        if re.fullmatch(r"[0-9a-f]{40}", str(sha)):
            git(BOOKS, "merge-base", "--is-ancestor", sha, "origin/main")
            return sha
    except Exception as e:
        print(f"counts: live commit not read ({type(e).__name__}); using the books repo's main")
    return "origin/main"


def books_numbers():
    git(BOOKS, "fetch", "-q", "origin", "main")
    rows = git(BOOKS, "ls-tree", "-r", "-l", "-z", live_ref()).split("\0")
    blobs = []
    for r in filter(None, rows):
        meta, _path = r.split("\t", 1)
        _mode, kind, sha, size = meta.split()
        if kind == "blob":
            blobs.append((sha, int(size)))
    total = sum(s for _, s in blobs)
    step = max(1, len(blobs) // SAMPLE)
    raw = packed = 0
    for sha, _ in blobs[::step][:SAMPLE]:
        data = git(BOOKS, "cat-file", "blob", sha, text=False)
        raw += len(data)
        packed += len(zlib.compress(data, 6))
    return len(blobs), total, total * packed / raw


def gb(n):
    return n / 1e9


def update_download(works, files, total, zipped):
    p = SITE / "src/download.html"
    s = p.read_text()
    files_round = round(files, -2)
    zip_text = f"About {gb(zipped):.0f} GB" if gb(zipped) >= 2 else f"About {gb(zipped):.1f} GB"
    new = re.sub(r"<strong>[\d,]+ works in about [\d,]+ files\.</strong>",
                 f"<strong>{works:,} works in about {files_round:,} files.</strong>", s)
    new = re.sub(r"<strong>About [\d.]+ GB to download</strong> as a ZIP\. About [\d.]+ GB once unzipped\.",
                 f"<strong>{zip_text} to download</strong> as a ZIP. About {gb(total):.1f} GB once unzipped.", new)
    if new == s:
        return False
    p.write_text(new)
    return True


def update_home(works):
    p = SITE / "src/index.html"
    s = p.read_text()
    new = re.sub(r"desc: [\d,]+ free works:", f"desc: {works:,} free works:", s, count=1)
    new = re.sub(r"</svg>[\d,]+ works</li>", f"</svg>{works:,} works</li>", new, count=1)
    if new == s:
        return False
    p.write_text(new)
    return True


def public_catalog(text):
    """The catalog without its Folder column: the public list names works, not where their files sit
    (Matt, 2026-12-14: "The quieter the better")."""
    rows = list(csv.reader(io.StringIO(text, newline="")))
    keep = [i for i, h in enumerate(rows[0] if rows else []) if h != "Folder"]
    out = io.StringIO()
    csv.writer(out, lineterminator="\n").writerows([[r[i] for i in keep if i < len(r)] for r in rows])
    return out.getvalue()


def live_only(text, ref):
    """catalog.csv less the works the live build left out. catalog_full.csv has the same rows in the same order, with
    each work's file; unchanged when the build can't be read or the two don't line up."""
    try:
        import sqlite3
        build = json.loads((CONNECTOR / "data/deployed-office.json").read_text())["build"]
        if not re.fullmatch(r"[0-9]{8}-[0-9]{6}", str(build)):
            return text
        with sqlite3.connect(f"file:{CONNECTOR / 'data/build' / build / 'library.sqlite'}?mode=ro", uri=True) as c:
            keys = {k for (k,) in c.execute("SELECT key FROM works")}
        full = list(csv.DictReader(io.StringIO(git(BOOKS, "show", f"{ref}:catalog_full.csv"), newline="")))
        rows = list(csv.reader(io.StringIO(text, newline="")))
        if len(rows) != len(full) + 1 or any(r[:2] != [f["Author"], f["Title"]] for r, f in zip(rows[1:], full)):
            print("counts: the two catalogs don't line up; the public list keeps every work")
            return text
        out = io.StringIO()
        csv.writer(out, lineterminator="\n").writerows([rows[0]] + [r for r, f in zip(rows[1:], full) if f["File"] in keys])
        return out.getvalue()
    except Exception as e:
        print(f"counts: live works not read ({type(e).__name__}: {e}); the public list keeps every work")
        return text


def update_front_door(works, live):
    git(FRONT, "pull", "-q", "--ff-only", "origin", "main")
    ref = live_ref()
    text = live_only(git(BOOKS, "show", f"{ref}:catalog.csv"), ref)
    (FRONT / "catalog.csv").write_text(public_catalog(text))
    readme = FRONT / "profile/README.md"
    s = readme.read_text()
    s = re.sub(r"(\| \*\*The Library\*\* \| )[\d,]+( public-domain)", rf"\g<1>{works:,}\g<2>", s, count=1)
    s = re.sub(r"(An independent library of )[\d,]+( works)", rf"\g<1>{live:,}\g<2>", s, count=1)
    readme.write_text(s)
    if not git(FRONT, "status", "--porcelain", "--", "catalog.csv", "profile/README.md").strip():
        return False
    git(FRONT, "add", "catalog.csv", "profile/README.md")
    git(FRONT, "commit", "-q", "-m", f"Refresh the public catalog: {works:,} works (nightly)")
    git(FRONT, "push", "-q", "origin", "HEAD:main")
    return True


def main():
    works = len(json.loads((SITE / "docs/catalog.json").read_text())["works"])
    try:
        files, total, zipped = books_numbers()
    except Exception as e:
        print(f"counts: books repo not read ({e}); nothing changed")
        return 0
    live = live_works() or works
    print(f"counts: {works:,} works, {files:,} files, {gb(total):.2f} GB, ZIP about {gb(zipped):.2f} GB; live {live:,}")
    if update_download(works, files, total, zipped):
        print("counts: download page updated")
    if update_home(live):
        print("counts: home page updated")
    if os.environ.get("COL_NO_FRONT_DOOR") != "1":
        if git(FRONT, "status", "--porcelain").strip():
            print(f"counts: {FRONT} has uncommitted changes; GitHub page and catalog skipped")
        elif update_front_door(works, live):
            print("counts: GitHub catalog and profile updated")
    return 0


if __name__ == "__main__":
    sys.exit(main())
