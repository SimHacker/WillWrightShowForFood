#!/usr/bin/env bash
# Put a folder of images and videos on the VM's data disk, where every hyperties release serves
# them at https://hyperties.org/packs/media/<name>/: photos and videos for posts, CatSpace's
# originals, demo recordings. The media is not in git. server/MEDIA.md says where everything
# lives and how to move it to cloud storage. Everything goes over as one tar, is unpacked beside
# the old folder and checked against its sha1s, and only then renamed over it; then the
# folder's manifest (media/<name>.yml in this repo: every file, its size and sha1) is written,
# for git.
#
#   bash packages/cabinet/scripts/media-upload.sh <folder> <name>
#   bash packages/cabinet/scripts/media-upload.sh ~/GroundUp/hyperties-media/cats cats
set -euo pipefail

SRC="${1:?the folder of images and videos}"
NAME="${2:?its name under /packs/media/, like cats or patreon}"
[[ "$NAME" =~ ^[a-z0-9][a-z0-9/-]*$ ]] || { echo "name: lower case letters, digits, dashes and slashes" >&2; exit 2; }
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST="/data/releases/hyperties/packs/media/$NAME"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MANIFEST="$HERE/../../../media/$NAME.yml"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# shellcheck source=../../../scripts/gcloud-account.sh
source "$HERE/../../../scripts/gcloud-account.sh"
remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }

export COPYFILE_DISABLE=1
(cd "$SRC" && find . -type f ! -name '.*' ! -name MEDIA-SHA1SUMS | sort | xargs shasum > "$TMP/MEDIA-SHA1SUMS")
n=$(wc -l < "$TMP/MEDIA-SHA1SUMS" | tr -d ' ')
[ "$n" -gt 0 ] || { echo "$SRC has no files" >&2; exit 1; }
bsdtar -cf "$TMP/media.tar" --no-mac-metadata --no-xattrs --exclude .DS_Store --exclude '._*' -C "$SRC" . -C "$TMP" MEDIA-SHA1SUMS
echo "$n files, $(du -h "$TMP/media.tar" | cut -f1)"

gcloud compute scp "$TMP/media.tar" "$INSTANCE:/tmp/media.tar" --zone="$ZONE" --project="$PROJECT"
remote "set -e; sudo rm -rf $DEST.new; sudo mkdir -p $DEST.new; sudo tar -C $DEST.new -xf /tmp/media.tar
	cd $DEST.new
	sudo sed -i 's#  \./#  #' MEDIA-SHA1SUMS
	sha1sum -c --quiet MEDIA-SHA1SUMS
	sudo find $DEST.new -type d -exec chmod 755 {} + && sudo find $DEST.new -type f -exec chmod 644 {} +
	sudo rm -rf $DEST.old; [ -d $DEST ] && sudo mv $DEST $DEST.old; sudo mkdir -p \$(dirname $DEST); sudo mv $DEST.new $DEST; sudo rm -rf $DEST.old
	rm /tmp/media.tar; du -sh $DEST"

mkdir -p "$(dirname "$MANIFEST")"
{
	echo "# /packs/media/$NAME/ on hyperties.org: what is there, made by packages/cabinet/scripts/media-upload.sh."
	echo "# The files are not in git; this says what each one is. Don't edit: upload again."
	echo "url: https://hyperties.org/packs/media/$NAME/"
	echo "uploaded: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
	echo "files:"
	(cd "$SRC" && while read -r sum path; do
		path="${path#./}"
		printf '  - { path: "%s", bytes: %s, sha1: %s }\n' "$path" "$(stat -f %z "$path")" "$sum"
	done < "$TMP/MEDIA-SHA1SUMS")
} > "$MANIFEST"
echo "manifest: media/$NAME.yml"
