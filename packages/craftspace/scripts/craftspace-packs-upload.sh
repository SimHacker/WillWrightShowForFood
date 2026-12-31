#!/usr/bin/env bash
# Put the CraftSpace packs (scripts/spacecraft-export.mjs) on the VM's data disk, where every
# hyperties release links to them: the page loads each collection from /packs/craftspace/ID/.
# rsync sends only what changed (a new arrangement is one file, not every cover again), and with
# --delay-updates puts the changed files in place together at the end, so the page never sees a
# pack half new. Each pack's thumbnail atlas (atlas.mjs) is made again first, so it always matches
# the pack's pictures. rsync reaches the VM through gcloud (scripts/gcloud-rsh.sh).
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
export GCP_PROJECT="$PROJECT" GCP_ZONE="$ZONE"
gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="sudo mkdir -p $DEST"
rsync -a --delete --delay-updates --compress --no-owner --no-group --chmod=D755,F644 --stats \
	--rsync-path="sudo rsync" -e "$HERE/../../../scripts/gcloud-rsh.sh" \
	"$W/" "$INSTANCE:$DEST/" | grep -E '^(Number of regular files transferred|Total transferred file size|Total bytes sent)'
gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="sudo du -sh $DEST"
