#!/usr/bin/env python3
"""The HyperLook Funtime: one source tree, and the runtime images made from it.

    funtime.py init [--force]   lay out funtime/ from what shipped (once; it is the source after that)
    funtime.py check            every source against what shipped: the same tokens?
    funtime.py build OUT        HyperLook, SimCity and the demos as plain PostScript, editor and all
    funtime.py lint             procedures whose begin/end, dictbegin/dictend or gsave/grestore do not balance
    funtime.py paste-editor STACK...    put a #StackEditor object in stacks that have none

What shipped stays as it is: runtime/HyperLook1.5-runtime/ and the tar files in
distribution/openlook-cdrom/. funtime/ holds their PostScript as source: what
Turing and DUX encoded as NeWS tokens, decoded and laid out by hlps.py, and what
shipped as plain PostScript, as it was. Funtime is the base of everything built on
HyperLook from now on: build takes everything else (binaries, fonts, drawings,
cities, sounds) from what shipped and puts in the sources as plain PostScript,
which NeWS reads as well as tokens, with the rasters put back. Nothing is
encoded again, and the editor is always in. The lines from %%authoring to
%%end authoring are the editor objects paste-editor puts in stacks that shipped
without one. check compares every source with what shipped, token for token,
leaving out those lines and the deliberate changes in CHANGED: it is the test
that the decoding lost nothing.
"""
import glob
import json
import io
import os
import re
import shutil
import subprocess
import sys
import tarfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import hlps  # noqa: E402

FUNTIME = os.path.join(ROOT, "funtime")
CDROM = os.path.join(ROOT, "distribution", "openlook-cdrom")

# Each part: what shipped, where its sources go, and the files only the
# authoring environment has.
PARTS = {
    "HyperLook": {
        "shipped": ("dir", os.path.join(ROOT, "runtime", "HyperLook1.5-runtime")),
        "image": "HyperLook1.5-runtime",
    },
    "SimCity": {
        "shipped": ("tar", os.path.join(CDROM, "SimCity.tar.Z"), "SimCity/"),
        "image": "SimCity",
    },
    "demos/HyperLook-Clocks": {
        "shipped": ("tar", os.path.join(CDROM, "HyperLook-Clocks.tar.Z"), ""),
        "image": "HyperLook-Clocks",
    },
    "demos/Happy": {
        "shipped": ("tar", os.path.join(CDROM, "Happy.tar.Z"), ""),
        "image": "Happy",
    },
    "demos/CAM": {
        "shipped": ("tar", os.path.join(CDROM, "CAM.tar.Z"), "CAM/"),
        "image": "CAM",
    },
}

SOURCE_EXT = (".ps", ".class", ".stack", ".script")


def is_source(rel, data):
    return rel.endswith(SOURCE_EXT) or rel.startswith("src/HyperLook/")


def shipped_files(part):
    """(relative path, bytes, mode) for every file of a part as it shipped."""
    kind, path, *rest = PARTS[part]["shipped"]
    if kind == "dir":
        for f in sorted(glob.glob(os.path.join(path, "**", "*"), recursive=True)):
            if os.path.isfile(f):
                yield os.path.relpath(f, path), open(f, "rb").read(), os.stat(f).st_mode & 0o777
        return
    prefix = rest[0]
    raw = subprocess.run(["gzip", "-dc", path], capture_output=True, check=True).stdout
    with tarfile.open(fileobj=io.BytesIO(raw)) as tar:
        for m in tar.getmembers():
            if m.isfile() and m.name.startswith(prefix):
                yield m.name[len(prefix):], tar.extractfile(m).read(), m.mode & 0o777


def describe(part, rel):
    return NOTES.get(f"{part}/{rel}") or NOTES.get(rel, "")


