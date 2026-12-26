#!/usr/bin/env python3
"""First pass from the HyperLook manual's OCR pages to Markdown, for cleaning by hand.

    ocr2md.py PART.txt FIRST LAST PARTNO  (pages counted from 1, as in the scan)
"""
import re, sys

src, first, last, partno = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
pages = open(src).read().split('\f')
HEADER = re.compile(r'^\s*Hyper\w*\s+(Editing Stacks|Object Properties|Scripting|Client Programming)\s*$', re.I)
PAGENO = re.compile(r'^\s*[0-9A-Z]-[0-9]+\s*$')
out = []
for n in range(first, last + 1):
    lines = pages[n - 1].split('\n')
    pn = next((l.strip() for l in lines if PAGENO.match(l)), '?')
    out.append(f'\n<!-- page {pn}, scan part {partno} page {n} -->\n')
    para = []
    def flush():
        if para:
            t = ' '.join(para)
            t = re.sub(r'(\w)- (\w)', r'\1\2', t)
            out.append(t + '\n')
            para.clear()
    for l in lines:
        s = l.strip()
        if HEADER.match(s) or PAGENO.match(s) or s in ('HyperLook', 'Hyperlook'):
            continue
        m = re.match(r'^Figure (\d+)$', s)
        if m:
            flush(); out.append(f'FIGURE {m.group(1)}:\n'); continue
        if not s:
            flush(); continue
        para.append(s)
    flush()
open(f'raw-{partno}-{first}-{last}.md', 'w').write('\n'.join(out))
