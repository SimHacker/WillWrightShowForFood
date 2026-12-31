#!/usr/bin/env bash
# The Commodore 64's disks for vc64web (apps/ties/C64.md), fetched from where they are kept and
# checked by SHA-1, into $C64_WORK/disks/ID.d64, which the dev server serves at /packs/c64/ and
# c64-packs-upload.sh puts on the VM.
#
#   bash packages/cabinet/scripts/c64-disks.sh
set -euo pipefail
W="${C64_WORK:-$HOME/GroundUp/git/c64-packs}"
mkdir -p "$W/disks" "$W/sources"

# fetch ID URL SHA1: the disk as it is kept, checked, then put in place under its id.
fetch() {
	local id="$1" url="$2" sum="$3"
	local src="$W/sources/$id/$(basename "$url")"
	mkdir -p "$(dirname "$src")"
	[ -f "$src" ] || curl -sfL -o "$src" "$url"
	echo "$sum  $src" | shasum -c -s || { echo "$id: $src is not the disk recorded ($sum)" >&2; exit 1; }
	cp "$src" "$W/disks/$id.d64"
	echo "$id: $(du -h "$W/disks/$id.d64" | cut -f1)"
}

# SimCity for the Commodore 64, Maxis, 1989: disk SIMCITY1.1, with the eight scenarios. The
# Internet Archive's C64 software library, item d64_Sim_City_1989_Maxis.
fetch simcity-c64 https://archive.org/download/d64_Sim_City_1989_Maxis/Sim_City_1989_Maxis.d64 27c4f670938894ccc1e2c5323937895e41cce20d