def header(part, rel, encoded):
    where = PARTS[part]["shipped"]
    origin = os.path.relpath(where[1], ROOT) + ("" if where[0] == "dir" else f", {where[2]}{rel}")
    lines = [f"{part}/{rel}" + (f": {describe(part, rel)}" if describe(part, rel) else "")]
    lines += ["", f"Funtime source. Shipped {'as NeWS tokens' if encoded else 'plain'} in {origin}"
              + (f"/{rel}" if where[0] == "dir" else "") + ";",
              "decoded and laid out by tools/hlps.py. Loaded as plain PostScript."]
    return lines


def init(force=False):
    if os.path.exists(FUNTIME) and not force:
        sys.exit("funtime/ is there already: it is the source now. --force lays it out again from what shipped.")
    for part in PARTS:
        for rel, data, _ in shipped_files(part):
            if not data or not is_source(rel, data):
                continue
            out = os.path.join(FUNTIME, part, rel)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            toks = hlps.lex(data)
            encoded = any(t.enc for t in toks)  # some start with an ASCII word, a token after it
            # Stacks are written by HyperLook's stack saver, so laying them out loses nothing a
            # person wrote. Plain classes and scripts are people's sources and stay as they were.
            if encoded or rel.endswith(".stack"):
                text, rasters = hlps.pretty(toks, header(part, rel, encoded),
                                            os.path.basename(rel) + ".{}.ras")
                open(out, "w", encoding="latin-1").write(text)
                for name, ras in rasters:
                    open(os.path.join(os.path.dirname(out), name), "wb").write(ras)
            else:
                open(out, "wb").write(data)
    write_files_md()


def sources(part):
    base = os.path.join(FUNTIME, part)
    for f in sorted(glob.glob(os.path.join(base, "**", "*"), recursive=True)):
        rel = os.path.relpath(f, base)
        if os.path.isfile(f) and is_source(rel, None) and not rel.endswith(".ras"):
            yield rel, f


# Lines added in Funtime, left out when comparing with what shipped: the editor objects paste-editor puts
# in stacks (%%authoring) and new code in the runtime (%%funtime).
AUTHORING = re.compile(rb"^[ \t]*%%(authoring|funtime)\b.*?^[ \t]*%%end \1[^\n]*\n", re.M | re.S)

# The editor object paste-editor puts first in a stack's Objects. The loader (load15.ps) numbers
# objects in load order, each BO (and each Bd) taking the next slot of OL, and objects name their
# parents by those numbers (N #g). So paste-editor renumbers the stack as HyperLook would have
# numbered it had it saved the stack with the editor in it: every N #g at or past the editor's
# slot goes up by one. check takes the block out and the numbers back down before comparing.
EDITOR_OBJECT = """{i}%%authoring: the stack editor object, the #StackEditor that StackFrame talks to
{i}/StackEditor (#StackEditor) () BO
{i}    [ 1 0 0 1 0 0 ] 10 10 0 #g null DG
{i}    /Times-Roman 18 0 0 0 rgbcolor 1 1 1 rgbcolor false false null () DC
{i}    /EditInvisible? true def
{i}    /EditorGrid 5 def
{i}    /EditBorder 10 def
{i}    /PasteTo /Card def
{i}DO
{i}%%end authoring
{i}"""


# Deliberate changes from what shipped, as (shipped, now): check puts the shipped text back
# before comparing. Both are matched with any whitespace between their words, so laying the
# source out again does not break them. RunTime? true hid Edit Mode; Funtime edits. The date's two-digit year is
# read as 20xx, so dates past 1999 come out right. HyperLook's own window opens at the top
# right of the workstation's screen and its status window under it.
CHANGED_DIR = os.path.join(ROOT, "changes")


def load_changed():
    """The deliberate changes, from changes/<source path>.json: a list of {why, shipped, now} for
    each source Funtime has changed from what shipped. One file per source, so fixes to different
    files never touch the same file."""
    out = {}
    for dirpath, _, files in os.walk(CHANGED_DIR):
        for f in files:
            if not f.endswith(".json") or f in ("REMOVED.json", "MOVED.json"):
                continue
            path = os.path.join(dirpath, f)
            rel = os.path.relpath(path, CHANGED_DIR)[: -len(".json")]
            out[rel] = [(c["shipped"].encode("latin-1"), c["now"].encode("latin-1")) for c in json.load(open(path, encoding="utf-8"))]
    return out


