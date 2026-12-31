<script>
	/**
	 * Zork's map (packages/cabinet/ZORK-MAP.md): the rooms and exits of its source, with the game
	 * being played read out of memory over them. It draws itself as you play: a room once you have
	 * been in it, and an exit whose other end you have not seen as a stub. "Show everything" draws
	 * the lot, and who is where. A passage leaves a room by one way and enters the next by the way
	 * back, so Zork's bends are drawn as bends.
	 */
	import { BOX, CELL, centre, curve, port } from '@wwsff/cabinet/zork';
	import Outline from './Outline.svelte';
	import HeightBar from './HeightBar.svelte';
	import { pdp10 } from './pdp10.svelte.js';
	import { FLAGS, NOTES, PASSAGES, REGIONS, ROOMS, THINGS, ZorkMapState, wayWord } from './zork-map.svelte.js';
	import CraftSpaceView from './craftspace/CraftSpaceView.svelte';
	import { zorkSpace } from './zork-space.js';

	/** @type {{ move?: (id: string, to: string | number) => void }} */
	let { move } = $props();

	const map = new ZorkMapState();
	let everything = $state(false);
	/** Drawn as a CraftSpace (packages/craftspace/MAPS.md) instead: rooms you pan, zoom and fly between. Kept in this browser. */
	const AS_SPACE = 'zork-map-space';
	let asSpace = $state(globalThis.localStorage?.getItem(AS_SPACE) === 'on');
	$effect(() => globalThis.localStorage?.setItem(AS_SPACE, asSpace ? 'on' : 'off'));
	/** The rooms as a space, made once, where Zork Map has them. */
	const space = zorkSpace(map);
	let arranging = $state(false);
	/** The room the details are about; null for the one you are in. @type {string | null} */
	let picked = $state(null);
	let copied = $state('');

	const z = $derived(pdp10.zork);
	const here = $derived(z?.here?.id ?? null);
	const been = $derived(new Set([...(z?.rooms.filter((r) => r.seen).map((r) => r.id) ?? []), ...(here ? [here] : [])]));
	const shown = $derived([...ROOMS.values()].filter((r) => everything || been.has(r.id)));
	const summary = $derived(here ? `${ROOMS.get(here)?.name || here} · been in ${been.size} of ${ROOMS.size} rooms` : '');
	const isShown = (/** @type {string} */ id) => everything || been.has(id);
	/**
	 * What the space shows: a new test each time you enter a room, so the space sees the change.
	 * A test that only reads `been` inside itself would be the same function forever.
	 */
	const spaceVisible = $derived.by(() => {
		const rooms = been;
		return everything ? null : (/** @type {{ id: string }} */ t) => rooms.has(t.id);
	});
	const about = $derived(ROOMS.get((picked && isShown(picked) ? picked : here) ?? '') ?? null);

	/** Open, shut, or not known: a flag read from the game, or as it starts. A routine decides FROBOZZ's. @param {import('@wwsff/cabinet/zork').DungeonExit} e */
	function lets(e) {
		if (!e.to) return false;
		if (e.door) return z?.doors[e.door] ?? null;
		if (e.flag === 'FROBOZZ' || (e.flag && e.code)) return null;
		if (e.flag) return z?.flags[e.flag] ?? e.starts ?? false;
		return true;
	}
	/** @param {import('@wwsff/cabinet/zork').DungeonExit} e */
	const kind = (e) => (e.door ? 'door' : e.flag ? 'asks' : 'plain');

	const lines = $derived(
		PASSAGES.flatMap((p) => {
			const [from, to] = [isShown(p.from), isShown(p.to)];
			if (from && to) {
				const c = curve(p, map.at(p.from), map.at(p.to));
				const e = p.out;
				return [{ id: p.id, ...c, kind: kind(e), open: lets(e), oneWay: !p.back && p.from !== p.to, stub: false }];
			}
			const e = from ? p.out : to ? p.back : null;
			if (!e) return [];
			const at = map.at(from ? p.from : p.to);
			const { p: s, d } = port(at, e.way, { x: at.x + 1, y: at.y - 1 });
			const end = { x: s.x + d.x * 20, y: s.y + d.y * 20 };
			return [{ id: p.id, d: `M${s.x},${s.y}L${end.x},${end.y}`, mid: end, end, angle: 0, kind: kind(e), open: lets(e), oneWay: false, stub: true }];
		})
	);
	const lights = $derived(new Map(z?.rooms.map((r) => [r.id, r]) ?? []));
	/** Dark now, by the game's own rule; as the source has it for a room not in its memory yet. @param {import('@wwsff/cabinet/zork').DungeonRoom} r */
	const dark = (r) => !(lights.get(r.id)?.lit ?? r.bits.includes('LIGHT'));
	/** The light in a room, in words. @param {import('@wwsff/cabinet/zork').DungeonRoom} r */
	function lightIn(r) {
		const by = lights.get(r.id)?.litBy;
		return by ? `Lit by the ${by}. ` : dark(r) ? (r.id === here ? 'It is dark: you may be eaten by a grue. ' : 'Dark without a light. ') : '';
	}
	/** Who is where, but for you: only when everything is shown. @type {Record<string, string[]>} */
	const people = $derived.by(() => {
		/** @type {Record<string, string[]>} */
		const out = {};
		if (everything && z) for (const v of [...z.villains.map((x) => ({ ...x, id: x.name })), ...z.actors.filter((a) => !a.winner)]) if (v.roomId) (out[v.roomId] ??= []).push(v.name);
		return out;
	});

	/** A name in at most two lines. @param {string} name */
	function wrap(name) {
		if (name.length <= 16) return [name];
		const words = name.split(' ');
		let first = '';
		while (words.length && (!first || first.length + words[0].length < Math.max(15, name.length / 2))) first += `${first ? ' ' : ''}${words.shift()}`;
		const second = words.join(' ');
		return second ? [first, second.length > 18 ? `${second.slice(0, 17)}…` : second] : [first];
	}
	const alike = new Set([...ROOMS.values()].map((r) => r.name).filter((n, i, all) => all.indexOf(n) !== i));

	/** What the window shows, in the map's own units. */
	let view = $state({ x: 0, y: 0, w: 900 });
	let size = $state({ w: 900, h: 520 });
	const tall = $derived((view.w * size.h) / size.w);
	/** @param {string} id */
	function lookAt(id) {
		const c = centre(map.at(id));
		view.x = c.x - view.w / 2;
		view.y = c.y - tall / 2;
	}
	function lookAtAll() {
		const at = shown.map((r) => centre(map.at(r.id)));
		if (!at.length) return;
		const [x0, x1, y0, y1] = [Math.min(...at.map((p) => p.x)) - CELL.w, Math.max(...at.map((p) => p.x)) + CELL.w, Math.min(...at.map((p) => p.y)) - CELL.h, Math.max(...at.map((p) => p.y)) + CELL.h];
		view.w = Math.max(500, x1 - x0, ((y1 - y0) * size.w) / size.h);
		view.x = (x0 + x1 - view.w) / 2;
		view.y = (y0 + y1 - (view.w * size.h) / size.w) / 2;
	}
	/** About a point of the map, or the middle. @param {number} by @param {{ x: number, y: number }} [p] */
	function zoom(by, p = { x: view.x + view.w / 2, y: view.y + tall / 2 }) {
		const w = Math.min(9000, Math.max(300, view.w * by));
		const k = w / view.w;
		view = { x: p.x - (p.x - view.x) * k, y: p.y - (p.y - view.y) * k, w };
	}
	// Keep the player in sight: only when they walk somewhere the window doesn't show.
	let last = '';
	$effect(() => {
		if (!here || here === last) return;
		const c = centre(map.at(here));
		const inside = c.x > view.x + CELL.w / 2 && c.x < view.x + view.w - CELL.w / 2 && c.y > view.y + CELL.h / 2 && c.y < view.y + tall - CELL.h / 2;
		if (!last || !inside) lookAt(here);
		last = here;
		picked = null;
	});

	/** The map's height as dragged, kept in this browser; null for its own. The top stays put. */
	const HEIGHT = 'zork-map-height';
	let height = $state(/** @type {number | null} */ (Number(globalThis.localStorage?.getItem(HEIGHT)) || null));
	/** @type {HTMLElement | undefined} */
	let frame = $state();
	function keepHeight() {
		try {
			if (height) localStorage.setItem(HEIGHT, String(height));
			else localStorage.removeItem(HEIGHT);
		} catch {
			/* Storage full or forbidden: it forgets. */
		}
	}

	/** @type {SVGSVGElement | undefined} */
	let svg = $state();
	/** @type {{ id: string | null, x: number, y: number, moved: boolean } | null} */
	let drag = null;
	/** @param {PointerEvent | WheelEvent} e */
	const spot = (e) => {
		const box = /** @type {SVGSVGElement} */ (svg).getBoundingClientRect();
		return { x: view.x + ((e.clientX - box.left) / box.width) * view.w, y: view.y + ((e.clientY - box.top) / box.height) * tall };
	};
	/** @param {PointerEvent} e */
	function down(e) {
		if (e.button) return;
		const id = /** @type {Element} */ (e.target).closest('[data-room]')?.getAttribute('data-room') ?? null;
		const p = spot(e);
		const c = id ? centre(map.at(id)) : { x: 0, y: 0 };
		drag = { id, x: p.x - c.x, y: p.y - c.y, moved: false };
		svg?.setPointerCapture(e.pointerId);
	}
	/** @param {PointerEvent} e */
	function over(e) {
		if (!drag) return;
		const p = spot(e);
		if (drag.id && arranging) {
			map.move(drag.id, (p.x - drag.x) / CELL.w, (p.y - drag.y) / CELL.h);
			drag.moved = true;
			return;
		}
		const from = drag.id ? { x: drag.x + centre(map.at(drag.id)).x, y: drag.y + centre(map.at(drag.id)).y } : drag;
		if (!drag.moved && Math.hypot(p.x - from.x, p.y - from.y) < (view.w / size.w) * 4) return;
		view.x -= p.x - from.x;
		view.y -= p.y - from.y;
		drag.moved = true;
	}
	function up() {
		if (drag?.id && !drag.moved) picked = drag.id;
		if (drag?.id && arranging && drag.moved) map.save();
		drag = null;
	}
	/** A pinch, or Control and the wheel; the wheel alone scrolls the page. @param {SVGSVGElement} el */
	function pinches(el) {
		const wheel = (/** @type {WheelEvent} */ e) => {
			if (!e.ctrlKey && !e.metaKey) return;
			e.preventDefault();
			zoom(Math.exp(e.deltaY / 200), spot(e));
		};
		el.addEventListener('wheel', wheel, { passive: false });
		return () => el.removeEventListener('wheel', wheel);
	}
	/** The arrow keys go to the nearest room that way; with "Move rooms" on and Shift, they move it. @param {KeyboardEvent} e */
	function keys(e) {
		const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
		if (e.key === '+' || e.key === '=') zoom(0.8);
		else if (e.key === '-') zoom(1.25);
		else if (d && about) {
			const a = map.at(about.id);
			if (arranging && e.shiftKey) {
				map.move(about.id, a.x + d[0] / 2, a.y + d[1] / 2);
				map.save();
			} else {
				const near = shown
					.filter((r) => r.id !== about.id)
					.map((r) => {
						const p = map.at(r.id);
						const along = (p.x - a.x) * d[0] + (p.y - a.y) * d[1];
						const off = Math.abs((p.x - a.x) * d[1]) + Math.abs((p.y - a.y) * d[0]);
						return { id: r.id, along, n: along + off * 2 };
					})
					.filter((r) => r.along > 0)
					.sort((p, q) => p.n - q.n)[0];
				if (near) {
					picked = near.id;
					lookAt(near.id);
				}
			}
		} else return;
		e.preventDefault();
	}

	/** Watch while the panel is open. */
	function watched() {
		pdp10.watch('zork-map', { zork: true });
		return () => pdp10.watch('zork-map', null);
	}
	/** @param {string} way */
	const go = (way) => pdp10.type(`${wayWord(way)}\r`);
	async function copyMoves() {
		await navigator.clipboard.writeText(map.yaml);
		copied = 'Copied, for packages/cabinet/zork/map.yml';
		setTimeout(() => (copied = ''), 4000);
	}
	/** Things here now if the game's memory has them, or where the source put them. @param {string} id */
	function thingsIn(id) {
		if (!z || !been.has(id)) return (ROOMS.get(id)?.things ?? []).map((t) => THINGS.get(t)?.name ?? t);
		if (id === here) return z.here?.objects ?? [];
		return z.things.filter((t) => t.roomId === id).map((t) => t.name);
	}
