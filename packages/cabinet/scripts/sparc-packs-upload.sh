#!/usr/bin/env bash
# Put the SPARCstation's built disk and boot PROM on the VM's data disk beside the ITS and TOPS-10
# packs, where every hyperties release links to them (packages/cabinet/sparcstation/README.md).
# Run from a laptop that has built them; run again after a rebuild. As its-packs-upload.sh does:
# each file goes over gzipped, is unpacked beside the old one and checked against its sha1, then
# renamed over it. The disk is 2 GiB unpacked and mostly zeros; gzip makes the transfer small.
#
#   bash packages/cabinet/scripts/sparc-packs-upload.sh [workdir]
set -euo pipefail

W="${1:-$HOME/GroundUp/git/sparcstation}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/sparcstation
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }

remote "sudo mkdir -p $DEST && mkdir -p /tmp/sparc-packs"
for src in "$W/disks/sunos413.hd" "$W/roms/sun4_300/ss1v29.rom"; do
	f="$(basename "$src")"
	sum="$(shasum "$src" | cut -d' ' -f1)"
	echo "$f: $sum"
	gzip -c "$src" >"$TMP/$f.gz"
	gcloud compute scp "$TMP/$f.gz" "$INSTANCE:/tmp/sparc-packs/$f.gz" --zone="$ZONE" --project="$PROJECT"
	remote "set -e; gunzip -c /tmp/sparc-packs/$f.gz | sudo tee $DEST/$f.new >/dev/null
		test \"\$(sha1sum $DEST/$f.new | cut -d' ' -f1)\" = $sum
		sudo chmod 644 $DEST/$f.new && sudo mv $DEST/$f.new $DEST/$f && rm /tmp/sparc-packs/$f.gz"
done
remote "ls -l $DEST"
