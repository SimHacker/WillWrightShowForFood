#!/bin/bash
# Builds the NeWS workstation's two disks (NEWS-WORKBENCH.md) from the SunOS 4.1.4 disks and
# the trees on the Mac, with packages/sunos-ufs, the machine off:
#
#   build.sh system    disks/news-workstation-work.hd, a clone of sunos414.hd, with everything
#   build.sh source    disks/news-workstation-src-work.hd, the public source disk, a clone of
#                      sunos414-src.hd without Sun's NeWS 1.1 server source and the X11/NeWS tape
#   build.sh finish    disks/news-workstation.hd and news-workstation-src.hd, fresh images of
#                      the two, packed, with no free space (so nothing deleted is left in them),
#                      and their .sha1 sidecars. A snapshot records the sha1 of the disks it was
#                      made on and the page refuses it on others, so the snapshots that run on
#                      these are made again after a finish (NEWS-WORKBENCH.md)
#   build.sh tools     onto both work images: GNU make, gcc and libg++ sources and the Self 4.0
#                      sources on the source disk, the Self 4.0 release on the system disk, and
#                      make-tools.sh, which machine.sh runs to build them on the machine
#   build.sh home      onto the system work image again: root's and don's startup files, the
#                      README.txt, the root menu (rootmenu.ps, which reads .openwin-menu),
#                      owm.ps, vwm.ps, tilejets.ps, the scripts in /usr/local/bin, the host
#   build.sh apps      onto the system work image again: FrameMaker, Virtuoso, the Netscapes and
#                      Mosaic from Tenox's image, and the NeWS eyes
#   build.sh news11    onto the system work image again: what NeWS 1.1 loads from ~/.NeWS,
#                      PSIBER and the tab windows, and the news11 and psiber launchers
#   build.sh goodnews  onto the system work image again: GoodNeWS's mterm script, which the
#                      build on the machine replaced with mterm.ps (make-on-machine.sh)
#   build.sh nemacs    onto the system work image again: NeMACS's maclib, ps and databases,
#                      emacs.ps, and the NeWS driver's source, which machine.sh
#                      'sh /usr/local/src/nemacs/make-nemacs.sh' builds into the binary
#   build.sh sounddev  onto the system work image again: SimCity for X11's sound server, fixed
#   build.sh simcity5  onto the system work image again: SimCity for X11 version 5.0, in place of
#                      2.17, with simcitynet.tcl and the fixed sound server
#   build.sh lite      onto the system work image again: the Lite 3 0 package, OpenWindows 2's
#                      lite toolkit for OpenWindows 3, and psiber, which uses it there
#   build.sh mail      onto the system work image again: sendmail for a room's machines,
#                      netnames, which names the machine from its router, and fetch, which
#                      gets a file from it (a recipe's serve: directory)
#   build.sh apache    onto the system work image again: Apache 1.3.42's source, which
#                      machine.sh 'sh /usr/local/src/apache_1.3.42/make-apache.sh' builds on
#                      the machine after make-tools.sh
#   build.sh www       onto the system work image again, after make-apache.sh: the web site,
#                      from the markdown in www/ (www.py), and httpd.conf
#   build.sh ruby      onto the system work image again: Fake Fish and Raster Rap, in
#                      /usr/local/news/ruby
#   build.sh sdi       onto the system work image again: Mark Weiser's SDI's source, which
#                      machine.sh 'sh /usr/local/src/sdi/make-sdi.sh' builds on the machine
#   build.sh lisp      onto the system work image again: CMU Common Lisp 18a and Garnet 3.0's
#                      source, which MACHINE_AT_BOOT=1 machine.sh
#                      'sh /usr/local/src/make-garnet.sh' compiles on the machine
#   build.sh funtime   onto the system work image again: HyperLook Funtime beside the shipped
#                      runtime, built from hyperlook-funtime/ as plain PostScript with the editor
#                      in: /home/HyperLook-Funtime, /home/SimCity-Funtime (its scripts made as
#                      InstallSimCity makes them, the patched sim) and the demo stacks in
#                      /usr/local/hyperlook-funtime-stacks
#   build.sh lemacs    onto the system work image again: Lucid Emacs 19.9, its source and the
#                      SunOS 4.1 executable from Lucid's 1994 demo CD, in /usr/local/lib/lemacs-19.9
#   build.sh lucid     onto the system work image again: Lucid C 3.1 and Lucid C++ 3.1p1's
#                      kits in /usr/local/lucid, which machine.sh
#                      'sh /usr/local/lucid/make-lucid.sh' installs, and the rest of the demo
#                      CD's SunOS part (Energize 2.5, manuals, demos) in /home/lucid
#   build.sh hidden    the hidden source disk's work image: the private source disk with
#                      OpenWindows 3.1's source; hiddenfinish packs it (see hidden() below)
#   build.sh hyperlook onto the system work image again: HyperLook 1.5's runtime patched, the
#                      year past 1999, its own window at the top right and its status window
#                      under it (system runs home, apps, news11, nemacs, sdi, hyperlook,
#                      simcity5, lite, mail and apache)
#
# Between system and finish: tools (after source), machine.sh to build the C parts on the
# machine itself, machine.sh 'sh /usr/local/src/make-tools.sh' for the compilers and Self's VM,
# and news11-build.sh for the NeWS 1.1 server.
# sunos414.hd and sunos414-src.hd are only read.
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../../.." && pwd)
W=${SPARC_WORK:-$HOME/GroundUp/git/sparcstation}
G=$HOME/GroundUp/git
C=$HOME/GroundUp/Code
TENOX=$G/DonHopkins/sites/tenox.pdp-11.net/apps/simcity
FT=$HERE/hyperlook-funtime
U="node $REPO/packages/sunos-ufs/dist/cli.js"
SYS=$W/disks/news-workstation-work.hd
SRC=$W/disks/news-workstation-src-work.hd
HOST=tumtum
T=$(mktemp -d /tmp/news-workstation.XXXX)
trap 'rm -rf "$T"' EXIT
export COPYFILE_DISABLE=1

# A tree as a tar without git's or the Mac's own files: pack <dir> <out.tar> [bsdtar options]
pack() {
	local dir=$1 out=$2
	shift 2
	bsdtar -cf "$out" --no-mac-metadata --no-xattrs --exclude .git --exclude .DS_Store --exclude '._*' "$@" -C "$dir" .
}

# install <image> <tar> <prefix> <uid> <gid> [--part h]
install_tar() {
	local image=$1 tar=$2 prefix=$3 uid=$4 gid=$5
	shift 5
	$U install "$image" "$tar" --prefix "$prefix" --uid "$uid" --gid "$gid" "$@"
}

