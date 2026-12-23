# MicropolisCore beside this repository, as on a laptop (~/GroundUp/git/): packages here link to
# its packages (@micropolis/city, @hyperties/pie, @hyperties/stream, @hyperties/commands, @hyperties/ui), so a build needs it checked out and those packages built.
# Sourced by scripts/deploy-all.sh and apps' build-app.sh.

MICROPOLISCORE="${MICROPOLISCORE:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)/MicropolisCore}"
MICROPOLISCORE_URL="${MICROPOLISCORE_URL:-https://github.com/SimHacker/MicropolisCore.git}"

# Clone it if it is missing, as on a CI runner; leave it as it is if it is there.
micropoliscore_ensure() {
	if [[ ! -d "$MICROPOLISCORE/.git" ]]; then
		echo "=== clone MicropolisCore into $MICROPOLISCORE ==="
		git clone --quiet --depth 1 "$MICROPOLISCORE_URL" "$MICROPOLISCORE"
	fi
}

# Clone it if it is missing; with --pull, bring it to origin/main as this repository is.
micropoliscore_pull() {
	if [[ ! -d "$MICROPOLISCORE/.git" ]]; then
		echo "=== clone MicropolisCore into $MICROPOLISCORE ==="
		git clone --quiet "$MICROPOLISCORE_URL" "$MICROPOLISCORE"
	fi
	echo "=== pull MicropolisCore ==="
	git -C "$MICROPOLISCORE" fetch --prune origin
	git -C "$MICROPOLISCORE" checkout --quiet main
	git -C "$MICROPOLISCORE" reset --hard origin/main
	git -C "$MICROPOLISCORE" --no-pager log -1 --format='at %h %s (%an, %ar)'
}

# Builds the MicropolisCore packages this repository links to, installing only what they need.
micropoliscore_build() {
	if [[ ! -d "$MICROPOLISCORE" ]]; then
		echo "MicropolisCore is not at $MICROPOLISCORE: clone it there, or set MICROPOLISCORE" >&2
		return 1
	fi
	(cd "$MICROPOLISCORE" && pnpm install --filter @micropolis/city --filter @hyperties/pie --filter @hyperties/stream --filter @hyperties/commands --filter @hyperties/ui && pnpm --filter @micropolis/city --filter @hyperties/pie --filter @hyperties/stream --filter @hyperties/commands run build)
}
