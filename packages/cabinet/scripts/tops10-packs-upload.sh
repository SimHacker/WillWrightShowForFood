#!/usr/bin/env bash
# Put the four TOPS-10 packs, with MUD built on them, on the VM's data disk beside ITS's, where
# every hyperties release links to them (packages/cabinet/tops10/README.md). Run from a laptop
# that has them; run again after a rebuild. As its-packs-upload.sh does: each pack goes over
# gzipped, is unpacked beside the old one and checked against its sha1, then renamed over it.
#
#   bash packages/cabinet/scripts/tops10-packs-upload.sh [workdir]
set -euo pipefail

DIR="${1:-$HOME/GroundUp/git/tops10/out}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/tops10
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# shellcheck source=../../../scripts/gcloud-account.sh
source "$(dirname "${BASH_SOURCE[0]}")/../../../scripts/gcloud-account.sh"

remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }

remote "sudo mkdir -p $DEST && mkdir -p /tmp/tops10-packs"
for n in 0 1 2 3; do
	f="ka_dskb$n.rp3"
	sum="$(shasum "$DIR/$f" | cut -d' ' -f1)"
	echo "$f: $sum"
	gzip -c "$DIR/$f" >"$TMP/$f.gz"
	gcloud compute scp "$TMP/$f.gz" "$INSTANCE:/tmp/tops10-packs/$f.gz" --zone="$ZONE" --project="$PROJECT"
	remote "set -e; gunzip -c /tmp/tops10-packs/$f.gz | sudo tee $DEST/$f.new >/dev/null
		test \"\$(sha1sum $DEST/$f.new | cut -d' ' -f1)\" = $sum
		sudo chmod 644 $DEST/$f.new && sudo mv $DEST/$f.new $DEST/$f && rm /tmp/tops10-packs/$f.gz"
done
remote "ls -l $DEST"