# root's and don's startup files, the same, the root menu, owm and vwm that .xinitrc loads, the
# scripts in /usr/local/bin, and the host's name. Also onto a work image that has been built on:
# build.sh home.
home() {
	# The Sun console is 80 columns and wraps the 80th character onto a line of its own.
	if awk 'length($0) > 79 { print FILENAME ":" NR ": " length($0) " columns"; bad = 1 } END { exit !bad }' "$HERE/home/README.txt"; then
		echo "README.txt: keep lines to 79 columns" >&2
		return 1
	fi
	for f in .cshrc .login .user.ps .NeWS .Xdefaults .xinitrc .openwin-init .openwin-menu .sunview .defaults README.txt; do
		mode=644
		case $f in .xinitrc | .openwin-init) mode=755 ;; esac
		$U put "$SYS" "$HERE/home/$f" "/$f" --mode $mode
		$U put "$SYS" "$HERE/home/$f" "/home/don/$f" --uid 100 --gid 10 --mode $mode
	done
	# Netscape 1.0's and Navigator 4.61's first-run answers, so neither asks again: the licence
	# accepted (LICENSE_ACCEPTED in 1.0's .MCOM-preferences, which 4.61 copies into .netscape, and
	# browser.startup.license_accepted in 4.61's preferences.js, from probe-navigator-license.yml),
	# 1.0's disk cache already made, so it has no notice of making one, and the home page this
	# machine's own. Captured from a first run by recipes/news-workstation/probe-browser-firstrun.yml.
	# Their paths are don's, so they go in don's home only.
	$U rm "$SYS" /home/don/.MCOM-cache 2>/dev/null || true
	$U rm "$SYS" /home/don/.netscape 2>/dev/null || true
	$U mkdir "$SYS" /home/don/.MCOM-cache
	$U mkdir "$SYS" /home/don/.netscape
	$U chown "$SYS" 100:10 /home/don/.MCOM-cache
	$U chown "$SYS" 100:10 /home/don/.netscape
	$U chmod "$SYS" 700 /home/don/.MCOM-cache
	$U chmod "$SYS" 700 /home/don/.netscape
	$U put "$SYS" "$HERE/home/.MCOM-preferences" /home/don/.MCOM-preferences --uid 100 --gid 10 --mode 644
	for f in preferences preferences.js; do
		$U put "$SYS" "$HERE/home/.netscape/$f" "/home/don/.netscape/$f" --uid 100 --gid 10 --mode 644
	done
	# bh: a bong drawn in bh.txt that the package fills from the hash below it, smokes with
	# bubbles and empties, passed around UniPress Emacs sites as MockLisp (bh.ml) and ported to
	# GNU Emacs Lisp (bh.el); from PieMenus/Emacs/site-archive. UniPress in ~/emacs, GNU in ~/gnuemacs.
	for d in emacs gnuemacs; do
		$U mkdir "$SYS" /home/don/$d 2>/dev/null || true
		$U chown "$SYS" 100:10 /home/don/$d
	done
	for f in emacs/bh.ml emacs/bh.txt gnuemacs/bh.el gnuemacs/bh.txt; do
		$U put "$SYS" "$G/PieMenus/Emacs/site-archive/${f#*/}" "/home/don/$f" --uid 100 --gid 10 --mode 644
	done
	$U put "$SYS" "$HERE/rootmenu.ps" /usr/local/news/rootmenu.ps --gid 10 --mode 444
	# The Open Window Manager with TNT 3.0.2 tab windows, which .xinitrc starts instead of olwm:
	# PieMenus/Misc/owm.ps 1.15 (91/10/11), fixed and extended here.
	$U put "$SYS" "$HERE/owm.ps" /usr/local/news/owm.ps --gid 10 --mode 555
	# Rooms and the panner, which .xinitrc loads after owm: PieMenus/Misc/vwm.ps 1.9
	# (91/10/11), fixed here.
	$U put "$SYS" "$HERE/vwm.ps" /usr/local/news/vwm.ps --gid 10 --mode 444
	# The console jet at the top of the screen and the shell jet under it, which .xinitrc runs.
	$U put "$SYS" "$HERE/tilejets.ps" /usr/local/news/tilejets.ps --gid 10 --mode 444
	for f in date goodnews simcity simcity-x11 simcity-sound cam openwin-olwm nemacs sunview; do
		$U put "$SYS" "$HERE/bin/$f" "/usr/local/bin/$f" --gid 10 --mode 755
	done

	# The host is tumtum, the name of Don's Sun 4/110, at 192.168.60.2 in every snapshot; the cabinet's
	# adapter gives each machine its address on the wire (../../VIRTUAL-NETWORK.md). The names
	# after it are the same in every cabinet: m0, m1, ... are my own machines, player<p> is player
	# p's workstation and m<m>.player<p> their machine m. Here 16 machines and 16 players of 4.
	# titan is the cabinet itself, at the router's address (VIRTUAL-NETWORK.md, "Titan on the
	# network"); xnews closes a connection from a host it cannot name.
	{
		printf '%s\n' '#' '# Internet host table' '#' '127.0.0.1	localhost loghost' "192.168.60.1	titan" "192.168.60.2	$HOST"
		for m in $(seq 0 15); do echo "192.168.60.$((10 + m))	m$m"; done
		for p in $(seq 0 15); do
			echo "10.0.$p.1	titan.player$p"
			echo "10.0.$p.10	player$p m0.player$p"
			for m in 1 2 3; do echo "10.0.$p.$((10 + m))	m$m.player$p"; done
		done
	} > "$T/hosts"
	$U put "$SYS" "$T/hosts" /etc/hosts --gid 10 --mode 644
	echo "$HOST" > "$T/hostname.le0"
	$U put "$SYS" "$T/hostname.le0" /etc/hostname.le0 --gid 10 --mode 644
	# The other networks are through the adapter, the router at .1; rc.local adds the route.
	echo 192.168.60.1 > "$T/defaultrouter"
	$U put "$SYS" "$T/defaultrouter" /etc/defaultrouter --gid 10 --mode 644
	# A room trusts every machine in it, as a 1993 lab did: + in /etc/hosts.equiv (as SunOS
	# came) and in root's and don's .rhosts, root with no password, the ptys secure in
	# /etc/ttytab (as SunOS came), and xhost + in .xinitrc.
	echo + > "$T/rhosts"
	$U put "$SYS" "$T/rhosts" /.rhosts --gid 10 --mode 644
	$U put "$SYS" "$T/rhosts" /home/don/.rhosts --uid 100 --gid 10 --mode 644

	# The second cgthree, in SBus slot 3: the kernel numbers the frame buffers it finds, and
	# MAKEDEV made only cgthree0. OpenWindows on both is openwin -dev /dev/cgthree0 -dev /dev/cgthree1.
	$U rm "$SYS" /dev/cgthree1 2>/dev/null || true
	$U mknod "$SYS" /dev/cgthree1 c 55 1 --gid 10 --mode 666
}

# What NeWS 1.1 loads besides its own lib/NeWS, which ~/.NeWS asks for: PSIBER, the latest for
# NeWS 1.1, litecyber.ps of 31 March 1990, with color and the highlighting drawn from a backing
# canvas, and the files it loads, from PieMenus/NeWS/cyber3.tgz, with the fonts it asks for that
# NeWS 1.1 lacks made stand-ins (psiber11.py); and tabwin.ps without the three
# lines at its end that open a window. Also onto a work image that has been built on:
# build.sh news11.
news11() {
	mkdir "$T/cyber"
	bsdtar -xzf "$G/PieMenus/NeWS/cyber3.tgz" -C "$T/cyber"
	python3 "$HERE/psiber11.py" "$T/cyber/cyber/litecyber.ps"
	pack "$T/cyber/cyber" "$T/psiber.tar"
	$U rm "$SYS" /usr/local/psiber 2>/dev/null || true
	install_tar "$SYS" "$T/psiber.tar" /usr/local/psiber 0 10
	$U mkdir "$SYS" /usr/local/news11
	sed '/^\/win framebuffer \/new TabWindow send def$/,$d' "$G/PieMenus/NeWS/tabwin.ps" > "$T/tabwin.ps"
	! grep -q '/map win send' "$T/tabwin.ps"
	$U put "$SYS" "$T/tabwin.ps" /usr/local/news11/tabwin.ps --gid 10 --mode 444
	# The keypad's function keys, which ~/.NeWS loads after snap.ps.
	$U put "$SYS" "$G/PieMenus/NeWS/keypad.ps" /usr/local/news11/keypad.ps --gid 10 --mode 444
	for f in news11 psiber; do
		$U put "$SYS" "$HERE/bin/$f" "/usr/local/bin/$f" --gid 10 --mode 755
	done
	$U check "$SYS"
}

# GoodNeWS's terminal, mterm, a psh script, which make-on-machine.sh's make install replaced with
# mterm.ps (Makefile.param's .ps rule); its console, mconsole, runs it. And gf2vfont as
# make-on-machine.sh now builds it, exiting 0, compiled on the machine (probe-goodnews-gf.yml).
goodnews() {
	for f in /usr/local/goodnews/bin.SUN4/mterm /usr/local/goodnews/tools/mterm/mterm; do
		$U rm "$SYS" "$f" 2>/dev/null || true
		$U put "$SYS" "$G/hyperlook/goodnews-1.2/bin.SUN3/mterm" "$f" --gid 10 --mode 755
	done
	$U rm "$SYS" /usr/local/goodnews/bin.SUN4/gf2vfont 2>/dev/null || true
	$U put "$SYS" "$HERE/goodnews/gf2vfont" /usr/local/goodnews/bin.SUN4/gf2vfont --gid 10 --mode 755
	$U check "$SYS"
}

