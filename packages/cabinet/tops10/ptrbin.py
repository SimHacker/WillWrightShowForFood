#!/usr/bin/env python3
"""A text file as paper tape for the PTR's image binary mode (PIP's /H).

  python3 ptrbin.py IN OUT

TOPS-10 keeps ASCII five 7-bit characters to a 36-bit word, bit 35 clear. Image binary
reads only frames with the eighth hole punched and takes six bits from each, six frames to
a word, so the words arrive as packed here, with no line-length limit (the reader's ASCII
mode stops with "block or block number too large" at a line of more than about 150).
"""
import sys

data = open(sys.argv[1], "rb").read()
data += b"\0" * (-len(data) % 5)
out = bytearray()
for i in range(0, len(data), 5):
    w = 0
    for c in data[i:i + 5]:
        w = (w << 7) | (c & 0x7F)
    w <<= 1
    for k in range(6):
        out.append(0x80 | ((w >> (30 - 6 * k)) & 0x3F))
open(sys.argv[2], "wb").write(bytes(out))
