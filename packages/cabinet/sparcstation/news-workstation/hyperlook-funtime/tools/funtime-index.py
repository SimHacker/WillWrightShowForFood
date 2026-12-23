#!/usr/bin/env python3
"""The index of the Funtime: every class, its slots, and every message, with who answers it and
who sends it. Writes funtime/INDEX.md.

    funtime-index.py

Read from the sources themselves: class declarations (classbegin), the slots defined in each
class body with their documentation strings (doc, documentq) and whether they are saved
(pers, persist) or per instance (inst), the handlers in stack scripts, and every HyperLook
message send (args /Message target Send) and NeWS method send (/method object send).
"""
import collections
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FUNTIME = os.path.join(ROOT, "funtime")
SOURCE_EXT = (".ps", ".class", ".stack", ".script")
ENDERS = {"put", "undef", "pop", "if", "ifelse", "forall", "for", "repeat", "loop", "exec", "Send", "send", "installmethod"}

Tok = collections.namedtuple("Tok", "kind text line")   # kind: str lit imm name num punct
DELIM = set("()<>[]{}/%")
WS = set(" \t\r\n\f\0")
NUM = re.compile(r"^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$|^\d+#[0-9a-zA-Z]+$")
ESC = {"n": "\n", "r": "\r", "t": "\t", "b": "\b", "f": "\f", "\\": "\\", "(": "(", ")": ")"}


def lex(text, line=1):
    out, i, n = [], 0, len(text)
    while i < n:
        c = text[i]
        if c in WS:
            line += c == "\n"
            i += 1
        elif c == "%":
            j = text.find("\n", i)
            i = n if j < 0 else j
        elif c == "(":
            depth, j, buf, start = 1, i + 1, [], line
            while j < n and depth:
                d = text[j]
                if d == "\\" and j + 1 < n:
                    e = text[j + 1]
                    if e in ESC:
                        buf.append(ESC[e]); j += 2
                    elif e.isdigit():
                        k = j + 1
                        while k < n and k < j + 4 and text[k] in "01234567":
                            k += 1
                        buf.append(chr(int(text[j + 1:k], 8) & 255)); j = k
                    elif e == "\n":
                        line += 1; j += 2
                    else:
                        buf.append(e); j += 2
                    continue
                if d == "(":
                    depth += 1
                elif d == ")":
                    depth -= 1
                    if not depth:
                        break
                line += d == "\n"
                buf.append(d)
                j += 1
            out.append(Tok("str", "".join(buf), start))
            i = j + 1
        elif c == "<":
            j = text.find(">", i)
            out.append(Tok("str", "", line))
            i = n if j < 0 else j + 1
        elif c in "[]{}":
            out.append(Tok("punct", c, line))
            i += 1
        elif c == ")" or c == ">":
            i += 1
        else:
            kind = "name"
            if c == "/":
                if i + 1 < n and text[i + 1] == "/":
                    kind, i = "imm", i + 2
                else:
                    kind, i = "lit", i + 1
            j = i
            while j < n and text[j] not in WS and text[j] not in DELIM:
                j += 1
            word = text[i:j]
            if kind == "name" and NUM.match(word):
                kind = "num"
            out.append(Tok(kind, word, line))
            i = max(j, i + 1) if kind == "name" and not word else j
    return out


class Unit:
    """One operand, read backwards from a token index: a name, an array, a dict, X FindBaseClass."""

    @staticmethod
    def back(toks, k):
        """(start index, tokens) of the operand ending at k."""
        t = toks[k]
        pairs = {"]": "[", "}": "{", "dictend": "dictbegin"}
        if t.text in pairs and t.kind in ("punct", "name"):
            close, open_, depth = t.text, pairs[t.text], 0
            for j in range(k, -1, -1):
                if toks[j].text == close and toks[j].kind in ("punct", "name"):
                    depth += 1
                elif toks[j].text == open_ and toks[j].kind in ("punct", "name"):
                    depth -= 1
                    if not depth:
                        return j, toks[j:k + 1]
            return 0, toks[:k + 1]
        if t.kind == "name" and t.text == "FindBaseClass" and k > 0:
            return k - 1, toks[k - 1:k + 1]
        return k, [t]


def superclass(unit):
    if len(unit) == 2 and unit[1].text == "FindBaseClass":
        return [unit[0].text]
    if unit[0].text == "[":
        return [t.text for t in unit[1:-1] if t.kind in ("name", "lit")]
    if unit[0].kind in ("name", "lit", "imm"):
        return [unit[0].text]
    return []


