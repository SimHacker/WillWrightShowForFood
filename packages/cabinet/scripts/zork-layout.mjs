// A first place for every room of Zork's map, worked out from the exits: rooms on a grid, moved
// about by simulated annealing until as many passages as can go the way they say. Zork's bend, so
// no layout can have them all right; people move rooms from here (ZORK-MAP.md).
//
//   npm run build && node scripts/zork-layout.mjs [--seeds 4]
//
// Writes src/zork/layout.ts.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cab = join(dirname(fileURLToPath(import.meta.url)), "..");
const { DUNGEON } = await import(join(cab, "dist/zork/dungeon.js"));
const { passages, SIDES } = await import(join(cab, "dist/zork/map.js"));
const SEEDS = Number(process.argv[process.argv.indexOf("--seeds") + 1]) || 4;
const [AIM, NEAR, CROSS, STEPS] = (process.env.TUNE ?? "3.5,2,3,9000").split(",").map(Number);

const rooms = DUNGEON.rooms, index = new Map(rooms.map((r, i) => [r.id, i]));
const links = [];
for (const p of passages(rooms)) {
	if (p.from === p.to) continue;
	const a = index.get(p.from), b = index.get(p.to);
	links.push({ a, b, out: SIDES[p.out.way], back: p.back && SIDES[p.back.way], vertical: /UP|DOWN/.test(p.out.way), drawn: true });
}
// A room the exits don't reach (code puts you there) stays by its neighbour in the source.
const linked = new Set(links.flatMap((l) => [l.a, l.b]));
rooms.forEach((r, i) => {
	if (linked.has(i)) return;
	const near = rooms.findIndex((x, j) => j !== i && x.region === r.region && (linked.has(j) || j < i));
	if (near >= 0) links.push({ a: i, b: near, out: null, back: null, drawn: false }), linked.add(i);
});
const of = rooms.map(() => []);
links.forEach((l) => (of[l.a].push(l), of[l.b].push(l)));

// The parts no passage joins are laid out apart and set side by side.
const part = rooms.map(() => -1);
let parts = 0;
rooms.forEach((_, i) => {
	if (part[i] >= 0) return;
	const todo = [i];
	part[i] = parts;
	while (todo.length) for (const l of of[todo.pop()]) for (const j of [l.a, l.b]) if (part[j] < 0) (part[j] = parts), todo.push(j);
	parts += 1;
});

function random(seed) {
	return () => ((seed = (seed + 0x6d2b79f5) | 0), (((t) => ((t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)), (t ^ (t >>> 14)) >>> 0))(Math.imul(seed ^ (seed >>> 15), 1 | seed)) / 2 ** 32));
}
const side = (o, ax, ay, bx, by) => (o.x * (by - ay) - o.y * (bx - ax));
const crosses = (a, b, c, d) => {
	const ab = { x: b.x - a.x, y: b.y - a.y }, cd = { x: d.x - c.x, y: d.y - c.y };
	return side(ab, a.x, a.y, c.x, c.y) * side(ab, a.x, a.y, d.x, d.y) < 0 && side(cd, c.x, c.y, a.x, a.y) * side(cd, c.x, c.y, b.x, b.y) < 0;
};

