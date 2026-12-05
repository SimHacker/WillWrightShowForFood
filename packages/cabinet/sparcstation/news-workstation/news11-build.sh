#!/bin/bash
# Between build.sh system and build.sh finish: builds Sun's NeWS 1.1 server for SunOS 4.1.4 on
# the machine itself, with the cgthree it lacked (news11-server.py), and puts it on the work disk
# as /usr/NeWS/bin/news_server.ss1, which bin/news11 runs. The 1988 and 1989 servers stay.
#
# The source is Sun's and goes on no published disk: the build runs on a scratch clone of the
# private sunos414-src.hd, removed at the end. It is the tree of 1991 in Code/NeWS/old/NeWS.tgz,
# whose nucleus/operators.h is empty, with the whole one (January 1990) from Code/NeWS/NeWS_orig.
# news-workstation-work.hd is booted without writes; only the binary is put on it, machine off.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../../.." && pwd)
W=${SPARC_WORK:-$HOME/GroundUp/git/sparcstation}
C=$HOME/GroundUp/Code/NeWS
U="node $REPO/packages/sunos-ufs/dist/cli.js"
SYS=$W/disks/news-workstation-work.hd
SCRATCH=$W/disks/scratch-news11-build.hd
T=$(mktemp -d /tmp/news11-build.XXXX)
trap 'rm -rf "$T"; rm -f "$SCRATCH"' EXIT
export COPYFILE_DISABLE=1

[ -e "$SYS" ] || { echo "$SYS: run build.sh system first" >&2; exit 1; }
rm -f "$SCRATCH"
cp -c "$W/disks/sunos414-src.hd" "$SCRATCH"

tar -xzf "$C/old/NeWS.tgz" -C "$T" NeWS/SUN
N=$T/NeWS/SUN/src/server
chmod u+w "$N/nucleus/operators.h"
cp "$C/NeWS_orig/SUN/src/server/nucleus/operators.h.orig" "$N/nucleus/operators.h"
python3 "$HERE/news11-server.py" "$N"
bsdtar -cf "$T/sun.tar" --no-mac-metadata --no-xattrs -C "$T/NeWS/SUN" .
$U rm "$SCRATCH" /NeWS/SUN --part h
$U install "$SCRATCH" "$T/sun.tar" --prefix /NeWS/SUN --uid 0 --gid 10 --part h

# Run from a file, as csh, root's shell, takes no $?, and the typed line must not hold the
# string the harness waits for.
cat > "$T/build.sh" <<'EOF'
#!/bin/sh
cd /src/NeWS/SUN/src/server
make > /src/news11-build.log 2>&1
echo "make exit $?"
ls -l news_server
echo MACHINE BUILD DONE
EOF
$U put "$SCRATCH" "$T/build.sh" /news11-build.sh --mode 755 --part h
node "$REPO/packages/cabinet/scripts/sparc-prom.mjs" \
	--hd "$SYS" --hd1 "$SCRATCH" --hd1-write \
	--seconds 4000 \
	--when "login:" 'root\r' \
	--when "# " '/src/news11-build.sh\r' \
	--when "MACHINE BUILD DONE" 'sync; sync; halt\r' \
	--done "Program terminated" </dev/null | tee "$T/console.log"
grep -q '^make exit 0' "$T/console.log" || {
	$U cat "$SCRATCH" /news11-build.log --part h | tail -40 >&2
	exit 1
}
$U get "$SCRATCH" /NeWS/SUN/src/server/news_server "$T/news_server.ss1" --part h
if $U ls "$SYS" /usr/NeWS/bin/news_server.ss1 > /dev/null 2>&1; then
	$U rm "$SYS" /usr/NeWS/bin/news_server.ss1
fi
$U put "$SYS" "$T/news_server.ss1" /usr/NeWS/bin/news_server.ss1 --uid 501 --gid 20 --mode 755
$U check "$SYS"
