#!/usr/bin/env python3
"""PSIBER for NeWS 1.1 as the NeWS workstation installs it: litecyber.ps, changed in place.

    psiber11.py LITECYBER_PS

The file is litecyber.ps of 31 March 1990 from PieMenus/NeWS/cyber3.tgz; build.sh news11
changes the copy it installs, never the one in PieMenus.

Its font pie menus offer the Folio faces of X11/NeWS (AvantGarde, Bookman, Palatino, Bembo,
Lucida and the rest). NeWS 1.1 has Times, Helvetica, Courier and Symbol: a family with none of
its faces gives PulloutPieMenu empty arrays (rangecheck in /new), and the family menus' own
findfonts fail. Each missing face is made a stand-in for Times-Roman before the menus are built.
"""
import re
import sys

path = sys.argv[1]
s = open(path, encoding="latin1").read()

START = "% Folio font pie menus\n"
END = "  /ITCMenu [\n"
if s.count(START) != 1 or s.count(END) != 1:
    sys.exit("psiber11: litecyber.ps: the font menus are not where they were")
i, j = s.index(START), s.index(END)
names = []
for n in re.findall(r"^\s+\(([A-Za-z-]+)\)\s*$", s[i:j], re.M):
    if n not in names:
        names.append(n)
if len(names) < 30:
    sys.exit(f"psiber11: litecyber.ps: only {len(names)} font names found")

lines = ["% (NeWS workstation, psiber11.py) Faces this server does not have stand in as Times-Roman.", "["]
row = ""
for n in names:
    if len(row) + len(n) + 3 > 90:
        lines.append(row)
        row = ""
    row += f" /{n}"
lines.append(row)
lines.append("] {")
lines.append("  FontDirectory 1 index known { pop } {")
lines.append("    FontDirectory exch /Times-Roman findfont put")
lines.append("  } ifelse")
lines.append("} forall")
s = s[: i + len(START)] + "\n".join(lines) + "\n" + s[i + len(START) :]

open(path, "w", encoding="latin1").write(s)
