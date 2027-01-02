#!/usr/bin/env bash
# Put the ITS snapshots (snaps/*.zip beside the packs, made by scripts/ka10-its.mjs --save) on the
# VM's data disk, under the packs every hyperties release links to (packages/cabinet/its/README.md).
# The packs themselves are its-packs-upload.sh's; a snapshot only loads onto the packs it was
# taken on, so remake and upload the snapshots after the packs change.
# Each zip is copied beside the old one, checked against its sha1, and only then renamed over it.
#
#   bash packages/cabinet/scripts/its-snaps-upload.sh [workdir]
set -euo pipefail

DIR="${1:-$HOME/GroundUp/git/its/dl/pdp10-ka}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
PACKS_JSON="$(cd "$(dirname "${BASH_SOURCE[0]}")/../its" && pwd)/packs.json"
DEST="$(node -p "require(process.argv[1]).dest" "$PACKS_JSON")/snaps"

# shellcheck source=../../../scripts/gcloud-account.sh
source "$(dirname "${BASH_SOURCE[0]}")/../../../scripts/gcloud-account.sh"

remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }

remote "sudo mkdir -p $DEST && mkdir -p /tmp/its-snaps"
for path in "$DIR"/snaps/*.zip; do
	f="$(basename "$path")"
	sum="$(shasum "$path" | cut -d' ' -f1)"
	echo "$f: $sum"
	gcloud compute scp "$path" "$INSTANCE:/tmp/its-snaps/$f" --zone="$ZONE" --project="$PROJECT"
	remote "set -e; sudo cp /tmp/its-snaps/$f $DEST/$f.new
		test \"\$(sha1sum $DEST/$f.new | cut -d' ' -f1)\" = $sum
		sudo chmod 644 $DEST/$f.new && sudo mv $DEST/$f.new $DEST/$f && rm /tmp/its-snaps/$f"
done
remote "ls -l $DEST"