CHANGED = load_changed()


def load_removed():
    """Sources removed on purpose, from changes/REMOVED.json: build leaves them out and check does
    not look for them."""
    p = os.path.join(CHANGED_DIR, "REMOVED.json")
    return {r["path"] for r in json.load(open(p, encoding="utf-8"))} if os.path.exists(p) else set()


REMOVED = load_removed()


def load_moved():
    """Sources moved on purpose from one part to another, from changes/MOVED.json: {to: from},
    both as part/path. check compares a moved source with what shipped at its old place, and does
    not look for it there; build leaves the old place out."""
    p = os.path.join(CHANGED_DIR, "MOVED.json")
    return {m["to"]: m["from"] for m in json.load(open(p, encoding="utf-8"))} if os.path.exists(p) else {}


MOVED = load_moved()
MOVED_FROM = set(MOVED.values())


def _loose(words):
    """A pattern for these words (bytes) with any whitespace between them."""
    return re.compile(rb"\s+".join(re.escape(w) for w in words.split()))


def code_spans(src, comments=False):
    """(start, end) of the stretches of src that are code: not strings or hex strings, and not
    comments unless `comments`."""
    spans, i, n, start = [], 0, len(src), 0
    while i < n:
        c = src[i:i + 1]
        if c == b"%" and comments:
            j = src.find(b"\n", i)
            i = n if j < 0 else j
        elif c == b"%":
            spans.append((start, i))
            j = src.find(b"\n", i)
            i = n if j < 0 else j
            start = i
        elif c == b"(":
            spans.append((start, i))
            depth, i = 1, i + 1
            while i < n and depth:
                d = src[i:i + 1]
                if d == b"\\":
                    i += 1
                elif d == b"(":
                    depth += 1
                elif d == b")":
                    depth -= 1
                i += 1
            start = i
        elif c == b"<" and src[i + 1:i + 2] not in (b"<",):
            spans.append((start, i))
            j = src.find(b">", i)
            i = n if j < 0 else j + 1
            start = i
        else:
            i += 1
    spans.append((start, n))
    return [(a, b) for a, b in spans if b > a]


GREF = re.compile(rb"(?<![\w.#/])(\d+)(\s+#g)\b")
# Every word that takes the next load slot: objects (BO, Bd), rasters (RC), and the drawing
# elements, which loaddraw.ps numbers in the stack's own order through LoadObject (DR, LI, AR, PO,
# SP, RE, RR, OV, PI, TE, IM, EPSS, EPS). A drawing can name an element loaded earlier by number.
SLOT = re.compile(rb"(?<![\w./#])(BO|Bd|RC|DR|LI|AR|PO|SP|RE|RR|OV|PI|TE|IM|EPSS|EPS)(?![\w.])")


def count_slots(src):
    """How many load slots the code in src takes."""
    return sum(len(SLOT.findall(src[a:b])) for a, b in code_spans(src))


def renumber(src, slot, by):
    """Every N #g with N >= slot moved by `by`, in the code and in comments that cite load numbers,
    never in strings."""
    out, last = [], 0
    for a, b in code_spans(src, comments=True):
        out.append(src[last:a])
        out.append(GREF.sub(lambda m: (str(int(m.group(1)) + by).encode() if int(m.group(1)) >= slot else m.group(1)) + m.group(2), src[a:b]))
        last = b
    out.append(src[last:])
    return b"".join(out)