# NeMACS's library, which the build on the machine left out: what its Makefile's installml,
# installps and installdb put in /usr/local/lib/emacs, flat (MACDIRTREE and PSDIRTREE unset):
# the .ml files of maclib's MACDIRS (Emacs compiles its own .mo), the .ps files of ps's PSDIRS,
# and the databases and their text files; and emacs.ps, Don's NeWS 1.1 driver, which .cshrc
# names in PRESENTATION. Without maclib Emacs loads no NeWS.ml, binds none of the keys the
# driver sends, and types them into the buffer. Also onto a work image: build.sh nemacs.
NEMACS=$G/NeMACS
nemacs() {
	local L=$T/emacs-lib
	mkdir -p "$L/maclib" "$L/ps" "$L/databases"
	for d in . D.emulate D.public D.term D.uns D.prs D.ada D.cmacs D.viplus; do
		[ -d "$NEMACS/maclib/$d" ] && cp "$NEMACS/maclib/$d"/*.ml "$L/maclib/"
	done
	for d in . D.uns D.demo; do
		cp "$NEMACS/ps/$d"/*.ps "$L/ps/"
	done
	# The color pie quantizes hue, saturation and brightness with cvfixed, "16384 mul floor cvi
	# -14 bitshift", which kept 14 bits of fraction of NeWS 1.1's 16.16 fixed-point numbers. On
	# OpenWindows 3 cvi makes an integer and the shift leaves 0 or 1, so every color chosen was
	# black or white. "16384 mul floor 16384 div" keeps the 14 bits.
	sed -i '' -e 's|16384 mul floor cvi -14 bitshift|16384 mul floor 16384 div|' "$L/ps/colorpie.ps"
	grep -q '16384 mul floor 16384 div' "$L/ps/colorpie.ps"
	for f in "$NEMACS"/databases/*.dat "$NEMACS"/databases/*.dir "$NEMACS"/databases/*.pag \
		"$NEMACS"/databases/emacs.startup "$NEMACS"/databases/emacs.news "$NEMACS"/databases/emacs.tutorial; do
		cp "$f" "$L/databases/"
	done
	# Emacs draws a frame before it is mapped. EmacsFrame /resume maps it (a forked process, whose
	# paint clears it and asks Emacs for it again) before it sets isResumed, and poststring drops
	# what a frame sends while it is not resumed. On OpenWindows 3 the paint can come first, or its
	# damage reach Emacs before there is anything to repair, and "Frame 0: main" stayed blank. So
	# the frame is resumed first, and once mapped asks Emacs to draw all of it (FCPNT).
	# sendascii takes Meta from the event's KeyState, which held /Meta on NeWS 1.1. OpenWindows 3's
	# holds key codes and cannot be written, so Meta comes as a character code 128 more, as on
	# X11/NeWS, and sendascii makes that bit PC_META instead of dropping it. stuff-selection asks
	# "selectionrequest where" with no slash, which runs selectionrequest on the frame below the
	# rank, and the request put /UnknownRequest in every key of the frame.
	sed -e $'s|^\t/resume frameDsp send\t|\t/isResumed true def /resume frameDsp send\t|' \
		-e $'s|^\t{ pause newprocessgroup /map super send } fork pop|\t{ pause newprocessgroup /map super send /sendfcpnt parentFrame send } fork pop|' \
		-e 's|^        3 -1 roll 16#7f and$|        3 -1 roll dup 127 gt { exch PC_META or exch } if 16#7f and|' \
		-e $'s|^\tselectionrequest where |\t/selectionrequest where |' \
		"$G/PieMenus/NeWS/emacs.ps" > "$L/emacs.ps"
	[ "$(grep -c -e '/isResumed true def /resume frameDsp send' -e '/map super send /sendfcpnt parentFrame send' -e 'dup 127 gt { exch PC_META or exch } if' -e '/selectionrequest where ' "$L/emacs.ps")" -eq 4 ]
	pack "$L" "$T/emacs-lib.tar"
	for d in maclib ps databases; do
		$U rm "$SYS" "/usr/local/lib/emacs/$d" 2>/dev/null || true
	done
	$U rm "$SYS" /usr/local/lib/emacs/emacs.ps 2>/dev/null || true
	install_tar "$SYS" "$T/emacs-lib.tar" /usr/local/lib/emacs 0 10
	# The binary's library path (Dfl_EPATH, from the machine's config.o) is
	# /usr/local/lib/emacs/emacs/maclib and so on, one level down from where the Makefile installs.
	$U rm "$SYS" /usr/local/lib/emacs/emacs 2>/dev/null || true
	$U ln "$SYS" . /usr/local/lib/emacs/emacs
	# The NeWS driver as it is in the NeMACS repo (ps_lite, which OpenWindows 3 needs), for
	# make-nemacs.sh to build into /usr/local/bin/emacs on the machine.
	$U mkdir "$SYS" /usr/local/src/nemacs 2>/dev/null || true
	for f in TrmPS.cps TrmPS.c; do
		$U put "$SYS" "$NEMACS/src/D.term/$f" /usr/local/src/nemacs/$f --gid 10 --mode 644
	done
	$U put "$SYS" "$HERE/make-nemacs.sh" /usr/local/src/nemacs/make-nemacs.sh --gid 10 --mode 755
	# James Gosling's "A Redisplay Algorithm", the redisplay of his Emacs, which UniPress Emacs
	# kept (rms rewrote it for GNU Emacs): its scan as PostScript Level 1 (scan2ps.py) in don's
	# ~/emacs, for pageview beside NeMACS.
	python3 -I "$HERE/scan2ps.py" "$G/PieMenus/Emacs/site-archive/p123-gosling.pdf" "$T/gosling-redisplay.ps" "A Redisplay Algorithm, James Gosling"
	$U mkdir "$SYS" /home/don/emacs 2>/dev/null || true
	$U chown "$SYS" 100:10 /home/don/emacs
	$U put "$SYS" "$T/gosling-redisplay.ps" /home/don/emacs/gosling-redisplay.ps --uid 100 --gid 10 --mode 644
	# And Don's letter of 17 August 1988 to James Gosling, David Rosenthal, Owen Densmore and
	# jfarrell at Sun about text selection in NeMACS, which NeMACS opens beside the paper.
	$U put "$SYS" "$G/PieMenus/Emacs/site-archive/to.jag.txt" /home/don/emacs/to.jag.txt --uid 100 --gid 10 --mode 644
	$U check "$SYS"
}

# SimCity for X11's sound server for /dev/audio, res/sounddev, mixes into 16-bit samples and, for
# a device that takes only μ-law, as the SPARCstation's Am79C30 does, converts the mix into a
# second buffer. Its test for growing that buffer is backwards (cmp n, size; bge: grow only when
# it is already big enough), so the buffer is never made and the first sound is written through
# a null pointer at 0x4e58. The server dies there, and nobody hears it go: SimCity's
# send -quick waits for no answer. One instruction, at 0x4de0, the operands the other way round,
# as the mix buffer's own test at 0x4bc8 has them. DUX's binary is res/sounddev.dux.
sounddev() {
	local R=/home/SimCity-X11/res
	$U get "$SYS" "$R/sounddev.dux" "$T/sounddev.dux" 2>/dev/null || $U get "$SYS" "$R/sounddev" "$T/sounddev.dux"
	python3 - "$T/sounddev.dux" "$T/sounddev" <<'EOF'
import sys
d = bytearray(open(sys.argv[1], "rb").read())
at = 0x4de0 - 0x2000
assert d[at:at + 8] == bytes.fromhex("80a480081680000f"), "sounddev: cmp %l2, %o0; bge is not at 0x4de0"
d[at:at + 4] = bytes.fromhex("80a20012")
open(sys.argv[2], "wb").write(d)
EOF
	$U rm "$SYS" "$R/sounddev" 2>/dev/null || true
	$U rm "$SYS" "$R/sounddev.dux" 2>/dev/null || true
	$U put "$SYS" "$T/sounddev.dux" "$R/sounddev.dux" --gid 10 --mode 755
	$U put "$SYS" "$T/sounddev" "$R/sounddev" --gid 10 --mode 755
	$U check "$SYS"
}

# SimCity for X11 version 5.0 at /home/SimCity-X11, in place of 2.17: DUX's 2.17 interface on the
# 2007 C, with the license gone, Tk's pixmap, bitmap and cursor tables keyed by display (so no X
# slots need holding for a joiner), and the plane crash back. Built from source on the emulated
# machine, in Don's private SimCityMachineRoom repository ($G/SimCityMachineRoom, sparc/build.sh);
# only what runs comes onto the disk: the launcher, res, images, cities and build/sim as
# res/sim, never the source. simcitynet.tcl joins res, and the sound server is the fixed
# sounddev (sounddev, above). The 2.11 and 2.17 releases stay on the source disk in /simcity.
simcity5() {
	local M=$G/SimCityMachineRoom R=/home/SimCity-X11
	[ -s "$M/build/sim" ] || { echo "no $M/build/sim: run its sparc/build.sh" >&2; exit 1; }
	mkdir "$T/sc5"
	(cd "$M" && bsdtar -cf - --no-mac-metadata --no-xattrs --exclude '*~' SimCity res images cities) | bsdtar -xf - -C "$T/sc5"
	cp "$M/build/sim" "$T/sc5/res/sim" && chmod 755 "$T/sc5/res/sim"
	cp "$HERE/simcitynet.tcl" "$T/sc5/res/simcitynet.tcl"
	pack "$T/sc5" "$T/sc5.tar"
	$U rm "$SYS" "$R" 2>/dev/null || true
	install_tar "$SYS" "$T/sc5.tar" "$R" 0 10
	sounddev
}

# Applications from Tenox's SunOS 4.1.4 image for QEMU (virtuallyfun.com, 18 November 2026):
# sunos414-lemu.tar.lz from files.42718.net/mirror/tenox/os/sunos/Virtual/qemu/SunOS414, its
# sunos414.qcow2 made raw with qcow2raw.py into $W/dl/lemu/lemu.hd, which is only read. Also onto
# a work image that has been built on: build.sh apps.
LEMU=$W/dl/lemu/lemu.hd
apps() {
	[ -e "$LEMU" ] || { echo "$LEMU: unpack sunos414-lemu.tar.lz and run qcow2raw.py" >&2; exit 1; }
	# FrameMaker 2.1.1 for OPEN LOOK (NeWS), Virtuoso 1.0 (with Tenox's two branches that skip its
	# license server), Netscape 1.0 and 4.61, Mosaic 2.7b4.
	for d in /home/framemaker /usr/virtuoso /usr/netscape1 /usr/netscape /usr/mosaic; do
		$U rm "$SYS" "$d" 2>/dev/null || true
		$U tar "$LEMU" "$d" "$T/app.tar"
		install_tar "$SYS" "$T/app.tar" "$d" 0 10
	done
	# Motif's key names, which the Netscapes and Mosaic look for.
	$U mkdir "$SYS" /usr/lib/X11
	$U get "$LEMU" /usr/lib/X11/XKeysymDB "$T/XKeysymDB"
	$U put "$SYS" "$T/XKeysymDB" /usr/lib/X11/XKeysymDB --gid 10 --mode 444
	# FrameMaker's passwords for the SS2's hostid and the SS1's (fmpasswd.py), and Tenox's for QEMU's.
	python3 "$HERE/fmpasswd.py" 55000001 51000001 80123456 > "$T/framepasswd"
	$U put "$SYS" "$T/framepasswd" /home/framemaker/.fminit2.0.ps/framepasswd --gid 10 --mode 644
	for f in maker virtuoso netscape1 netscape mosaic; do
		$U put "$SYS" "$HERE/bin/$f" "/usr/local/bin/$f" --gid 10 --mode 755
	done

	# The NeWS eyes: Red Eyes and Floating Eyes, Don's; eye.ps, NeWS 1's Eyeball; Sun's monaeyes.
	$U mkdir "$SYS" /usr/local/news/eyes
	for f in Misc/eyes.ps Misc/eyes-home.ps NeWS/eye.ps NeWS/monaeyes; do
		$U put "$SYS" "$G/PieMenus/$f" "/usr/local/news/eyes/${f##*/}" --gid 10 --mode 644
	done
	$U check "$SYS"
}

