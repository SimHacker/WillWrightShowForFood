#!/bin/bash
# Between build.sh system and build.sh finish: boots disks/news-workstation-work.hd in the
# cabinet's emulator, with ttya as the console and the public source disk on SCSI target 1, logs
# in as root, runs /usr/local/src/make-on-machine.sh, and halts. The work image takes the writes.
#
#   machine.sh ['command']    another command instead; it should end by printing MACHINE BUILD DONE
#
# The machine is an SS2 with 64 MB and the SS2's NVRAM (nvram/sun4_75/timekpr). Its POST fails
# the cache tests, since the emulator has no cache, so its PROM waits at the > prompt for b sd().
# MACHINE_SECONDS is the emulated time allowed, 4000 unless set; make-tools.sh needs hours.
set -euo pipefail
CMD=${1:-sh /usr/local/src/make-on-machine.sh}
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../../.." && pwd)
W=${SPARC_WORK:-$HOME/GroundUp/git/sparcstation}
node "$REPO/packages/cabinet/scripts/sparc-prom.mjs" \
	--model ss2 --ram 64 --nvram "$W/nvram/sun4_75/timekpr" \
	--hd "$W/disks/news-workstation-work.hd" --hd-write \
	--hd1 "$W/disks/news-workstation-src-work.hd" \
	--seconds "${MACHINE_SECONDS:-4000}" \
	--when "Type b (boot)" 'b sd()\r' \
	--when "login:" 'root\r' \
	--when "# " "$CMD"'\r' \
	--when "MACHINE BUILD DONE" 'sync; sync; halt\r' \
	--done "Program terminated" </dev/null
