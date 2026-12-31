#!/usr/bin/env bash
# Put the IBM PC disks (pc-disks.sh), floppies and private disks on the VM's data disk, where
# every hyperties release links to them: the PCjs machine loads each disk from /packs/pc/disks/ID.json. The
# whole directory goes over as one tar file, is
# unpacked beside the old copy, and only then put in its place.
#
#   bash packages/cabinet/scripts/pc-packs-upload.sh
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
W="${PC_WORK:-$HOME/GroundUp/git/pc-packs}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/pc
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# shellcheck source=../../../scripts/gcloud-account.sh
source "$HERE/../../../scripts/gcloud-account.sh"
tar -C "$W" --exclude=./sources --exclude=./diskettes -czf "$TMP/pc-packs.tgz" .
echo "$(du -h "$TMP/pc-packs.tgz" | cut -f1) to send"
gcloud compute scp "$TMP/pc-packs.tgz" "$INSTANCE:/tmp/pc-packs.tgz" --zone="$ZONE" --project="$PROJECT"
gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="set -e
	sudo rm -rf $DEST.new && sudo mkdir -p $DEST.new
	sudo tar -C $DEST.new -xzf /tmp/pc-packs.tgz
	sudo chmod -R a+rX $DEST.new
	sudo rm -rf $DEST.old; if [ -d $DEST ]; then sudo mv $DEST $DEST.old; fi
	sudo mv $DEST.new $DEST && sudo rm -rf $DEST.old /tmp/pc-packs.tgz
	sudo du -sh $DEST"
