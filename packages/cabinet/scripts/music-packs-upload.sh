#!/usr/bin/env bash
# Put an album's MP3s on the VM's data disk, beside their sidecars, where every hyperties release
# serves them at /packs/music/ for the Jukebox (MicropolisCore packages/jukebox; the descriptions
# are in MicropolisCore content/music/). The audio is not in git. Run from a laptop that has the
# MP3s; run again after re-encoding. Everything goes over as one tar, is unpacked beside the old
# folder and checked against its sha1s, and only then renamed over it.
#
#   bash packages/cabinet/scripts/music-packs-upload.sh <mp3-dir> <content-album-dir> <composer/album>
#   bash packages/cabinet/scripts/music-packs-upload.sh ~/Music/BeTonal-mp3 \
#     ~/GroundUp/git/MicropolisCore/content/music/jerry-martin/be-tonal jerry-martin/be-tonal
set -euo pipefail

MP3S="${1:?the folder of MP3s}"
META="${2:?the album folder in MicropolisCore content/music}"
NAME="${3:?composer/album, as under content/music}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST="/data/releases/hyperties/packs/music/$NAME"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# shellcheck source=../../../scripts/gcloud-account.sh
source "$(dirname "${BASH_SOURCE[0]}")/../../../scripts/gcloud-account.sh"
remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }

mkdir -p "$TMP/album"
cp "$MP3S"/*.mp3 "$META"/*.yml "$TMP/album/"
[ -f "$META/cover.jpg" ] && cp "$META/cover.jpg" "$TMP/album/"
(cd "$TMP/album" && shasum ./* >SHA1SUMS)
tar -C "$TMP/album" -cf "$TMP/album.tar" .
echo "$(ls "$TMP/album" | wc -l | tr -d ' ') files, $(du -h "$TMP/album.tar" | cut -f1)"

gcloud compute scp "$TMP/album.tar" "$INSTANCE:/tmp/music-album.tar" --zone="$ZONE" --project="$PROJECT"
remote "set -e; sudo rm -rf $DEST.new; sudo mkdir -p $DEST.new; sudo tar -C $DEST.new -xf /tmp/music-album.tar
	cd $DEST.new && sudo sed -i 's#\./##' SHA1SUMS && sha1sum -c --quiet SHA1SUMS
	sudo chmod 755 $DEST.new && sudo chmod 644 $DEST.new/*
	sudo rm -rf $DEST.old; [ -d $DEST ] && sudo mv $DEST $DEST.old; sudo mv $DEST.new $DEST; sudo rm -rf $DEST.old
	rm /tmp/music-album.tar; ls -l $DEST"
