#!/usr/bin/env python3
"""Every record of a SIMH tape of 36-bit words in core-dump format, as 7-bit ASCII text.

  python3 taptext.py TAPE > out.txt

Core dump packs each word in five bytes: four of eight bits, then four bits in the low half
of the fifth. A word of ASCII is five 7-bit characters and a spare bit. BACKUP's 32-word
record headers are skipped; its directory records and the file data come out as text, so a
file's lines can be found with grep.
"""
import struct
import sys


def tape_text(path: str) -> str:
    data = open(path, "rb").read()
    out = []
    i = 0
    while i + 4 <= len(data):
        (n,) = struct.unpack("<I", data[i:i + 4])
        i += 4
        if n == 0:
            continue
        if n == 0xFFFFFFFF:
            break
        rec = data[i:i + n]
        i += n + (n & 1) + 4
        skip = 32 * 5 if n == 544 * 5 else 0  # BACKUP: a 32-word header, then 512 words of data
        for k in range(skip, len(rec) - 4, 5):
            b = rec[k:k + 5]
            w = (b[0] << 28) | (b[1] << 20) | (b[2] << 12) | (b[3] << 4) | (b[4] & 0xF)
            for s in (29, 22, 15, 8, 1):
                c = (w >> s) & 0x7F
                if c in (9, 10, 12, 13) or 32 <= c < 127:
                    out.append(chr(c))
    return "".join(out)


if __name__ == "__main__":
    sys.stdout.write(tape_text(sys.argv[1]))
