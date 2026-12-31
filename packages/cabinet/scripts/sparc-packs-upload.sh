#!/usr/bin/env bash
# Put the SPARCstation packs on the VM's data disk, where every hyperties release links to them
# (packages/cabinet/sparcstation/README.md). The page fetches these paths under /packs/sparc/.
# Run from a laptop that has the work directory; run again after a rebuild. A file whose sha1
# is already on the server is left alone. The rest go over by rsync, which sends only the blocks
# that changed (a few files added to a 2 GB disk cost a few MB, not the disk), builds each beside
# the old copy, and with --delay-updates puts them all in place together at the end. Each is then
# checked against its sha1. A .sha1 sidecar is written next to each file, locally and on the
# server, and the page keys its cache on it. rsync reaches the VM through gcloud
# (scripts/gcloud-rsh.sh).
#
#   bash packages/cabinet/scripts/sparc-packs-upload.sh [FILE...]
#
# With no FILE, everything the page needs: the PROMs, NVRAMs and disks below, and every snapshot
# and picture the catalog's SPARCstation rooms name (machine-room/, scripts/rooms.mjs). A FILE is a path in the work directory (SPARC_WORK,
# ~/GroundUp/git/sparcstation), such as snaps/news-workstation/self-4.zip; sparc-snap.mjs
# publish and rebuild send the snapshots they made this way.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
W="${SPARC_WORK:-$HOME/GroundUp/git/sparcstation}"
if [[ $# -eq 1 && -d "$1" ]]; then
	W="$1"
	shift
fi
PROJECT="${GCP_PROJECT:-ebike-safari}"
ZONE="${GCP_ZONE:-europe-west4-a}"
INSTANCE="${GCP_INSTANCE:-ebike-safari-1}"
DEST=/data/releases/hyperties/packs/sparc
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
# shellcheck source=../../../scripts/gcloud-account.sh
source "$HERE/../../../scripts/gcloud-account.sh"

BASE=(
	roms/sun4_300/ss1v29.rom
	roms/sun4_300/ss2-29.rom
	roms/sbus/sunw,501-1415.bin
	roms/sbus/bw2_525-1081-01.bin
	nvram/sun4_60/timekpr
	nvram/sun4_75/timekpr
	solaris21/nvram/sun4_60/timekpr
	snaps/sunos413-openwin.zip
	snaps/sunos413-shell.zip
	disks/sunos413.hd
	disks/news-workstation.hd
	disks/news-workstation-src.hd
	solaris21/disks/solaris21.hd
)

if [[ $# -gt 0 ]]; then
	FILES=("$@")
else
	FILES=("${BASE[@]}")
	# Every snapshot the catalog names that is in the work directory; one an entry names before
	# it is made (a disabled entry's) is left out.
	while IFS= read -r rel; do
		[[ -f "$W/$rel" ]] && FILES+=("$rel")
	done < <(cd "$HERE/.." && node --input-type=module -e '
		const { roomsCatalog } = await import("./scripts/rooms.mjs");
		for (const e of roomsCatalog().entries) {
			if (e.runs?.machine !== "sparc") continue;
			if (e.runs?.snapshot) console.log(e.runs.snapshot);
			if (e.picture?.startsWith("/packs/sparc/")) console.log(e.picture.slice(13).split("?")[0]);
		}')
fi

remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }

remote "sudo mkdir -p $DEST"
# The sha1 the server has for each file, in one call.
list="$(printf "'%s' " "${FILES[@]}")"
have="$(remote "cd $DEST; for f in $list; do printf '%s %s\n' \"\$f\" \"\$(sudo cat \"\$f.sha1\" 2>/dev/null || true)\"; done")"
SEND=()
for rel in "${FILES[@]}"; do
	src="$W/$rel"
	if [[ ! -f "$src" ]]; then
		echo "missing $src" >&2
		exit 1
	fi
	sum="$(shasum "$src" | cut -d' ' -f1)"
	printf '%s\n' "$sum" >"$src.sha1"
	if grep -qxF "$rel $sum" <<<"$have"; then
		echo "$rel: already $sum"
		continue
	fi
	echo "$rel: $sum"
	SEND+=("$rel")
done
if [[ ${#SEND[@]} -gt 0 ]]; then
	printf '%s\n' "${SEND[@]}" | sed 'p;s/$/.sha1/' >"$TMP/send"
	export GCP_PROJECT="$PROJECT" GCP_ZONE="$ZONE"
	rsync -a --files-from="$TMP/send" --delay-updates --compress --no-owner --no-group --chmod=D755,F644 --stats \
		--rsync-path="sudo rsync" -e "$HERE/../../../scripts/gcloud-rsh.sh" \
		"$W/" "$INSTANCE:$DEST/" | grep -E '^(Number of regular files transferred|Total file size|Total bytes sent)'
	# Each file on the server is what its sidecar says.
	sums="$(for rel in "${SEND[@]}"; do printf '%s  %s\n' "$(cat "$W/$rel.sha1")" "$rel"; done)"
	remote "cd $DEST && printf '%s\n' '$sums' | sudo sha1sum -c --quiet" || { echo "a file on the server does not match its sha1" >&2; exit 1; }
fi
remote "sudo find $DEST -type f -printf '%s %p\n' | sort -k2"