function arrange(members, seed) {
	const rnd = random(seed), at = new Map(), grid = new Map(), key = (x, y) => x * 1000 + y;
	const mine = links.filter((l) => members.has(l.a));
	const put = (i, x, y) => (at.set(i, { x, y }), grid.set(key(x, y), i));
	// Breadth first from the first room, each next to the one it was found from.
	const todo = [[...members][0]];
	put(todo[0], 0, 0);
	while (todo.length) {
		const i = todo.shift(), p = at.get(i);
		for (const l of of[i]) {
			const j = l.a === i ? l.b : l.a;
			if (at.has(j)) continue;
			const d = (l.a === i ? l.out : l.back) ?? { x: 1, y: 0 };
			let x = p.x + Math.sign(d.x), y = p.y + Math.sign(d.y);
			while (grid.has(key(x, y))) (x += Math.round(rnd() * 2 - 1)), (y += Math.round(rnd() * 2 - 1));
			put(j, x, y), todo.push(j);
		}
	}
	const aim = (d, dx, dy, w) => {
		if (!d) return 0;
		const n = Math.hypot(dx, dy) || 1, cos = (d.x * dx + d.y * dy) / (n * Math.hypot(d.x, d.y));
		return w * (1 - cos) * AIM;
	};
	const cost = (l) => {
		const a = at.get(l.a), b = at.get(l.b), dx = b.x - a.x, dy = b.y - a.y;
		const long = Math.max(Math.abs(dx), Math.abs(dy)), w = l.vertical ? 0.4 : 1;
		let c = (Math.hypot(dx, dy) - 1) * NEAR + (long > 3 ? (long - 3) * 1.5 : 0) + aim(l.out, dx, dy, w) + (l.back ? aim(l.back, -dx, -dy, w) : 0);
		if (!l.drawn) return c;
		// A straight run through some other room's cell.
		for (let k = 1; k < long * 2; k++) {
			const x = a.x + (dx * k) / (long * 2), y = a.y + (dy * k) / (long * 2), rx = Math.round(x), ry = Math.round(y);
			if (Math.abs(x - rx) + Math.abs(y - ry) > 0.3) continue;
			const on = grid.get(key(rx, ry));
			if (on !== undefined && on !== l.a && on !== l.b) c += 2.5;
		}
		return c;
	};
	const crossings = (some) => {
		let n = 0;
		for (const l of some) {
			if (!l.drawn) continue;
			const a = at.get(l.a), b = at.get(l.b);
			for (const m of mine) if (m !== l && m.drawn && m.a !== l.a && m.a !== l.b && m.b !== l.a && m.b !== l.b && crosses(a, b, at.get(m.a), at.get(m.b))) n += 1;
		}
		return n;
	};
	const energy = (some) => some.reduce((n, l) => n + cost(l), 0) + crossings(some) * CROSS;
	// Rooms of one region like to be together, lightly.
	const heart = (i) => {
		const p = at.get(i);
		let n = 0, sx = 0, sy = 0;
		for (const j of members) if (j !== i && rooms[j].region === rooms[i].region) (n += 1), (sx += at.get(j).x), (sy += at.get(j).y);
		return n ? Math.hypot(p.x - sx / n, p.y - sy / n) * 0.12 : 0;
	};
	const list = [...members];
	let best = Infinity, kept = null;
	const keep = () => {
		const e = energy(mine);
		if (e < best) (best = e), (kept = new Map(at));
	};
	const settle = (all) => (at.clear(), grid.clear(), all.forEach((p, i) => put(i, p.x, p.y)));
	const anneal = (steps, hot) => { for (let s = 0; s < steps; s++) {
		const t = hot * (1 - s / steps) ** 2 + 0.02;
		const i = list[Math.floor(rnd() * list.length)], p = at.get(i);
		let x, y;
		if (rnd() < 0.5 && of[i].length) {
			// Next to a neighbour, where its exit says.
			const l = of[i][Math.floor(rnd() * of[i].length)], j = l.a === i ? l.b : l.a, q = at.get(j), d = (l.a === i ? l.back : l.out) ?? { x: Math.round(rnd() * 2 - 1), y: Math.round(rnd() * 2 - 1) };
			const far = rnd() < 0.8 ? 1 : 2;
			(x = q.x + Math.round(d.x * 0.9 + 0) * far), (y = q.y + Math.round(d.y) * far);
		} else (x = p.x + Math.round((rnd() * 2 - 1) * 3)), (y = p.y + Math.round((rnd() * 2 - 1) * 3));
		if (x === p.x && y === p.y) continue;
		const other = grid.get(key(x, y));
		const some = other === undefined ? of[i] : [...new Set([...of[i], ...of[other]])];
		const before = energy(some) + heart(i) + (other === undefined ? 0 : heart(other));
		grid.delete(key(p.x, p.y));
		if (other !== undefined) put(other, p.x, p.y);
		put(i, x, y);
		const change = energy(some) + heart(i) + (other === undefined ? 0 : heart(other)) - before;
		if (change > 0 && rnd() > Math.exp(-change / t)) {
			grid.delete(key(x, y));
			if (other !== undefined) put(other, x, y);
			put(i, p.x, p.y);
		}
		if (s % 2000 === 0 || s === steps - 1) keep();
	} };
	// One room at a time cannot bring a stray group home: these move together. A group is a region,
	// or what hangs off the rest by one passage.
	const groups = [...new Set(list.map((i) => rooms[i].region))].map((g) => list.filter((i) => rooms[i].region === g));
	for (const cut of mine) {
		const seen = new Set([cut.a]), todo = [cut.a];
		while (todo.length) for (const l of of[todo.pop()]) if (l !== cut) for (const j of [l.a, l.b]) if (!seen.has(j)) seen.add(j), todo.push(j);
		if (!seen.has(cut.b)) groups.push(seen.size * 2 > list.length ? list.filter((i) => !seen.has(i)) : [...seen]);
	}
	const together = () => {
		for (const g of groups) {
			if (g.length === list.length) continue;
			const own = new Set(g), from = new Map(at), out = mine.filter((l) => own.has(l.a) !== own.has(l.b));
			const tries = [];
			for (let dx = -40; dx <= 40; dx++) for (let dy = -40; dy <= 40; dy++) {
				if (g.some((i) => { const on = grid.get(key(from.get(i).x + dx, from.get(i).y + dy)); return on !== undefined && !own.has(on); })) continue;
				let c = 0;
				for (const l of out) {
					const a = from.get(l.a), b = from.get(l.b), s = own.has(l.b) ? 1 : -1, x = b.x - a.x + s * dx, y = b.y - a.y + s * dy;
					c += Math.hypot(x, y) * (NEAR + 1.5) + aim(l.out, x, y, 1) + (l.back ? aim(l.back, -x, -y, 1) : 0);
				}
				tries.push([c, dx, dy]);
			}
			let low = energy(mine), use = from;
			for (const [, dx, dy] of tries.sort((a, b) => a[0] - b[0]).slice(0, 12)) {
				const to = new Map(from);
				for (const i of g) to.set(i, { x: from.get(i).x + dx, y: from.get(i).y + dy });
				settle(to);
				const e = energy(mine);
				if (e < low - 1e-6) (low = e), (use = to);
			}
			settle(use);
		}
	};
	// Rows and columns nothing stands in are closed up.
	const close = () => {
		const to = new Map([...at].map(([i, p]) => [i, { ...p }]));
		for (const c of ["x", "y"]) {
			const used = [...new Set([...to.values()].map((p) => p[c]))].sort((a, b) => a - b);
			for (const p of to.values()) p[c] = used.indexOf(p[c]);
		}
		settle(to);
	};
	anneal(list.length * STEPS, 5);
	for (let k = 0; k < 4; k++) {
		settle(kept), together(), close(), keep(), settle(kept);
		anneal(list.length * STEPS / 5, 1.2);
	}
	settle(kept), close();
	let right = 0, ways = 0;
	for (const l of mine) for (const [d, a, b] of [[l.out, l.a, l.b], [l.back, l.b, l.a]]) {
		if (!d || l.vertical) continue;
		const p = at.get(a), q = at.get(b), dx = q.x - p.x, dy = q.y - p.y;
		ways += 1;
		if ((d.x * dx + d.y * dy) / (Math.hypot(dx, dy) * Math.hypot(d.x, d.y)) > 0.9) right += 1;
	}
	return { at: new Map(at), score: energy(mine), crossings: crossings(mine) / 2, right, ways };
}

