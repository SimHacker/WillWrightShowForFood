#!/usr/bin/env bash
# Build MAME with only the Sun-4 driver, for the SPARCstation reference
# (packages/cabinet/sparcstation/README.md), with each sparcstation/mame-*.patch applied.
# mame-sun4c.patch: without it the SS1's PROM spins after "Starting real time clock...",
# polling the floppy controller's status register (MAME emulates the SS1's 82072 with its 82077
# model, which starts held in reset by a Digital Output Register the 82072 does not have);
# Solaris 2.1 panics on the floppy interrupt; and every Solaris SCSI command waits for a timeout,
# because the DMA chip's interrupt enable did not re-check a pending SCSI interrupt.
# mame-cgthree-cmap.patch: without it SunOS never loads the cgthree's colour map, so OpenWindows
# comes up in the PROM's colours. The source goes in the work dir, outside the repo; the binary
# is <workdir>/mame-src/sun, which sunconsole.py uses when it exists.
#
#   bash packages/cabinet/scripts/sparc-build-mame.sh [workdir]
#   MAME_REV=<commit> bash packages/cabinet/scripts/sparc-build-mame.sh   another commit
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
W="${1:-$HOME/GroundUp/git/sparcstation}"
# The master commit the patch was made and tested against (2026-11-30).
REV="${MAME_REV:-0082875b20bd5475cc3508825016f57fce9d5873}"
SRC="$W/mame-src"
if [ ! -d "$SRC/.git" ]; then
	git clone --depth 1 https://github.com/mamedev/mame.git "$SRC"
fi
cd "$SRC"
if [ "$(git rev-parse HEAD)" != "$REV" ]; then
	git fetch --depth 1 origin "$REV"
	git checkout -q FETCH_HEAD
fi
for PATCH in "$HERE"/sparcstation/mame-*.patch; do
	if git apply --check "$PATCH" 2>/dev/null; then
		git apply "$PATCH"
	elif git apply --check --reverse "$PATCH" 2>/dev/null; then
		echo "$(basename "$PATCH") already applied"
	else
		echo "$(basename "$PATCH") does not apply at $(git rev-parse --short HEAD)" >&2
		exit 1
	fi
done
git log -1 --format='building MAME at %h (%cd): %s'
make -j"$(sysctl -n hw.ncpu)" SUBTARGET=sun SOURCES=src/mame/sun/sun4.cpp NOWERROR=1
ls -l "$SRC/sun"
