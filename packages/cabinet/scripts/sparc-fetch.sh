#!/usr/bin/env bash
# Fetch what MAME needs to run a SPARCstation 1 with SunOS 4.1.3 and OpenWindows 3, into a work
# dir outside the repo (packages/cabinet/sparcstation/README.md). Each file is checked against
# its sha1; the PROMs against the sha1s MAME 0.289 declares in src/mame/sun/sun4.cpp. Safe to
# run again: files already present and correct are kept.
#
#   bash packages/cabinet/scripts/sparc-fetch.sh [workdir]
set -euo pipefail

W="${1:-$HOME/GroundUp/git/sparcstation}"
mkdir -p "$W/dl" "$W/roms/sun4_300"

ok() { [ -f "$1" ] && [ "$(shasum "$1" | cut -d' ' -f1)" = "$2" ]; }

get() { # url file sha1
	if ok "$2" "$3"; then echo "have $2"; return; fi
	echo "fetch $1"
	curl -fL --retry 3 -o "$2.part" "$1"
	local sum
	sum="$(shasum "$2.part" | cut -d' ' -f1)"
	if [ "$sum" != "$3" ]; then echo "sha1 mismatch for $2: got $sum, want $3" >&2; exit 1; fi
	mv "$2.part" "$2"
}

prom() { # tarball rom-name sha1
	local out="$W/roms/sun4_300/$2" t
	if ok "$out" "$3"; then echo "have $out"; return; fi
	get "https://archive.org/download/sunshack_bootroms/$1" "$W/dl/$1" "$4"
	t="$(mktemp -d)"
	tar -xzf "$W/dl/$1" -C "$t"
	local f
	f="$(find "$t" -type f -exec shasum {} + | awk -v s="$3" '$1 == s { $1 = ""; sub(/^ /, ""); print; exit }')"
	if [ -z "$f" ]; then echo "no file with sha1 $3 in $1" >&2; rm -rf "$t"; exit 1; fi
	cp "$f" "$out"
	rm -rf "$t"
}

# SunOS 4.1.3 (Solaris 1.1) install CD, with OpenWindows 3.0 on it.
get 'https://dogemicrosystems.ca/pub/Sun/SunOS/SunOS%204.1.3%20SPARC%20(CD)/SunOS%204.1.3%20%5BSun%20SPARC%5D.iso' \
	"$W/dl/SunOS-4.1.3-SPARC.iso" 5210fdafde1ddd8f7ab5611653e96703ee3bb7a0

# Boot PROMs, OpenBoot 2.9, from Craig Dewick's SunShack archive. MAME's sun4_60 (SS1) and
# sun4_75 (SS2) are clones of sun4_300 and find their ROMs under that name. The SS2 set also
# lists OpenBoot 2.2 (525-1107-06.rom), which SunShack lacks; run the SS2 with -bios v29.
prom ss1_v2.9.tar.gz ss1v29.rom 5e95835f1090ea94859bd005757f0e7b5e86181b a45c90b8e0f8f55c049adc20f21d289111b2fe9b
prom ss2_v2.9.tar.gz ss2-29.rom ef26afafa2800b8e2e5e994b3a76ca17ce1314b1 69344dd5ea9e5e0e2e87773f9974d5297fbaeac2

# The SBus frame buffers' FCode PROMs, as MAME 0.230 sets: bwtwo (monochrome), cgthree (8-bit
# colour) and turbogx (cgsix, 8-bit colour with a graphics accelerator).
get https://archive.org/download/roms-0.230_202104/bwtwo.zip "$W/roms/bwtwo.zip" 1226f7e8b677085a708d07623063b6315877f4fd
get https://archive.org/download/roms-0.230_202104/cgthree.zip "$W/roms/cgthree.zip" 7006f63af13f19addc82001f9b36dc298368955e
get https://archive.org/download/roms-0.230_202104/turbogx.zip "$W/roms/turbogx.zip" 28cebbed9554d0d3809a0649ba451c1ab79a24e6
# The bwtwo's and cgthree's FCode PROMs out of the zips, for the page, which reads them as files.
mkdir -p "$W/roms/sbus"
unzip -o -j -q "$W/roms/bwtwo.zip" bw2_525-1081-01.bin -d "$W/roms/sbus"
unzip -o -j -q "$W/roms/cgthree.zip" 'sunw,501-1415.bin' -d "$W/roms/sbus"

# Solaris 2.1 (SunOS 5.1, part 704-3176-10) install CD, with OpenWindows 3.1. Not installed yet.
get https://ftp.zx.net.nz/pub/Media/Sun/704-3176-10.iso \
	"$W/dl/Solaris-2.1-SPARC-704-3176-10.iso" f38ca8a6871d1bbd203baff3ec3d4e4e5a6fe65c

mame -rompath "$W/roms" -verifyroms sun4_60 sun4_75 bwtwo cgthree turbogx || true
ls -l "$W/dl" "$W/roms" "$W/roms/sun4_300"