system() {
	[ -e "$SYS" ] && { echo "$SYS exists; remove it to start again" >&2; exit 1; }
	cp -c "$W/disks/sunos414.hd" "$SYS"

	# Leftovers in / and /tmp from the first sessions, and the transitional TNT 1.0 tab frames.
	# root's selection service socket in /tmp is one that don's session cannot remove.
	for f in /.xnews.ss1:0 /1 /.emacs_0 /.Xauthority /.startup.ps /usr/local/news/tabframe.ps /tmp/.sv_xv_sel_svc; do
		$U rm "$SYS" "$f"
	done

	# don has no password, like root.
	$U get "$SYS" /etc/passwd "$T/passwd"
	if ! grep -q '^don:' "$T/passwd"; then
		awk '/^\+:$/ && !done { print "don::100:10:Don Hopkins:/home/don:/bin/csh"; done = 1 } { print }' "$T/passwd" > "$T/passwd.new"
		mv "$T/passwd.new" "$T/passwd"
	fi
	grep -q '^don::100:10:' "$T/passwd" || { echo "passwd: no don line" >&2; exit 1; }
	$U put "$SYS" "$T/passwd" /etc/passwd --gid 10 --mode 644
	$U mkdir "$SYS" /home/don
	$U mkdir "$SYS" /home/don/stacks
	$U chown "$SYS" 100:10 /home/don
	$U chown "$SYS" 100:10 /home/don/stacks
	home

	# The optional disks, SCSI targets 1, 2 and 0, mount at boot where each says (rc.disks):
	# the source disk on /src. The lines that mounted only sd1 on /src go.
	$U put "$SYS" "$HERE/rc.disks" /etc/rc.disks --gid 10 --mode 755
	$U get "$SYS" /etc/rc.local "$T/rc.local"
	sed -i '' -e '/^# The source disk, when SCSI target 1 is there\.$/d' -e '/sd1h \/src/d' "$T/rc.local"
	grep -q 'rc.disks' "$T/rc.local" || printf '%s\n' '#' '# The optional disks.' 'sh /etc/rc.disks' >> "$T/rc.local"
	$U put "$SYS" "$T/rc.local" /etc/rc.local --gid 10 --mode 644
	apps

	# NeWS 1.1's lib/NeWS without the 2011 edits, and with the Type 4 keyboard (news11-lib.py).
	# news11-build.sh adds the server that drives the cgthree.
	python3 "$HERE/news11-lib.py" "$C/NeWS/NeWS" "$T/news11-lib"
	for f in "$T"/news11-lib/*; do
		$U rm "$SYS" "/usr/NeWS/lib/NeWS/${f##*/}"
		$U put "$SYS" "$f" "/usr/NeWS/lib/NeWS/${f##*/}" --uid 501 --gid 20 --mode 444
	done

	# GoodNeWS 1.2 with its Sun-3 binaries; machine.sh builds bin.SUN4 and points bin at it.
	pack "$G/hyperlook/goodnews-1.2" "$T/goodnews.tar" --exclude .from-DVRC-GoodNeWS
	install_tar "$SYS" "$T/goodnews.tar" /usr/local/goodnews 0 10
	$U get "$SYS" /usr/local/goodnews/Makefile.param "$T/Makefile.param"
	sed -i '' -e 's|^NEWSHOME = .*|NEWSHOME = /usr/NeWS|' -e 's|^GNHOME = .*|GNHOME = /usr/local/goodnews|' \
		-e 's|^GNBINDIR = .*|GNBINDIR = $(GNHOME)/bin.SUN4|' -e 's|^CFLAGS = -O -fswitch|CFLAGS = -O|' "$T/Makefile.param"
	$U put "$SYS" "$T/Makefile.param" /usr/local/goodnews/Makefile.param --gid 10 --mode 644

	news11
	nemacs
	sdi

	pack "$FT/hypernews-1.4/HyperNeWS1.4" "$T/hypernews.tar"
	install_tar "$SYS" "$T/hypernews.tar" /usr/local/hypernews 0 10

	mkdir "$T/pdb" && zcat "$FT/pdb-2.1/pdb2.1.1-sun4.tar.Z" | bsdtar -xf - -C "$T/pdb"
	pack "$T/pdb/pdb2.1.1-sun4" "$T/pdb.tar"
	install_tar "$SYS" "$T/pdb.tar" /usr/local/pdb 0 10

	# HyperTIES: its PostScript, MLisp, databases and C; the Forth parts wait for a SPARC Forth.
	pack "$G/lloooomm-imports/ties" "$T/ties.tar" --exclude ./scans --exclude '*.pyc'
	install_tar "$SYS" "$T/ties.tar" /usr/local/ties 0 10

	# SimCity, HyperLook Edition, as installed on the SunOS 4.1.3 disk, and its runtime. sim is
	# the patched one that needs no key; DUX's is kept as sim.dux.
	for d in SimCity HyperLook1.5-runtime; do
		$U tar "$W/disks/sunos413.hd" "/home/$d" "$T/$d.tar"
		install_tar "$SYS" "$T/$d.tar" "/home/$d" 0 10
	done
	hyperlook
	$U get "$SYS" /home/SimCity/Resources/sim "$T/sim.dux"
	$U put "$SYS" "$T/sim.dux" /home/SimCity/Resources/sim.dux --gid 10 --mode 755
	lzip -dc "$TENOX/cracked/sim-hyperlook-patched.lz" > "$T/sim-hl"
	$U put "$SYS" "$T/sim-hl" /home/SimCity/Resources/sim --gid 10 --mode 755

	# The HyperLook stacks of the OpenLook CD-ROM.
	mkdir "$T/stacks"
	for f in CAM Happy HyperLook-Clocks; do
		mkdir "$T/stacks/$f" && zcat "$FT/distribution/openlook-cdrom/$f.tar.Z" | bsdtar -xf - -C "$T/stacks/$f"
		cp "$FT/distribution/openlook-cdrom/$f.README" "$T/stacks/$f/" 2>/dev/null || true
	done
	mkdir "$T/stacks/Flowers" && cp "$FT/distribution/openlook-cdrom/Flowers.stack" "$T/stacks/Flowers/"
	pack "$T/stacks" "$T/stacks.tar"
	install_tar "$SYS" "$T/stacks.tar" /usr/local/hyperlook-stacks 0 10

	simcity5
	lite
	mail
	apache
	ruby

	# The key generator for SimCity's later Unix versions; machine.sh compiles it. SunOS 4's cc
	# is K&R: no // comments, no prototype in a definition.
	$U mkdir "$SYS" /usr/local/src/simcity-keygen
	sed -e 's|^///*$|/* */|' -e 's|} // while.*$|}|' \
		-e 's|^int main(int argc, char \*\*argv)$|int main(argc, argv) int argc; char **argv;|' \
		"$C/SimCityKeyGen/keygen.c" > "$T/keygen.c"
	! grep -q '//' "$T/keygen.c"
	$U put "$SYS" "$T/keygen.c" /usr/local/src/simcity-keygen/keygen.c --gid 10 --mode 644
	$U put "$SYS" "$HERE/make-on-machine.sh" /usr/local/src/make-on-machine.sh --gid 10 --mode 755

	$U check "$SYS"
}

source() {
	[ -e "$SRC" ] && { echo "$SRC exists; remove it to start again" >&2; exit 1; }
	cp -c "$W/disks/sunos414-src.hd" "$SRC"
	local P="--part h"
	$U rm "$SRC" /NeWS/SUN $P
	$U rm "$SRC" /openwin $P

	git -C "$G/hyperlook" archive --format=tar HEAD > "$T/hyperlook.tar"
	install_tar "$SRC" "$T/hyperlook.tar" /hyperlook 0 10 $P
	pack "$G/noticias/psiber" "$T/psiber.tar"
	install_tar "$SRC" "$T/psiber.tar" /psiber 0 10 $P
	pack "$G/lloooomm-imports/news-tape" "$T/news-tape.tar"
	install_tar "$SRC" "$T/news-tape.tar" /news-tape 0 10 $P
	pack "$G/lloooomm-imports/ties" "$T/ties.tar" --exclude ./scans --exclude '*.pyc'
	install_tar "$SRC" "$T/ties.tar" /ties 0 10 $P
	pack "$G/PieMenus" "$T/piemenus.tar" --exclude '*.pdf' --exclude '*.png' --exclude '*.jpg' \
		--exclude '*.gif' --exclude '*.pptx' --exclude '*.zip' --exclude '*.html' --exclude '*.htm' \
		--exclude '*.js' --exclude '*.css' --exclude ./Palm --exclude ./ActiveX --exclude ./OpenLaszlo
	install_tar "$SRC" "$T/piemenus.tar" /PieMenus 0 10 $P

	mkdir -p "$T/simcity/x11" "$T/simcity/hyperlook" "$T/simcity/keygen"
	for v in 2.11 2.17; do
		mkdir "$T/simcity/x11/$v" && lzip -dc "$TENOX/SimCity-$v-SunOS.tar.lz" | bsdtar -xf - -C "$T/simcity/x11/$v"
	done
	cp "$W"/dl/hyperlook-simcity/SimCity.tar.Z "$W"/dl/hyperlook-simcity/HyperLook-runtime.tar.Z "$T/simcity/hyperlook/"
	cp "$TENOX/HyperLook/SimCity.README" "$TENOX/HyperLook/SimCity.INSTALL" "$T/simcity/hyperlook/"
	cp "$C/SimCityKeyGen/keygen.c" "$T/simcity/keygen/"
	pack "$T/simcity" "$T/simcity.tar"
	install_tar "$SRC" "$T/simcity.tar" /simcity 0 10 $P

	$U check "$SRC"
}

# The compilers and Self, onto both work images. GNU's tarballs and Self 4.0's (recovered from
# the Wayback Machine's copy of self.sunlabs.com, 30 November 1996) are in $W/dl. Their sources go
# on the source disk; make-tools.sh, run on the machine by machine.sh, builds make, gcc and
# libg++ into /usr/local, and then the Self VM, in /home/build.
tools() {
	local P="--part h" D=$W/dl
	$U rm "$SRC" /gnu $P 2>/dev/null || true
	mkdir "$T/gnu"
	for f in make-3.79.1 gcc-2.7.2.3 libg++-2.7.2; do
		gzip -dc "$D/gnu/$f.tar.gz" | bsdtar -xf - -C "$T/gnu"
		cp "$D/gnu/$f.tar.gz" "$T/gnu/"
	done
	pack "$T/gnu" "$T/gnu.tar"
	install_tar "$SRC" "$T/gnu.tar" /gnu 0 10 $P

	# The Self 4.0 VM and tools (SelfVMSources) and the Self world (SelfSources), with the
	# release's LICENSE, README and Install.
	$U rm "$SRC" /self-4.0 $P 2>/dev/null || true
	mkdir "$T/self-src"
	zcat "$D/self-4.0/SelfVMSources.tar.Z" | bsdtar -xf - -C "$T/self-src"
	zcat "$D/self-4.0/SelfSources.tar.Z" | bsdtar -xf - -C "$T/self-src"
	cp "$D/self-4.0/Install" "$T/self-src/Install"
	mkdir "$T/self-rel" && gzip -dc "$D/self-4.0/Self-4.0.sunos.tar.gz" | bsdtar -xf - -C "$T/self-rel"
	cp -f "$T/self-rel/self/LICENSE" "$T/self-rel/self/README" "$T/self-src/"
	pack "$T/self-src" "$T/self-src.tar"
	install_tar "$SRC" "$T/self-src.tar" /self-4.0 0 10 $P
	$U check "$SRC"

	# The Self 4.0 release as Sun shipped it: self (the VM and the Snapshot), alchemy and
	# pbmplus, which the web browser uses. /usr/local/bin/self starts the snapshot.
	$U rm "$SYS" /usr/local/self-4.0 2>/dev/null || true
	pack "$T/self-rel" "$T/self-rel.tar"
	install_tar "$SYS" "$T/self-rel.tar" /usr/local/self-4.0 0 10
	$U put "$SYS" "$HERE/bin/self" /usr/local/bin/self --gid 10 --mode 755
	$U put "$SYS" "$HERE/make-tools.sh" /usr/local/src/make-tools.sh --gid 10 --mode 755
	$U check "$SYS"
}

