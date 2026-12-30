#!/usr/bin/env bash
# Put the CraftSpace packs (scripts/spacecraft-export.mjs) on the VM's data disk, where every
# hyperties release links to them: the page loads each collection from /packs/craftspace/ID/.
# The whole directory goes over as one tar file (a collection is many small covers), is unpacked
# beside the old copy, and only then put in its place. Each pack's thumbnail atlas (atlas.mjs) is
# made again first, so it always matches the pack's pictures.
#
#   bash packages/craftspace/scripts/craftspace-packs-upload.sh
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
W="${CRAFTSPACE_WORK:-$HOME/GroundUp/git/craftspace-packs}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/craftspace
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# shellcheck source=../../../scripts/gcloud-account.sh
source "$HERE/../../../scripts/gcloud-account.sh"
for p in "$W"/*/; do if [ -f "$p/things.json" ]; then node "$HERE/atlas.mjs" "${p%/}" | tail -1; fi; done
tar -C "$W" -czf "$TMP/craftspace-packs.tgz" .
echo "$(du -h "$TMP/craftspace-packs.tgz" | cut -f1) to send"
gcloud compute scp "$TMP/craftspace-packs.tgz" "$INSTANCE:/tmp/craftspace-packs.tgz" --zone="$ZONE" --project="$PROJECT"
gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="set -e
	sudo rm -rf $DEST.new && sudo mkdir -p $DEST.new
	sudo tar -C $DEST.new -xzf /tmp/craftspace-packs.tgz
	sudo chmod -R a+rX $DEST.new
	sudo rm -rf $DEST.old; if [ -d $DEST ]; then sudo mv $DEST $DEST.old; fi
	sudo mv $DEST.new $DEST && sudo rm -rf $DEST.old /tmp/craftspace-packs.tgz
	sudo du -sh $DEST"
