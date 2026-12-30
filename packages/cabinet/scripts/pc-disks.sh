#!/usr/bin/env bash
# Build the IBM PC's hard disks for the Machine Room's PCjs machine (apps/ties/static/pcjs/README.md)
# from the HyperTIES corpus, with Jeff Parsons's PCjs tools: pc.js builds a bootable PC DOS 3.30
# hard disk from a folder, the way PCjs builds its own (https://www.pcjs.org/tools/pc/).
#
# Each disk holds IBM PC DOS 3.30's system files (pc.js puts them in), Microsoft's mouse driver
# MOUSE.COM 6.24 (1988, from PCjs's diskette library), an AUTOEXEC.BAT that starts the
# program, and the program's own files, unchanged, from github.com/SimHacker/Hyperties.
#
# Out: $PC_WORK/disks/ID.json (PCjs v2 disk images), sent by pc-packs-upload.sh.
#
#   bash packages/cabinet/scripts/pc-disks.sh
set -euo pipefail
PCJS="${PCJS:-$HOME/GroundUp/git/pcjs}"
HYPERTIES="${HYPERTIES:-$HOME/GroundUp/git/Hyperties}"
W="${PC_WORK:-$HOME/GroundUp/git/pc-packs}"
mkdir -p "$W/disks"
[ -d "$PCJS/node_modules" ] || (cd "$PCJS" && npm install --no-audit --no-fund --ignore-scripts)
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Microsoft Mouse 6.24's driver (1988), which finds a serial mouse on COM1, from the PCjs diskette server.
curl -sf -o "$TMP/msmouse.json" https://diskettes.pcjs.org/pcx86/dev/mouse/microsoft/6.xx/MSMOUSE-624-SETUP.json
(cd "$TMP" && node "$PCJS/tools/diskimage/diskimage.js" --disk=msmouse.json --extract=MOUSE.COM --dest=mouse >/dev/null)

# disk ID, corpus folder, the directory it goes in on C:, the command that starts it, and any
# more files from the corpus to put beside it (a browser from another disk of the same year)
build() {
	local id="$1" from="$2" dir="$3" run="$4"
	shift 4
	# pc.js takes its folder from its own disks directory.
	local stage="$PCJS/tools/pc/disks/mr-$id"
	rm -rf "$stage" && mkdir -p "$stage/$dir"
	for f in "$HYPERTIES/corpus/$from"/*; do
		local name
		name="$(basename "$f")"
		case "$name" in README.md | INDEX.md | GLANCE.yml) continue ;; esac
		cp "$f" "$stage/$dir/$(echo "$name" | tr '[:lower:]' '[:upper:]')"
	done
	for extra in "$@"; do
		cp "$HYPERTIES/corpus/$extra" "$stage/$dir/$(basename "$extra" | tr '[:lower:]' '[:upper:]')"
	done
	cp "$TMP/mouse/MOUSE.COM" "$stage/MOUSE.COM"
	printf 'ECHO OFF\r\nMOUSE\r\nCD \\%s\r\n%s\r\nCD \\\r\n' "$dir" "$run" >"$stage/AUTOEXEC.BAT"
	(cd "$PCJS/tools/pc" && node pc.js ibm5170 --dir="disks/mr-$id" --system=pcdos:3.30 --bare --label=HYPERTIES --save="mr-$id.json" </dev/null >/dev/null)
	mv "$PCJS/tools/pc/disks/mr-$id.json" "$W/disks/$id.json"
	rm -rf "$stage"
	echo "$id: $(du -h "$W/disks/$id.json" | cut -f1)"
}

build hyperties-3-0-tour hyperties-demos/ht30tour HT30TOUR BROWSER
# ACM's Hypertext on Hypertext (1988): the HyperTIES/PC edition of the July 1988 CACM hypertext
# issue. Its folder holds the database but not the browser it ran with, so the browser is
# Cognetics' 1988 BROWSER.EXE from the ACM literature disk of the same year.
build hypertext-on-hypertext "books-and-literature/CACM-Hypertext Conference issue July 1988" CACM "BROWSER /DM" books-and-literature/ACM/BROWSER.EXE
