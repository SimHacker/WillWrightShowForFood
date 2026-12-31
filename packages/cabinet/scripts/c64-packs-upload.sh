#!/usr/bin/env bash
# Put the Commodore 64's disks (c64-disks.sh) on the VM's data disk, where every hyperties
# release links to them: the C64 page loads each disk from /packs/c64/disks/ID.d64. The whole
# directory goes over as one tar file, is unpacked beside the old copy, and only then put in place.
#
#   bash packages/cabinet/scripts/c64-packs-upload.sh
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
W="${C64_WORK:-$HOME/GroundUp/git/c64-packs}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/c64
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# shellcheck source=../../../scripts/gcloud-account.sh
source "$HERE/../../../scripts/gcloud-account.sh"
tar -C "$W" --exclude=./sources -czf "$TMP/c64-packs.tgz" .
echo "$(du -h "$TMP/c64-packs.tgz" | cut -f1) to send"
gcloud compute scp "$TMP/c64-packs.tgz" "$INSTANCE:/tmp/c64-packs.tgz" --zone="$ZONE" --project="$PROJECT"
gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="set -e
	sudo rm -rf $DEST.new && sudo mkdir -p $DEST.new
	sudo tar -C $DEST.new -xzf /tmp/c64-packs.tgz
	sudo chmod -R a+rX $DEST.new
	sudo rm -rf $DEST.old; if [ -d $DEST ]; then sudo mv $DEST $DEST.old; fi
	sudo mv $DEST.new $DEST && sudo rm -rf $DEST.old /tmp/c64-packs.tgz
	sudo du -sh $DEST"
