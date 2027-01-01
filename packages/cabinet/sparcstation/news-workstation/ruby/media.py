#!/usr/bin/env python3
"""The pictures Fake Fish and Raster Rap read, for /usr/local/news/ruby on the NeWS workstation.

Raster Rap reads OpenWindows' demo pictures (bf, mandrill, taj, pagosa, saturn, joshua, stormy),
and Fake Fish stormy too; they come from the images directory of the OpenWindows 3 tree, where
they are compressed. Fake Fish reads six fish, fish0.im8 to fish5.im8, with one-bit masks,
mask0.im1 to mask5.im1, which were on Don's home directory at Sun in 1990 and are lost. These
fish are realxfishdb's, from the same tree; in them pixel 0 is the water, so each mask is 1 where
the fish's pixel is not 0.
In a Sun raster file a 1 bit is black, and Fake Fish makes its shape from the white pixels of the
mask (`true ScreenMask imagepath`), so the fish are 0 bits and the water 1 bits.

  media.py OW3-TREE OUT-DIR     writes OUT-DIR/images/*.im8 and OUT-DIR/fish/*
"""
import gzip, struct, sys
from pathlib import Path

MAGIC = 0x59A66A95
PICTURES = ["bf", "mandrill", "taj", "pagosa", "saturn", "joshua", "stormy"]
FISH = ["f2_tub", "f8_tub", "f12_tub", "f15_tub", "f21_tub", "f25_tub"]


def read_raster(data):
    magic, w, h, depth, length, kind, maptype, maplength = struct.unpack(">8I", data[:32])
    assert magic == MAGIC and depth == 8 and kind == 1, (w, h, depth, kind)
    row = (w + 1) & ~1
    pixels = data[32 + maplength:32 + maplength + row * h]
    return w, h, row, pixels


def mask_raster(w, h, row, pixels):
    mrow = ((w + 15) // 16) * 2
    out = bytearray(mrow * h)
    for y in range(h):
        for x in range(w):
            if not pixels[y * row + x]:
                out[y * mrow + x // 8] |= 0x80 >> (x % 8)
    head = struct.pack(">8I", MAGIC, w, h, 1, len(out), 1, 0, 0)
    return head + bytes(out)


def main(tree, out):
    tree, out = Path(tree), Path(out)
    (out / "images").mkdir(parents=True, exist_ok=True)
    (out / "fish").mkdir(parents=True, exist_ok=True)
    for name in PICTURES:
        src = tree / "images/images" / f"{name}.im8.Z"
        (out / "images" / f"{name}.im8").write_bytes(decompress(src))
    for i, name in enumerate(FISH):
        data = (tree / "bin/realxfishdb/fish" / f"{name}.im8").read_bytes()
        (out / "fish" / f"fish{i}.im8").write_bytes(data)
        (out / "fish" / f"mask{i}.im1").write_bytes(mask_raster(*read_raster(data)))
    print(f"{out}: {len(PICTURES)} pictures, {len(FISH)} fish with masks")


def decompress(path):
    import subprocess
    return subprocess.run(["gzip", "-dc", str(path)], check=True, capture_output=True).stdout


if __name__ == "__main__":
    main(*sys.argv[1:3])
