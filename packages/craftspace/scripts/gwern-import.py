#!/usr/bin/env python3
"""Import a tag tree of gwern.net into a CraftSpace collection: Gwern Branwen's own essays in it,
and every paper, picture, data file and link his bibliography lists under those tags.

gwern.net is public domain (CC0, its pages say), and its robots.txt allows the pages this reads:
the tag pages (/doc/<tag>/index) and each essay's Markdown (/<page>.md). It keeps crawlers out of
/metadata/, where the annotations' abstracts are, so this never reads it: a card's page frames
gwern's own tag page at the entry instead, and the reader's browser shows gwern's annotation there,
as it would for any visitor. Fetches go one a second, with a plain user agent, and are cached.

  python3 packages/craftspace/scripts/gwern-import.py TAG OUT.yml MEDIA_DIR [--cache DIR] [--prefix P]

  TAG        the root of the tree, such as cat; every tag under it comes too
  OUT.yml    the items, for media-pack.mjs (CATSPACE.yml includes catalogs/catspace/GWERN-CATS.yml)
  MEDIA_DIR  where the pictures go: MEDIA_DIR/small/<prefix>/ (480 px) and MEDIA_DIR/web/<prefix>/
  --cache    the fetched pages (default ~/GroundUp/git/gwern-data)
  --prefix   the pictures' subdirectory and the items' id prefix (default gwern)

Each item's kind says what it is: essay (gwern's), paper (a PDF he keeps), picture, data, video,
article (a link out) or wiki (Wikipedia). Its `gwern` facet is its tags, and words in its title
map onto the collection's own facets (TOPICS below), so a catnip magnet pulls a photo of a cat with
catnip and gwern's catnip papers together.
"""
import html
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

import yaml

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opts = {a.split("=", 1)[0]: (a.split("=", 1)[1] if "=" in a else True) for a in sys.argv[1:] if a.startswith("--")}
if len(args) < 3:
    sys.exit(__doc__)
ROOT, OUT, MEDIA = args[0], args[1], os.path.expanduser(args[2])
CACHE = os.path.expanduser(opts.get("--cache", "~/GroundUp/git/gwern-data"))
PREFIX = opts.get("--prefix", "gwern")
SITE = "https://gwern.net"
UA = "Mozilla/5.0 (compatible; reading-list-importer)"

# Words in a title, and gwern's tags, that mean one of CatSpace's facet values.
TOPICS = [
    (r"\bcatnip|nepeta|nepetalactone", {"tags": ["catnip"], "activity": ["sniffing"]}),
    (r"silvervine|actinidia|valerian|honeysuckle|matatabi", {"tags": ["catnip"], "activity": ["sniffing"]}),
    (r"\bbox(es)?\b|if i fits", {"place": ["box"]}),
    (r"window", {"place": ["window-sill"]}),
    (r"\bknock|push(es|ing)? (things|objects)", {"mood": ["mischievous"]}),
    (r"\bhunt|predat|prey|\bbird|wildlife|mouse|mice|\brat\b", {"activity": ["hunting"]}),
    (r"\bplay(s|ing|ful)?\b|\btoys?\b|\blaser", {"activity": ["playing"], "tags": ["toy"]}),
    (r"\bgroom|\blick|earwax|\btongue", {"activity": ["grooming"]}),
    (r"\bsleep|\bnap(s|ping)?\b|\bresting\b", {"activity": ["sleeping"]}),
    (r"\bgps\b|\broam|home range|free-ranging|free-roaming|outdoor access|\bradio-?track", {"activity": ["roaming"], "tags": ["gps-collar"]}),
    (r"maine coon", {"keywords": ["maine-coon"]}),
    (r"kitten", {"tags": ["kitten"]}),
    (r"\btail\b", {"keywords": ["tail"]}),
    (r"purr", {"keywords": ["purr"]}),
    (r"\bmeow|vocal", {"keywords": ["meow"]}),
    (r"domesticat|wildcat|felis silvestris|ancestr", {"keywords": ["domestication"]}),
    (r"\blion|tiger|leopard|big cat|jaguar|cheetah", {"tags": ["lion"], "keywords": ["big-cat"]}),
    (r"\beat(s|ing)?\b|\bfood|\bdiet|\bfeed(s|ing)?\b|\bprey consumption|taurine", {"activity": ["eating"]}),
    (r"allerg", {"keywords": ["allergy"]}),
    (r"coat|colou?r|tabby|white|fur\b", {"keywords": ["coat"]}),
]
BRANCHES = {"drug"}  # tags that only group other tags
KIND_COLOR_OLD = {"essay": "#7a2e1f", "paper": "#1f3d5c", "picture": "#3d5c1f", "data": "#5c4a1f",
              "video": "#4a1f5c", "article": "#1f5c55", "wiki": "#444444"}