finish() {
	local sys="$W/disks/news-workstation.hd" src="$W/disks/news-workstation-src.hd"
	rm -f "$sys.new" "$src.new"
	$U build "$SYS" --out "$sys.new" --zero-swap --zero-free --pack
	$U build "$SRC" --out "$src.new" --zero-free --pack
	$U check "$sys.new"
	$U check "$src.new"
	for d in "$sys" "$src"; do
		mv "$d.new" "$d"
		shasum "$d" | cut -d' ' -f1 >"$d.sha1"
	done
	echo "finished; make the snapshots that run on these again (NEWS-WORKBENCH.md)"
}

# The Lite 3 0 package (Lite.ps.3.0, NEWS-HACKERS.md): OpenWindows 2's lite toolkit for
# OpenWindows 3's server, which dropped it and made systemdict read-only, so NeWS 1.1's programs
# run there. The package in NeWS/packages, where findpackage looks; the lite files from
# FrameMaker's copy of OpenWindows 2's NeWS library in NeWS/lite, util.ps without its
# nullprocess and nullevent lines (OpenWindows 3 has its own and refuses these) and with its
# sleep calibration a constant; and psiber, which begins the package under OpenWindows 3. Also
# onto a work image: build.sh lite.
lite() {
	local N=/usr/openwin/share/etc/NeWS
	$U mkdir "$SYS" $N/lite 2>/dev/null || true
	for f in litetext.ps litemenu.ps litewin.ps; do
		$U get "$SYS" /home/framemaker/NeWS/$f "$T/$f"
		$U put "$SYS" "$T/$f" $N/lite/$f --gid 10 --mode 444
	done
	# NeWS 1.1's piemenu.ps, which its init.ps loaded and which makes PieMenu the DefaultMenu.
	$U put "$SYS" "$G/PieMenus/NeWS/NeWS-1.1-installed/lib/NeWS/piemenu.ps" $N/lite/piemenu.ps --gid 10 --mode 444
	# In NeWS 1.1 self inside /new, after "/new super send begin", is the new
	# instance; OpenWindows 3's send keeps it the class. The instance is currentdict.
	$U get "$SYS" /home/framemaker/NeWS/liteitem.ps "$T/liteitem.ps"
	sed -e 's|/maketrackinterests self send|/maketrackinterests currentdict send|' \
		-e 's|/setrange self send|/setrange currentdict send|' "$T/liteitem.ps" > "$T/liteitem.lite.ps"
	[ "$(grep -c 'currentdict send' "$T/liteitem.lite.ps")" -ge 2 ]
	$U put "$SYS" "$T/liteitem.lite.ps" $N/lite/liteitem.ps --gid 10 --mode 444
	# sendtimeoutevent reads the event's TimeStamp by name, an OpenWindows 3 timeval; through
	# get, the package gives it minutes.
	$U get "$SYS" /home/framemaker/NeWS/util.ps "$T/util.ps"
	sed -e '/^\/nullprocess/d' -e '/^\/nullevent/d' \
		-e 's/100 {0 reallysleep} timefor .5 add cvi 256.0 div 256.0 div 5.0 mul/0.0001/' \
		-e 's/^\([[:space:]]*\)TimeStamp dup 0 eq {pop currenttime} if add/\1currentdict \/TimeStamp get dup 0 eq {pop currenttime} if add/' \
		"$T/util.ps" > "$T/util.lite.ps"
	! grep -q '^/nullprocess\|reallysleep} timefor' "$T/util.lite.ps"
	grep -q 'currentdict /TimeStamp get dup 0 eq' "$T/util.lite.ps"
	$U put "$SYS" "$T/util.lite.ps" $N/lite/util.ps --gid 10 --mode 444
	# OpenWindows 2's compat.ps, from /usr/openwin2, up to /set (Lite.ps.3.0 says why).
	$U get "$SYS" /usr/openwin2/share/etc/NeWS/compat.ps "$T/compat.ps"
	sed '/^\/set { % {\/key value/,$d' "$T/compat.ps" > "$T/compat.lite.ps"
	grep -q '^/ColorDisplay?' "$T/compat.lite.ps" && ! grep -q 'DefineAutoLoads' "$T/compat.lite.ps"
	$U put "$SYS" "$T/compat.lite.ps" $N/lite/compat.ps --gid 10 --mode 444
	# And its debugger, which PSIBER's Debug menu is built on.
	$U get "$SYS" /usr/openwin2/share/etc/NeWS/debug.ps "$T/debug.ps"
	$U put "$SYS" "$T/debug.ps" $N/lite/debug.ps --gid 10 --mode 444
	$U put "$SYS" "$HERE/Lite.ps.3.0" $N/packages/Lite.ps.3.0 --gid 10 --mode 444
	$U put "$SYS" "$HERE/bin/psiber" /usr/local/bin/psiber --gid 10 --mode 755
	$U check "$SYS"
}

# Mail between the machines of a room (VIRTUAL-NETWORK.md, "Mail"). SunOS installs the
# subsidiary sendmail.cf, which sends straight only to hosts in NIS, of which there are none, and
# the rest to mailhost; and puts @tumtum on every sender, as every snapshot is tumtum. The
# template, /etc/sendmail.cf.room, is Sun's with three changes: the name from the router (Dw,
# before Dj, which is made of it, and Cw), the room's machines in class H, and two rules in
# ruleset 0 that send mail for them over TCP with the bare user, so the receiver keeps it.
# netnames, which rc.local runs every 15 seconds, fills it in. Also onto a work image: build.sh mail.
mail() {
	$U get "$SYS" /usr/lib/sendmail.subsidiary.cf "$T/sendmail.sub.cf"
	local hosts
	hosts=$(echo $(for m in $(seq 0 15); do echo m$m; done; for p in $(seq 0 15); do echo player$p; done))
	awk -v hosts="$hosts" '
		/^Dj\$w\.\$m$/ {
			print "# This machine'"'"'s name on the network and its other names, from the router (netnames)."
			print "Dw@NAME@"
			print "Cw@NAMES@"
			print "# The machines a room can have: m0 to m15 of this fleet, player0 to player15."
			print "CH" hosts
			seen++
		}
		/^R\$\*<@\$%l>\$\*/ {
			print "R$*<@$=H>$*\t\t$#ether $@$2 $:$1\t\t\tuser@player1, user@m1"
			print "R$*<@$-.$=H>$*\t\t$#ether $@$2.$3 $:$1\t\tuser@m1.player1"
			seen++
		}
		{ print }
		END { if (seen != 2) exit 1 }' "$T/sendmail.sub.cf" > "$T/sendmail.cf.room"
	$U put "$SYS" "$T/sendmail.cf.room" /etc/sendmail.cf.room --gid 10 --mode 644
	sed -e "s/@NAME@/$HOST/" -e "s/@NAMES@/$HOST/" "$T/sendmail.cf.room" > "$T/sendmail.cf"
	$U put "$SYS" "$T/sendmail.cf" /etc/sendmail.cf --gid 10 --mode 644
	$U rm "$SYS" /etc/sendmail.names 2>/dev/null || true
	$U put "$SYS" "$HERE/bin/netnames" /usr/local/bin/netnames --gid 10 --mode 755
	$U put "$SYS" "$HERE/bin/fetch" /usr/local/bin/fetch --gid 10 --mode 755
	$U get "$SYS" /etc/rc.local "$T/rc.local"
	if ! grep -q netnames "$T/rc.local"; then
		awk '{ print } /^\t\/usr\/lib\/sendmail -bd -q1h; echo -n .* sendmail.$/ {
			print "\t(while :; do /usr/local/bin/netnames; sleep 15; done) < /dev/null > /dev/null 2>&1 &"
			print "\techo -n \" netnames\""
			seen++
		} END { if (seen != 1) exit 1 }' "$T/rc.local" > "$T/rc.local.new"
		mv "$T/rc.local.new" "$T/rc.local"
	fi
	$U put "$SYS" "$T/rc.local" /etc/rc.local --gid 10 --mode 644
	$U check "$SYS"
}

# Apache 1.3.42 (2010), the last 1.3, whose Configure knows SunOS 4, from $W/dl/apache: its
# source in /usr/local/src/apache_1.3.42, don's, with make-apache.sh, which machine.sh
# 'sh /usr/local/src/apache_1.3.42/make-apache.sh' runs to build and install it in
# /usr/local/apache; httpd started by rc.local. build.sh www then sets it up and puts the site
# in. Also onto a work image: build.sh apache.
apache() {
	mkdir "$T/apache"
	gzip -dc "$W/dl/apache/apache_1.3.42.tar.gz" | bsdtar -xf - -C "$T/apache"
	cp "$HERE/make-apache.sh" "$T/apache/apache_1.3.42/make-apache.sh"
	pack "$T/apache/apache_1.3.42" "$T/apache.tar"
	$U rm "$SYS" /usr/local/src/apache_1.3.42 2>/dev/null || true
	install_tar "$SYS" "$T/apache.tar" /usr/local/src/apache_1.3.42 100 10
	$U get "$SYS" /etc/rc.local "$T/rc.local"
	if ! grep -q apache "$T/rc.local"; then
		awk '/^if \[ -d \/tftpboot -a -f \/tftpboot\/sun2.bb \]; then$/ {
			print "if [ -f /usr/local/apache/bin/httpd ]; then"
			print "\t/usr/local/apache/bin/httpd;\techo -n \" httpd\""
			print "fi"
			seen++
		} { print } END { if (seen != 1) exit 1 }' "$T/rc.local" > "$T/rc.local.new"
		mv "$T/rc.local.new" "$T/rc.local"
	fi
	$U put "$SYS" "$T/rc.local" /etc/rc.local --gid 10 --mode 644
	$U check "$SYS"
}