class Slot:
    def __init__(self, name, line):
        self.name, self.line = name, line
        self.doc, self.method, self.saved, self.inst, self.sig = "", None, False, False, ""


class Class:
    def __init__(self, name, supers, path, line):
        self.name, self.supers, self.path, self.line = name, supers, path, line
        self.slots, self.doc = collections.OrderedDict(), ""


def read_class_body(cls, toks, k, base_line=0):
    """Slots of the class whose body starts after toks[k] (classbegin); returns the index of classend."""
    depth = dicts = 0
    stmt = []
    pending_doc = None
    i = k + 1
    while i < len(toks):
        t = toks[i]
        if t.kind == "punct" and t.text in "{[":
            depth += 1
        elif t.kind == "punct" and t.text in "}]":
            depth -= 1
        elif t.kind == "name" and t.text == "dictbegin" and depth == 0:
            dicts += 1
        elif t.kind == "name" and t.text == "dictend" and depth == 0:
            dicts -= 1
        elif t.kind == "name" and t.text == "classend" and depth == 0 and dicts == 0:
            return i
        if depth == 0 and dicts == 0 and t.kind == "name" and t.text in ENDERS:
            stmt = []
        elif depth == 0 and dicts == 0 and t.kind == "name" and t.text in ("def", "store", "documentq", "persist"):
            lits = [s for s in stmt if s.kind == "lit"]
            if lits:
                name = lits[0].text
                slot = cls.slots.get(name) or Slot(name, lits[0].line + base_line)
                cls.slots.setdefault(name, slot)
                first = stmt.index(lits[0])
                if t.text == "persist":
                    for s in lits:
                        cls.slots.setdefault(s.text, Slot(s.text, s.line + base_line)).saved = True
                elif t.text == "documentq":
                    strs = [s for s in stmt[first + 1:] if s.kind == "str"]
                    if strs:
                        slot.doc = strs[0].text.strip('"')
                else:
                    if first > 0 and stmt[first - 1].kind == "str" and not slot.doc:
                        slot.doc = stmt[first - 1].text
                    rest = stmt[first + 1:]
                    words = {s.text for s in rest if s.kind == "name"}
                    slot.saved |= "pers" in words
                    slot.inst |= "inst" in words or "instance" in words
                    if rest:
                        slot.method = rest[0].kind == "punct" and rest[0].text == "{" or \
                            (rest[0].kind == "str" and len(rest) > 1 and rest[1].kind == "punct" and rest[1].text == "{")
                        slot.method = slot.method or (rest[0].kind == "name" and rest[0].text == "nullproc") \
                            or any(x.kind == "name" and x.text == "load" for x in rest[:3])
                    if name == "ClassDocumentation":
                        strs = [s for s in rest if s.kind == "str"]
                        if strs:
                            cls.doc = strs[0].text
                        del cls.slots[name]
            stmt = []
        elif depth == 0 and dicts == 0 and t.kind == "punct" and t.text == "}":
            stmt.append(t)
        else:
            stmt.append(t)
        i += 1
    return len(toks)


def find_classes(path, rel, toks, owner_default):
    classes = []
    for k, t in enumerate(toks):
        if t.kind == "name" and t.text == "classbegin":
            j1, ivars = Unit.back(toks, k - 1)
            j2, sup = Unit.back(toks, j1 - 1)
            name = None
            if j2 > 0 and toks[j2 - 1].kind == "lit":
                name = toks[j2 - 1].text
            if name is None:
                name = owner_default
            cls = Class(name, superclass(sup), rel, t.line)
            read_class_body(cls, toks, k)
            classes.append(cls)
    return classes


def target_back(toks, k):
    """The index where the target expression ending at k begins."""
    t = toks[k]
    if t.kind == "name" and t.text in ("send",) and k >= 2:
        return k - 2
    if t.kind == "name" and t.text == "roll" and k >= 2:
        return k - 2
    if t.kind == "name" and t.text in ("FindObject", "get") and k >= 1:
        return k - 1
    if t.kind == "name" and t.text == "FindBaseClass" and k >= 1:
        return k - 1
    return k


