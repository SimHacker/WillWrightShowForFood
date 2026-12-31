#!/usr/bin/env bash
# Build the IBM PC's hard disks for the Machine Room's PCjs machine (apps/ties/static/pcjs/README.md)
# from the HyperTIES corpus, with Jeff Parsons's PCjs tools: pc.js builds a bootable PC DOS 3.30
# hard disk from a folder, the way PCjs builds its own (https://www.pcjs.org/tools/pc/).
#
# Each disk holds IBM PC DOS 3.30's system files (pc.js puts them in), Microsoft's mouse driver
# MOUSE.COM 6.24 (1988, from PCjs's diskette library), an AUTOEXEC.BAT that starts the
# program, and the program's own files, unchanged, from github.com/SimHacker/Hyperties.
#
# A kit disk instead holds programs from PCjs's own diskette library (diskettes.pcjs.org and
# miscdisks.pcjs.org), each disk's files copied into a directory of its own, as people installed
# them from their floppies; the diskettes are kept in $PC_WORK/diskettes once fetched.
#
# Out: $PC_WORK/disks/ID.json (PCjs v2 disk images), sent by pc-packs-upload.sh.
#
#   bash packages/cabinet/scripts/pc-disks.sh
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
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

# A kit: disk ID, its size (pc.js --target: 20M is the AT's drive type 2), its welcome text file,
# then each program as DIR=URL[,URL...] of its diskettes in PCjs's library. A disk's own DOS system
# files are left off: the kit boots PC DOS 3.30.
kit() {
	local id="$1" size="$2" welcome="$3"
	shift 3
	local stage="$PCJS/tools/pc/disks/mr-$id"
	rm -rf "$stage" && mkdir -p "$stage" "$W/diskettes"
	local path="C:\\"
	for entry in "$@"; do
		local dir="${entry%%=*}" urls="${entry#*=}"
		mkdir -p "$stage/$dir"
		path="$path;C:\\$dir"
		IFS=, read -ra list <<<"$urls"
		for u in "${list[@]}"; do
			local disk="$W/diskettes/$(basename "$u")"
			[ -f "$disk" ] || curl -sf -o "$disk" "$u"
			(cd "$W/diskettes" && node "$PCJS/tools/diskimage/diskimage.js" --disk="$(basename "$u")" --extract --dest="$stage/$dir" >/dev/null)
		done
		# Each floppy's DOS, put there to boot it, is not the kit's.
		rm -f "$stage/$dir"/{IBMBIO.COM,IBMDOS.COM,IO.SYS,MSDOS.SYS,COMMAND.COM,AUTOEXEC.BAT,CONFIG.SYS}
	done
	cp "$TMP/mouse/MOUSE.COM" "$stage/MOUSE.COM"
	cp "$welcome" "$stage/WELCOME.TXT"
	# Turbo Pascal 3 reads TURBO.MSG from the directory it is started in: TURBO in the root goes there first.
	if [ -d "$stage/TP3" ]; then printf 'ECHO OFF\r\nCD \\TP3\r\nTURBO\r\nCD \\\r\n' >"$stage/TURBO.BAT"; fi
	printf 'ECHO OFF\r\nMOUSE\r\nPATH %s\r\nTYPE C:\\WELCOME.TXT\r\n' "$path" >"$stage/AUTOEXEC.BAT"
	(cd "$PCJS/tools/pc" && node pc.js ibm5170 --dir="disks/mr-$id" --system=pcdos:3.30 --target="$size" --bare --label=DEVKIT --save="mr-$id.json" </dev/null >/dev/null)
	mv "$PCJS/tools/pc/disks/mr-$id.json" "$W/disks/$id.json"
	rm -rf "$stage"
	echo "$id: $(du -h "$W/disks/$id.json" | cut -f1)"
}

M=https://miscdisks.pcjs.org/pcx86
D=https://diskettes.pcjs.org/pcx86
kit dev-kit 20M "$HERE/pc-dev-kit-welcome.txt" \
	TP3=$M/lang/borland/pascal/3.02a/TURBO-PASCAL-302A.json \
	MASM=$M/lang/microsoft/masm/2.04/MASM204.json \
	CV=$M/lang/microsoft/c/5.10/MSC510-01532-CODEVIEW.json \
	QB=$M/lang/microsoft/basic/quickbasic/2.01/MS-QUICKBASIC-201-DISK1.json,$M/lang/microsoft/basic/quickbasic/2.01/MS-QUICKBASIC-201-DISK2.json \
	LOGO=$M/lang/ibm/logo/1.00/LOGO-100.json \
	NU=$M/util/norton/4.50/advanced/NU450-ADV-DISK1.json,$M/util/norton/4.50/advanced/NU450-ADV-DISK2.json,$M/util/norton/4.50/advanced/NU450-ADV-DISK3.json \
	DV=$D/sys/ext/quarterdeck/desqview/1.02/DESQVIEW-102.json \
	SK=$M/util/borland/sidekick/1.56/SIDEKICK-156.json

# A program from an archive found elsewhere: disk ID, the directory on C:, the command that
# starts it, the volume label, the folder its files are in once fetched (in $W/sources), and the
# folder of what its own installer wrote, if it has one (pc-install.mjs, from pc/INSTALLS.yml).
folder() {
	local id="$1" dir="$2" run="$3" label="$4" from="$5" installed="${6:-}"
	local stage="$PCJS/tools/pc/disks/mr-$id"
	rm -rf "$stage" && mkdir -p "$stage/$dir"
	cp "$from"/* "$stage/$dir/"
	if [ -n "$installed" ]; then
		[ -d "$installed" ] || { echo "$id: run node packages/cabinet/scripts/pc-install.mjs $id first" >&2; return 1; }
		find "$installed" -maxdepth 1 -type f -exec cp {} "$stage/$dir/" \;
	fi
	cp "$TMP/mouse/MOUSE.COM" "$stage/MOUSE.COM"
	printf 'ECHO OFF\r\nMOUSE\r\nCD \\%s\r\n%s\r\nCD \\\r\n' "$dir" "$run" >"$stage/AUTOEXEC.BAT"
	(cd "$PCJS/tools/pc" && node pc.js ibm5170 --dir="disks/mr-$id" --system=pcdos:3.30 --bare --label="$label" --save="mr-$id.json" </dev/null >/dev/null)
	mv "$PCJS/tools/pc/disks/mr-$id.json" "$W/disks/$id.json"
	rm -rf "$stage"
	echo "$id: $(du -h "$W/disks/$id.json" | cut -f1)"
}

# SimCity for DOS, version 1.07 (Maxis, 1989-1990), from the Internet Archive's "SimCity For IBM,
# Tandy, Compatibles" (archive.org/details/sim-city-dos): its file backup of the original disk.
SC="$W/sources/simcity-dos/ia-1989"
if [ ! -d "$SC/files" ]; then
	mkdir -p "$SC" && curl -sfL -o "$SC/simcity-1989.zip" "https://archive.org/download/sim-city-dos/SimCity%20for%20IBM%2C%20Tandy%2C%20Compatibles.zip"
	(cd "$SC" && unzip -qo simcity-1989.zip && unzip -qo "SimCity for IBM, Tandy, Compatibles/1 - File Backups.zip" && mkdir -p files && cp "1 - File Backups/Disk 1/"* files/)
fi
# It must be installed first: its INSTALL writes SIMCITY.CFG (pc/INSTALLS.yml has the answers).
# /dE: EGA color, the best of the displays it knew in 1989 on an AT.
folder simcity-dos SIMCITY "SIMCITY /dE" SIMCITY "$SC/files" "$W/sources/simcity-dos/installed"
