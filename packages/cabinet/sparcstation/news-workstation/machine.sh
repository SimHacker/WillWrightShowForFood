#!/bin/bash
# Between build.sh system and build.sh finish: boots disks/news-workstation-work.hd in the
# cabinet's emulator, with ttya as the console and the public source disk on SCSI target 1, logs
# in as root, runs /usr/local/src/make-on-machine.sh, and halts. The work image takes the writes.
#
#   machine.sh ['command']    another command instead; it should end by printing MACHINE BUILD DONE
#
# The machine is an SS2 with 64 MB and the SS2's NVRAM (nvram/sun4_75/timekpr). Its PROM passes
# its self-test and boots sd() by itself.
# MACHINE_SECONDS is the emulated time allowed, 4000 unless set; make-tools.sh needs hours.
#
# MACHINE_AT_BOOT=1 runs the command from rc.local instead, as root, with a cgthree, keyboard
# and mouse and the console on the screen, for a build that needs OpenWindows' X server (which
# will not open the frame buffer with the console on ttya): its output goes to ttya, rc.local is
# put back afterwards, and the run stops when it prints MACHINE BUILD DONE, after its own sync.
set -euo pipefail
CMD=${1:-sh /usr/local/src/make-on-machine.sh}
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../../.." && pwd)
W=${SPARC_WORK:-$HOME/GroundUp/git/sparcstation}
if [ -n "${MACHINE_AT_BOOT:-}" ]; then
	U="node $REPO/packages/sunos-ufs/dist/cli.js"
	HD=$W/disks/news-workstation-work.hd
	T=$(mktemp -d /tmp/machine.XXXX)
	$U get "$HD" /etc/rc.local "$T/rc.local"
	{ cat "$T/rc.local"; printf '(%s; sync; sync; echo MACHINE BUILD DONE) > /dev/ttya 2>&1\n' "$CMD"; } > "$T/rc.local.boot"
	$U put "$HD" "$T/rc.local.boot" /etc/rc.local --gid 10 --mode 644
	status=0
	node "$REPO/packages/cabinet/scripts/sparc-prom.mjs" \
		--model ss2 --ram 64 --nvram "$W/nvram/sun4_75/timekpr" \
		--hd "$HD" --hd-write --hd1 "$W/disks/news-workstation-src-work.hd" \
		--fb cgthree --kbd \
		--seconds "${MACHINE_SECONDS:-4000}" \
		--done "MACHINE BUILD DONE" </dev/null || status=$?
	# A run stopped by --seconds leaves the file systems unclean, and put refuses those.
	$U fix "$HD" > /dev/null
	$U put "$HD" "$T/rc.local" /etc/rc.local --gid 10 --mode 644
	$U check "$HD"
	rm -rf "$T"
	exit $status
fi
node "$REPO/packages/cabinet/scripts/sparc-prom.mjs" \
	--model ss2 --ram 64 --nvram "$W/nvram/sun4_75/timekpr" \
	--hd "$W/disks/news-workstation-work.hd" --hd-write \
	--hd1 "$W/disks/news-workstation-src-work.hd" \
	--seconds "${MACHINE_SECONDS:-4000}" \
	--when "login:" 'root\r' \
	--when "# " "$CMD"'\r' \
	--when "MACHINE BUILD DONE" 'sync; sync; halt\r' \
	--done "Program terminated" </dev/null
