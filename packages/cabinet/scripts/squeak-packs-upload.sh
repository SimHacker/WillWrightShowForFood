#!/usr/bin/env bash
# Put the SqueakJS packs (scripts/squeak-mirror.mjs, squeak/PACKS.yml) on the VM's data disk, where
# every hyperties release links to them: the page loads each world from /packs/squeak/ID/. The
# whole directory goes over as one tar file (Etoys and Scratch are hundreds of small files), is
# unpacked beside the old copy, and only then put in its place.
#
#   bash packages/cabinet/scripts/squeak-packs-upload.sh
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
W="${SQUEAK_WORK:-$HOME/GroundUp/git/squeak-packs}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/squeak
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# shellcheck source=../../../scripts/gcloud-account.sh
source "$HERE/../../../scripts/gcloud-account.sh"
tar -C "$W" -czf "$TMP/squeak-packs.tgz" .
echo "$(du -h "$TMP/squeak-packs.tgz" | cut -f1) to send"
gcloud compute scp "$TMP/squeak-packs.tgz" "$INSTANCE:/tmp/squeak-packs.tgz" --zone="$ZONE" --project="$PROJECT"
gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="set -e
	sudo rm -rf $DEST.new && sudo mkdir -p $DEST.new
	sudo tar -C $DEST.new -xzf /tmp/squeak-packs.tgz
	sudo chmod -R a+rX $DEST.new
	sudo rm -rf $DEST.old; if [ -d $DEST ]; then sudo mv $DEST $DEST.old; fi
	sudo mv $DEST.new $DEST && sudo rm -rf $DEST.old /tmp/squeak-packs.tgz
	sudo du -sh $DEST"
