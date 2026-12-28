#!/usr/bin/env bash
# Publish a staged micropolisweb.com build and make it live by swapping a symlink.
#
# Usage:
#   bash scripts/deploy-app.sh [--build] [--rollback <id>] [--list]
#
# Options:
#   --build           Run build-app.sh first instead of requiring a staged build.
#   --rollback <id>   Point `current` at an existing release. No rebuild.
#   --list            Show releases and which one is live.
#
# The site is static files. Caddy serves /data/releases/micropolisweb/current and resolves that
# symlink on each request, so a deploy is a rename and nothing restarts.
set -euo pipefail

APP="micropolisweb"
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$APP_DIR/../.." && pwd)"
# shellcheck source=../../../scripts/lib/release.sh
source "$REPO/scripts/lib/release.sh"

DO_BUILD=0
ROLLBACK=""
while [[ $# -gt 0 ]]; do
	case "$1" in
	--build) DO_BUILD=1; shift ;;
	--rollback) ROLLBACK="${2:?--rollback needs a release id}"; shift 2 ;;
	--list)
		echo "$APP releases in $(app_root "$APP"):"
		list_releases "$APP"
		exit 0
		;;
	-h | --help) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
	*) echo "Unknown argument: $1" >&2; exit 2 ;;
	esac
done

if [[ -n "$ROLLBACK" ]]; then
	activate_release "$APP" "$ROLLBACK"
	echo "Rolled back to $ROLLBACK"
	exit 0
fi
[[ $DO_BUILD -eq 1 ]] && bash "$APP_DIR/scripts/build-app.sh"

ID="${RELEASE_ID:-$(last_staged "$APP" || true)}"
if [[ -z "$ID" ]]; then
	echo "Nothing staged. Run with --build, or run scripts/build-app.sh first." >&2
	exit 1
fi
STAGE="$(stage_dir "$APP" "$ID")"
if [[ ! -d "$STAGE" ]]; then
	if [[ -d "$(release_path "$APP" "$ID")" ]]; then
		activate_release "$APP" "$ID"
		echo "Re-pointed at existing release $ID"
		exit 0
	fi
	echo "Nothing staged for $ID. Run with --build, or run scripts/build-app.sh first." >&2
	exit 1
fi
mkdir -p "$(app_root "$APP")/releases"
publish_release "$APP" "$ID" >/dev/null
activate_release "$APP" "$ID"
prune_releases "$APP"
echo
echo "$APP $ID is live."
echo "Verify:"
echo "  curl -sI https://micropolisweb.com | head -1"
echo "  cat $(app_root "$APP")/current/RELEASE.txt"