</script>

<Outline id="pdp10-zork-map" {move} opened title="Zork's map" hint="The dungeon, drawn as you find it, from the game's source and its memory" {summary} resize={false}>
	<div class="zork-map" {@attach watched}>
		<p class="bar">
			<button type="button" onclick={() => zoom(0.8)} aria-label="Closer" title="Closer">+</button>
			<button type="button" onclick={() => zoom(1.25)} aria-label="Further" title="Further">−</button>
			<button type="button" disabled={!here} onclick={() => here && ((picked = null), lookAt(here))}>Find me</button>
			<button type="button" onclick={lookAtAll}>Whole map</button>
			<label title="Every room, thing and passage, and who is where. It gives the game away"><input type="checkbox" bind:checked={everything} /> Show everything</label>
			<label title="Drag a room to a better place. Kept in this browser"><input type="checkbox" bind:checked={arranging} /> Move rooms</label>
			<label title="The rooms as a CraftSpace: pan and zoom, a room's pie gives its exits by direction, and your avatar flies ahead of the game while the gold one stays where you are in it"><input type="checkbox" bind:checked={asSpace} /> As a space</label>
			{#if map.count}
				<button type="button" onclick={copyMoves} title="The places of the rooms you moved, as YAML for map.yml">Copy the moves</button>
				<button type="button" onclick={() => map.reset()}>Put them back</button>
			{/if}
			<span role="status">{copied}</span>
		</p>
		{#if !shown.length}
			<p class="note">{pdp10.running ? 'The map starts when Zork is at its prompt.' : 'The KA10 is not running.'}</p>
		{/if}
		{#if asSpace && shown.length}
			<CraftSpaceView
				id="zork-rooms"
				things={space.things}
				initial={space.initial}
				facet=""
				facets={['region', 'bits']}
				height="520px"
				visible={spaceVisible}
				onopen={(t) => (picked = t.id)}
				map={{ compass: true, here, hereName: 'you, in Zork', follow: true }}
			/>
		{/if}
		<div class="frame" hidden={!shown.length || asSpace} bind:this={frame} style:height={height ? `${height}px` : null} bind:clientWidth={null, (w) => w && (size.w = w)} bind:clientHeight={null, (h) => h && (size.h = h)}>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<svg
				bind:this={svg}
				class={{ arranging }}
				viewBox="{view.x} {view.y} {view.w} {tall}"
				role="group"
				tabindex="0"
				aria-label="Zork's map. Arrow keys go from room to room, plus and minus zoom; the room's details are below"
				onpointerdown={down}
				onpointermove={over}
				onpointerup={up}
				onpointercancel={() => (drag = null)}
				onkeydown={keys}
				{@attach pinches}
			>
				<defs>
					<marker id="zork-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8z" /></marker>
				</defs>
				{#each lines as l (l.id)}
					<path class={['way', l.kind, { shut: l.open === false, stub: l.stub }]} d={l.d} marker-end={l.oneWay ? 'url(#zork-arrow)' : undefined} />
					{#if l.stub}<circle class="unknown" cx={l.end.x} cy={l.end.y} r="3" />
					{:else if l.kind !== 'plain'}<circle class={['gate', l.kind, { shut: l.open === false, unsure: l.open === null }]} cx={l.mid.x} cy={l.mid.y} r="5" />{/if}
				{/each}
				{#each shown as r (r.id)}
					{@const c = centre(map.at(r.id))}
					{@const name = wrap(r.name || r.id)}
					<g data-room={r.id} class={['room', { here: r.id === here, picked: r.id === about?.id, unseen: !been.has(r.id), dark: dark(r) }]} style:--region={REGIONS[r.region]?.colour} transform="translate({c.x} {c.y})">
						<title>{r.name || r.id}{alike.has(r.name) ? `, ${r.id}` : ''}: {REGIONS[r.region]?.name}{dark(r) ? ', dark' : ''}</title>
						<rect x={-BOX.w / 2} y={-BOX.h / 2} width={BOX.w} height={BOX.h} rx="6" />
						{#each name as line, i (i)}<text y={(i - (name.length - 1) / 2) * 12 + 4}>{line}</text>{/each}
						{#if alike.has(r.name)}<text class="id" y={BOX.h / 2 - 3}>{r.id}</text>{/if}
						{#if people[r.id]}<text class="who" y={BOX.h / 2 + 12}>{people[r.id].join(', ')}</text>{/if}
						{#if r.id === here}<text class="you" y={-BOX.h / 2 - 5}>you are here</text>{/if}
					</g>
				{/each}
			</svg>
		</div>
		{#if shown.length}<HeightBar title="the map" of={() => frame} bind:height least={120} onset={keepHeight} />{/if}
		{#if about}
			<section class="about" aria-label="About {about.name || about.id}">
				<h4><span class="swatch" style:background={REGIONS[about.region]?.colour}></span>{about.name || about.id} <span class="note">{about.id} · {REGIONS[about.region]?.name}</span></h4>
				{#if NOTES[about.id]}<p>{NOTES[about.id]}</p>{/if}
				<ul class="ways">
					{#each about.exits as e, i (i)}
						{@const open = lets(e)}
						<li class:shut={open === false}>
							{#if about.id === here}<button type="button" onclick={() => go(e.way)} title="Type {wayWord(e.way)} to Zork">{wayWord(e.way)}</button>{:else}<b>{wayWord(e.way)}</b>{/if}
							{#if !e.to}{e.says || 'no way'}
							{:else}
								{#if isShown(e.to)}<button type="button" class="link" onclick={() => ((picked = e.to ?? null), lookAt(e.to ?? ''))}>{ROOMS.get(e.to)?.name || e.to}</button>{:else}<i>somewhere you have not been</i>{/if}
								{#if e.door}<span class="note">by the {THINGS.get(e.door)?.name}, {open === null ? 'not read yet' : open ? 'open' : 'closed'}</span>
								{:else if e.flag === 'FROBOZZ'}<span class="note">{e.code} decides</span>
								{:else if e.flag}<span class="note">when {FLAGS[e.flag]} ({e.flag}){open === null ? '' : open ? ': yes' : ': no'}</span>{/if}
							{/if}
						</li>
					{:else}<li>No way out that the map knows.</li>
					{/each}
				</ul>
				{#if thingsIn(about.id).length}<p><b>{been.has(about.id) ? 'Here' : 'Here at the start'}:</b> {thingsIn(about.id).join(', ')}</p>{/if}
				<p class="note">{about.value ? `${about.value} points for getting here. ` : ''}{about.bits.includes('SACRED') ? 'The thief never comes here. ' : ''}{lightIn(about)}{about.code ? `Its routine is ${about.code}. ` : ''}DUNG 356, line {about.line}.</p>
			</section>
		{/if}
		<p class="key note">
			<span><span class="line"></span> a passage</span> <span><span class="dot door"></span> a door</span> <span><span class="dot asks"></span> asks a question first</span> <span><span class="dot shut"></span> shut now</span> <span>▸ one way only</span> <span><span class="dim"></span> dark now</span> <span>a short line: not tried yet</span>
		</p>
	</div>
</Outline>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 0.7rem;
		align-items: center;
		margin: 0.2rem 0 0.5rem;
	}
	.frame {
		height: min(34rem, 70vh);
		border: 1px solid color-mix(in srgb, currentColor 35%, transparent);
		border-radius: 6px;
		overflow: hidden;
	}
	.frame[hidden] {
		display: none;
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
		cursor: grab;
		touch-action: none;
		user-select: none;
	}
	.way {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		opacity: 0.75;
	}
	.way.shut {
		stroke-dasharray: 5 4;
		opacity: 0.55;
	}
	marker path {
		fill: currentColor;
	}
	.unknown {
		fill: none;
		stroke: currentColor;
		opacity: 0.7;
	}
	.gate,
	.dot {
		--gate: #4a4;
		fill: var(--gate);
		stroke: currentColor;
	}
	.gate.asks {
		--gate: #e8b339;
	}
	.gate.shut {
		--gate: #c33;
	}
	.gate.unsure {
		--gate: #888;
	}
	.room {
		cursor: pointer;
	}
	.arranging .room {
		cursor: move;
	}
	.room rect {
		fill: color-mix(in srgb, var(--region) 80%, white);
		stroke: #0006;
		stroke-width: 1.5;
		transition: fill 0.4s;
	}
	/* Dark, and still easy to read: the region's colour shows through, under white letters. */
	.room.dark rect {
		fill: color-mix(in srgb, var(--region) 38%, black);
		stroke: color-mix(in srgb, var(--region) 70%, black);
	}
	.room.unseen {
		opacity: 0.6;
	}
	.room.picked rect {
		stroke: currentColor;
		stroke-width: 3;
	}
	.room.here rect {
		stroke: #ff5;
		stroke-width: 4;
	}
	.room text {
		fill: #111;
		font: 600 11px system-ui, sans-serif;
		text-anchor: middle;
	}
	.room.dark text {
		fill: #fff;
	}
	.room .id {
		font: 8px ui-monospace, monospace;
	}
	.room .you,
	.room .who {
		fill: currentColor;
	}
	.room .you {
		fill: #ff5;
	}
	h4,
	.about p {
		margin: 0.4rem 0 0.2rem;
	}
	.swatch {
		display: inline-block;
		width: 0.8em;
		height: 0.8em;
		margin-right: 0.4em;
		border-radius: 3px;
	}
	.note {
		opacity: 0.75;
		font-weight: normal;
	}
	.ways {
		margin: 0.2rem 0;
		padding: 0;
		list-style: none;
	}
	.ways li {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.6rem;
		align-items: baseline;
		margin: 0.2rem 0;
	}
	.ways li > :first-child {
		min-width: 6.5rem;
	}
	.link {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		text-decoration: underline;
		cursor: pointer;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 1rem;
	}
	.dot,
	.line {
		display: inline-block;
		width: 0.7em;
		height: 0.7em;
		border: 1px solid currentColor;
		border-radius: 50%;
		background: var(--gate);
	}
	.dim {
		display: inline-block;
		width: 1.4em;
		height: 0.8em;
		border: 1px solid #888;
		border-radius: 3px;
		background: #333;
		vertical-align: middle;
	}
	.dot.asks {
		--gate: #e8b339;
	}
	.dot.shut {
		--gate: #c33;
	}
	.line {
		width: 1.6em;
		height: 0;
		border-radius: 0;
		vertical-align: middle;
	}
</style>
