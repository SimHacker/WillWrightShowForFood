#!/usr/bin/env python3
"""PSIBER for NeWS 1.1 as the NeWS workstation installs it: litecyber.ps, changed in place.

    psiber11.py LITECYBER_PS

The file is litecyber.ps of 31 March 1990 from PieMenus/NeWS/cyber3.tgz, which says it works
with "NeWS 1.1, X11/NeWS beta 2, and X11/NeWS pre-fcs". Two of its newer parts were written on
X11/NeWS and fail on NeWS 1.1. build.sh news11 changes the copy it installs, never the one in
PieMenus. Each fix is marked "(NeWS workstation, psiber11.py)" in the installed file.

fonts       Its font pie menus offer the Folio faces of X11/NeWS (AvantGarde, Bookman,
            Palatino, Bembo, Lucida and the rest). NeWS 1.1 has Times, Helvetica, Courier and
            Symbol: a family with none of its faces gives PulloutPieMenu empty arrays
            (rangecheck in /new), and the family menus' own findfonts fail. Each missing face
            is made a stand-in for Times-Roman before the menus are built.

backcolor   Each structure is drawn once into a 1-bit backing canvas, and imaged from it when
            the deck paints and when the pointer tracks over the tree (the highlighted popup).
            The color comes from X11/NeWS's setbackcolor, which NeWS 1.1 lacks (undefined in
            paint-struct). Without it, the fill color is painted first and the text color
            through false BackingCanvas imagemaskcanvas, as Don's earlier popup code does
            (kept in the file, commented out, beside the setbackcolor version). NoBackColor?
            says which; X11/NeWS takes the original path. NeWS 1.1's imagecanvas and
            imagemaskcanvas fill the unit square, as NeMACS's paint.ps knows (clippath pathbbox
            scale); unscaled, each box got one pixel. BackingScale scales to the backing
            canvas's size first, in the first popup too; on X11/NeWS it does nothing.

reader      The Deck reads what Spike prints with `psh-socket CanWidth string readline`.
            OpenWindows 3's readline gives a rangecheck when the line is longer than the
            string, which stopped the reader and the Deck with it (a `stack` showing a
            process). SafeReadLine reads a character at a time and returns the string full,
            the rest of the line coming as the next line. And an error in the loop prints in
            the Deck, and the reader goes on.
"""
import re
import sys

path = sys.argv[1]
s = open(path, encoding="latin1").read()
MARK = "(NeWS workstation, psiber11.py)"


def once(s, old, new, what):
    if s.count(old) != 1:
        sys.exit(f"psiber11: litecyber.ps: {what} is not there exactly once")
    return s.replace(old, new)


def fonts(s):
    start, end = "% Folio font pie menus\n", "  /ITCMenu [\n"
    if s.count(start) != 1 or s.count(end) != 1:
        sys.exit("psiber11: litecyber.ps: the font menus are not where they were")
    i, j = s.index(start), s.index(end)
    names = []
    for n in re.findall(r"^\s+\(([A-Za-z-]+)\)\s*$", s[i:j], re.M):
        if n not in names:
            names.append(n)
    if len(names) < 30:
        sys.exit(f"psiber11: litecyber.ps: only {len(names)} font names found")
    lines = [f"% {MARK} Faces this server does not have stand in as Times-Roman.", "["]
    row = ""
    for n in names:
        if len(row) + len(n) + 3 > 90:
            lines.append(row)
            row = ""
        row += f" /{n}"
    lines += [row, "] {", "  FontDirectory 1 index known { pop } {",
              "    FontDirectory exch /Times-Roman findfont put", "  } ifelse", "} forall"]
    return s[: i + len(start)] + "\n".join(lines) + "\n" + s[i + len(start):]