last_fetch = [0.0]


def fetch(path, cache_name, binary=False):
    """A page of gwern.net, from the cache or fetched (one a second)."""
    f = os.path.join(CACHE, cache_name)
    if not os.path.exists(f) or os.path.getsize(f) == 0:
        if path.startswith("/metadata/"):
            raise SystemExit(f"{path}: robots.txt keeps crawlers out of /metadata/")
        wait = 1.0 - (time.time() - last_fetch[0])
        if wait > 0:
            time.sleep(wait)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        req = urllib.request.Request(SITE + path, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        last_fetch[0] = time.time()
        open(f, "wb").write(data)
    return open(f, "rb").read() if binary else open(f, encoding="utf-8", errors="replace").read()


def slug(t, n=60):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", t.lower())).strip("-")[:n].strip("-")


def tag_page(tag):
    return fetch(f"/doc/{tag}/index", f"tags/{tag.replace('/', '_')}.html")


def tag_name(tag):
    """gwern's own name for a tag, from its page's title: 'catnip', 'cat psychology', 'taurine (cat)'."""
    m = re.search(r"<title>[‘']?(.*?)[’']? tag", tag_page(tag))
    return html.unescape(m.group(1)) if m else tag


def subtags(tag, s):
    return sorted({t for t in re.findall(r'href="/doc/([a-z0-9/._-]+)/index"', s) if t.startswith(tag + "/")})


def front_matter(md):
    m = re.match(r"---\n(.*?)\n\.\.\.\n", md, re.S)
    try:
        return yaml.safe_load(m.group(1)) if m else {}
    except yaml.YAMLError:
        return {}


def kind_of(url):
    u = url.lower().split("?")[0]
    if not u.startswith("http") and not u.startswith("/doc/"):
        return "essay"
    if "wikipedia.org" in u:
        return "wiki"
    if "youtube.com" in u or "youtu.be" in u or u.endswith((".mp4", ".webm")):
        return "video"
    if u.endswith(".pdf"):
        return "paper"
    if u.endswith((".jpg", ".jpeg", ".png", ".gif", ".webp")):
        return "picture"
    if u.endswith((".csv", ".xz", ".txt", ".docx", ".ods", ".zip")):
        return "data"
    return "article"


def split_title(t):
    """gwern's link titles are 'Title', Author Year."""
    t = html.unescape(re.sub(r"<[^>]+>", "", t))
    m = re.match(r"^['‘“\"](.*)['’”\"],\s*(.+?)\s+((?:1[5-9]|20)\d\d)[a-z]?$", t)
    if m:
        return m.group(1).strip(), m.group(2).strip(), m.group(3)
    m = re.match(r"^['‘“\"](.*)['’”\"]$", t)
    return (m.group(1) if m else t).strip(), "", ""


def topics(text):
    out = {}
    for pat, facets in TOPICS:
        if re.search(pat, text, re.I):
            for k, vs in facets.items():
                for v in vs:
                    out.setdefault(k, [])
                    if v not in out[k]:
                        out[k].append(v)
    return out


def magick(args):
    subprocess.run(["magick", *args], check=True, capture_output=True)


# gwern.net's own look for the cards, after his Manual of Style (gwern.net/style-guide, Aesthetics
# & UI/UX): monochrome, black on off-white in his abstract's thin grey border; PNG, as for line art;
# Source Serif 4 for the title, quoted as his tag pages quote others' works; a label in square
# brackets in Source Sans 3 capitals, as his UI text is; IBM Plex Mono for the tags (all three OFL,
# in his repository's font/); and for a title starting with one of their letters, one of his
# dropcats (font/dropcap/dropcat), the drop capitals he keeps for cat pages.
GWERN_REPO = os.path.expanduser(opts.get("--gwern-repo", "~/GroundUp/git/gwern.net"))
FONT = lambda f: os.path.join(GWERN_REPO, "font", f)
SERIF, SERIF_IT = FONT("ssf4/SourceSerif4-Text-Semibold.otf"), FONT("ssf4/SourceSerif4-Text-RegularItalic.otf")
SANS, MONO = FONT("ss3/SourceSans3-BASIC-Semibold.otf"), FONT("ibm-plex-mono/IBMPlexMono-RegularItalic.otf")
DROPCATS = {}
for f in sorted(os.listdir(FONT("dropcap/dropcat/light"))) if os.path.isdir(FONT("dropcap/dropcat/light")) else []:
    m = re.match(r"^([A-Z])-light-(\d+)\.png$", f)
    if m:
        DROPCATS.setdefault(m.group(1), []).append(FONT("dropcap/dropcat/light/" + f))


def card(path, w, kind, title, credit, tagline, is_file=False):
    """A card in gwern.net's style, for an item with no picture of its own."""
    if os.path.exists(path) and not opts.get("--redraw"):
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    s = w / 640.0
    px = lambda n: str(int(n * s))
    esc = lambda t: (t or "").replace("%", "%%")
    h = int(w * 0.75)
    first = (title.lstrip("“\"'‘([") or "?")[0].upper()
    cats = DROPCATS.get(first) if not is_file else None
    cat = cats[sum(map(ord, title)) % len(cats)] if cats else None
    # Others' works are quoted, as his tag pages set them, and his own essays are not; a title that
    # starts with a dropcat is not quoted either, since a dropcap never follows a quotation mark.
    rest = title.lstrip("“\"'‘([")[1:] if cat else (title if kind == "essay" or is_file else f"“{title}”")
    left = 212 if cat else 36
    def text(fill, font, body, x, y, width, pt, extra=("-kerning", "0")):
        if not (body or "").strip():
            return []
        return ["(", "-size", f"{px(width)}x", "-background", "none", "-fill", fill, "-font", font, *extra,
                "-pointsize", px(pt), f"caption:{esc(body)}", ")", "-geometry", f"+{px(x)}+{px(y)}", "-composite"]
    size = 34 if len(rest) < 60 else 28 if len(rest) < 110 else 22 if len(rest) < 180 else 18
    # His abstract's box: a thin grey border (--GW-abstract-border-color #bbb) on an off-white page.
    cmd = ["-size", f"{w}x{h}", "xc:#fcfcfc", "-gravity", "northwest",
           "-fill", "none", "-stroke", "#bbbbbb", "-strokewidth", px(1.5),
           "-draw", f"rectangle {px(10)},{px(10)} {w - int(10 * s)},{h - int(10 * s)}", "-stroke", "none"]
    if cat:
        # Multiplied onto the card, so the dropcat's white page takes the card's own.
        cmd += ["(", cat, "-resize", f"x{px(230)}", ")", "-geometry", f"+{px(28)}+{px(70)}", "-compose", "multiply", "-composite", "-compose", "over"]
    # UI text in square brackets, in the sans, as small capitals (his UI Text Conventions).
    cmd += (text("#777777", SANS, f"[{kind.upper()}]", 36, 30, 568, 17, ("-kerning", px(1.5)))
            + (text("#000000", SERIF, rest, left, 76, 604 - left, size) if not is_file
               else text("#222222", FONT("ibm-plex-mono/IBMPlexMono-Regular.otf"), rest, left, 80, 604 - left, min(size, 24)))
            + text("#333333", SERIF_IT, credit, left, 330, 604 - left, 22)
            + text("#555555", MONO, tagline, 36, 400, 568, 15)
            + [path])
    magick(cmd)


def picture(path_on_site, base):
    """gwern's own picture, as the two sizes CatSpace draws and opens."""
    ext = os.path.splitext(path_on_site)[1].lower()
    raw = fetch(path_on_site, "pictures/" + path_on_site.lstrip("/").replace("/", "_"), binary=True)
    src = os.path.join(CACHE, "pictures", path_on_site.lstrip("/").replace("/", "_"))
    for size, d in ((480, "small"), (1600, "web")):
        dst = os.path.join(MEDIA, d, PREFIX, base + ".jpg")
        if not os.path.exists(dst):
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            magick([src + "[0]", "-resize", f"{size}x{size}>", "-background", "white", "-flatten", "-quality", "86", dst])
    return f"{PREFIX}/{base}.jpg"


# 1. Walk the tag tree.
tags, todo = [], [ROOT]
while todo:
    t = todo.pop(0)
    if t in tags:
        continue
    tags.append(t)
    todo += subtags(t, tag_page(t))

# 2. Every annotated link on each tag page, once, with all its tags.
entries = {}
for t in tags:
    s = tag_page(t)
    body = s[s.find("<body"):]
    sec = None
    for m in re.finditer(r'<section id="([^"]+)"|<a href="([^"]+)"([^>]*)>', body):
        if m.group(1):
            sec = m.group(1)
            continue
        href, attrs = m.group(2), m.group(3)
        if "include-annotation" not in attrs and "link-annotated" not in attrs:
            continue
        if href.startswith("#") or href.startswith("/metadata/") or href.split("#")[0].endswith("/index"):
            continue
        orig = re.search(r'data-url-original="([^"]+)"', attrs)
        url = html.unescape(orig.group(1) if orig else href)
        if url.startswith("/"):
            url = url.split("#")[0]
        if url in ("/design", "/index", "/about", "/me", "/changelog"):
            continue
        title = re.search(r'title="([^"]*)"', attrs)
        e = entries.setdefault(url, {"url": url, "raw": html.unescape(title.group(1)) if title else "", "tags": [], "anchor": None,
                                      "archive": href if orig and href.startswith("/doc/www/") else None})
        if t not in e["tags"]:
            e["tags"].append(t)
        if sec and sec.endswith("-section") and not e["anchor"]:
            e["anchor"] = (t, sec)

# 3. Items.
items, seen = [], set()
for url, e in sorted(entries.items(), key=lambda kv: kv[0]):
    kind = kind_of(url)
    title, author, year = split_title(e["raw"])
    essay = {}
    if kind == "essay":
        essay = front_matter(fetch(url + ".md", "md/" + url.strip("/").replace("/", "_") + ".md"))
        title = html.unescape(re.sub(r"<[^>]+>", "", str(essay.get("title") or title or url.strip("/"))))
        author = author or "Gwern"
        year = year or str(essay.get("created", ""))[:4]
    # An entry with no title is a file by its name, as his tag pages list it: YYYY[-MM-DD]-author-...,
    # so the name gives the author and year for the credit, and the card sets the name as a name.
    is_file = not title
    if is_file:
        title = url.rsplit("/", 1)[-1]
        m = re.match(r"^((?:1[5-9]|20)\d\d)(?:-\d\d-\d\d)?-([a-z]+)", title)
        if m and not author:
            author, year = m.group(2).capitalize(), year or m.group(1)
    base = slug(f"{title}-{author}-{year}") or slug(url)
    iid, n = f"{PREFIX}-{base}", 2
    while iid in seen:
        iid, n = f"{PREFIX}-{base}-{n}", n + 1
    seen.add(iid)
    # Its tags below the root, leaving out the branches that only hold other tags (cat/psychology/drug).
    leaves = sorted({x for t in e["tags"] for x in t.split("/")[1:] if x not in BRANCHES} or {ROOT})
    tagline = ", ".join(tag_name(t) for t in e["tags"])
    credit = " ".join(x for x in (author, year) if x)
    full_url = url if url.startswith("http") else SITE + url
    # Where the card's page frames gwern.net: the essay itself, or the tag page at the entry.
    t0, sec = e["anchor"] or (e["tags"][0], None)
    tag_url = f"{SITE}/doc/{t0}/index" + (f"#{sec}" if sec else "")
    embed = full_url if kind == "essay" else tag_url
    if kind == "picture" and url.startswith("/doc/"):
        file = picture(url, iid)
    elif kind == "essay" and essay.get("thumbnail"):
        file = picture(essay["thumbnail"], iid)
    else:
        for size, d in ((480, "small"), (1600, "web")):
            card(os.path.join(MEDIA, d, PREFIX, iid + ".png"), size, kind, title, credit, tagline, is_file)
        file = f"{PREFIX}/{iid}.png"
    found = topics(" ".join([title, tagline, essay.get("description", "") or ""]))
    caption = (essay.get("description") or
               f"{title}{', by ' + author if author and author != 'Gwern' else ''}{' (' + year + ')' if year else ''}, "
               f"in gwern.net's bibliography under {', '.join(e['tags'])}.")
    item = {
        "id": iid, "file": file, "title": title if kind != "essay" else f"{title} (Gwern)",
        "kind": kind, "source": full_url, "source_label": "gwern.net" if kind == "essay" else "The work",
        "embed": embed, "gwern": leaves,
        "caption": caption,
        "credit": "From Gwern Branwen's gwern.net" + (": his essay" if kind == "essay" else f", his bibliography for {', '.join(e['tags'])}") + "."
                  + (f" The picture: {html.unescape(re.sub(r'<[^>]+>', '', str(essay['thumbnail-text'])))}" if essay.get("thumbnail-text") else ""),
        "rights": "gwern.net is public domain (CC0). The works it links to are their authors'.",
        "links": [{"url": tag_url, "label": f"On gwern.net, under {t0}"}]
                 + ([{"url": SITE + e["archive"], "label": "gwern.net's archived copy"}] if e["archive"] else []),
        "keywords": sorted(set(["gwern"] + leaves + found.pop("keywords", []))),
    }
    if year:
        item["year"] = int(year)
    for k, vs in found.items():
        item[k] = vs
    if kind == "essay" and essay.get("importance") is not None:
        item["importance"] = essay["importance"]
    items.append(item)

head = (f"# gwern.net's {ROOT} tags, for CraftSpace: made by packages/craftspace/scripts/gwern-import.py\n"
        f"# from the tag pages {', '.join('/doc/' + t + '/index' for t in tags[:3])}{' and the rest' if len(tags) > 3 else ''}\n"
        f"# ({len(tags)} tags, {len(items)} items). Remake it rather than editing it.\n\n")
open(OUT, "w").write(head + yaml.safe_dump({"items": items}, sort_keys=False, allow_unicode=True, width=100))
from collections import Counter
print(f"{OUT}: {len(items)} items from {len(tags)} tags:", dict(Counter(i['kind'] for i in items)))
