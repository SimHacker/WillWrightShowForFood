#!/usr/bin/env python3
"""A tree of markdown and PNG made into a web site the machine's browsers can read.

    www.py <markdown tree> <html tree> [--home <url>] [--home-page <file>]

The tree reads on GitHub as it is; build.sh www puts the HTML it makes into Apache's htdocs
and don's public_html. The browsers on the disk are Netscape 1.0 (December 1994), Mosaic 2.7b4
and Navigator 4.61, so the HTML is what the oldest reads:
  - a .md becomes a .html, and links to .md files go to the .html;
  - a .png becomes a .gif (PNG is of 1996, after Netscape 1.0), and images that named it too;
  - tables are definition lists, as Netscape 1.0 has no tables (1.1 added them), and\n    XHTML's <br /> is <br>;
  - the text is ISO 8859-1, the browsers' character set, with dashes, quotes and ellipses
    in ASCII, and anything else as a character reference;
  - each page but the tree's home page (--home-page, index.md unless set; '' for none) ends
    with a link to the site's (--home, / unless set).
Other files are copied as they are.
"""

import argparse
import html
import re
import shutil
import sys
from pathlib import Path

import markdown
from PIL import Image

ASCII = {"\u2014": "--", "\u2013": "-", "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2026": "...", "\u00a0": " ", "\u2192": "->"}


def tables_as_lists(md: str) -> str:
    """A markdown table as a definition list, its header row dropped: each row's last cell is
    the definition, its first the term, and any between them in parentheses after it."""
    out, block = [], []

    def flush():
        if not block:
            return
        rows = [[c.strip() for c in line.strip().strip("|").split("|")] for line in block]
        rows = [r for r in rows if not all(re.fullmatch(r":?-{3,}:?", c) for c in r)][1:]
        out.append("")
        for r in rows:
            term = r[0] + (f" ({', '.join(r[1:-1])})" if len(r) > 2 else "")
            out.extend([term, f":   {r[-1]}", ""])
        block.clear()

    fenced = False
    for line in md.splitlines():
        if line.startswith("```"):
            fenced = not fenced
        if not fenced and line.lstrip().startswith("|"):
            block.append(line)
            continue
        flush()
        out.append(line)
    flush()
    return "\n".join(out) + "\n"


def links(body: str) -> str:
    body = re.sub(r'href="(?![a-z]+:)([^"#]*?)\.md((#[^"]*)?)"', r'href="\1.html\2"', body)
    body = re.sub(r'src="(?![a-z]+:)([^"]*?)\.png"', r'src="\1.gif"', body)
    return re.sub(r"\s*/>", ">", body)


def latin1(text: str) -> bytes:
    for k, v in ASCII.items():
        text = text.replace(k, v)
    return text.encode("iso-8859-1", "xmlcharrefreplace")


def page(src: Path, home: str, is_home: bool) -> bytes:
    md = src.read_text(encoding="utf-8")
    body = links(markdown.markdown(tables_as_lists(md), extensions=["fenced_code", "def_list"]))
    m = re.search(r"<h1>(.*?)</h1>", body, re.S)
    title = html.unescape(re.sub(r"<[^>]+>", "", m.group(1))) if m else src.stem
    foot = "" if is_home else f'\n<HR>\n<ADDRESS><A HREF="{home}">tumtum</A></ADDRESS>'
    doc = f"<HTML>\n<HEAD><TITLE>{html.escape(title, quote=False)}</TITLE></HEAD>\n<BODY>\n{body}{foot}\n</BODY>\n</HTML>\n"
    return latin1(doc)


def gif(src: Path, dst: Path) -> None:
    im = Image.open(src)
    if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        im = Image.alpha_composite(bg, im)
    if im.mode not in ("1", "L", "P"):
        im = im.convert("RGB").convert("P", palette=Image.Palette.ADAPTIVE, colors=256)
    im.save(dst, "GIF")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("src", type=Path)
    ap.add_argument("dst", type=Path)
    ap.add_argument("--home", default="/")
    ap.add_argument("--home-page", default="index.md")
    a = ap.parse_args()
    count = 0
    for f in sorted(a.src.rglob("*")):
        if f.is_dir() or f.name.startswith("."):
            continue
        rel = f.relative_to(a.src)
        out = a.dst / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        if f.suffix == ".md":
            out.with_suffix(".html").write_bytes(page(f, a.home, bool(a.home_page) and rel == Path(a.home_page)))
        elif f.suffix == ".png":
            gif(f, out.with_suffix(".gif"))
        else:
            shutil.copyfile(f, out)
        count += 1
    print(f"www.py: {count} files from {a.src} into {a.dst}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
