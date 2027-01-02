#!/usr/bin/env python3
"""Stage the Machine Room's ITS (machine MR) in a checkout of PDP-10/its, before `make`.

What it adds (packages/cabinet/its/TREASURE.md has the why and the sizes):
  - directories from PDP-10/its-vault: HUMOR, SHRDLU, MUDDLE, WOODS, MANUAL, TEACH, EMACS, INFO...
  - the Scheme files and the Scheme chip's files from Lars Brinkhoff's repositories, with Steele's
    and Sussman's notes as SCHIP; STEELE NOTES and SCHIP; SUSSMA NOTES
  - for each user in its/USERS.yml, a home directory with <UNAME> MAIL, the mailing-list messages
    from or to them, and an INQUIR request (src/inquir/_upd1_.<n>) the build merges into LSR1
and puts every new directory on the Makefile's DOC list.

Files keep the packing the ITS repository uses (itstar's, as the vault and Lars's repositories
have them). A vault file is added only when its first name (FN1) is new in that directory, so no
older or newer version shadows a file the build makes or a program loads. An ITS directory holds a
limited number of files, so a directory is filled to MAX_FILES, a directory the build
works in (one with sources or binaries) is left as it is, and the rest go in the next of
NAME1, NAME2... (NAMEn cut to six characters), as ITS itself split SYSEN1 to SYSEN3.

  python3 packages/cabinet/scripts/its-mr-stage.py ITS_CHECKOUT EXTRA_DIR [--dry]

EXTRA_DIR holds its-vault/, scheme-files/, scheme-chip-files/, its-archives-email/ (the email/
files of larsbrinkhoff/its-archives, its-hackers.tar.gz unpacked into hackers/) and sf-lovers/
(vol01.txt to vol04.txt, the SF-LOVERS Digest from the Internet Archive).
"""
import collections
import email.utils
import glob
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata

import yaml

MAX_FILES = 100
VAULT_DIRS = ["humor", "humor1", "shrdlu", "muddle", "woods",
              "manual", "teach", "emacs", "emacs1", "info", "macsym", "maxdoc",
              "lmman", "lmdoc", "moon", "chaos"]
# Lars's Scheme repositories: their directories on ITS, and where a directory goes on ours.
SCHEME_DIRS = {"liblsp": "scheme"}

args = [a for a in sys.argv[1:] if not a.startswith("--")]
dry = "--dry" in sys.argv
its, extra = (os.path.expanduser(a) for a in args[:2])
here = os.path.dirname(os.path.abspath(__file__))
users = yaml.safe_load(open(os.path.join(here, "..", "its", "USERS.yml")))["users"]

ROOTS = ("src", "doc", "bin")


_before = {}


def its_files(d):
    """The file names the ITS checkout had in directory d before this run, across src, doc and bin."""
    if d in _before:
        return _before[d]
    names = _before[d] = set()
    for r in ROOTS:
        p = os.path.join(its, r, d)
        if os.path.isdir(p):
            names.update(os.listdir(p))
    return names


for r in ROOTS:
    for d in os.listdir(os.path.join(its, r)):
        its_files(d)


def fn1(name):
    return name.split(".", 1)[0].lower()


taken_dirs = {d for r in ROOTS for d in os.listdir(os.path.join(its, r))}
taken_dirs |= set(os.listdir(os.path.join(extra, "its-vault", "files")))
added = collections.Counter()  # files this run puts in each directory
new_dirs = []
overflow_of = {}


def overflow_name(d, n):
    return (d[:5] if len(d) >= 6 else d) + str(n)


def built_in(d):
    """Whether the build assembles or compiles in directory d (it has sources or binaries), so
    the build writes files there and needs its room: vault files then go in NAME1, NAME2..."""
    return any(os.path.isdir(os.path.join(its, r, d)) and os.listdir(os.path.join(its, r, d)) for r in ("src", "bin"))