# The machine's web site, after make-apache.sh has installed Apache: www/site, markdown and PNG,
# made into HTML and GIF the disk's browsers read by www.py, in /usr/local/apache/htdocs beside
# Apache's manual; www/don in don's public_html; and httpd.conf: port 80 (configure chose 8080),
# nobody and nogroup, and UseCanonicalName Off, so the server names itself with the Host the
# browser asked for, as the machine has a name in each room. Also onto a work image: build.sh www.
www() {
	$U ls "$SYS" /usr/local/apache/htdocs > /dev/null || { echo "no /usr/local/apache: build.sh apache, then make-apache.sh on the machine" >&2; exit 1; }
	python3 "$HERE/www.py" "$HERE/www/site" "$T/site"
	python3 "$HERE/www.py" "$HERE/www/don" "$T/don" --home-page ''
	for f in $($U ls "$SYS" /usr/local/apache/htdocs | awk '$NF ~ /^index\.html/ { print $NF }'); do
		$U rm "$SYS" "/usr/local/apache/htdocs/$f"
	done
	for d in images; do $U rm "$SYS" "/usr/local/apache/htdocs/$d" 2>/dev/null || true; done
	pack "$T/site" "$T/site.tar"
	install_tar "$SYS" "$T/site.tar" /usr/local/apache/htdocs 0 10
	$U rm "$SYS" /home/don/public_html 2>/dev/null || true
	pack "$T/don" "$T/don.tar"
	install_tar "$SYS" "$T/don.tar" /home/don/public_html 100 10
	$U get "$SYS" /usr/local/apache/conf/httpd.conf "$T/httpd.conf"
	sed -i '' -e 's/^Port 8080$/Port 80/' -e 's/^Group "#-1"$/Group nogroup/' \
		-e 's/^#ServerName .*/ServerName tumtum/' -e 's/^UseCanonicalName On$/UseCanonicalName Off/' "$T/httpd.conf"
	grep -q '^Port 80$' "$T/httpd.conf" && grep -q '^Group nogroup$' "$T/httpd.conf" && grep -q '^UseCanonicalName Off$' "$T/httpd.conf"
	$U put "$SYS" "$T/httpd.conf" /usr/local/apache/conf/httpd.conf --gid 10 --mode 644
	$U check "$SYS"
}

# Mark Weiser's SDI for SunView, with his pie menus: the version for Sun-3s and Sun-4s under
# SunOS 3 and 4.0 (its README: "all known 68020 and SPARC Suns as of 6/1/88"), from
# PieMenus/SunView/sdi.tgz, in /usr/local/src/sdi, don's, to read and build. make-sdi.sh, there
# too, builds it on the machine into /usr/local/bin/sdi. Also onto a work image: build.sh sdi.
# HyperLook 1.5's runtime, patched where it stands in /home/HyperLook1.5-runtime, in NeWS
# tokens: 80 is a one-byte integer, 81 a two-byte one. Each patch takes the file as it shipped
# or as patched, so the step runs again.
# - SysDate adds 1900 to the two-digit year; past 1999 it adds 2000: util.ps's 81 07 6c, 2000
#   is 81 07 d0.
# - HyperLook's own window, the system stack, opens at the top right of the screen, out from
#   under the windows of what runs in it, 14 and 13 pixels in from the corner as it shipped at
#   the bottom left: its saved ScreenX 14 and ScreenY 13 become 969 (1152 - 169 wide - 14) and
#   629 (900 - 258 high - 13).
# - Its status window, as it shipped at the bottom right over the Virtual Universe, opens under
#   it, 13 pixels below, the two right edges in line: ScreenX 803 and ScreenY 9 become 801
#   (969 + 169 - 337 wide) and 535 (629 - 13 - 81 high).
hyperlook() {
	local rt=/home/HyperLook1.5-runtime
	$U get "$SYS" $rt/src/HyperLook/util.ps "$T/util.ps"
	$U get "$SYS" $rt/stacks/system/system.stack "$T/system.stack"
	$U get "$SYS" $rt/stacks/system/SystemStatus.stack "$T/SystemStatus.stack"
	python3 - "$T/util.ps" "$T/system.stack" "$T/SystemStatus.stack" <<'EOF'
import sys
def patch(p, old, new, what):
    d = open(p, "rb").read()
    old, new = bytes.fromhex(old), bytes.fromhex(new)
    if d.count(new) == 1 and old not in d:
        return
    assert d.count(old) == 1, f"{p}: {what} is not where it was"
    open(p, "wb").write(d.replace(old, new))
patch(sys.argv[1], "80 08 80 02 a6 65 a6 37 81 07 6c c9", "80 08 80 02 a6 65 a6 37 81 07 d0 c9", "the year's 1900")
patch(sys.argv[2], "2f 53 63 72 65 65 6e 58 80 0e b4 2f 53 63 72 65 65 6e 59 80 0d b4",
      "2f 53 63 72 65 65 6e 58 81 03 c9 b4 2f 53 63 72 65 65 6e 59 81 02 75 b4", "ScreenX 14 ScreenY 13")
patch(sys.argv[3], "2f 53 63 72 65 65 6e 58 81 03 23 b4 2f 53 63 72 65 65 6e 59 80 09 b4",
      "2f 53 63 72 65 65 6e 58 81 03 21 b4 2f 53 63 72 65 65 6e 59 81 02 17 b4", "ScreenX 803 ScreenY 9")
EOF
	$U put "$SYS" "$T/util.ps" $rt/src/HyperLook/util.ps --gid 10 --mode 644
	$U put "$SYS" "$T/system.stack" $rt/stacks/system/system.stack --gid 10 --mode 644
	$U put "$SYS" "$T/SystemStatus.stack" $rt/stacks/system/SystemStatus.stack --gid 10 --mode 644
}

# HyperLook Funtime (hyperlook-funtime/README.md), installed beside the shipped runtime so the two
# can be compared: HyperLook at /home/HyperLook-Funtime, SimCity at /home/SimCity-Funtime and the
# demo stacks at /usr/local/hyperlook-funtime-stacks, all built by tools/funtime.py as plain
# PostScript with the editor in. SimCity's scripts are written as its InstallSimCity writes them,
# pointing at Funtime, and its sim is the patched one that needs no key. hyperlook-funtime runs it:
# HLHOME=/home/HyperLook-Funtime, then its bin/hyperlook.
funtime() {
	python3 "$FT/tools/funtime.py" build "$T/ft"
	local S=$T/ft/SimCity
	for script in GetKey SimCity SimCity.GenerateCity SimCity.NewCity Scenario.Bern Scenario.Boston \
		Scenario.Rio_de_Janeiro Scenario.Detroit Scenario.San_Francisco Scenario.Dullsville \
		Scenario.Tokyo Scenario.Hamburg; do
		{
			echo '#!/bin/csh'
			echo 'if ($?SIMHOME == 0) setenv SIMHOME /home/SimCity-Funtime'
			echo 'if ($?HLHOME == 0) setenv HLHOME /home/HyperLook-Funtime'
			echo 'if ($?SIMCITY_KEYDIR == 0) setenv SIMCITY_KEYDIR /home/SimCity-Funtime/Resources/Keys'
			echo "if (\$?SIMCITY_HOST == 0) setenv SIMCITY_HOST $HOST"
			echo 'if ($?SIMCITY_MEM == 0) setenv SIMCITY_MEM /tmp'
			cat "$S/Resources/Template.$script"
		} > "$S/$script"
		chmod 755 "$S/$script"
	done
	# The key directory InstallSimCity leaves for GetKey: the patched sim needs no key, but SimCity
	# stops if the directory is not there.
	mkdir -p "$S/Resources/Keys"
	lzip -dc "$TENOX/cracked/sim-hyperlook-patched.lz" > "$S/Resources/sim"
	chmod 755 "$S/Resources/sim"
	for d in HyperLook-Funtime:HyperLook1.5-runtime SimCity-Funtime:SimCity; do
		pack "$T/ft/${d#*:}" "$T/${d%%:*}.tar"
		$U rm "$SYS" "/home/${d%%:*}" 2>/dev/null || true
		install_tar "$SYS" "$T/${d%%:*}.tar" "/home/${d%%:*}" 0 10
	done
	mkdir "$T/ftstacks"
	for f in HyperLook-Clocks Happy CAM; do
		cp -R "$T/ft/$f" "$T/ftstacks/$f"
		cp "$FT/distribution/openlook-cdrom/$f.README" "$T/ftstacks/$f/" 2>/dev/null || true
	done
	pack "$T/ftstacks" "$T/ftstacks.tar"
	# funtime-soak (hyperlook-funtime/machine-room/), for probe-funtime-soak.yml.
	$U rm "$SYS" /usr/local/bin/funtime-soak 2>/dev/null || true
	$U put "$SYS" "$FT/machine-room/funtime-soak.sh" /usr/local/bin/funtime-soak --gid 10 --mode 755
	$U rm "$SYS" /usr/local/hyperlook-funtime-stacks 2>/dev/null || true
	install_tar "$SYS" "$T/ftstacks.tar" /usr/local/hyperlook-funtime-stacks 0 10
	$U check "$SYS"
}