def find_sends(toks):
    """(message, target text, line, kind) for each Send and send."""
    out = []
    for k, t in enumerate(toks):
        if t.kind != "name" or t.text not in ("Send", "send", "ParentSend", "ClientSend") or k < 2:
            continue
        if t.text == "ClientSend":
            if toks[k - 1].kind == "lit":
                out.append((toks[k - 1].text, "the client", t.line, "client"))
            continue
        j = target_back(toks, k - 1)
        if j < 1:
            continue
        m = toks[j - 1]
        if m.kind != "lit":
            continue
        target = " ".join(x.text if x.kind != "lit" else "/" + x.text for x in toks[j:k])
        out.append((m.text, target, t.line, "hl" if t.text in ("Send", "ParentSend") else "news"))
    return out


def scripts_of_stack(toks):
    """(owner, script text, line) for each object in a stack file: /Class (name) (script) BO."""
    for k, t in enumerate(toks):
        if t.kind == "name" and t.text == "BO" and k >= 3:
            script, name, cls = toks[k - 1], toks[k - 2], toks[k - 3]
            if script.kind == "str" and name.kind == "str" and cls.kind == "lit":
                yield f"{cls.text}({name.text})", script.text, script.line


def handlers(owner, toks, rel, base):
    """The slots a script defines: /Name { ... } def at the top level."""
    cls = Class(owner, [], rel, base)
    toks = toks + [Tok("name", "classend", 0)]
    read_class_body(cls, [Tok("name", "classbegin", 0)] + toks, 0, base - 1)
    return cls


def signature(doc):
    first = doc.strip().split("\n")[0] if doc else ""
    return first if "--" in first or "=>" in first else ""


def md(s, n=110):
    s = " ".join(s.split())
    s = s.replace("|", "\\|").replace("<", "&lt;")
    return s if len(s) <= n else s[:n - 1].rstrip() + "…"


