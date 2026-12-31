#!/usr/bin/env bash
# The NES's cartridges for the Korz NES (packages/cabinet/KORZ-NES.md), fetched from where they are
# kept and checked by SHA-1, into $NES_WORK/carts/ID.nes, which the dev server serves at /packs/nes/
# and nes-packs-upload.sh puts on the VM.
#
#   bash packages/cabinet/scripts/nes-carts.sh
set -euo pipefail
W="${NES_WORK:-$HOME/GroundUp/git/nes-packs}"
mkdir -p "$W/carts" "$W/sources"

# SimCity for the NES, Nintendo's unreleased prototype of 20 December 1990, as the Video Game
# History Foundation recovered it (https://gamehistory.org/simcity/) and published it in its
# archive at the Internet Archive, item simcity-nes. The archive is 265 MB of mostly scans and
# music; only the ROM is taken out of it, by HTTP range requests on the zip's index.
id=simcity-nes
sum=6ba9ea7000b2beb1a8ffabd198f4dc1338cb850e
out="$W/carts/$id.nes"
if ! echo "$sum  $out" | shasum -c -s 2>/dev/null; then
	node "$(dirname "$0")/zip-range.mjs" https://archive.org/download/simcity-nes/simcity_nes_archive_1.0.zip "Game Files/iNES ROM File/simcity.nes" "$out"
	echo "$sum  $out" | shasum -c -s || { echo "$id: not the ROM recorded ($sum)" >&2; exit 1; }
fi
echo "$id: $(du -h "$out" | cut -f1)"
