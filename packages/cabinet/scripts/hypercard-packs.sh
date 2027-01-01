#!/usr/bin/env bash
# The HyperCard players the Machine Room wraps, built from source and put on the server's data volume,
# where /packs/hypercard/ serves them (packages/cabinet/HYPERCARD-PLAYER.md).
#
# HC-Web: Patricia Benedetto's HC (with Claude), a clean-room HyperCard in C99, MIT, its kernel compiled
# to WebAssembly; https://github.com/cleobuline/hc. Built at the commit pinned below with Emscripten
# (web/construit.sh), into $HYPERCARD_WORK/hc-web (~/GroundUp/git/hypercard-packs), with a VERSION file
# naming the commit, then sent by rsync. Move the pin to take a newer HC.
#
#   bash packages/cabinet/scripts/hypercard-packs.sh          build and upload
#   bash packages/cabinet/scripts/hypercard-packs.sh build    build only
set -euo pipefail
HC_PIN=b1aa864d7e2dade3214c984f2fc19aefe9a72976   # HC, 31 December 2026
HC_RELEASE=HC-1.1.4                                # the release whose HC.dmg gives the library's stacks
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="${HC_SRC:-$HOME/GroundUp/git/hc-build}"
W="${HYPERCARD_WORK:-$HOME/GroundUp/git/hypercard-packs}"
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/hypercard

mkdir -p "$SRC" "$W"
[ -d "$SRC/hc" ] || git clone -q https://github.com/cleobuline/hc "$SRC/hc"
[ -d "$SRC/zlib" ] || git clone -q --depth 1 https://github.com/madler/zlib "$SRC/zlib"
git -C "$SRC/hc" fetch -q origin
git -C "$SRC/hc" checkout -q "$HC_PIN"
(cd "$SRC/hc" && ZLIB_SRC="$SRC/zlib" web/construit.sh | tail -1)
rm -rf "$W/hc-web" && cp -R "$SRC/hc/web/.travail/site" "$W/hc-web"
cp "$SRC/hc/LICENSE" "$W/hc-web/LICENSE.txt"
printf 'HC %s\nhttps://github.com/cleobuline/hc/tree/%s\nBuilt %s\n' "$HC_PIN" "$HC_PIN" "$(date -u +%Y-%m-%dT%H:%MZ)" > "$W/hc-web/VERSION"
# The stacks, sounds and videos that ship in HC.dmg of the pinned release, beside the web stacks, so
# every stack of the library is in the player's directory and a stack's `go stack` finds the others.
DMG="$W/dl/$HC_RELEASE.dmg"
mkdir -p "$W/dl"
[ -f "$DMG" ] || curl -sfL -o "$DMG" "https://github.com/cleobuline/hc/releases/download/$HC_RELEASE/HC.dmg"
MNT=$(mktemp -d)
hdiutil attach -readonly -nobrowse -mountpoint "$MNT" "$DMG" >/dev/null
trap 'hdiutil detach -quiet "$MNT" || true' EXIT
cp "$MNT"/*.stack "$W/hc-web/"
cp -R "$MNT/videos" "$W/hc-web/"
cp -n "$MNT"/sounds/*.wav "$W/hc-web/sounds/" 2>/dev/null || true
printf 'Stacks, sounds and videos from %s (HC.dmg)
' "$HC_RELEASE" >> "$W/hc-web/VERSION"
echo "hc-web: $(du -sh "$W/hc-web" | cut -f1) at $HC_PIN, $(ls "$W/hc-web"/*.stack | wc -l | tr -d ' ') stacks"
[ "${1:-}" = build ] && exit 0

# shellcheck source=../../../scripts/gcloud-account.sh
source "$HERE/../../../scripts/gcloud-account.sh"
export GCP_PROJECT="$PROJECT" GCP_ZONE="$ZONE"
gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="sudo mkdir -p $DEST"
rsync -a --delete --delay-updates --compress --exclude /dl/ --no-owner --no-group --chmod=D755,F644 --stats \
	--rsync-path="sudo rsync" -e "$HERE/../../../scripts/gcloud-rsh.sh" \
	"$W/" "$INSTANCE:$DEST/" | grep -E '^(Number of regular files transferred|Total bytes sent)'
