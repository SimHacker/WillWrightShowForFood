#!/usr/bin/env python3
# A QEMU qcow2 disk as a raw image, for sunos-ufs: qcow2raw.py in.qcow2 out.hd
# Reads versions 2 and 3 with zlib-compressed clusters; no backing files, encryption or snapshots.
import struct, sys, zlib

src, dst = sys.argv[1], sys.argv[2]
f = open(src, 'rb')
h = f.read(104)
magic, version, backing, _, cluster_bits, size, crypt, l1_size, l1_offset = struct.unpack('>IIQIIQIIQ', h[:48])
assert magic == 0x514649fb, 'not qcow2'
assert backing == 0 and crypt == 0, 'backing files and encryption are not read'
if version >= 3:
    incompatible, header_length = struct.unpack('>Q', h[72:80])[0], struct.unpack('>I', h[100:104])[0]
    assert incompatible & ~1 == 0, f'incompatible features {incompatible:#x}'
    if header_length > 104:
        f.seek(104)
        assert f.read(1) in (b'', b'\0'), 'only zlib compression'
cluster = 1 << cluster_bits
per_l2 = cluster // 8
offset_mask = (1 << 62) - 1
compressed_bits = 62 - (cluster_bits - 8)

f.seek(l1_offset)
l1 = struct.unpack(f'>{l1_size}Q', f.read(8 * l1_size))
out = open(dst, 'wb')
out.truncate(size)
used = 0
for i, l2_entry in enumerate(l1):
    l2_offset = l2_entry & offset_mask & ~(cluster - 1)
    if not l2_offset:
        continue
    f.seek(l2_offset)
    l2 = struct.unpack(f'>{per_l2}Q', f.read(cluster))
    for j, entry in enumerate(l2):
        at = (i * per_l2 + j) * cluster
        if at >= size or not entry:
            continue
        if entry & (1 << 62):
            host = entry & ((1 << compressed_bits) - 1)
            sectors = ((entry >> compressed_bits) & ((1 << (62 - compressed_bits)) - 1)) + 1
            f.seek(host)
            data = zlib.decompressobj(-12).decompress(f.read(sectors * 512 - (host & 511)), cluster)
        else:
            if entry & 1 and not entry & offset_mask & ~(cluster - 1):
                continue
            host = entry & offset_mask & ~(cluster - 1)
            if not host:
                continue
            f.seek(host)
            data = f.read(cluster)
        if data.strip(b'\0'):
            out.seek(at)
            out.write(data[:min(cluster, size - at)])
            used += 1
print(f'{dst}: {size} bytes, {used} clusters of {cluster}')