def place(d, name, src=None, data=None, own=False):
    """Put one file into doc/<d>/, or the first overflow directory with room; returns the dir.
    own: the file belongs in d itself (a user's MAIL file), whatever the build does there."""
    n, target = 0, d
    if not own and built_in(d):
        n, target = 1, overflow_name(d, 1)
    full = lambda t: len(its_files(t)) + added[t] >= MAX_FILES
    # An overflow directory is a fresh name, never one the checkout or the vault already uses.
    while full(target) or (n and target in taken_dirs and overflow_of.get(target) != d):
        n += 1
        target = overflow_name(d, n)
    if n:
        overflow_of[target] = d
    if target not in new_dirs:
        new_dirs.append(target)
    added[target] += 1
    out = os.path.join(its, "doc", target, name)
    if not dry:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        if src:
            shutil.copyfile(src, out)
        else:
            open(out, "wb").write(data)
            if not itstar_reads(out):
                raise SystemExit(f"itstar can't read {out}")
    return target


ITSTAR = os.path.join(its, "tools", "itstar", "itstar")
_probe = os.path.join(tempfile.mkdtemp(), "probe.tape")
refused = []


def itstar_reads(path):
    """Whether itstar can put this file on a tape: some vault files are not in its packing."""
    # A copy under a plain name, since a name like -READ- -THIS- would read as an option here.
    d = os.path.join(os.path.dirname(_probe), "d")
    os.makedirs(d, exist_ok=True)
    shutil.copyfile(path, os.path.join(d, "probe.file"))
    r = subprocess.run([ITSTAR, "-cf", _probe, "-C", os.path.dirname(_probe), "d/probe.file"],
                       capture_output=True)
    return r.returncode == 0


def add_tree(d, files):
    """Add files (name -> path) to ITS directory d, those whose FN1 is new there."""
    have = {fn1(x) for x in its_files(d)}
    count = 0
    for name in sorted(files):
        if fn1(name) in have:
            continue
        if not itstar_reads(files[name]):
            refused.append(f"{d}/{name}")
            continue
        place(d, name, src=files[name])
        count += 1
    return count


report = []

# 1. The vault's directories.
for d in VAULT_DIRS:
    p = os.path.join(extra, "its-vault", "files", d)
    files = {f: os.path.join(p, f) for f in os.listdir(p) if os.path.isfile(os.path.join(p, f))}
    report.append((d, "vault", add_tree(d, files)))

# 2. Scheme and the Scheme chip: each file once, the first seen of each name.
for repo in ("scheme-files", "scheme-chip-files"):
    by_dir = collections.defaultdict(dict)
    for path in sorted(glob.glob(os.path.join(extra, repo, "files", "**", "*"), recursive=True)):
        if not os.path.isfile(path):
            continue
        parts = os.path.relpath(path, os.path.join(extra, repo, "files")).split(os.sep)
        d, name = parts[-2], parts[-1]
        d = SCHEME_DIRS.get(d, d)
        by_dir[d].setdefault(name, path)
    for d, files in sorted(by_dir.items()):
        report.append((d, repo, add_tree(d, files)))
for who, fn in (("steele", "steele.notes"), ("sussman", "sussma.notes")):
    text = open(os.path.join(extra, "scheme-chip-files", f"{who}.txt"), "rb").read()
    if fn1(fn) not in {fn1(x) for x in its_files("schip")}:
        place("schip", fn, data=text)
        report.append(("schip", f"{who}.txt", 1))


# 3. Mail.
def split_its(text):
    return [m.strip("\n") + "\n" for m in text.split("\x1f\n") if m.strip()]


def split_mbox(text):
    msgs = re.split(r"(?m)^From [^\n]*\n", text)
    return [m.strip("\n") + "\n" for m in msgs if m.strip()]


def split_digest(text):
    # SF-LOVERS: messages start at a Date: line after a blank line.
    parts = re.split(r"\n\n+(?=Date:)", text)
    return [m.strip("\n") + "\n" for m in parts if m.strip()]


mail_dir = os.path.join(extra, "its-archives-email")
lists = {}
for f in ["its.bugs", "its.obugs0", "its.obugs1", "its.obugs2", "its.recent", "ddt.bugs",
          "midas.bugs", "itskcc.mail", "ks-its.mail", "ks-its.mail1"]:
    lists[f] = split_its(open(os.path.join(mail_dir, f), errors="replace").read())
lists["its-lovers"] = split_mbox(open(os.path.join(mail_dir, "its-lovers.mbox"), errors="replace").read())
lists["its-hackers"] = [open(p, errors="replace").read().strip("\n") + "\n"
                        for p in sorted(glob.glob(os.path.join(mail_dir, "hackers", "its-hackers", "cur", "*")))]