def backcolor(s):
    s = once(s, "systemdict /XNeWS? known not {\n  systemdict /XNeWS? false put\n} if\n",
             "systemdict /XNeWS? known not {\n  systemdict /XNeWS? false put\n} if\n\n"
             f"% {MARK} NeWS 1.1 has no setbackcolor: the backing canvas is imaged as a mask.\n"
             "% Its imagecanvas fills the unit square, so BackingScale scales to the canvas first.\n"
             "systemdict /NoBackColor? systemdict /setbackcolor known not put\n"
             "systemdict /BackingScale NoBackColor? { { % can => -\n"
             "  gsave setcanvas clippath pathbbox grestore\n"
             "  3 -1 roll sub 3 1 roll exch sub exch scale\n"
             "} } { { pop } } ifelse put\n",
             "the XNeWS? default")
    s = once(s,
             "\t      PopupX PopupY ObjectHeight sub translate\n"
             "\t      false BackingCanvas imagemaskcanvas\n"
             "\t    grestore\n",
             "\t      PopupX PopupY ObjectHeight sub translate\n"
             f"\t      BackingCanvas BackingScale % {MARK}\n"
             "\t      false BackingCanvas imagemaskcanvas\n"
             "\t    grestore\n",
             "the first popup's imaging")
    s = once(s,
             "\t      PopupX PopupY ObjectHeight sub translate\n"
             "\t      ColorDisplay? {\n",
             f"\t      NoBackColor? {{ % {MARK}\n"
             "\t\tclippath PopupFillColor setcolor fill\n"
             "\t\tPopupTextColor setcolor\n"
             "\t\tPopupX PopupY ObjectHeight sub translate\n"
             "\t\tBackingCanvas BackingScale\n"
             "\t\tfalse BackingCanvas imagemaskcanvas\n"
             "\t      } {\n"
             "\t      PopupX PopupY ObjectHeight sub translate\n"
             "\t      ColorDisplay? {\n",
             "the popup's setbackcolor")
    s = once(s,
             "\t        BackingCanvas imagecanvas\n"
             "\t      } ifelse\n"
             "\t    grestore\n",
             "\t        BackingCanvas imagecanvas\n"
             "\t      } ifelse\n"
             "\t      } ifelse\n"
             "\t    grestore\n",
             "the end of the popup's imaging")
    s = once(s,
             "\t  ObjectX ObjectY translate\n"
             "\t  ItemTextColor setcolor\n"
             "\t  ItemFillColor setbackcolor\n"
             "\t  BackingCanvas imagecanvas\n",
             "\t  ObjectX ObjectY translate\n"
             f"\t  NoBackColor? {{ % {MARK}\n"
             "\t    0 0 ObjectWidth ObjectHeight rectpath ItemFillColor setcolor fill\n"
             "\t    ItemTextColor setcolor\n"
             "\t    BackingCanvas BackingScale\n"
             "\t    false BackingCanvas imagemaskcanvas\n"
             "\t  } {\n"
             "\t  ItemTextColor setcolor\n"
             "\t  ItemFillColor setbackcolor\n"
             "\t  BackingCanvas imagecanvas\n"
             "\t  } ifelse\n",
             "paint-struct's setbackcolor")
    return s


def reader(s):
    s = once(s, "systemdict /XNeWS? known not {\n  systemdict /XNeWS? false put\n} if\n",
             "systemdict /XNeWS? known not {\n  systemdict /XNeWS? false put\n} if\n\n"
             f"% {MARK} readline without its rangecheck: a line longer than the string\n"
             "% comes back as the full string, the rest as the next line. On OpenWindows only: NeWS\n"
             "% 1.1's read of the Deck's socket is an ioerror where its readline waits for the line.\n"
             "systemdict /SafeReadLine systemdict /openwinversion known not { /readline load } {\n"
             "{ % file string => substring true | false\n"
             "  0 {\n"
             "    2 index read not {\n"
             "      dup 0 eq { pop pop pop false } { 0 exch getinterval exch pop true } ifelse exit\n"
             "    } if\n"
             "    dup 10 eq { pop 0 exch getinterval exch pop true exit } if\n"
             "    2 index 2 index 3 -1 roll put\n"
             "    1 add\n"
             "    dup 2 index length eq { pop exch pop true exit } if\n"
             "  } loop\n"
             "} } ifelse put\n",
             "the XNeWS? default, for the reader")
    s = once(s,
             "\t/incoming {\n"
             "\t  { { psh-socket CanWidth string readline false eq {\n",
             "\t/incoming {\n"
             f"\t  {{ /reader-errors 0 def {{ {{ psh-socket CanWidth string SafeReadLine false eq {{ % {MARK}\n",
             "the reader's readline")
    s = once(s,
             "\t      ] false writeatcaret\n"
             "%\t      psh-socket bytesavailable 0 eq { prompt } if\n"
             "\t    } loop\n",
             "\t      ] false writeatcaret\n"
             "%\t      psh-socket bytesavailable 0 eq { prompt } if\n"
             f"\t    }} errored {{ % {MARK}\n"
             "\t      [() (An error in the Deck's reader: )\n"
             "\t       { $error /errorname get 40 string cvs } stopped { (?) } if append ( in ) append\n"
             "\t       { $error /command get 40 string cvs } stopped { (?) } if append ()] false writeatcaret\n"
             "\t      /reader-errors reader-errors 1 add def\n"
             "\t      reader-errors 10 ge {\n"
             "\t        [() (Lost it!) ()] false writeatcaret\n"
             "\t        /incoming null store\n"
             "\t        currentprocess killprocess\n"
             "\t      } if\n"
             "\t      1 60 div sleep\n"
             "\t    } if\n"
             "\t    } loop\n",
             "the end of the reader's loop")
    return s


for fix in (fonts, backcolor, reader):
    s = fix(s)
open(path, "w", encoding="latin1").write(s)
