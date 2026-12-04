#!/bin/bash
# Between build.sh system and build.sh finish: boots disks/news-workstation-work.hd in the
# cabinet's emulator, with ttya as the console and the public source disk on SCSI target 1, logs
# in as root, runs /usr/local/src/make-on-machine.sh, and halts. The work image takes the writes.
#
#   machine.sh ['command']    another command instead; it should end by printing MACHINE BUILD DONE
set -euo pipefail
CMD=${1:-sh /usr/local/src/make-on-machine.sh}
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../../.." && pwd)
W=${SPARC_WORK:-$HOME/GroundUp/git/sparcstation}
node "$REPO/packages/cabinet/scripts/sparc-prom.mjs" \
	--hd "$W/disks/news-workstation-work.hd" --hd-write \
	--hd1 "$W/disks/news-workstation-src-work.hd" \
	--seconds 4000 \
	--when "login:" 'root\r' \
	--when "# " "$CMD"'\r' \
	--when "MACHINE BUILD DONE" 'sync; sync; halt\r' \
	--done "Program terminated" </dev/null
