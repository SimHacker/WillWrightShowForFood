/**
 * Zork's map as a CraftSpace (packages/craftspace/MAPS.md): every room a thing, at its place on
 * Zork Map (zork-map.svelte.js: the worked-out layout, the places people agreed on, and your own
 * moves), with its exits as links. The rooms aren't pinned: the world's spring home pulls each
 * back to its place, so Shake, Explode, Fizz and the rest throw the map about and it comes back.
 * The room's picture is a tile in its region's color with its name, so the map reads at any zoom.
 */
import { centre, CELL } from '@wwsff/cabinet/zork';
import { REGIONS, ROOMS, wayWord } from './zork-map.svelte.js';

/** @param {string} s */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** A room's tile: its region's color, its name in two lines at most. @param {string} name @param {string} colour */
function tile(name, colour) {
	const words = name.split(/\s+/);
	const lines = [];
	let line = '';
	for (const w of words) {
		if (line && (line + ' ' + w).length > 14) {
			lines.push(line);
			line = w;
		} else line = line ? `${line} ${w}` : w;
	}
	if (line) lines.push(line);
	const shown = lines.slice(0, 3);
	const text = shown.map((l, i) => `<text x="64" y="${64 + (i - (shown.length - 1) / 2) * 22}" text-anchor="middle" dominant-baseline="middle">${esc(l)}</text>`).join('');
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" rx="14" fill="${colour}"/><g font-family="system-ui,sans-serif" font-size="19" font-weight="600" fill="#1a1a1a">${text}</g></svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * The rooms as things, and the arrangement that puts each where Zork Map has it.
 * @param {{ at: (id: string) => { x: number, y: number } }} map Zork Map's places (ZorkMapState)
 */
export function zorkSpace(map) {
	/** @type {import('@wwsff/craftspace').Thing[]} */
	const things = [];
	/** @type {import('@wwsff/craftspace').Arrangement['bodies']} */
	const bodies = {};
	for (const r of ROOMS.values()) {
		const name = r.name || r.id;
		const region = REGIONS[r.region];
		things.push({
			id: r.id,
			title: name,
			label: name,
			pictures: [{ url: tile(name, region?.colour ?? '#8a8f99'), role: 'tile' }],
			facets: { region: [region?.name ?? r.region], ...(r.bits.length ? { bits: r.bits.map((b) => b.toLowerCase()) } : {}) },
			text: [r.id, r.region],
			links: r.exits
				.filter((e) => e.to && ROOMS.has(e.to))
				.map((e) => ({ rel: 'exit', url: /** @type {string} */ (e.to), title: wayWord(e.way), kind: e.door ? 'door' : e.flag ? 'flag' : '' }))
		});
		const c = centre(map.at(r.id));
		// Zork Map's cells are wider than tall; the space's things are square, so the rows spread out to match.
		bodies[r.id] = { x: c.x, y: (c.y * CELL.w) / CELL.h };
	}
	return { things, initial: /** @type {import('@wwsff/craftspace').Arrangement} */ ({ version: 1, bodies, magnets: [], world: { home: 0.0008 } }) };
}
