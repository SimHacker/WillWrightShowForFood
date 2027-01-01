#!/usr/bin/env python3
"""HyperSpace's classics from the Internet Archive, cached on our own server.

For each candidate in catalogs/hyperspace/CANDIDATES.yml, find its stacks: the MacBinary .bin files
of type STAK in the Archive item (their first bytes read by a range request), and the stacks on its
Macintosh disk images (disk.img and the like, read with machfs, each written out as MacBinary II
with its resource fork, its icons, sounds and XCMDs). Each stack's format says whether HC reads it: HC reads HyperCard 2.x stacks (format 9 and up) and not yet 1.x ones (up to 8), which
need converting first. Then, with --fetch, download the 2.x stacks once into the pack's work
directory, beside HC-Web, so the Machine Room loads them from our server; the Archive stays
their source, recorded in each stack's directory.

  python3 packages/cabinet/scripts/hypercard-ia.py            survey: which stacks, which format
  python3 packages/cabinet/scripts/hypercard-ia.py --fetch    and cache the ones HC can read
"""
import json, os, struct, sys, time, urllib.parse, urllib.request
from pathlib import Path
import yaml

HERE = Path(__file__).resolve().parent
CANDS = HERE.parent.parent.parent / "catalogs/hyperspace/CANDIDATES.yml"
W = Path(os.environ.get("HYPERCARD_WORK", Path.home() / "GroundUp/git/hypercard-packs"))
UA = {"User-Agent": "hyperties-machine-room/1.0 (hypercard cache)"}


def get(url, rng=None):
    req = urllib.request.Request(url, headers=UA | ({"Range": f"bytes={rng}"} if rng else {}))
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def stacks_of(ia):
    meta = json.loads(get(f"https://archive.org/metadata/{ia}"))
    out = []
    for f in meta.get("files", []):
        name = f["name"]
        if not name.lower().endswith(".bin"):
            continue
        url = f"https://archive.org/download/{ia}/{urllib.parse.quote(name)}"
        head = get(url, "0-159")
        if len(head) < 148 or head[0] != 0 or head[65:69] != b"STAK":
            continue
        title = head[2:2 + head[1]].decode("mac_roman")
        fmt = struct.unpack(">I", head[128 + 16:128 + 20])[0]
        out.append({"file": name, "url": url, "title": title, "format": fmt, "size": int(f.get("size", 0))})
    if not out:
        for f in meta.get("files", []):
            name = f["name"]
            if name.lower().endswith((".img", ".dsk", ".image", ".hfs")) and int(f.get("size", 0)) < 200_000_000 and "system" not in name.lower():
                try:
                    out += disk_stacks(ia, name, f"https://archive.org/download/{ia}/{urllib.parse.quote(name)}")
                except Exception as e:
                    print(f"  {ia}/{name}: {e}")
    return out


def safe(name):
    """A Mac file name as a file name here: a slash is an ordinary character on the Mac."""
    return name.replace("/", "-").replace("\0", "")


def crc16(b):
    c = 0
    for x in b:
        c ^= x << 8
        for _ in range(8):
            c = ((c << 1) ^ 0x1021) if c & 0x8000 else c << 1
            c &= 0xFFFF
    return c


def macbinary(name, f):
    """A MacBinary II file of a machfs File: header, data fork, resource fork, each padded to 128."""
    n = name.encode("mac_roman", "replace")[:63]
    h = bytearray(128)
    h[1] = len(n); h[2:2 + len(n)] = n
    h[65:69] = f.type; h[69:73] = f.creator
    h[73] = (f.flags >> 8) & 0xFF
    struct.pack_into(">II", h, 83, len(f.data), len(f.rsrc))
    struct.pack_into(">II", h, 91, getattr(f, "crdate", 0) or 0, getattr(f, "mddate", 0) or 0)
    h[101] = f.flags & 0xFF
    h[122] = 129; h[123] = 129
    struct.pack_into(">H", h, 124, crc16(h[:124]))
    pad = lambda b: b + bytes(-len(b) % 128)
    return bytes(h) + pad(f.data) + pad(f.rsrc)


def disk_stacks(ia, name, url):
    import machfs
    v = machfs.Volume()
    v.read(get(url))
    out = []
    def walk(d, path):
        for n, x in d.items():
            if isinstance(x, machfs.Folder):
                walk(x, f"{path}/{n}")
            elif x.type == b"STAK" and len(x.data) > 20:
                fmt = struct.unpack(">I", x.data[16:20])[0]
                out.append({"file": f"{safe(n)}.bin", "from": f"{name}:{path}/{n}", "url": url, "title": n,
                            "format": fmt, "size": len(x.data) + len(x.rsrc), "bytes": macbinary(n, x)})
    walk(v, "")
    return out


def main():
    fetch = "--fetch" in sys.argv
    cands = yaml.safe_load(CANDS.read_text())["candidates"]
    report = []
    for c in cands:
        try:
            st = stacks_of(c["ia"])
        except Exception as e:
            st = []
            print(f"{c['ia']}: {e}")
        for s in st:
            s["reads"] = s["format"] >= 9
            if fetch and s["reads"]:
                cache = W / "ia" / c["ia"]
                cache.mkdir(parents=True, exist_ok=True)
                dest = cache / s["file"]
                if not dest.exists():
                    dest.write_bytes(s["bytes"] if "bytes" in s else get(s["url"]))
                    time.sleep(1)
            s.pop("bytes", None)
        report.append({"ia": c["ia"], "title": c["title"], "stacks": st})
        mark = ", ".join(f"{s['title']} (format {s['format']}{'' if s['reads'] else ', 1.x'})" for s in st) or "no STAK .bin"
        print(f"{c['ia']}: {mark}")
    (W / "ia-survey.yml").write_text(yaml.safe_dump(report, allow_unicode=True, sort_keys=False))
    ok = sum(1 for r in report if any(s["reads"] for s in r["stacks"]))
    print(f"{ok} of {len(report)} items have a stack HC reads now")


if __name__ == "__main__":
    main()
