#!/usr/bin/env python3
"""HyperLook PostScript: NeWS compressed tokens to readable source and back.

    hlps.py pretty FILE [--header H] [--rasters DIR]  encoded or plain PostScript to laid-out source
    hlps.py encode FILE                               source back to NeWS compressed tokens
    hlps.py check SHIPPED SOURCE                      same tokens? same bytes?

The byte stream format is Appendix B of the NeWS 2.1 Programmer's Guide. What
Turing's encoder did, read off the 1.5 runtime:

- every executable name in the system token list is a token: index < 32 as
  0260+i, the rest as 0246 and i-32. Literal names (/def) stay ASCII;
- integers take the fewest bytes, signed;
- reals are 16.16 fixed point, rounded to nearest, with trailing zero bytes
  of the fraction dropped, in the fewest bytes;
- strings are tokens: under 16 bytes 0220+n, else 0240+w and the length;
- IEEE floats (0244) are rare: SimCity's stacks have some, the 1.5 runtime none;
- brackets, braces and the other names stay ASCII, one space between two
  ASCII words and none after a token. Comments and layout are gone.

That is Turing's encoder, which made the runtime: its source files and its
stacks. It leaves some numbers in ASCII: negative ones, integers over 32767,
radix numbers (16#3FFF), and reals under 0.05. SimCity's stacks were written
by another writer, which makes a token of every number and writes reals as
IEEE floats, as OpenWindows' NeWS does. The source says which, on its first
line: %%hlps-encoding turing, or %%hlps-encoding every-number.

After a number, the old encoder sometimes kept a space before the next ASCII
word and sometimes not (the source's layout, not a rule), so a re-encoded file
can differ from the shipped one there and nowhere else. "check" compares
tokens, which is what NeWS reads, and says whether the bytes match too.

Drawings in stacks carry Sun raster files inline: RC, which is
{currentfile readcanvas ...}, then the raster's bytes, from its magic number
0x59a66a95 to the end of its data. The source keeps each one in a file of its
own, named on a line by itself, %%raster NAME, and encoding puts the bytes
back there.

The source this writes is plain PostScript. Reals are written in decimal for
fixed point (0.6) and with an exponent for IEEE floats (1.5e0), so encoding
the source gives back the same kind of number. Encoding drops comments (%)
and layout.
"""
import os
import re
import struct
import sys
from dataclasses import dataclass

HERE = os.path.dirname(os.path.abspath(__file__))
TOKLIST = os.path.join(HERE, "systoklst-news1.1.ps")
RAS_MAGIC = b"\x59\xa6\x6a\x95"


def load_token_list(path=TOKLIST):
    return [t for t in re.findall(r"\S+", open(path).read()) if t not in "{}"]


TOKS = load_token_list()
TOKIX = {}
for _i, _t in enumerate(TOKS):
    TOKIX.setdefault(_t, _i)


@dataclass
class Tok:
    kind: str  # int fixed f32 f64 str op name lit imm punct comment raster
    val: object
    enc: bool = False  # came from a compressed token
    w: int = 0
    d: int = 0
    text: str = ""  # how an ASCII number was spelled

    def key(self):
        """What makes two tokens the same PostScript."""
        if self.kind == "fixed":
            return ("num", round(self.val * 65536))
        if self.kind == "int":
            return ("num", self.val * 65536)
        if self.kind in ("f32", "f64"):
            return ("float", struct.pack(">f", self.val))
        return ("name" if self.kind == "op" else self.kind, self.val)


# ---------------------------------------------------------------- reading

DELIM = b"()<>[]{}/% \t\r\n\f\0"
NUM_RE = re.compile(rb"[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$|\d+#[0-9A-Za-z]+$")