def main():
    classes, scripts, sends = [], [], []
    for dirpath, _, files in sorted(os.walk(FUNTIME)):
        for f in sorted(files):
            if not f.endswith(SOURCE_EXT):
                continue
            path = os.path.join(dirpath, f)
            rel = os.path.relpath(path, FUNTIME)
            text = open(path, encoding="latin-1").read()
            toks = lex(text)
            stem = os.path.splitext(f)[0]
            classes += find_classes(path, rel, toks, stem if f.endswith(".class") else stem)
            for msg, target, line, kind in find_sends(toks):
                sends.append((msg, target, rel, line, kind, None))
            if f.endswith(".stack") or f.endswith(".script"):
                if f.endswith(".script"):
                    owner = f"script {f}"
                    h = handlers(owner, toks, rel, 1)
                    if h.slots:
                        scripts.append(h)
                for owner, body, line in scripts_of_stack(toks) if f.endswith(".stack") else []:
                    stoks = lex(body, line)
                    h = handlers(f"{owner} in {f}", stoks, rel, 1)
                    h.slots = collections.OrderedDict((k, v) for k, v in h.slots.items())
                    for v in h.slots.values():
                        v.line -= 0
                    if h.slots:
                        scripts.append(h)
                    for msg, target, l2, kind in find_sends(stoks):
                        sends.append((msg, target, rel, l2, kind, owner))

    by_name = {}
    for c in classes:
        by_name.setdefault(c.name, c)
    answered = collections.defaultdict(list)
    for c in classes:
        for s in c.slots.values():
            if s.method:
                answered[s.name].append((c.name, c.path, s.line, True))
    for h in scripts:
        for s in h.slots.values():
            if s.method:
                answered[s.name].append((h.name, h.path, s.line, False))
    sent = collections.defaultdict(list)
    for msg, target, rel, line, kind, owner in sends:
        sent[(kind, msg)].append((target, rel, line, owner))

    def link(rel, line, text=None):
        return f"[{text or os.path.basename(rel)}:{line}]({rel}#L{line})"

    count = collections.Counter(c.name for c in classes)

    def anchor(name, path=None):
        if count[name] > 1 and path:
            name = path.split("/")[0] + " " + path.split("/")[-2] + " " + name
        return "class-" + re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

    w = ["# The Funtime index", "",
         "Every class in the Funtime, its slots, and every message: who answers it and who sends it.",
         "Written by `tools/funtime-index.py` from the sources; run it again after editing them.",
         "The documentation is the sources' own: the strings given to `doc` and `documentq`.",
         "[MANUAL.md](../MANUAL.md) explains how the pieces fit together.", "",
         "**Slots:** *saved* slots are persistent, written with the object when its stack is saved;",
         "*own* slots are per instance (`inst`). **Messages:** HyperLook messages go through `Send`",
         "(`[args] /Message target Send`), with `Sender` and `Target` set; NeWS methods through",
         "`send` (`args /method object send`), the NeWS and TNT class system underneath.", "",
         "## Classes", "", "| Class | Superclass | Defined in | What |", "|---|---|---|---|"]
    order = sorted(classes, key=lambda c: (c.path.split("/")[0], c.name.lower()))
    for c in order:
        what = md(c.doc, 90) if c.doc else ""
        w.append(f"| [{c.name}](#{anchor(c.name, c.path)}) | {', '.join(c.supers) or '—'} | "
                 f"{link(c.path, c.line, c.path)} | {what} |")
    w.append("")
    for c in order:
        w += [f"<a id=\"{anchor(c.name, c.path)}\"></a>", f"### {c.name}" + (f" ({c.path.split('/')[0]})" if count[c.name] > 1 else ""), ""]
        chain, seen, x = [], set(), c
        while x and x.supers and x.supers[0] not in seen:
            seen.add(x.supers[0])
            chain.append(x.supers[0])
            x = by_name.get(x.supers[0])
        sup = " → ".join(f"[{s}](#{anchor(s)})" if s in by_name else s for s in chain)
        w.append(f"In {link(c.path, c.line, c.path)}. Superclasses: {sup or 'none'}." +
                 (f" {md(c.doc, 400)}" if c.doc else ""))
        w.append("")
        if not c.slots:
            continue
        w += ["| Slot | Kind | Documentation |", "|---|---|---|"]
        for s in c.slots.values():
            kind = "method" if s.method else "variable"
            flags = [f for f, on in (("saved", s.saved), ("own", s.inst)) if on]
            if flags:
                kind += ", " + ", ".join(flags)
            w.append(f"| [`{s.name}`]({c.path}#L{s.line}) | {kind} | {md(s.doc, 160)} |")
        w.append("")

    w += ["## Scripts", "", "The handlers stack and object scripts define, by stack.", "",
          "| Owner | Handlers |", "|---|---|"]
    for h in sorted(scripts, key=lambda h: (h.path, h.line)):
        names = ", ".join(f"[`{s.name}`]({h.path}#L{s.line})" for s in h.slots.values() if s.method)
        if names:
            w.append(f"| {md(h.name, 80)} | {names} |")
    w.append("")

    w += ["## HyperLook messages", "",
          "Each message sent with `Send`: the classes and scripts that answer it, then where it is sent.", ""]
    msgs = sorted({m for (k, m) in sent if k in ("hl", "client")} | set(answered), key=str.lower)
    w += ["| Message | Answered by | Sent from |", "|---|---|---|"]
    for m in msgs:
        hl = sent.get(("hl", m), []) + sent.get(("client", m), [])
        if not hl:
            continue
        ans = answered.get(m, [])
        a = ", ".join(f"[{n.split(' in ')[0]}]({p}#L{l})" for n, p, l, _ in ans[:6]) + (f" and {len(ans) - 6} more" if len(ans) > 6 else "")
        s = ", ".join(link(r, l) for _, r, l, _ in hl[:4]) + (f" and {len(hl) - 4} more" if len(hl) > 4 else "")
        w.append(f"| `{m}` | {a or '—'} | {s} |")
    w.append("")
    w += ["## NeWS methods", "",
          "Methods sent with `send` to NeWS and TNT objects, with how often and where first.", "",
          "| Method | Sends | First |", "|---|---|---|"]
    for (k, m), lst in sorted(sent.items(), key=lambda x: x[0][1].lower()):
        if k == "news":
            w.append(f"| `{m}` | {len(lst)} | {link(lst[0][1], lst[0][2])} |")
    w += ["", "↑ [Funtime](README.md)", ""]
    open(os.path.join(FUNTIME, "INDEX.md"), "w").write("\n".join(w))
    nslots = sum(len(c.slots) for c in classes)
    print(f"{len(classes)} classes, {nslots} slots, {len(scripts)} scripts, "
          f"{len({m for (k, m) in sent if k == 'hl'})} HyperLook messages, "
          f"{len({m for (k, m) in sent if k == 'news'})} NeWS methods")


if __name__ == "__main__":
    sys.exit(main())
