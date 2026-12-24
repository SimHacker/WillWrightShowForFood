#!/usr/bin/env python3
"""A scanned PDF as PostScript Level 1 that OpenWindows 3's pageview shows: each page drawn
from Ghostscript at DPI (default 150) as one imagemask in hex, with %%Page comments so
pageview can go from page to page. No filters or Level 2 operators, which NeWS lacks.

    python3 -I scan2ps.py IN.pdf OUT.ps "Title" [DPI]

build.sh nemacs makes James Gosling's "A Redisplay Algorithm" this way, for pageview beside
NeMACS."""
import subprocess, sys, tempfile, os, glob

src, out, title = sys.argv[1], sys.argv[2], sys.argv[3]
dpi = int(sys.argv[4]) if len(sys.argv) > 4 else 150

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["gs", "-q", "-dNOPAUSE", "-dBATCH", "-sDEVICE=pbmraw", f"-r{dpi}",
                    f"-sOutputFile={tmp}/p%03d.pbm", src], check=True)
    pages = sorted(glob.glob(os.path.join(tmp, "p*.pbm")))
    with open(out, "w") as f:
        f.write("%!PS-Adobe-2.0\n")
        f.write(f"%%Title: {title}\n%%Pages: {len(pages)}\n%%BoundingBox: 0 0 612 792\n%%EndComments\n")
        f.write("/picstr 1 string def\n%%EndProlog\n")
        for n, p in enumerate(pages, 1):
            data = open(p, "rb").read()
            # P4, an optional comment line, "W H", then the rows, each padded to a byte.
            lines, i = [], 0
            while len(lines) < 2:
                j = data.index(b"\n", i)
                line = data[i:j].strip()
                i = j + 1
                if line and not line.startswith(b"#"):
                    lines.append(line)
            w, h = map(int, lines[1].split())
            rows = data[i:]
            rowbytes = (w + 7) // 8
            f.write(f"%%Page: {n} {n}\ngsave\n/picstr {rowbytes} string def\n")
            # Black is 1 in a PBM, and imagemask with true paints the 1 bits.
            f.write(f"0 0 translate 612 792 scale\n{w} {h} true [{w} 0 0 -{h} 0 {h}]\n")
            f.write("{ currentfile picstr readhexstring pop } imagemask\n")
            for r in range(h):
                f.write(rows[r * rowbytes:(r + 1) * rowbytes].hex() + "\n")
            f.write("grestore\nshowpage\n")
        f.write("%%Trailer\n%%EOF\n")