lists["sf-lovers"] = []
for v in sorted(glob.glob(os.path.join(extra, "sf-lovers", "vol*.txt"))):
    lists["sf-lovers"] += split_digest(open(v, errors="replace").read())

HOSTS = r"(?:MIT-)?(?:AI|MC|ML|MX|MD|DM|XX|KA|KL|FU|PM|SI)\b"


def its_text(text):
    """Mail as ITS text: 7-bit ASCII, accents dropped to their letters, other characters as ?,
    and no control characters but tab, line feed, form feed and the ^_ between messages."""
    text = unicodedata.normalize("NFKD", text)
    out = []
    for c in text:
        o = ord(c)
        if unicodedata.combining(c):
            continue
        if o < 32 and c not in "\t\n\f\x1f":
            continue
        out.append(c if o < 127 else "?")
    return "".join(out).encode("ascii")


def headers(m):
    head = m.split("\n\n", 1)[0]
    get = lambda k: " ".join(re.findall(rf"(?mi)^{k}:(.*(?:\n[ \t].*)*)", head))
    return get("From"), get("To") + " " + get("Cc"), get("Date")


def when(m):
    d = headers(m)[2]
    try:
        t = email.utils.parsedate_tz(d.strip())
        return email.utils.mktime_tz(t) if t else 0
    except (TypeError, ValueError, OverflowError):
        return 0


inquir_n = max(int(f.rsplit(".", 1)[1]) for f in os.listdir(os.path.join(its, "src", "inquir")) if f.startswith("_upd1_."))
for u in users:
    un = u["uname"]
    addr = re.compile(rf"(?i)(?<![A-Za-z0-9]){re.escape(un)}\s*(?:@|%|\s+at\s+)\s*(?:[A-Za-z0-9.-]*\.)?{HOSTS}")
    last, _, first = u["name"].partition(", ")
    first = first.split()[0] if first else ""
    msgs, seen = [], set()
    for name, ms in lists.items():
        whole = name in u.get("mail", [])
        for m in ms:
            fr, to, _ = headers(m)
            hit = whole or addr.search(fr) or addr.search(to) or (
                un not in ("GUEST",) and first and last and re.search(rf"\b{re.escape(first)}\b.*\b{re.escape(last)}\b", fr))
            key = m[:400]
            if hit and key not in seen:
                seen.add(key)
                msgs.append(m)
    msgs.sort(key=when, reverse=True)  # ITS puts the newest mail at the front of the file
    if msgs:
        place(un.lower(), f"{un.lower()}.mail", data=its_text("\x1f\n".join(msgs)), own=True)
    report.append((un.lower(), "MAIL", len(msgs)))
    # The INQUIR request, in the form of src/inquir/_upd1_.1.
    inquir_n += 1
    fields = [("SUNAME", un), ("UNAME", un), ("NAME", u["name"]), ("NICK", u.get("nick", "")),
              ("PROJE", u.get("project", "")), ("FILDI", un), ("REMAR", u.get("remarks", ""))]
    req = "BEGIN:\n" + "".join(f"{k}:\t{v}\n" for k, v in fields) + "END:\n\n\x1f\n"
    out = os.path.join(its, "src", "inquir", f"_upd1_.{inquir_n}")
    if not dry:
        open(out, "w").write(req)

# 4. The Makefile's DOC list.
mk = open(os.path.join(its, "Makefile")).read()
doc_line = re.search(r"(?ms)^DOC = (.*?)(?<!\\)\n", mk)
listed = set(re.findall(r"[^\s\\]+", doc_line.group(1)))
more = [d for d in new_dirs if d not in listed]
if more and not dry:
    end = doc_line.end(1)
    mk = mk[:end] + " \\\n      " + " ".join(more) + mk[end:]
    open(os.path.join(its, "Makefile"), "w").write(mk)

for d, what, n in report:
    if n:
        print(f"{d:10} {what:18} {n}")
print("new on DOC:", " ".join(more))
print("refused by itstar:", len(refused), " ".join(refused[:40]))
print("files added:", sum(added.values()), "in", len(added), "directories")