const places = {};
const done = [];
for (let k = 0; k < parts; k++) {
	const members = new Set(rooms.map((_, i) => i).filter((i) => part[i] === k));
	let best = null;
	for (let s = 1; s <= SEEDS; s++) {
		const r = arrange(members, s * 7919);
		if (!best || r.score < best.score) best = r;
	}
	const w = Math.max(...[...best.at.values()].map((p) => p.x)) + 1, h = Math.max(...[...best.at.values()].map((p) => p.y)) + 1;
	done.push({ at: best.at, w, h });
	console.log(`${members.size} rooms from ${rooms[[...members][0]].id}: ${w} by ${h}, ${best.crossings} crossings, ${best.right} of ${best.ways} compass exits go the way they say`);
}
// The largest part first, the others in columns beside it, no taller than it is.
done.sort((a, b) => b.w * b.h - a.w * a.h);
const tall = Math.max(...done.map((d) => d.h));
let left = 0, top = 0, wide = 0;
for (const d of done) {
	if (top && top + d.h > tall) (left += wide + 1), (top = wide = 0);
	for (const [i, p] of d.at) places[rooms[i].id] = [p.x + left, p.y + top];
	(top += d.h + 1), (wide = Math.max(wide, d.w));
}
writeFileSync(process.env.OUT ?? join(cab, "src/zork/layout.ts"), `/** Generated by scripts/zork-layout.mjs from the exits: column and row for each room. Do not edit; people move rooms in zork/map.yml. */
export const LAYOUT: Record<string, [number, number]> = {
${rooms.map((r) => `\t${JSON.stringify(r.id)}: [${places[r.id].join(", ")}],`).join("\n")}
};
`);
