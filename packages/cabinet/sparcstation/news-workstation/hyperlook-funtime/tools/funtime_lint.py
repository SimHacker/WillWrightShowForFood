"""funtime.py lint: procedures whose begin/end, dictbegin/dictend or gsave/grestore do not balance.

A HyperLook procedure that begins a dictionary and does not end it leaves the dictionary on the
dictionary stack each time it runs; one that saves the graphics state and does not restore it
leaves a gsave behind. In a session that runs for hours (a museum's), they add up. This reads every
Funtime source, the scripts inside stacks' strings too, and reports each procedure defined as
`/Name { ... } def` (or `doc def`) whose pairs do not balance, with its file and line.

It is a heuristic, not a proof: a procedure may open a dictionary on purpose for its caller to
close (BeginDrawing, HLBEGIN, classbegin and their like). Those it knows are left out, and a
procedure can be marked deliberate with a comment `% lint: opens` on the line of its name.
"""
import os
import re

PAIRS = (("begin", "end"), ("dictbegin", "dictend"), ("gsave", "grestore"))
# Procedures that open or close on purpose, for a caller to balance.
OPENERS = {"HLBEGIN", "HLEND", "BeginDrawing", "EndDrawing", "BD", "ED", "BO", "DO", "Bd", "Ed",
           "classbegin", "classend", "BeginBuffered", "EndBuffered", "beginpackage", "endpackage"}
# File by file, the words that open or close for another to balance: the drawing and stack
# loaders' object words each open an object's dictionary, which LoadObject, DO or ME closes.
DELIBERATE = {
    "loaddraw.ps": {"LoadObject", "DR", "LI", "AR", "PO", "SP", "RE", "RR", "OV", "PI", "TE", "IM", "EPS", "EPS2", "BeginDraw", "EndDraw"},
    "lib.ps": {"DR", "LI", "AR", "PO", "SP", "RE", "RR", "OV", "PI", "TE", "IM", "EPS", "EPS2", "BeginDraw", "EndDraw", "LoadObject", "ME"},
    "load15.ps": {"BO", "DO"},
    # Reviewed (27 December 2026), each by design:
    # pie.ps: a pie saves the graphics state when it opens (PieGSave, ThrowPie) and restores it
    # in the procedures that track and close it; ThrowPie's begin is ended when the pie closes.
    "pie.ps": {"Layout", "PieGSave", "PaintSlice", "ThrowPie", "PieMotion", "DownTransition", "UpTransition", "MouseDragged", "PieMenuReveal"},
    # drawlib.ps: BEPS and EEPS begin and end an EPS figure between them; EO closes what BO opens.
    "drawlib.ps": {"EO", "BEPS", "EEPS"},
    # DrawTool.class AddFreeForm, eps.ps EPSReadFile, hscroll.ps and vscroll.ps: the closing
    # end or grestore is in each arm of an ifelse, so one runs and lint counts two.
    "DrawTool.class": {"AddFreeForm"},
    "hscroll.ps": {"HScrollOnMouse"},
    "vscroll.ps": {"VScrollOnMouse"},
    # capture.ps Capture and eps.ps EPSDrawCode: their begins run in a forked process, whose
    # dictionary stack goes when it ends.
    "capture.ps": {"Capture"},
    "eps.ps": {"EPSReadFile", "EPSDrawCode"},
}
NAME = re.compile(rb"[^\s()<>\[\]{}/%]+")


def tokens(b, line0=1):
    """(kind, text, line) for names, literal names, braces and strings; comments skipped."""
    i, n, line = 0, len(b), line0
    while i < n:
        c = b[i:i + 1]
        if c == b"\n":
            line += 1
            i += 1
        elif c in b" \t\r\f\0":
            i += 1
        elif c == b"%":
            j = b.find(b"\n", i)
            j = n if j < 0 else j
            yield ("comment", b[i:j], line)
            i = j
        elif c == b"(":
            start, depth, i = i + 1, 1, i + 1
            first = line
            while i < n and depth:
                d = b[i:i + 1]
                if d == b"\\":
                    if b[i + 1:i + 2] == b"\n":
                        line += 1
                    i += 2
                    continue
                if d == b"\n":
                    line += 1
                elif d == b"(":
                    depth += 1
                elif d == b")":
                    depth -= 1
                i += 1
            yield ("str", b[start:i - 1], first)
        elif c == b"<" and b[i + 1:i + 2] != b"<":
            j = b.find(b">", i)
            j = n if j < 0 else j + 1
            line += b.count(b"\n", i, j)
            i = j
        elif c in b"{}[]":
            yield ("punct", c, line)
            i += 1
        elif c == b"/":
            m = NAME.match(b, i + 1)
            yield ("lit", m.group(0) if m else b"", line)
            i = (m.end() if m else i + 1)
        else:
            m = NAME.match(b, i)
            if not m:
                i += 1
                continue
            yield ("name", m.group(0), line)
            i = m.end()


def unescape(s):
    return re.sub(rb"\\(.)", lambda m: {b"n": b"\n", b"t": b"\t"}.get(m.group(1), m.group(1)), s, flags=re.S)


def procedures(toks):
    """(name, line, [tokens]) for /Name { ... } def, with nested braces kept in the body."""
    out, i = [], 0
    while i < len(toks):
        k, t, line = toks[i]
        if k == "lit" and i + 1 < len(toks) and toks[i + 1][:2] == ("punct", b"{"):
            depth, j = 0, i + 1
            while j < len(toks):
                if toks[j][:2] == ("punct", b"{"):
                    depth += 1
                elif toks[j][:2] == ("punct", b"}"):
                    depth -= 1
                    if depth == 0:
                        break
                j += 1
            after = [x[1] for x in toks[j + 1:j + 3] if x[0] == "name"]
            if after[:1] == [b"def"] or after[:2] == [b"doc", b"def"]:
                out.append((t.decode("latin-1"), line, toks[i + 2:j]))
            i = j + 1
            continue
        i += 1
    return out


def lint_bytes(b, line0=1, skip=frozenset()):
    toks = [t for t in tokens(b, line0) if t[0] != "comment"]
    marked = {line for k, t, line in tokens(b, line0) if k == "comment" and b"lint: opens" in t}
    found = []
    for name, line, body in procedures(toks):
        if name in OPENERS or name in skip or line in marked:
            continue
        words = [t for k, t, _ in body if k == "name"]
        for a, z in PAIRS:
            na, nz = words.count(a.encode()), words.count(z.encode())
            if na != nz:
                found.append((line, name, f"{a} {na}, {z} {nz}"))
    # Scripts inside strings: a string with a def in it is a script.
    for k, t, line in tokens(b, line0):
        if k == "str" and b"def" in t and b"{" in t:
            found += lint_bytes(unescape(t), line, skip)
    return found


def lint(funtime_dir):
    total = 0
    for dirpath, _, files in os.walk(funtime_dir):
        for f in sorted(files):
            if not f.endswith((".ps", ".class", ".stack", ".script")):
                continue
            p = os.path.join(dirpath, f)
            for line, name, what in sorted(set(lint_bytes(open(p, "rb").read(), skip=frozenset(DELIBERATE.get(f, ()))))):
                print(f"{os.path.relpath(p, funtime_dir)}:{line}: {name}: {what}")
                total += 1
    print(f"{total} procedures to look at")
    return total
