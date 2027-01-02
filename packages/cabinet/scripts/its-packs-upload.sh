#!/usr/bin/env bash
# Put the four ITS packs on the VM's data disk, where every hyperties release links to them
# (packages/cabinet/its/README.md). Run from a laptop that has them; run again after a rebuild.
# Each pack goes over gzipped (about 25 MB instead of 82), is unpacked beside the old one and
# checked against its sha1, and only then renamed over it.
#
#   bash packages/cabinet/scripts/its-packs-upload.sh [workdir]
set -euo pipefail

DIR="${1:-$HOME/GroundUp/git/its/dl/pdp10-mr}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
PACKS_JSON="$(cd "$(dirname "${BASH_SOURCE[0]}")/../its" && pwd)/packs.json"
DEST="$(node -p "require(process.argv[1]).dest" "$PACKS_JSON")"
UNITS="$(node -p "require(process.argv[1]).units.join(' ')" "$PACKS_JSON")"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# shellcheck source=../../../scripts/gcloud-account.sh
source "$(dirname "${BASH_SOURCE[0]}")/../../../scripts/gcloud-account.sh"

remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }

remote "sudo mkdir -p $DEST && mkdir -p /tmp/its-packs"
for f in $UNITS; do
	sum="$(shasum "$DIR/$f" | cut -d' ' -f1)"
	echo "$f: $sum"
	gzip -c "$DIR/$f" >"$TMP/$f.gz"
	gcloud compute scp "$TMP/$f.gz" "$INSTANCE:/tmp/its-packs/$f.gz" --zone="$ZONE" --project="$PROJECT"
	remote "set -e; gunzip -c /tmp/its-packs/$f.gz | sudo tee $DEST/$f.new >/dev/null
		test \"\$(sha1sum $DEST/$f.new | cut -d' ' -f1)\" = $sum
		sudo chmod 644 $DEST/$f.new && sudo mv $DEST/$f.new $DEST/$f && rm /tmp/its-packs/$f.gz"
done
remote "ls -l $DEST"
