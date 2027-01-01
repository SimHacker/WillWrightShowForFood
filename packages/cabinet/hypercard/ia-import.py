#!/usr/bin/env python3
"""The Internet Archive's stacks into the HyperCard library.

After scripts/hypercard-ia.py --fetch has cached the stacks HC reads (HyperCard 2.x) in the pack's
work directory, ia/<item>/<stack>.bin, this gives each one:

- a copy beside HC-Web, in hc-web/, where the player fetches stacks by name (a name two items
  share gets its item's id in front);
- a directory in the library, stacks/<id>/STACK.yml, from catalogs/hyperspace/CANDIDATES.yml: the
  item's title, author, year and why it is here, its topics, the Archive as its source and our
  server as its mirror;
- `showcase` for the item's main stack (the one named like the item, else the largest), so it gets
  a room, after the stacks already showcased.

Stacks that are HyperCard 1.x wait in ia-survey.yml for the conversion step (HYPERCARD-PLAYER.md).

  python3 packages/cabinet/hypercard/ia-import.py        then library.py, hypercard-cards.mjs, hypercard-packs.sh
"""
import os, re, shutil
from pathlib import Path
import yaml

HERE = Path(__file__).resolve().parent
W = Path(os.environ.get("HYPERCARD_WORK", Path.home() / "GroundUp/git/hypercard-packs"))
CANDS = HERE.parent.parent.parent / "catalogs/hyperspace/CANDIDATES.yml"


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("'", "")).strip("-")[:60]


def main():
    cands = {c["ia"]: c for c in yaml.safe_load(CANDS.read_text())["candidates"]}
    survey = yaml.safe_load((W / "ia-survey.yml").read_text())
    have = {yaml.safe_load(p.read_text())["file"] for p in HERE.glob("stacks/*/STACK.yml")}
    shown = [yaml.safe_load(p.read_text()).get("showcase") or 0 for p in HERE.glob("stacks/*/STACK.yml")]
    next_show = max(shown) + 1
    added = waiting = 0
    for item in survey:
        c = cands.get(item["ia"], {})
        readable = [s for s in item["stacks"] if s.get("reads")]
        waiting += len(item["stacks"]) - len(readable)
        if not readable:
            continue
        name_of = lambda s: s["title"].lower()
        main_stack = next((s for s in readable if slug(s["title"]) in slug(c.get("title", "")) or slug(c.get("title", "")) in slug(s["title"])), None) or max(readable, key=lambda s: s.get("size", 0))
        for s in readable:
            src = W / "ia" / item["ia"] / s["file"]
            if not src.exists():
                continue
            file = s["file"] if s["file"] not in have else f"{item['ia']}-{s['file']}"
            shutil.copyfile(src, W / "hc-web" / file)
            have.add(file)
            sid = slug(f"{c.get('title', item['ia'])}-{s['title']}") if len(readable) > 1 and s is not main_stack else slug(c.get("title", s["title"]))
            d = HERE / "stacks" / sid
            if d.exists():
                continue
            d.mkdir(parents=True)
            by = c.get("by")
            rec = {
                "id": sid,
                "file": file,
                "title": s["title"] if s is not main_stack else c.get("title", s["title"]),
                "about": c.get("why", "A stack from the Internet Archive's HyperCard collection") if s is main_stack else f"A stack of {c.get('title', item['ia'])}",
                "group": "archive",
                "by": ", ".join(by) if isinstance(by, list) else (by or "unknown"),
                **({"year": c["year"]} if c.get("year") else {}),
                "topics": list(dict.fromkeys((c.get("topics") or []) + ["internet-archive", "hyperspace"])),
                "players": ["hc-web"],
                "from": f"The Internet Archive, {item['ia']}",
                "sources": [{"kind": "internet-archive", "page": f"https://archive.org/details/{item['ia']}", "file": s["url"], "format": s["format"]}],
                "mirrors": [{"kind": "hyperties", "url": f"https://hyperties.org/packs/hypercard/hc-web/{file}"}],
                "card": f"/packs/hypercard/cards/{sid}.png",
                **({"showcase": next_show} if s is main_stack else {}),
                "notes": ["Fetched from the Internet Archive and cached on our server (1 January 2027)."],
            }
            if s is main_stack:
                next_show += 1
            header = f"# {rec['title']}: a stack of the Machine Room's HyperCard library, from the Internet Archive.\n\n"
            (d / "STACK.yml").write_text(header + yaml.safe_dump(rec, allow_unicode=True, sort_keys=False, width=100))
            added += 1
    print(f"{added} stacks added to the library; {waiting} HyperCard 1.x stacks wait for conversion")


if __name__ == "__main__":
    main()
