#!/usr/bin/env bash
# Put the SPARCstation packs on the VM's data disk, where every hyperties release links to them
# (packages/cabinet/sparcstation/README.md). The page fetches these paths under /packs/sparc/.
# Run from a laptop that has the work directory; run again after a rebuild. A file whose sha1
# is already on the server is left alone. The rest go over gzipped, are unpacked beside the old
# copy, checked against their sha1, and only then renamed over it. A .sha1 sidecar is written
# next to each file, locally and on the server, and the page keys its cache on it.
#
#   bash packages/cabinet/scripts/sparc-packs-upload.sh [workdir]
set -euo pipefail

W="${1:-$HOME/GroundUp/git/sparcstation}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/sparc
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

FILES=(
	roms/sun4_300/ss1v29.rom
	roms/sun4_300/ss2-29.rom
	roms/sbus/sunw,501-1415.bin
	roms/sbus/bw2_525-1081-01.bin
	nvram/sun4_60/timekpr
	nvram/sun4_75/timekpr
	solaris21/nvram/sun4_60/timekpr
	snaps/sunos413-openwin.zip
	snaps/sunos413-shell.zip
	snaps/sunos413-desktop.zip
	snaps/openboot.zip
	snaps/simcity-hyperlook.zip
	snaps/news-workstation/news-workstation-snapshotted.zip
	snaps/news-workstation/simcitynet-x11.zip
	snaps/news-workstation/simcity-hyperlook.zip
	snaps/news-workstation/self-4.zip
	snaps/news-workstation/openboot.zip
	disks/sunos413.hd
	disks/news-workstation.hd
	disks/news-workstation-src.hd
	solaris21/disks/solaris21.hd
)

remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }

remote "sudo mkdir -p $DEST && mkdir -p /tmp/sparc-packs"
for rel in "${FILES[@]}"; do
	src="$W/$rel"
	if [[ ! -f "$src" ]]; then
		echo "missing $src" >&2
		exit 1
	fi
	sum="$(shasum "$src" | cut -d' ' -f1)"
	printf '%s\n' "$sum" >"$src.sha1"
	have="$(remote "sudo cat '$DEST/$rel.sha1' 2>/dev/null || true" | tr -d '[:space:]')"
	if [[ "$have" == "$sum" ]]; then
		echo "$rel: already $sum"
		continue
	fi
	echo "$rel: $sum"
	key="${rel//\//__}"
	gzip -c "$src" >"$TMP/$key.gz"
	gcloud compute scp "$TMP/$key.gz" "$INSTANCE:/tmp/sparc-packs/$key.gz" --zone="$ZONE" --project="$PROJECT"
	remote "set -e
		sudo mkdir -p '$(dirname "$DEST/$rel")'
		gunzip -c /tmp/sparc-packs/$key.gz | sudo tee '$DEST/$rel.new' >/dev/null
		test \"\$(sudo sha1sum '$DEST/$rel.new' | cut -d' ' -f1)\" = $sum
		sudo chmod 644 '$DEST/$rel.new' && sudo mv '$DEST/$rel.new' '$DEST/$rel'
		printf '%s\n' '$sum' | sudo tee '$DEST/$rel.sha1' >/dev/null
		sudo chmod 644 '$DEST/$rel.sha1'
		rm /tmp/sparc-packs/$key.gz"
	rm "$TMP/$key.gz"
done
remote "sudo find $DEST -type f -printf '%s %p\n' | sort -k2"