def raster_end(b, i):
    """End of the Sun raster file starting at b[i]."""
    w, h, depth, length, typ, maptype, maplength = struct.unpack(">7I", b[i + 4:i + 32])
    if typ == 0 or length == 0:  # RT_OLD: no length, rows padded to 16 bits
        length = ((w * depth + 15) // 16) * 2 * h
    return i + 32 + maplength + length


def read_string(b, i, j):
    out, depth = bytearray(), 1
    esc = {ord("n"): 10, ord("r"): 13, ord("t"): 9, ord("b"): 8, ord("f"): 12}
    while i < j:
        c = b[i]
        if c == ord("\\"):
            i += 1
            c = b[i]
            if c in esc:
                out.append(esc[c])
                i += 1
            elif 48 <= c <= 55:
                k = i
                while k < i + 3 and 48 <= b[k] <= 55:
                    k += 1
                out.append(int(b[i:k], 8) & 255)
                i = k
            elif c == 10:
                i += 1
            else:
                out.append(c)
                i += 1
            continue
        if c == ord("("):
            depth += 1
        elif c == ord(")"):
            depth -= 1
            if not depth:
                return bytes(out), i + 1
        out.append(c)
        i += 1
    raise ValueError("unterminated string")


def lex(b, rasters=None):
    """Tokens of a file, encoded, plain, or a mix of both. rasters: a directory
    to read %%raster files from."""
    out, i, n = [], 0, len(b)
    while i < n:
        c = b[i]
        if c >= 0x80:
            i = lex_token(b, i, out)
            continue
        if c in b" \t\r\n\f\0":
            i += 1
        elif b.startswith(RAS_MAGIC, i) and out and out[-1].kind in ("name", "op") and out[-1].val in ("RC", "readcanvas"):
            k = raster_end(b, i)
            out.append(Tok("raster", b[i:k]))
            i = k
        elif c == ord("%"):
            k = b.find(b"\n", i)
            k = n if k < 0 else k
            line = b[i:k].decode("latin-1")
            m = re.match(r"%%raster (\S+)", line)
            if m and rasters is not None:
                out.append(Tok("raster", open(os.path.join(rasters, m.group(1)), "rb").read()))
            else:
                out.append(Tok("comment", line))
            i = k
        elif c == ord("("):
            s, i = read_string(b, i + 1, n)
            out.append(Tok("str", s))
        elif c == ord("<"):
            k = b.index(b">", i)
            hx = re.sub(rb"\s", b"", b[i + 1:k])
            out.append(Tok("str", bytes.fromhex((hx + b"0" * (len(hx) % 2)).decode())))
            i = k + 1
        elif c in b"[]{}":
            out.append(Tok("punct", chr(c)))
            i += 1
        else:
            k = i + 1 if c == ord("/") else i
            if c == ord("/") and k < n and b[k] == ord("/"):
                k += 1
            while k < n and b[k] not in DELIM and b[k] < 0x80:
                k += 1
            k = max(k, i + 1)  # a stray ) or > is a word of its own
            w = b[i:k].decode("latin-1")
            if w.startswith("//"):
                out.append(Tok("imm", w[2:]))
            elif w.startswith("/"):
                out.append(Tok("lit", w[1:]))
            elif NUM_RE.match(b[i:k]):
                if "#" in w:
                    base, digits = w.split("#")
                    out.append(Tok("int", int(digits, int(base)), text=w))
                elif re.search(r"[eE]", w):
                    out.append(Tok("f32", float(w), text=w))
                elif "." in w:
                    out.append(Tok("fixed", float(w), text=w))
                else:
                    out.append(Tok("int", int(w), text=w))
            else:
                out.append(Tok("name", w))
            i = k
    return out


def lex_token(b, i, out):
    c = b[i]
    i += 1
    if c < 0x90:
        w, d = c & 3, (c >> 2) & 3
        v = int.from_bytes(b[i:i + w + 1], "big", signed=True)
        out.append(Tok("int", v, True, w) if d == 0 else Tok("fixed", v / 256 ** d, True, w, d))
        return i + w + 1
    if c < 0xa0:
        k = i + c - 0x90
        out.append(Tok("str", b[i:k], True))
        return k
    if c < 0xa4:
        w = c - 0xa0
        k = i + w + 1 + int.from_bytes(b[i:i + w + 1], "big")
        out.append(Tok("str", b[i + w + 1:k], True, w))
        return k
    if c == 0xa4:
        out.append(Tok("f32", struct.unpack(">f", b[i:i + 4])[0], True))
        return i + 4
    if c == 0xa5:
        out.append(Tok("f64", struct.unpack(">d", b[i:i + 8])[0], True))
        return i + 8
    if c == 0xa6:
        out.append(Tok("op", TOKS[b[i] + 32], True))
        return i + 1
    if 0xb0 <= c < 0xd0:
        out.append(Tok("op", TOKS[c - 0xb0], True))
        return i
    raise ValueError(f"code byte 0{c:o} at {i - 1}")


# ---------------------------------------------------------------- writing tokens

def enc_int(n, d=0):
    for w in range(4):
        if -(1 << (8 * (w + 1) - 1)) <= n < 1 << (8 * (w + 1) - 1):
            return bytes([0x80 | (d << 2) | w]) + n.to_bytes(w + 1, "big", signed=True)
    raise ValueError(f"{n} does not fit in four bytes")


def enc_fixed(v, d_hint=0):
    if d_hint == 3:
        return enc_int(round(v * 256 ** 3), 3)
    n, d = round(v * 65536), 2
    while d and n % 256 == 0:
        n //= 256
        d -= 1
    return enc_int(n, d)


def enc_str(s):
    if len(s) < 16:
        return bytes([0x90 + len(s)]) + s
    w = (len(s).bit_length() + 7) // 8 - 1
    return bytes([0xa0 + w]) + len(s).to_bytes(w + 1, "big") + s


def turing_ascii(t):
    """Numbers Turing's encoder left in ASCII."""
    if t.kind == "int":
        return "#" in t.text or not 0 <= t.val <= 32767
    return t.kind == "fixed" and t.val < 0.05


def encoding_of(toks):
    for t in toks:
        if t.kind == "comment" and t.val.startswith("%%hlps-encoding"):
            return t.val.split()[1]
    every = any(t.enc and (t.kind == "f32" or (t.kind in ("int", "fixed") and t.val < 0)) for t in toks)
    return "every-number" if every else "turing"


def encode(toks, encoding=None):
    encoding = encoding or encoding_of(toks)
    out, prev = bytearray(), None  # prev: "ascii", "num", "tok"
    for t in toks:
        k = t.kind
        if k == "comment":
            continue
        if k in ("int", "fixed") and encoding == "turing" and turing_ascii(t):
            if prev in ("ascii", "num"):
                out += b" "
            out += (t.text or num_text(t)).encode()
            prev = "ascii"
            continue
        if k in ("name", "op") and TOKIX.get(t.val, 999) < 288:
            i = TOKIX[t.val]
            out += bytes([0xb0 + i]) if i < 32 else bytes([0xa6, i - 32])
            prev = "tok"
        elif k == "int":
            out += enc_int(t.val)
            prev = "num"
        elif k == "fixed":
            out += enc_fixed(t.val, t.d)
            prev = "num"
        elif k == "f32":
            out += b"\xa4" + struct.pack(">f", t.val)
            prev = "num"
        elif k == "f64":
            out += b"\xa5" + struct.pack(">d", t.val)
            prev = "num"
        elif k == "str":
            out += enc_str(t.val)
            prev = "tok"
        elif k == "raster":
            out += b"\n" + t.val
            prev = "tok"
        else:
            w = {"name": "", "op": "", "lit": "/", "imm": "//", "punct": ""}[k] + t.val
            if prev == "ascii" or (prev == "num" and not (k == "punct" and t.val in "[{")):
                out += b" "
            out += w.encode("latin-1")
            prev = "ascii"
    return bytes(out)


# ---------------------------------------------------------------- writing source

def num_text(t):
    if t.text and not t.enc:
        return t.text
    if t.kind == "int":
        return str(t.val)
    if t.kind == "fixed":
        if t.d == 3:  # a 24-bit fraction: every digit, and it stays 24-bit
            return repr(t.val)
        n = round(t.val * 65536)
        for digits in range(1, 12):
            s = f"{t.val:.{digits}f}".rstrip("0")
            s = s + "0" if s.endswith(".") else s
            if round(float(s) * 65536) == n:
                return s
        return repr(t.val)
    s = repr(t.val)
    if t.kind == "f32":
        packed = struct.pack(">f", t.val)
        for digits in range(1, 10):
            s = f"{t.val:.{digits}g}"
            if struct.pack(">f", float(s)) == packed:
                break
    return s if "e" in s or "inf" in s or "nan" in s else s + "e0"


def str_text(s):
    out = ["("]
    for c in s:
        if c in (40, 41, 92):
            out.append("\\" + chr(c))
        elif c in (9, 10) or 32 <= c < 127:
            out.append(chr(c))
        elif c == 13:
            out.append("\\r")
        else:
            out.append(f"\\{c:03o}")
    out.append(")")
    return "".join(out)


def word(t):
    k = t.kind
    if k in ("int", "fixed", "f32", "f64"):
        return num_text(t)
    if k == "str":
        return str_text(t.val)
    return {"name": "", "op": "", "lit": "/", "imm": "//", "punct": "", "comment": ""}[k] + t.val


# Words after which a line usually ends.
ENDERS = set("""
def store put if ifelse for forall loop repeat exec stop exit begin end dictbegin dictend
classbegin classend Send send ParentSend SelfSend SuperSend
moveto lineto rmoveto rlineto curveto rcurveto arc arcn closepath newpath stroke fill eofill
show ashow widthshow gsave grestore setcolor setrgbcolor setgray sethsbcolor setlinewidth
setlinecap setlinejoin setdash setfont translate scale rotate concat setmatrix clip eoclip
initclip clippath reshapecanvas setcanvas movecanvas mapcanvas unmapcanvas imagecanvas image
imagemask expressinterest revokeinterest sendevent redistributeevent killprocess cleartomark
printf print ShowStatus LogString ShowStack HideStack undef
HLBEGIN BO DG DC
""".split())
# A stack file is objects inside objects: BO begins one, DO defines it.
OPENERS = {"begin", "classbegin", "dictbegin", "HLBEGIN", "BO"}
CLOSERS = {"end", "classend", "dictend", "HLEND", "DO"}


def tree(toks):
    """Group the tokens by braces: a list of tokens and lists."""
    stack = [[]]
    for t in toks:
        if t.kind == "punct" and t.val == "{":
            stack.append([])
        elif t.kind == "punct" and t.val == "}" and len(stack) > 1:
            body = stack.pop()
            stack[-1].append(body)
        else:
            stack[-1].append(t)
    while len(stack) > 1:
        body = stack.pop()
        stack[-1].append(body)
    return stack[0]


def has_line_break(x):
    """Comments and rasters need lines of their own."""
    if isinstance(x, list):
        return any(has_line_break(y) for y in x)
    return x.kind in ("comment", "raster")


def flat(x):
    if isinstance(x, list):
        inner = " ".join(flat(y) for y in x)
        return "{ " + inner + " }" if inner else "{ }"
    return word(x)


def statements(seq):
    """Split a procedure body into the runs that read as one line each."""
    out, cur = [], []
    for i, x in enumerate(seq):
        if not isinstance(x, list) and x.kind in ("comment", "raster"):
            if x.kind == "comment" and cur and not out_has_newline(cur):
                cur.append(x)  # a comment after code stays on its line
                out.append(cur)
            else:
                if cur:
                    out.append(cur)
                out.append([x])
            cur = []
            continue
        cur.append(x)
        nxt = seq[i + 1] if i + 1 < len(seq) else None
        if isinstance(x, list) or nxt is None:
            continue
        w = x.val if x.kind in ("name", "op") else None
        if w in ENDERS:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def out_has_newline(st):
    return any(isinstance(x, list) for x in st)


WIDTH = 100
TAB = "    "


def render(seq, depth, lines, rasters):
    for st in statements(seq):
        head = st[0]
        if not isinstance(head, list) and head.kind in ("name", "op") and head.val in CLOSERS:
            depth = max(0, depth - 1)
        pad = TAB * depth
        if len(st) == 1 and not isinstance(head, list) and head.kind == "raster":
            rasters.append(head.val)
            lines.append(f"{pad}%%raster {{{len(rasters)}}}")
            continue
        if len(st) > 1 and not isinstance(head, list) and head.kind == "str" and b"\n" in head.val:
            lines.append(pad + word(head))  # a documentation string, on lines of its own
            st = st[1:]
            head = st[0]
        one = " ".join(flat(x) for x in st)
        breaks = any(has_line_break(x) for x in st if isinstance(x, list))
        if not breaks and (len(pad) + len(one) <= WIDTH or not any(isinstance(x, list) for x in st)):
            lines.append(pad + one if len(pad) + len(one) <= WIDTH else wrap(st, pad))
        else:
            line = pad
            for x in st:
                if isinstance(x, list) and (has_line_break(x) or len(flat(x)) + len(line) > WIDTH - 10):
                    lines.append((line + " {") if line.strip() else pad + "{")
                    render(x, depth + 1, lines, rasters)
                    line = pad + "}"
                else:
                    line = (line + " " + flat(x)) if line.strip() else pad + flat(x)
            lines.append(line)
        last = st[-1]
        if not isinstance(last, list) and last.kind in ("name", "op") and last.val in OPENERS:
            depth += 1
    return depth


def wrap(st, pad):
    """A long run with no procedures in it: break between words."""
    lines, line = [], pad
    for x in st:
        w = flat(x)
        if line.strip() and len(line.rsplit("\n", 1)[-1]) + 1 + len(w) > WIDTH and "\n" not in w:
            lines.append(line)
            line = pad + TAB + w
        else:
            line = (line + " " + w) if line.strip() else pad + w
    lines.append(line)
    return "\n".join(lines)


def pretty(toks, header=(), raster_name="{}.ras"):
    """Source text, and the rasters to write beside it, named by raster_name."""
    lines = [f"%%hlps-encoding {encoding_of(toks)}"] if any(t.enc for t in toks) else []
    lines += [f"% {h}".rstrip() for h in header]
    if header:
        lines.append("")
    rasters = []
    render(tree(toks), 0, lines, rasters)
    text = "\n".join(lines).rstrip() + "\n"
    names = [raster_name.format(i + 1) for i in range(len(rasters))]
    for i, nm in enumerate(names):
        text = text.replace(f"%%raster {{{i + 1}}}", f"%%raster {nm}", 1)
    return text, list(zip(names, rasters))


# ---------------------------------------------------------------- comparing

def keys(toks):
    return [t.key() for t in toks if t.kind != "comment"]


def first_difference(a, b):
    ka, kb = keys(a), keys(b)
    for i, (x, y) in enumerate(zip(ka, kb)):
        if x != y:
            return i, x, y
    if len(ka) != len(kb):
        return min(len(ka), len(kb)), len(ka), len(kb)
    return None


def main(argv):
    cmd, path = argv[1], argv[2]
    opt = lambda k: argv[argv.index(k) + 1] if k in argv else None
    if cmd == "pretty":
        header = open(opt("--header")).read().rstrip("\n").split("\n") if opt("--header") else ()
        text, rasters = pretty(lex(open(path, "rb").read()), header, os.path.basename(path) + ".{}.ras")
        out = opt("--rasters") or "."
        for name, data in rasters:
            open(os.path.join(out, name), "wb").write(data)
        sys.stdout.write(text)
    elif cmd == "encode":
        sys.stdout.buffer.write(encode(lex(open(path, "rb").read(), os.path.dirname(path) or ".")))
    elif cmd == "check":
        shipped = open(path, "rb").read()
        a, b = lex(shipped), lex(open(argv[3], "rb").read(), os.path.dirname(argv[3]) or ".")
        diff = first_difference(a, b)
        print(f"{argv[3]}: tokens {'same' if not diff else f'differ at {diff}'}, "
              f"bytes {'same' if encode(b) == shipped else 'differ'}")
        return 1 if diff else 0
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
