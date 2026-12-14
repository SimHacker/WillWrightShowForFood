#!/usr/bin/env bash
# Build the room server's image, tagged with the release id and latest. Built on the VM, as
# every image is: do not ship a Mac image.
#
# Usage: bash scripts/build-app.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$APP_DIR/../.." && pwd)"
# shellcheck source=../../../scripts/lib/release.sh
source "$REPO/scripts/lib/release.sh"

ID="$(release_id)"
echo "Building image wwsff/rooms:$ID"
docker build -t "wwsff/rooms:$ID" -t wwsff/rooms:latest -f "$APP_DIR/deploy/Dockerfile" "$APP_DIR"
