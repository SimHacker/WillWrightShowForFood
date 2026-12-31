/**
 * NES SimCity's own test of whether the tool chosen can build where the hand is, in JavaScript, for
 * the screen angel's tile cursor: green where it can, red where it can't, before you press.
 *
 * A translation, branch for branch, of the game's `_is_build_available_here` and
 * `_test_build_available_tile` (packages/cabinet/cartridges/simcity-nes/disassembly/bank7.inc),
 * with its tile classes from macroses.inc. Every tile under the building is tested; one that fails
 * forbids it. A tile can be built on as it is (bare ground), or after bulldozing (trees, shore,
 * wreckage), which adds to the price, and only with auto-bulldoze on.
 *
 * Still to read from the running prototype and check against the game's own answers: where the
 * hand is on the map, which corner of the building the hand marks, and the game flags. The presents'
 * special cases (the water claim and the train station) are not here yet.
 */

/** The map's tile classes: each name is the first tile of its range. */
export const TILE = {
	GROUND: 0x90,
	ELECTRO_LR: 0xa7,
	GRASS: 0xb2,
	CORRUPTED: 0xb4,
	WATER: 0xbd,
	SHORE0: 0xbe,
	WOODS0: 0xce,
	WATER_ROAD_LR: 0xe0,
	CORRUPT0: 0xe7,
	BRIDGE_ROAD_LR: 0xeb
};

/** The tool panel's order, the game's `_constr_palette_selected_idx`. */
export const TOOL = { bulldoze: 0, roads: 1, power: 2, transit: 3, park: 4, residential: 5, commercial: 6, industrial: 7, police: 8, fire: 9, stadium: 10, plant: 11, seaport: 12, presents: 13 };

/** How many tiles across each tool builds, the game's `_constr_building_sizes_list`. */
export const SIZES = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3];

/** The map: 76 × 76 tiles, a byte each, at $6000 in the cartridge's RAM bank 4. */
export const MAP_SIZE = 76;
export const MAP_RAM = 4 * 0x2000;

/**
 * One tile: can the tool build on it, and does it have to bulldoze it first?
 * @param {number} tile @param {number} tool @param {{ autoBulldoze: boolean }} flags
 * @returns {{ ok: boolean, bulldoze: boolean }}
 */
export function testTile(tile, tool, flags) {
	const forbid = { ok: false, bulldoze: false };
	const allow = { ok: true, bulldoze: false };
	const withBulldoze = { ok: true, bulldoze: true };
	// Not ground: never; a building can't be bulldozed by building on it.
	if (tile < TILE.GROUND) return forbid;
	if (tile === TILE.GROUND) return allow;
	if (!flags.autoBulldoze) return forbid;
	// Buildings go over power lines, by bulldozing them; a park skips this test.
	if (tool !== TOOL.park) {
		if (tile < TILE.ELECTRO_LR) return forbid;
		if (tile < TILE.GRASS) return tool === TOOL.power ? forbid : withBulldoze;
	}
	// Grass and trees: bulldozed, except under a park, which can't bulldoze them again.
	if (tile < TILE.CORRUPTED) return tool === TOOL.park ? forbid : withBulldoze;
	if (tile === TILE.CORRUPTED) return withBulldoze;
	// Mixed tiles are forbidden; then shores and grounds can be bulldozed.
	if (tile < TILE.SHORE0) return forbid;
	if (tile < TILE.WATER_ROAD_LR) return withBulldoze;
	if (tile < TILE.CORRUPT0) return forbid;
	// The rest, fire and the like, are forbidden.
	if (tile >= TILE.BRIDGE_ROAD_LR) return forbid;
	return withBulldoze;
}

/**
 * The whole building: every tile of its square from its corner (col, row), and how many of them
 * need bulldozing. In debug mode anything goes.
 * @param {(col: number, row: number) => number} tileAt
 * @param {number} col @param {number} row @param {number} tool
 * @param {{ autoBulldoze: boolean, debug?: boolean }} flags
 * @returns {{ ok: boolean, bulldozed: number, tiles: { col: number, row: number, ok: boolean }[] }}
 */
export function canBuild(tileAt, col, row, tool, flags) {
	const size = SIZES[tool] ?? 1;
	const tiles = [];
	let ok = true;
	let bulldozed = 0;
	for (let r = 0; r < size; r++)
		for (let c = 0; c < size; c++) {
			const x = col + c;
			const y = row + r;
			const inside = x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE;
			const t = inside ? testTile(tileAt(x, y), tool, flags) : { ok: false, bulldoze: false };
			const fine = flags.debug ? true : t.ok;
			if (!fine) ok = false;
			if (t.bulldoze) bulldozed++;
			tiles.push({ col: x, row: y, ok: fine });
		}
	return { ok, bulldozed, tiles };
}

/** The map's tile at (col, row), from the MMC5's RAM. @param {Uint8Array} prgRam */
export const mapReader = (prgRam) => (/** @type {number} */ col, /** @type {number} */ row) => prgRam[MAP_RAM + row * MAP_SIZE + col] ?? 0;
