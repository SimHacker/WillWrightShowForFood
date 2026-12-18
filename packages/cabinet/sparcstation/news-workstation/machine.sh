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
# MACHINE_FB puts a frame buffer in the first SBus slot (bwtwo or cgthree) with the console still
# on ttya, for a build that needs an X server (make-garnet.sh).
set -euo pipefail
CMD=${1:-sh /usr/local/src/make-on-machine.sh}
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../../.." && pwd)
W=${SPARC_WORK:-$HOME/GroundUp/git/sparcstation}
node "$REPO/packages/cabinet/scripts/sparc-prom.mjs" \
	--model ss2 --ram 64 --nvram "$W/nvram/sun4_75/timekpr" \
	--hd "$W/disks/news-workstation-work.hd" --hd-write \
	--hd1 "$W/disks/news-workstation-src-work.hd" \
	${MACHINE_FB:+--fb "$MACHINE_FB"} \
	--seconds "${MACHINE_SECONDS:-4000}" \
	--when "login:" 'root\r' \
	--when "# " "$CMD"'\r' \
	--when "MACHINE BUILD DONE" 'sync; sync; halt\r' \
	--done "Program terminated" </dev/null