def as_shipped(path):
    """A source as it compares with what shipped: the added blocks out, with the object numbers
    they shifted taken back down, and the deliberate changes undone."""
    src = open(path, "rb").read()
    while True:
        m = AUTHORING.search(src)
        if not m:
            break
        taken = count_slots(m.group(0))
        slot = count_slots(src[:m.start()])
        src = src[:m.start()] + src[m.end():]
        if taken:
            src = src[:m.start()] + renumber(src[m.start():], slot, -taken)
    # Newest first: a later change may sit on the text an earlier one made.
    for old, new in reversed(CHANGED.get(os.path.relpath(path, FUNTIME), [])):
        pat = _loose(new).pattern
        assert re.search(pat, src), path
        src = re.sub(pat, old.replace(b"\\", b"\\\\"), src, count=1)
    return src


def compile_source(path):
    """The bytes to ship for a source file: its plain PostScript, with the rasters put back."""
    src = open(path, "rb").read()
    if b"%%raster " not in src:
        return src
    out, lines = bytearray(), src.split(b"\n")
    for i, line in enumerate(lines):
        s = line.strip()
        if s.startswith(b"%%raster "):  # the raster's bytes right after the newline that ends RC
            out += open(os.path.join(os.path.dirname(path), s.split()[1].decode()), "rb").read()
        else:
            out += line + (b"\n" if i < len(lines) - 1 else b"")
    return bytes(out)


def check():
    failed = 0
    all_shipped = {p: {rel: data for rel, data, _ in shipped_files(p)} for p in PARTS}
    for part in PARTS:
        shipped = all_shipped[part]
        n = same_bytes = bad = 0
        for rel, path in sources(part):
            origin = MOVED.get(f"{part}/{rel}")
            if origin:
                # Moved here from another part: compare with what shipped there.
                opart = next(p for p in PARTS if origin.startswith(p + "/"))
                was = all_shipped[opart].get(origin[len(opart) + 1:])
            else:
                was = shipped.get(rel)
            if was is None:
                print(f"  new: {part}/{rel}")
                continue
            n += 1
            src = as_shipped(path)
            same_bytes += src == was
            a, b = hlps.lex(was), hlps.lex(src, os.path.dirname(path))
            diff = hlps.first_difference(a, b)
            if diff:
                bad += 1
                print(f"  DIFFERS: {part}/{rel} at token {diff}")
        missing = [r for r, d in shipped.items() if d and is_source(r, d) and f"{part}/{r}" not in REMOVED
                   and f"{part}/{r}" not in MOVED_FROM and not os.path.exists(os.path.join(FUNTIME, part, r))]
        for r in missing:
            print(f"  not in funtime: {part}/{r}")
        print(f"{part}: {n} sources, {n - bad} with the shipped tokens, {same_bytes} byte for byte")
        failed += bad
    return 1 if failed else 0


def build(out):
    for part, info in PARTS.items():
        dest = os.path.join(out, info["image"])
        if os.path.exists(dest):
            shutil.rmtree(dest)
        srcs = dict(sources(part))
        for rel, data, perm in shipped_files(part):
            if f"{part}/{rel}" in REMOVED or f"{part}/{rel}" in MOVED_FROM:
                continue
            f = os.path.join(dest, rel)
            os.makedirs(os.path.dirname(f), exist_ok=True)
            open(f, "wb").write(compile_source(srcs[rel]) if rel in srcs else data)
            os.chmod(f, perm)
        for rel, path in srcs.items():  # sources with nothing shipped: new files
            f = os.path.join(dest, rel)
            if not os.path.exists(f):
                os.makedirs(os.path.dirname(f), exist_ok=True)
                open(f, "wb").write(compile_source(path))
        print(f"{dest}")


def paste_editor(paths):
    """Put the standard #StackEditor object first in each stack's Objects, in an %%authoring block."""
    for path in paths:
        src = open(path, encoding="latin-1").read()
        if "(#StackEditor)" in src:
            print(f"{path}: has an editor already")
            continue
        m = re.search(r"^([ \t]*)/Objects \[ ?", src, re.M)
        if not m:
            print(f"{path}: no Objects")
            continue
        block = EDITOR_OBJECT.format(i=m.group(1) + "    ")
        head = src[:m.end()].rstrip(" ") + "\n"
        slot = count_slots(head.encode("latin-1"))
        tail = renumber(src[m.end():].encode("latin-1"), slot, 1).decode("latin-1")
        src = head + block + tail
        open(path, "w", encoding="latin-1").write(src)
        print(f"{path}: editor pasted")


