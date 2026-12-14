#!/usr/bin/env bash
# Recreate the rooms container from its image. Every room in it ends; the pages reconnect
# with backoff and rejoin, and their WebRTC connections, already open, carry on without it.
#
# Usage: bash scripts/deploy-app.sh [--build]
#
# Caddy routes /rooms/* on hyperties.org here (apps/ties/deploy/hyperties-node.Caddyfile). A
# first deploy needs that route live: scripts/reload-ingress.sh.
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$APP_DIR/../.." && pwd)"
# shellcheck source=../../../scripts/lib/release.sh
source "$REPO/scripts/lib/release.sh"

[[ "${1:-}" == "--build" ]] && bash "$APP_DIR/scripts/build-app.sh"

ID="$(release_id)"
if ! docker image inspect "wwsff/rooms:$ID" >/dev/null 2>&1; then
	echo "No image wwsff/rooms:$ID. Run with --build, or scripts/build-app.sh first." >&2
	exit 1
fi

COMPOSE="$REPO/apps/ebike-safari/deploy/docker-compose.yml"
echo "Recreating rooms container (image $ID)…"
ROOMS_RELEASE="$ID" docker compose -f "$COMPOSE" up -d --no-deps --force-recreate rooms

echo
echo "rooms $ID is live."
echo "Verify:"
echo "  curl -s https://hyperties.org/rooms/health"
