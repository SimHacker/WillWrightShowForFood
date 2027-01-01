#!/usr/bin/env python3
"""The Machine Room's HyperCard library: index its stacks, and write the showcase's rooms.

Each stack has a directory, stacks/<id>/, with STACK.yml (HYPERCARD-PLAYER.md, "Stacks like floppy
disks"). This reads them all and writes:

- STACKS.yml's `stacks:` list, the index the HyperCard machine's page reads, keeping its `players:`;
- a room in machine-room/06-machines/hypercard/ for each stack with `showcase: N`, in that order.
  Rooms of stacks no longer showcased are removed. Stacks without `showcase` stay in the library,
  reachable from the machine page, with no room of their own.

  python3 packages/cabinet/hypercard/library.py
"""
import re, shutil
from pathlib import Path
import yaml

HERE = Path(__file__).resolve().parent
ROOMS = HERE.parent / "machine-room/06-machines/hypercard"
GROUPS = {"hc": "HC", "ca": "MAC•CAM and cellular automata", "music": "Music", "games": "Games",
          "math": "Math and graphs", "art": "Art", "classics": "Classics", "archive": "From the Internet Archive", "tests": "Tests"}
ORDER = list(GROUPS)


def main():
    stacks = [yaml.safe_load(p.read_text()) for p in sorted(HERE.glob("stacks/*/STACK.yml"))]
    key = lambda s: (s.get("showcase") or 10_000, ORDER.index(s.get("group", "tests")), s["title"].lower())
    stacks.sort(key=key)
    index = [{k: s[k] for k in ("id", "file", "title", "about", "group", "by", "year", "card", "kind", "language", "after", "keywords") if k in s}
             | {"player": s["players"][0], "group_name": GROUPS.get(s.get("group"), s.get("group"))}
             for s in stacks]
    text = (HERE / "STACKS.yml").read_text()
    head = text.split("\nstacks:")[0].rstrip() + "\n\n"
    body = "# Made by library.py from stacks/*/STACK.yml: edit those, then run it again.\n"
    body += yaml.safe_dump({"stacks": index}, allow_unicode=True, sort_keys=False, width=110)
    (HERE / "STACKS.yml").write_text(head + body)

    for old in ROOMS.glob("[0-9][0-9]-*"):
        shutil.rmtree(old)
    shown = [s for s in stacks if s.get("showcase")]
    for s in shown:
        d = ROOMS / f"{s['showcase']:02d}-{s['id']}"
        d.mkdir()
        by = s.get("by", "")
        made = ("A HyperCard stack made with HC, Patricia Benedetto's clean-room HyperCard written with Claude"
                if by == "Patricia Benedetto" else f"A HyperCard stack by {by}")
        lang = {"fr": ["french"], "en": ["english"], "fr-en": ["french", "english"], "en-fr": ["english", "french"]}.get(s.get("language", ""), [])
        topics = list(dict.fromkeys(["hypercard", "hypertalk"] + ([s["kind"]] if s.get("kind") else []) + lang + [t for t in s.get("topics", []) if t not in ("hypercard", "hypertalk")]))
        room = {"type": "room", "id": f"hypercard-{s['id']}", "name": f"HyperCard {s['title']}",
                "short": s["title"], "picture": s["card"],
                "description": f"{s['about']}.{' After ' + s['after'] + '.' if s.get('after') else ''} {made}, played here by HC-Web, HC's kernel in WebAssembly.",
                "tags": {"by": [slug(by)], "machine": "hypercard", "system": "hypercard",
                         **({"year": s["year"]} if s.get("year") else {}), "topic": topics},
                "runs": {"machine": "hypercard", "stack": s["id"]}}
        if s.get("group") == "games":
            room["also"] = ["games"]
        with open(d / "ROOM.yml", "w") as fh:
            fh.write(f"# {s['title']}: a showcased stack of the HyperCard library (packages/cabinet/hypercard/stacks/{s['id']}/),\n# written by packages/cabinet/hypercard/library.py.\n\n")
            yaml.safe_dump(room, fh, allow_unicode=True, sort_keys=False, width=110)
    print(f"{len(stacks)} stacks in the library, {len(shown)} showcased")


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


if __name__ == "__main__":
    main()
