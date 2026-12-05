#!/usr/bin/env python3
"""NeWS 1.1's lib/NeWS as the NeWS workstation installs it, written to OUT.

    news11-lib.py NEWS_TREE OUT

The tree (~/GroundUp/Code/NeWS/NeWS) has six files edited in 2011, for another machine, that
null the cursor, icon and default fonts and a scroll arrow image, so every window fails here.
Those go back to the head revisions in lib/NeWS/RCS, keeping the two additions that were meant:
init.ps loading piemenu.ps and softmenu.ps, and its &server_hook. UI.ps learns the Type 4
keyboard (a Type 5 answers as one), which it otherwise rejects, undefining UI_private, so
liteUI.ps fails and nothing takes keys. sun4_keys.ps is already in the tree.
"""
import os
import sys

tree, out = sys.argv[1], sys.argv[2]
lib = os.path.join(tree, "lib/NeWS")


def head(name):
    """The head revision's full text, the first text block after desc in the ,v file."""
    t = open(os.path.join(lib, "RCS", name + ",v"), encoding="latin1").read()
    k = t.index("\ntext\n@", t.index("\ndesc\n")) + 7
    parts = []
    while True:
        n = t.index("@", k)
        if t[n + 1 : n + 2] == "@":
            parts.append(t[k : n + 1])
            k = n + 2
        else:
            parts.append(t[k:n])
            return "".join(parts)


def once(s, old, new, name):
    if s.count(old) != 1:
        sys.exit(f"news11-lib: {name}: {old!r} is not there exactly once")
    return s.replace(old, new)


files = {f: head(f) for f in ["cursor.ps", "icon.ps", "liteitem.ps", "util.ps", "init.ps"]}

s = files["init.ps"]
if s.count("(NeWS/litemenu.ps) LoadFile {") != 1:
    sys.exit("news11-lib: init.ps: the litemenu.ps load is not there exactly once")
i = s.index("(NeWS/litemenu.ps) LoadFile {")
j = s.index("\n", i) + 1
s = s[:j] + "  (NeWS/piemenu.ps) LoadFile pop\n  (NeWS/softmenu.ps) LoadFile pop\n" + s[j:]
s = once(s, "/RemoteHostRegistry 100 dict def", "/&server_hook {} def\n\n/RemoteHostRegistry 100 dict def", "init.ps")
cur = open(os.path.join(lib, "init.ps"), encoding="latin1").read()
if "&server_hook\n" not in cur:
    sys.exit("news11-lib: init.ps in the tree no longer calls &server_hook")
s = once(s, "\t\texch pop exch pop dup\n\t\tgetsocketpeername /OriginatingHost exch def\n",
         "\t\texch pop exch pop dup\n\t\tgetsocketpeername /OriginatingHost exch def\n&server_hook\n", "init.ps")
files["init.ps"] = s

u = open(os.path.join(lib, "UI.ps"), encoding="latin1").read()
u = once(u, "/KB_SUN3\t3\tdef\n", "/KB_SUN3\t3\tdef\n/KB_SUN4\t4\tdef\n", "UI.ps")
u = once(u, "\tKB_SUN3 {\n\t\t(NeWS/sun3_keys.ps) run\n\t}\n",
         "\tKB_SUN3 {\n\t\t(NeWS/sun3_keys.ps) run\n\t}\n\tKB_SUN4 {\n\t\t(NeWS/sun4_keys.ps) run\n\t}\n", "UI.ps")
files["UI.ps"] = u

os.makedirs(out, exist_ok=True)
for name, text in files.items():
    with open(os.path.join(out, name), "w", encoding="latin1") as f:
        f.write(text)