sdi() {
	mkdir -p "$T/sdi"
	bsdtar -xzf "$G/PieMenus/SunView/sdi.tgz" -C "$T/sdi"
	# source_converter's main ends without a return, so its exit status is whatever was left
	# in the register, and 4.1.4's make stops on it.
	perl -0pi -e 's|(printf\(" \.long __start_of_text\\n"\);\n)\}|$1\texit(0);\n}|' "$T/sdi/sdi/source_converter.c"
	grep -q 'exit(0)' "$T/sdi/sdi/source_converter.c"
	cp "$HERE/make-sdi.sh" "$T/sdi/sdi/make-sdi.sh"
	pack "$T/sdi/sdi" "$T/sdi.tar"
	$U rm "$SYS" /usr/local/src/sdi 2>/dev/null || true
	install_tar "$SYS" "$T/sdi.tar" /usr/local/src/sdi 100 10
}

# TinyMUD 1.5.5 (1990) and LambdaMOO 1.8.1 (2004, whose README lists SunOS 4.1.3 with gcc), from
# $W/dl/muds: their sources in /usr/local/src/tinymud-1.5.5 and /usr/local/src/MOO-1.8.1, don's,
# LambdaCore beside the MOO's (latest, and 25Dec95, the oldest kept), and make-muds.sh, which
# machine.sh 'sh /usr/local/src/make-muds.sh' runs to build them and set up /home/mud. rc.local
# starts both with /usr/local/bin/muds: TinyMUD on port 4201, the MOO on 7777. Also onto a work
# image: build.sh muds.
muds() {
	local D=$W/dl/muds
	mkdir -p "$T/muds/tinymud-1.5.5"
	gzip -dc "$D/tinymud-1.5.5.tar.Z" | bsdtar -xf - -C "$T/muds/tinymud-1.5.5"
	gzip -dc "$D/LambdaMOO-1.8.1.tar.gz" | bsdtar -xf - -C "$T/muds"
	gzip -dc "$D/LambdaCore-latest.db.gz" > "$T/muds/MOO-1.8.1/LambdaCore.db"
	gzip -dc "$D/LambdaCore-25Dec95.db.Z" > "$T/muds/MOO-1.8.1/LambdaCore-25Dec95.db"
	cp "$D/ProgrammersManual.txt" "$T/muds/MOO-1.8.1/"
	pack "$T/muds/tinymud-1.5.5" "$T/tinymud.tar"
	pack "$T/muds/MOO-1.8.1" "$T/moo.tar"
	$U rm "$SYS" /usr/local/src/tinymud-1.5.5 2>/dev/null || true
	$U rm "$SYS" /usr/local/src/MOO-1.8.1 2>/dev/null || true
	install_tar "$SYS" "$T/tinymud.tar" /usr/local/src/tinymud-1.5.5 100 10
	install_tar "$SYS" "$T/moo.tar" /usr/local/src/MOO-1.8.1 100 10
	$U put "$SYS" "$HERE/make-muds.sh" /usr/local/src/make-muds.sh --gid 10 --mode 755
	$U put "$SYS" "$HERE/bin/muds" /usr/local/bin/muds --gid 10 --mode 755
	$U get "$SYS" /etc/rc.local "$T/rc.local"
	if ! grep -q /usr/local/bin/muds "$T/rc.local"; then
		awk '/^if \[ -d \/tftpboot -a -f \/tftpboot\/sun2.bb \]; then$/ {
			print "if [ -x /usr/local/bin/muds ]; then"
			print "\t/usr/local/bin/muds;\techo -n \" muds\""
			print "fi"
			seen++
		} { print } END { if (seen != 1) exit 1 }' "$T/rc.local" > "$T/rc.local.new"
		mv "$T/rc.local.new" "$T/rc.local"
	fi
	$U put "$SYS" "$T/rc.local" /etc/rc.local --gid 10 --mode 644
	$U check "$SYS"
}

# CMU Common Lisp 18a for SunOS 4.1 (1997, public domain), with its extras (CLX, Hemlock, the
# Motif interface), in /usr/local/lib/cmucl, and Garnet 3.0 (Brad Myers's user interface toolkit
# from Carnegie Mellon, 1994, public domain, the 1995 patches already in its source) in
# /usr/local/lib/garnet, its loader pointed there, from $W/dl/cmucl and $W/dl/garnet. Then
# MACHINE_AT_BOOT=1 machine.sh 'sh /usr/local/src/make-garnet.sh' builds the cores and compiles
# Garnet on the machine with its X server up. Also onto a work image: build.sh lisp.
lisp() {
	local D=$W/dl
	mkdir -p "$T/cmucl" "$T/garnet"
	bsdtar -xzf "$D/cmucl/cmucl-18a.sparc.sunos41.tgz" -C "$T/cmucl"
	bsdtar -xzf "$D/cmucl/cmucl-18a.sparc.sunos41.extra.tgz" -C "$T/cmucl"
	gzip -dc "$D/garnet/src.tar.Z" | bsdtar -xf - -C "$T/garnet"
	gzip -dc "$D/garnet/lib.tar.Z" | bsdtar -xf - -C "$T/garnet"
	# The CMUCL tarball is root-only (lisp 0700); everyone runs it.
	chmod -R a+rX "$T/cmucl" "$T/garnet"
	cp "$D/garnet/FTPINSTR.UNIX" "$D/garnet/FAQ" "$D/garnet/changes3.0.txt" "$T/garnet/"
	# FTPINSTR.UNIX: copy the garnet-* files up, and fill in where Garnet is.
	cp "$T/garnet/src/"garnet-* "$T/garnet/"
	perl -0pi -e 's|\(defvar garnet-version \(Get-Garnet-Version\)\)|(defvar garnet-version :external)|; s|"\*\*FILL THIS IN\*\*"(\s+;; SET THIS\s+;; Values useful at CMU:\s+#\+\(or pa hpux\))|"/usr/local/lib/cmucl/lib/subsystems/"$1|; s|"\*\*FILL THIS IN\*\*"|"/usr/local/lib/garnet/"|' "$T/garnet/garnet-loader.lisp"
	grep -q '(defvar garnet-version :external)' "$T/garnet/garnet-loader.lisp"
	! grep -q 'FILL THIS IN' "$T/garnet/garnet-loader.lisp"
	for f in make-core compile-garnet save-garnet start; do cp "$HERE/lisp/$f.lisp" "$T/garnet/"; done
	pack "$T/cmucl" "$T/cmucl.tar"
	pack "$T/garnet" "$T/garnet.tar"
	$U rm "$SYS" /usr/local/lib/cmucl 2>/dev/null || true
	$U rm "$SYS" /usr/local/lib/garnet 2>/dev/null || true
	install_tar "$SYS" "$T/cmucl.tar" /usr/local/lib/cmucl 0 10
	install_tar "$SYS" "$T/garnet.tar" /usr/local/lib/garnet 100 10
	$U put "$SYS" "$HERE/make-garnet.sh" /usr/local/src/make-garnet.sh --gid 10 --mode 755
	for f in lisp garnet; do
		$U rm "$SYS" "/usr/local/bin/$f" 2>/dev/null || true
		$U put "$SYS" "$HERE/bin/$f" "/usr/local/bin/$f" --gid 10 --mode 755
	done
	$U check "$SYS"
}

# GNU Emacs 18.57.98 with Don's TNT interface (PieMenus/Emacs/emacs-18.57-tnt), in /usr/emacs
# as its paths.h wants, without the 1991 objects, executables, DOC files and editor backups, so
# make-emacs18.sh builds all of it on the machine against OpenWindows 3's libcps and libwire:
# machine.sh 'sh /usr/emacs/make-emacs18.sh'. bin/emacs18 runs it. Running this
# again puts the tree back unbuilt, so make-emacs18.sh runs again after it.
emacs18() {
	local E=$G/PieMenus/Emacs/emacs-18.57-tnt
	pack "$E" "$T/emacs18.tar" --exclude '*.o' --exclude '*~' --exclude '*.BAK' --exclude '#*#' \
		--exclude 'DOC-*' --exclude ./etc/DOC --exclude ./src/xmakefile --exclude ./src/tnt_cps.h \
		--exclude './src/emacs-18.*' --exclude ./src/temacs --exclude ./src/xemacs \
		--exclude ./etc/ctags --exclude ./etc/etags --exclude ./etc/make-docfile --exclude ./etc/cvtmail \
		--exclude ./etc/yow --exclude ./etc/sorted-doc --exclude ./etc/movemail --exclude ./etc/wakeup \
		--exclude ./etc/server --exclude ./etc/emacsclient --exclude ./etc/env --exclude ./etc/test-distrib \
		--exclude ./etc/digest-doc --exclude ./etc/fakemail
	$U rm "$SYS" /usr/emacs 2>/dev/null || true
	install_tar "$SYS" "$T/emacs18.tar" /usr/emacs 0 10
	$U mkdir "$SYS" /usr/emacs/lock --mode 777 2>/dev/null || true
	$U put "$SYS" "$HERE/make-emacs18.sh" /usr/emacs/make-emacs18.sh --gid 10 --mode 755
	$U rm "$SYS" /usr/local/bin/emacs18 2>/dev/null || true
	$U put "$SYS" "$HERE/bin/emacs18" /usr/local/bin/emacs18 --gid 10 --mode 755
	# "RMS came to town", in don's ~/emacs.
	$U mkdir "$SYS" /home/don/emacs 2>/dev/null || true
	$U chown "$SYS" 100:10 /home/don/emacs
	$U put "$SYS" "$G/PieMenus/Emacs/site-archive/rms-came-to-town.txt" /home/don/emacs/rms-came-to-town.txt --uid 100 --gid 10 --mode 644
	$U check "$SYS"
}

