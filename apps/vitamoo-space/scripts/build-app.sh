#!/usr/bin/env bash
# Build vitamoo.space, VitaMoo's own site, into a staged release directory.
#
# Usage:
#   bash scripts/build-app.sh
#
# VitaMoo lives in MicropolisCore (packages/vitamoo, packages/mooshow, apps/vitamoospace), checked
# out beside this repository (scripts/lib/micropoliscore.sh). This builds apps/vitamoospace from
# that checkout at the site's root, and the mountable show (embed/vitamoo.js) beside it, and
# stages them for deploy-app.sh. The release is named for the MicropolisCore commit it was built
# from. Caddy serves it (apps/ebike-safari/deploy/Caddyfile, the vitamoo.space block).
set -euo pipefail

APP="vitamoo-space"
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$APP_DIR/../.." && pwd)"
# shellcheck source=../../../scripts/lib/release.sh
source "$REPO/scripts/lib/release.sh"
# shellcheck source=../../../scripts/lib/micropoliscore.sh
source "$REPO/scripts/lib/micropoliscore.sh"

micropoliscore_ensure
cd "$MICROPOLISCORE"
ID="$(release_id)"
STAGE="$(stage_dir "$APP" "$ID")"
echo "Building $APP $ID from $MICROPOLISCORE"

pnpm install --filter "vitamoospace..."
# The site at the root of its own domain.
BASE_PATH="" pnpm --filter "vitamoospace..." run build
# The mountable show, for pages that mount it (the Machine Room on hyperties.org).
(cd apps/vitamoospace && pnpm exec vite build -c vite.embed.config.ts)

rm -rf "$STAGE"
mkdir -p "$STAGE"
cp -a apps/vitamoospace/build/. "$STAGE/"
cat >"$STAGE/RELEASE.txt" <<REL
app: $APP
release: $ID
micropoliscore: $(git rev-parse HEAD)
built_at: $(date -u '+%Y-%m-%dT%H:%M:%SZ')
built_on: $(uname -s)/$(uname -m)
REL
record_staged "$APP" "$ID"
echo "Staged: $STAGE"