def write_files_md():
    rows = ["# What is in the Funtime", "",
            "Every source file, with what it is. Written by `tools/funtime.py init`; keep it up to date by hand.",
            ""]
    for part in PARTS:
        rows += [f"## {part}", "", "| File | What |", "|---|---|"]
        for rel, _ in sources(part):
            rows.append(f"| [`{rel}`]({part}/{rel}) | {describe(part, rel)} |")
        rows.append("")
    open(os.path.join(FUNTIME, "FILES.md"), "w").write("\n".join(rows))


NOTES = {
    # HyperLook: the system
    "src/HyperLook/hyperlook.ps": "loads the system: the HyperLook class every object inherits from, documentation strings (doc), finding and loading source files",
    "src/HyperLook/init.ps": "process states and the shared dictionary, before anything else loads",
    "src/HyperLook/globals.ps": "global settings: HLHome, scroll and multi-click timing, the frame buffer, colour display, RunTime? (true: the editor is left out)",
    "src/HyperLook/fixes.ps": "fixes and compatibility for OpenWindows 2 and 3: paths, clipping, matrices, the system date, method compilation",
    "src/HyperLook/util.ps": "utilities: strings, files and directories through the shell, timers, debugging, image conversion",
    "src/HyperLook/class.ps": "the class system on NeWS classes: FindBaseClass, New, Destroy, and Send, which delivers a message to an object by name with Sender, Target and the arguments",
    "src/HyperLook/client.ps": "C clients: connecting, TellClient, disconnecting, errors; the PostScript side of the C interface hlps.cps",
    "src/HyperLook/color.ps": "colours: the system, graphics and user colour arrays, colour maps, matching visuals",
    "src/HyperLook/colormenu.ps": "the colour pop-up menu",
    "src/HyperLook/menu.ps": "the stack menus: Look, Edit (Cut, Copy, Paste, Select, and Edit Mode unless RunTime?), the icon menu, and AddToEditorNewMenu, the editor's New menu",
    "src/HyperLook/tntmenu.ps": "HLMenu: HyperLook's menus on TNT's OPEN LOOK menus",
    "src/HyperLook/tntcanvas.ps": "HyperLook canvases on TNT: ClassHLCanvas, its event manager, focus and track interests (the TNT tracking service)",
    "src/HyperLook/track.ps": "mouse tracking on TNT's tracking service: ClassTrackingCanvas, track_event, trackx, trackdx, multi-click, timed tracking",
    "src/HyperLook/vscroll.ps": "vertical scroll bar procedures, shared by List, Text and DrawTool (from vscroll.pdb)",
    "src/HyperLook/hscroll.ps": "horizontal scroll bar procedures (from hscroll.pdb)",
    "src/HyperLook/stackio.ps": "stacks in and out: finding stack files on the path, loading, saving, the stack dictionary, the trash and the garbage man who zaps old stacks",
    "src/HyperLook/load15.ps": "reading a 1.5 stack file: HLBEGIN, BO (begin object), DO (define object), DG, DC, HLEND",
    "src/HyperLook/save15.ps": "writing a 1.5 stack file: HLSave and the object writers, the other half of load15.ps",
    "src/HyperLook/loaddraw.ps": "reading drawings: lines, arcs, polygons, splines, rectangles, ovals, pies, text, images; RC reads a raster from the file",
    "src/HyperLook/savedraw.ps": "writing drawings, the other half of loaddraw.ps",
    "src/HyperLook/drawdef.ps": "the drawing objects' paths and how they draw",
    "src/HyperLook/eps.ps": "Encapsulated PostScript in drawings: reading the DSC comments, buffering the code",
    "src/HyperLook/capture.ps": "capturing what a canvas draws as PostScript, for Copy Stack as Drawing and printing",
    "src/HyperLook/RootObject.class": "the root of HyperLook objects: persistent and instance variables (pers, inst), init, clone, destroy, Self, DoIt",
    "src/HyperLook/GraphObject.class": "graphical objects: a matrix, a canvas, a script, help; ScriptInfo and HelpInfo open ScriptProps and HelpProps",
    "src/HyperLook/CardObject.class": "objects on cards and backgrounds: show, hide, move, size, glue, focus, layers, cut and paste; Info and PropStack find the class's <Class>Props stack and hand the object to ObjectProps",
    "src/HyperLook/Button.class": "buttons: push, with one or more drawings, check boxes",
    "src/HyperLook/Field.class": "one-line text fields",
    "src/HyperLook/Text.class": "the text editor object, scrolling and wrapping",
    "src/HyperLook/List.class": "scrolling lists",
    "src/HyperLook/Slider.class": "sliders, as bars and as scroll bars",
    "src/HyperLook/PullDown.class": "pull-down menus",
    "src/HyperLook/ColorSelect.class": "the colour selector, from the ColorPallet stack",
    "src/HyperLook/DrawTool.class": "the drawing editor object (HyperDraw), with its own selection, handles and menus",
    "src/HyperLook/Card.class": "cards; Info opens CardProps",
    "src/HyperLook/BackGround.class": "backgrounds; Info opens BackGroundProps",
    "src/HyperLook/StackFrame.class": "the stack frame: input from the stack's canvas to its objects (StackOnLeft, FindTargetObject), drawing (Draw, then DrawSelect for the editor), and the editor's eleven messages to #StackEditor",
    "src/HyperLook/Stack.class": "stacks: the canvas, its shape, colours, iconizing, cut, copy, paste, undo; tells the editor StackReshaped; Info opens StackProps",
    "src/HyperLook/StackEditor.class": "the runtime's dummy stack editor: answers the editor's messages with nothing, says you can't go into edit mode, and blanks the buyer's name and serial number",
    # HyperLook: stacks
    "stacks/system/system.stack": "the system stack HyperLook opens first",
    "stacks/system/Introduction.stack": "the introduction: version, customer and serial number, the COPYING file",
    "stacks/system/StackMgr.stack": "the stack manager: open stacks, the trash, zapping",
    "stacks/system/Warehouse.stack": "the object warehouse: cards of objects to copy into stacks (its editing side is in the editor)",
    "stacks/system/Untitled.stack": "the stack a new stack is made from",
    "stacks/system/Clipboard.stack": "the clipboard, showing what was cut or copied",
    "stacks/system/ColorPallet.stack": "the colour pallet",
    "stacks/system/HyperDraw.stack": "HyperDraw, the drawing editor stack",
    "stacks/system/DocBrowser.stack": "the class documentation browser: classes, methods and variables with their documentation strings",
    "stacks/system/DocBrowser.script": "the DocBrowser's script",
    "stacks/system/Help.stack": "help text for an object, from its HelpText",
    "stacks/system/Message.stack": "a message dialog",
    "stacks/system/Confirm.stack": "a yes or no dialog",
    "stacks/system/Input.stack": "a dialog that asks for a line of text",
    "stacks/system/OpenStack.stack": "open a stack by name",
    "stacks/system/SaveStack.stack": "save a stack under a name",
    "stacks/system/OpenFile.stack": "the file chooser for opening",
    "stacks/system/SaveFile.stack": "the file chooser for saving",
    "stacks/system/OpenDir.stack": "the directory chooser",
    "stacks/system/ResourceMgr.stack": "the resource manager: resource directories and conflicts",
    "stacks/system/SystemProps.stack": "the system properties: fonts, colours, timing, the clipboard; a property stack for HyperLook itself",
    "stacks/system/SystemStatus.stack": "system status: memory and what HyperLook is doing",
    "stacks/system/PostScriptError.stack": "PostScript errors: the message, sender, target and receiver, a trace",
    "stacks/system/ExitHyperLook.stack": "quitting: save the changed stacks or not",
    "stacks/misc/HyperLookInfo.stack": "HyperLook product information",
    "stacks/misc/TuringInfo.stack": "the Turing Institute",
    "stacks/misc/ButtonIdeas.stack": "a gallery of buttons",
    "stacks/misc/Clocks.stack": "clocks",
    "stacks/misc/Notepad.stack": "a notepad",
    "stacks/misc/PrinterQueue.stack": "the printer queue through lpq and lprm",
    "stacks/misc/UserRequest.stack": "a form to send Turing a request",
    "lib/ps/lib.ps": "a PostScript library for drawings printed outside HyperLook",
    "lib/ps/drawlib.ps": "the drawing library for printed drawings (drawps)",
    # SimCity
    "SimCity/Stacks/SimCity.stack": "the SimCity introduction window, and the stack that starts the sim and its sound server",
    "SimCity/Stacks/SimCity.script": "SimCity's main script: starting sim and audiomixer, shared canvases, the messages from sim",
    "SimCity/Stacks/SimCityEditor.stack": "the city editor window: the editor view, the tool pallet, the options and priority menus",
    "SimCity/Stacks/SimCityEditor.script": "the editor window's script",
    "SimCity/Stacks/SimCityMap.stack": "the map window: the overall map, its legend and pallet",
    "SimCity/Stacks/SimCityMap.script": "the map window's script",
    "SimCity/Stacks/SimCityBudget.stack": "the budget window: taxes, the funds for roads, police and fire",
    "SimCity/Stacks/SimCityBudget.script": "the budget window's script",
    "SimCity/Stacks/SimCityGraph.stack": "the graph window: history over 10 and 120 years",
    "SimCity/Stacks/SimCityGraph.script": "the graph window's script",
    "SimCity/Stacks/SimCityGraphPlot.script": "the script that plots the graphs",
    "SimCity/Stacks/SimCityEvaluation.stack": "the evaluation window: opinion polls, worst problems, statistics",
    "SimCity/Stacks/SimCityEvaluation.script": "the evaluation window's script",
    "SimCity/Stacks/SimCitySurveyor.stack": "the surveyor: a view of part of the city",
    "SimCity/Stacks/SimCitySurveyor.script": "the surveyor's script",
    "SimCity/Stacks/SimCityNotice.stack": "notices: disasters, messages, the zone status, the licence key",
    "SimCity/Stacks/SimCityNotice.script": "the notice window's script",
    "SimCity/Stacks/Audio.stack": "the sound stack: plays SimCity's sounds through the audiomixer sound server",
    "SimCity/Stacks/SimCityEditorView.class": "the city editor view: a shared canvas sim draws the city into, and the tools",
    "SimCity/Stacks/SimCityMapView.class": "the map view, a shared canvas",
    "SimCity/Stacks/SharedModel.class": "a model shared between the client and the server through a shared file canvas",
    "SimCity/Stacks/SharedView.class": "a view of a shared model",
    "SimCity/Stacks/SimCityPieMenu.class": "SimCity's tool pie menu, its items written into InitPanel; PieMenu.class is the same with the items as data",
    "SimCity/Stacks/PieMenu.class": "restored: TNT pie menus as a HyperLook object, the menu in saved properties (ItemList, InitialAngle, ImageFormat), Action and Preview for scripts, and the menu as an outline for the editor",
    "SimCity/Stacks/PieMenuProps.stack": "restored, authoring: the pie menu editor, PieMenu's property sheet: the items as an indented outline, a preview to try them, the angle, images, 3D look and colour",
    "SimCity/Stacks/pie.ps": "Don Hopkins's pie menus for NeWS",
    "SimCity/Stacks/SimCityMenuButton.class": "a button that pops up a pie or pull-down menu",
    "SimCity/Stacks/SimCityPushButton.class": "SimCity's push button",
    "SimCity/Stacks/SimCityTextField.class": "SimCity's text field",
    "SimCity/Stacks/SimCityFundSlider.class": "the budget's fund slider",
    "SimCity/Stacks/SimCityPanel.class": "a panel holding SimCity's controls",
    "SimCity/Stacks/SimCitySettings.class": "a group of settings",
    "SimCity/Stacks/SimCitySim.class": "the object that stands for sim, the simulator client",
    "SimCity/Stacks/SimTNTFixes.script": "fixes to TNT that SimCity needs",
    "SimCity/Stacks/SimTNTPanel.class": "a TNT panel wrapped as a HyperLook object",
    "SimCity/Stacks/SimTNTPieCanvas.class": "a TNT canvas with pie menus wrapped as a HyperLook object",
    "SimCity/Stacks/SimTNTScrollList.class": "a TNT scrolling list wrapped as a HyperLook object",
    "SimCity/Stacks/SimTNTTextField.class": "a TNT text field wrapped as a HyperLook object",
    "SimCity/Stacks/SimTNTVScrollbar.class": "a TNT vertical scroll bar wrapped as a HyperLook object",
    "SimCity/Stacks/SimCityBeveledEdge.script": "a bevelled window edge",
    "SimCity/Stacks/SimCityEdge.script": "a window edge: drag it to move the window",
    "SimCity/Stacks/SimCityCorner.script": "a window corner: drag it to resize the window",
    "SimCity/Stacks/SimCityDemandGauge.script": "the residential, commercial and industrial demand gauge",
    "SimCity/Stacks/SimCityMarble.script": "the marble",
    "SimCity/Stacks/SimCityPallet.script": "a tool pallet",
    "SimCity/Stacks/SimCityEditorPallet.script": "the editor's tool pallet",
    "SimCity/Stacks/SimCityMapPallet.script": "the map's pallet of overlays",
    "SimCity/Stacks/SimCityScenario.script": "the scenario chooser",
    "SimCity/Stacks/SimCityTitle.script": "a window title",
    "SimCity/Stacks/SimCityWMMenu.script": "the window menu",
    # demos
    "demos/HyperLook-Clocks/Clock.class": "the Clock class",
    "demos/HyperLook-Clocks/ClockEditor.stack": "a 1.5 property stack: edits a clock, a generic card object, with its own drawing tool",
    "demos/HyperLook-Clocks/NeatClocks.stack": "a stack of clocks",
    "demos/HyperLook-Clocks/RoundClock.stack": "a round clock",
    "demos/Happy/Happy.class": "the Happy face class (Don Hopkins)",
    "demos/Happy/Happy.stack": "a stack of happy faces",
    "demos/Happy/HappyProps.stack": "a 1.5 property stack, Don's: each component answers ResetValue, CurrentValue, Check and Apply, and the stack sends Apply, Done and Reset to ObjectProps",
    "demos/CAM/CAM.stack": "the Cellular Automata Machine (Don Hopkins)",
    "demos/CAM/CAM.class": "the CAM class",
    "demos/CAM/CAMView.class": "a view of the cells",
    "demos/CAM/SharedModel.class": "a model shared with the cam client through a shared file canvas",
    "demos/CAM/SharedView.class": "a view of a shared model",
    "demos/CAM/LavaLamp.stack": "the Lava Lamp",
}


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    if cmd == "init":
        init("--force" in sys.argv)
    elif cmd == "check":
        sys.exit(check())
    elif cmd == "lint":
        import funtime_lint
        funtime_lint.lint(FUNTIME)
    elif cmd == "build":
        build(sys.argv[2])
    elif cmd == "paste-editor":
        paste_editor(sys.argv[2:])
    elif cmd == "files":
        write_files_md()