# Lucid Emacs 19.9 (Lucid, Inc., January 1994), from the Lucid Demo Pack CD (archive.org item
# lucid_demo_pack_cdrom, in $W/dl/lucid): its source distribution and its SunOS 4.1 executable
# unpacked into one directory, /usr/local/lib/lemacs-19.9, as its README.executables says, where
# the executable finds its Lisp library beside it. X and the Lucid widgets are linked in, so
# it needs nothing else on the machine. bin/lemacs runs it. Also onto a work image: build.sh lemacs.
lemacs() {
	local CD=$W/dl/lucid/lucid_demo_pack.iso L=Lucid_EMACS_19.9/tar_files
	bsdtar -xf "$CD" -C "$T" "$L"
	tar -xzf "$T/$L/lemacs-19.9.tar.gz" -C "$T"
	tar -xzf "$T/$L/lemacs-19.9-sun4.tar.gz" -C "$T"
	cp "$T/$L/README" "$T/lemacs-19.9/README.CD"
	cp "$T/$L/XKeysymDB" "$T/lemacs-19.9/etc/XKeysymDB"
	chmod -R a+rX "$T/lemacs-19.9"
	test -x "$T/lemacs-19.9/lemacs"
	pack "$T/lemacs-19.9" "$T/lemacs.tar"
	$U rm "$SYS" /usr/local/lib/lemacs-19.9 2>/dev/null || true
	install_tar "$SYS" "$T/lemacs.tar" /usr/local/lib/lemacs-19.9 0 10
	$U chmod "$SYS" 777 /usr/local/lib/lemacs-19.9/lock
	$U rm "$SYS" /usr/local/bin/lemacs 2>/dev/null || true
	$U put "$SYS" "$HERE/bin/lemacs" /usr/local/bin/lemacs --gid 10 --mode 755
	$U check "$SYS"
}

# Lucid C 3.1 and Lucid C++ 3.1p1 for SunOS 4.1, and Energize 2.5, from the Lucid Demo Pack CD
# (archive.org item lucid_demo_pack_cdrom, in $W/dl/lucid). The two compiler kits go in
# /usr/local/lucid as their tar files unpack, each an INSTALL-lcc and lcc.tar.Z, with their
# manuals; make-lucid.sh installs them on the machine: machine.sh
# 'sh /usr/local/lucid/make-lucid.sh'. The CD's README, password request form and its Energize
# folder (the installer, the 30 MB kit, the manuals and the video demos) go in /home/lucid/cd,
# and lucid/'s make-energize.sh, install-keys.sh and README.txt in /home/lucid:
# machine.sh 'sh /home/lucid/make-energize.sh' installs Energize in /home/lucid/energize, and
# install-keys.sh puts keys in once there are some (lucid/README.md). Running this again puts
# the kits back uninstalled, so both make- scripts run again after it.
# Also onto a work image: build.sh lucid.
lucid() {
	local CD=$W/dl/lucid/lucid_demo_pack.iso
	mkdir -p "$T/lucid" "$T/lucidcd"
	bsdtar -xf "$CD" -C "$T/lucidcd" README README.ps PASSWORD_REQUEST Energize2.5_SunOS Lucid_C_SunOS Lucid_C++_SunOS
	tar -xf "$T/lucidcd/Lucid_C_SunOS/prod/lcc-ansi-c-3.1.tar" -C "$T/lucid"
	tar -xf "$T/lucidcd/Lucid_C++_SunOS/prod/lcc-sun4-3.1.p1.tar" -C "$T/lucid"
	mkdir -p "$T/lucid/docs/c" "$T/lucid/docs/c++"
	cp "$T/lucidcd/Lucid_C_SunOS/docs/"* "$T/lucid/docs/c/"
	cp "$T/lucidcd/Lucid_C++_SunOS/docs/"* "$T/lucid/docs/c++/"
	cp "$T/lucidcd/Lucid_C_SunOS/prod/README" "$T/lucid/docs/c/README.CD"
	cp "$T/lucidcd/Lucid_C++_SunOS/prod/README" "$T/lucid/docs/c++/README.CD"
	cp "$HERE/lucid/make-lucid.sh" "$T/lucid/make-lucid.sh"
	rm -rf "$T/lucidcd/Lucid_C_SunOS" "$T/lucidcd/Lucid_C++_SunOS"
	chmod -R u+w,a+rX "$T/lucid" "$T/lucidcd"
	pack "$T/lucid" "$T/lucid.tar"
	pack "$T/lucidcd" "$T/lucidcd.tar"
	$U rm "$SYS" /usr/local/lucid 2>/dev/null || true
	$U rm "$SYS" /home/lucid/cd 2>/dev/null || true
	install_tar "$SYS" "$T/lucid.tar" /usr/local/lucid 0 10
	install_tar "$SYS" "$T/lucidcd.tar" /home/lucid/cd 0 10
	for f in make-energize.sh install-keys.sh README.txt; do
		mode=755
		case $f in *.txt) mode=644 ;; esac
		$U rm "$SYS" "/home/lucid/$f" 2>/dev/null || true
		$U put "$SYS" "$HERE/lucid/$f" "/home/lucid/$f" --gid 10 --mode $mode
	done
	# lcc is Lucid C++ 3.1p1's driver, which compiles C too; lucid-c is Lucid C 3.1's.
	for f in lcc lucid-c; do
		$U rm "$SYS" "/usr/local/bin/$f" 2>/dev/null || true
		$U put "$SYS" "$HERE/bin/$f" "/usr/local/bin/$f" --gid 10 --mode 755
	done
	$U rm "$SYS" /usr/local/bin/demangle 2>/dev/null || true
	$U ln "$SYS" /usr/local/lucid/lucid-c-sun4-3.1p1/bin/demangle /usr/local/bin/demangle
	$U check "$SYS"
}

# The hidden source disk: the private source disk (Sun's NeWS 1.1 server source, the OpenWindows
# 2.0 X11/NeWS tape, sunos414-src.hd) with the Lucid Demo Pack CD whole in /lucid-demo-pack-1994
# and OpenWindows 3.1's source added (Sun, 1992, X11/NeWS
# 3.1 included: the xnews server with Josh Siegel's PostScript interpreter, its PostScript in
# etc/NeWS, libcps and libwire, XView, OLIT, the DeskSet, clients, fonts, man pages; the Solaris
# 2.1 source CD's ow/, github.com/zenfish/solaris-2.1.src, in $W/dl/ow3-src; built for SunOS 5,
# so not built here). It goes in no machine by default: on the server it sits at a path only
# those with its link know, and the page puts it in SCSI slot 2 when the address says sd2=
# (NEWS-WORKBENCH.md). Its .mountpoint puts it on /private, read-only. On the server it is
# private/<code>/disk.hd, and the code is the secret: the page's private disk field, or #private=.
#   build.sh hidden        disks/news-workstation-hidden-work.hd: made from sunos414-src.hd the
#                          first time, then OpenWindows 3.1's source and the .mountpoint put on it
#   build.sh hiddenfinish  disks/news-workstation-hidden.hd, packed, and its .sha1
# Don's Fake Fish (1991) and Raster Rap (1990), from Sun's Ruby project, adapted for OpenWindows
# 3 (ruby/), with their pictures (ruby/media.py): OpenWindows' demo images and realxfishdb's fish
# from the OpenWindows 3 tree, the fish with masks. In /usr/local/news/ruby: psh fakefish.ps,
# sh rubyrap. Also onto a work image: build.sh ruby.
ruby() {
	local OW=$W/dl/ow3-src/repo/solaris2.1/ow
	rm -rf "$T/ruby"
	python3 "$HERE/ruby/media.py" "$OW" "$T/ruby"
	cp "$HERE/ruby/fakefish.ps" "$HERE/ruby/rubyrap" "$HERE/ruby/README.md" "$T/ruby/"
	chmod 755 "$T/ruby/rubyrap"
	pack "$T/ruby" "$T/ruby.tar"
	$U rm "$SYS" /usr/local/news/ruby 2>/dev/null || true
	install_tar "$SYS" "$T/ruby.tar" /usr/local/news/ruby 0 10
}

hidden() {
	local HID=$W/disks/news-workstation-hidden-work.hd OW=$W/dl/ow3-src/repo/solaris2.1/ow P="--part h"
	[ -e "$HID" ] || cp -c "$W/disks/sunos414-src.hd" "$HID"
	test -f "$OW/config/OWversion"
	pack "$OW" "$T/owsrc.tar"
	$U rm "$HID" /openwin-3.1 $P 2>/dev/null || true
	install_tar "$HID" "$T/owsrc.tar" /openwin-3.1 0 10 $P
	# The Lucid Demo Pack CD (February 1994, archive.org lucid_demo_pack_cdrom), whole, as it was.
	mkdir -p "$T/lucidcd-all"
	bsdtar -xf "$W/dl/lucid/lucid_demo_pack.iso" -C "$T/lucidcd-all"
	chmod -R u+w,a+rX "$T/lucidcd-all"
	pack "$T/lucidcd-all" "$T/lucidcd-all.tar"
	$U rm "$HID" /lucid-demo-pack-1994 $P 2>/dev/null || true
	install_tar "$HID" "$T/lucidcd-all.tar" /lucid-demo-pack-1994 0 10 $P
	printf '/private ro\n' > "$T/mountpoint"
	$U rm "$HID" /.mountpoint $P 2>/dev/null || true
	$U put "$HID" "$T/mountpoint" /.mountpoint --mode 644 $P
	# The public source disk does not carry it.
	$U rm "$SRC" /openwin-3.1 $P 2>/dev/null || true
	$U check "$HID"
}

hiddenfinish() {
	local HID=$W/disks/news-workstation-hidden-work.hd out="$W/disks/news-workstation-hidden.hd"
	rm -f "$out.new"
	$U build "$HID" --out "$out.new" --zero-free --pack
	$U check "$out.new"
	mv "$out.new" "$out"
	shasum "$out" | cut -d' ' -f1 >"$out.sha1"
	echo "$out: $(cat "$out.sha1")"
}

case ${1:-} in
system | source | finish | tools | home | apps | news11 | goodnews | nemacs | sounddev | simcity5 | lite | mail | apache | www | sdi | hyperlook | funtime | muds | lisp | emacs18 | lemacs | lucid | ruby | hidden | hiddenfinish) "$@" ;;
*) echo "usage: $0 system|source|finish|tools|home|apps|news11|goodnews|nemacs|sounddev|simcity5|lite|mail|apache|www|sdi|hyperlook|funtime|muds|lisp|emacs18|lemacs|lucid|ruby|hidden|hiddenfinish" >&2; exit 2 ;;
esac
