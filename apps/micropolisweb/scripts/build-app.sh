#!/usr/bin/env bash
# Build micropolisweb.com into a staged release directory.
#
# Usage:
#   bash scripts/build-app.sh
#
# micropolisweb.com is MicropolisCore's site: the Micropolis game (apps/micropolis, with its
# C++ engine compiled to WebAssembly), its pages and manual, the C++ API docs at /doc, and
# VitaMoo at /vitamoo. The WebAssembly engine needs Emscripten, which this VM does not have, so
# MicropolisCore's "Build Wasm Library with Emscripten" workflow (.github/workflows/
# emscripten_build.yml) builds the game and the docs and commits them to MicropolisCore's
# gh-pages branch. This takes that branch's files as the base, and builds VitaMoo fresh from the
# MicropolisCore checkout beside this repository (scripts/lib/micropoliscore.sh) into /vitamoo,
# so a VitaMoo change deploys from here alone; a change to the game itself needs that workflow
# run first. The release is named for both commits. Caddy serves it
# (apps/ebike-safari/deploy/Caddyfile, the micropolisweb.com block).
set -euo pipefail

APP="micropolisweb"
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$APP_DIR/../.." && pwd)"
# shellcheck source=../../../scripts/lib/release.sh
source "$REPO/scripts/lib/release.sh"
# shellcheck source=../../../scripts/lib/micropoliscore.sh
source "$REPO/scripts/lib/micropoliscore.sh"

micropoliscore_ensure
cd "$MICROPOLISCORE"
git fetch --quiet origin gh-pages
PAGES="$(git rev-parse --short origin/gh-pages)"
ID="$(release_id)-pages-$PAGES"
STAGE="$(stage_dir "$APP" "$ID")"
echo "Building $APP $ID from $MICROPOLISCORE (gh-pages $PAGES)"

pnpm install --filter "vitamoospace..."
BASE_PATH=/vitamoo pnpm --filter "vitamoospace..." run build
(cd apps/vitamoospace && pnpm exec vite build -c vite.embed.config.ts)

rm -rf "$STAGE"
mkdir -p "$STAGE"
# The game, its pages and the docs, as the workflow built them. CNAME and .nojekyll are
# GitHub Pages' own and mean nothing here.
git archive origin/gh-pages | tar -x -C "$STAGE"
rm -f "$STAGE/CNAME" "$STAGE/.nojekyll"
rm -rf "$STAGE/vitamoo"
mkdir -p "$STAGE/vitamoo"
cp -a apps/vitamoospace/build/. "$STAGE/vitamoo/"
cat >"$STAGE/RELEASE.txt" <<REL
app: $APP
release: $ID
micropoliscore: $(git rev-parse HEAD)
gh-pages: $(git rev-parse origin/gh-pages)
built_at: $(date -u '+%Y-%m-%dT%H:%M:%SZ')
built_on: $(uname -s)/$(uname -m)
REL
record_staged "$APP" "$ID"
echo "Staged: $STAGE"
