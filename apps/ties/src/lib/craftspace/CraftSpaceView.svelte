<script>
	// CraftSpace in a page (packages/craftspace): a collection of things as pictures on a plane,
	// arranged by magnets and the world's physics, and moved by hand.
	//
	// - Drag a thing to move it; let go with a flick and it flies. Click it to open it;
	//   shift-click to select it (or deselect it).
	// - Focus (packages/craftspace/src/focus.ts): things near the pointer come into focus, the
	//   nearest most, and fade when it moves on; selected things stay in focus. A label shows as
	//   much as its thing's focus: none or a faint short one, up to the whole title, large and
	//   opaque.
	// - Drag a magnet (a labeled ring) to move what it pulls. Drag the background to pan, and
	//   use the wheel or a pinch to zoom. Double click the background to fit everything in view.
	// - The bar: magnets for a facet's values, a search that adds a magnet, and the world's
	//   actions and forces.
	//
	// The arrangement is kept in this browser under `id`, so the space opens as it was left;
	// `initial` is the arrangement to start from when there is none.
	//
	// Far away a thing is a square of its picture's average color; nearer, its picture; near
	// enough, its title too.
	import { onMount } from 'svelte';
	import { Focus, labelFor, Space } from '@wwsff/craftspace';

	/** @typedef {import('@wwsff/craftspace').Thing} Thing */
	/** @typedef {import('@wwsff/craftspace').Arrangement} Arrangement */

	/**
	 * @type {{ things: Thing[], id: string, facet?: string, facets?: string[], initial?: Arrangement | null, onopen?: (t: Thing) => void, height?: string }}
	 */
	let { things, id, facet = 'machine', facets = ['machine', 'system', 'topic', 'year', 'by', 'folder'], initial = null, onopen, height = '480px' } = $props();

	const KEY = `craftspace:${id}`;
	/** @type {HTMLCanvasElement} */
	let canvas;
	/** @type {HTMLDivElement} */
	let box;
	let chosen = $state(facet);
	let search = $state('');
	let gravity = $state(false);
	let swirl = $state(false);
	let fizz = $state(false);
	let crystal = $state(false);
	let count = $state(0);
	let settledNote = $state('');

	/** @type {Space} */
	let space;
	const focus = new Focus();
	const cam = { x: 0, y: 0, scale: 1 };
	let W = 0;
	let H = 0;
	let dpr = 1;
	let running = false;
	let idleFrames = 0;

	/** Pictures by URL: the image when it has loaded, and its average color. */
	/** @type {Map<string, { img: HTMLImageElement, ok: boolean, color: string }>} */
	const pictures = new Map();
	/** @param {string} url */
	function picture(url) {
		let p = pictures.get(url);
		if (p) return p;
		const img = new Image();
		const entry = { img, ok: false, color: '#556' };
		pictures.set(url, entry);
		img.decoding = 'async';
		img.onload = () => {
			entry.ok = true;
			try {
				const c = document.createElement('canvas');
				c.width = c.height = 1;
				const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
				g.drawImage(img, 0, 0, 1, 1);
				const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
				entry.color = `rgb(${r},${gg},${b})`;
			} catch {}
			wake();
		};
		img.src = url;
		return entry;
	}

	function save() {
		try {
			localStorage.setItem(KEY, JSON.stringify(space.arrangement()));
		} catch {}
	}

	function load() {
		space = new Space(things, { baseSize: 64 });
		count = things.length;
		let arr = null;
		try {
			arr = JSON.parse(localStorage.getItem(KEY) ?? 'null');
		} catch {}
		arr ??= initial;
		if (arr?.version === 1) {
			space.restore(arr);
			readWorld();
		} else space.magnetsFor(chosen);
		fit();
		wake();
	}

	/** The toggles from the world, after a restore. */
	function readWorld() {
		gravity = !!space.world.gravity.y;
		swirl = !!space.world.swirl.strength;
		fizz = !!space.world.fizz;
		crystal = space.aggregate.on;
	}

	function fit() {
		if (!space || !W || !H) return;
		const b = space.bounds();
		const w = b.x1 - b.x0 || 1;
		const h = b.y1 - b.y0 || 1;
		cam.scale = Math.min(W / w, H / h) * 0.9;
		cam.x = (b.x0 + b.x1) / 2;
		cam.y = (b.y0 + b.y1) / 2;
	}

	/** @param {number} sx @param {number} sy */
	const toWorld = (sx, sy) => ({ x: (sx - W / 2) / cam.scale + cam.x, y: (sy - H / 2) / cam.scale + cam.y });

	function wake() {
		idleFrames = 0;
		if (running) return;
		running = true;
		requestAnimationFrame(frame);
	}

	function frame() {
		if (!space) return void (running = false);
		let fastest = 0;
		for (let i = 0; i < 3; i++) fastest = Math.max(fastest, space.step());
		const fading = focus.step();
		draw();
		const moving = fastest > space.o.restSpeed || drag || fading || space.world.fizz || space.world.swirl.strength || space.world.wind.x || space.world.wind.y;
		idleFrames = moving ? 0 : idleFrames + 1;
		if (idleFrames > 20) {
			running = false;
			settledNote = 'settled';
			save();
			return;
		}
		settledNote = '';
		requestAnimationFrame(frame);
	}

	function draw() {
		const g = canvas.getContext('2d');
		if (!g) return;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.fillStyle = '#14161c';
		g.fillRect(0, 0, W, H);
		g.save();
		g.translate(W / 2, H / 2);
		g.scale(cam.scale, cam.scale);
		g.translate(-cam.x, -cam.y);
		const w = space.world.walls;
		if (w.on) {
			g.strokeStyle = '#445';
			g.lineWidth = 2 / cam.scale;
			g.strokeRect(w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0);
		}
		for (const m of space.magnets) {
			g.beginPath();
			g.arc(m.position.x, m.position.y, 18 / cam.scale, 0, 2 * Math.PI);
			g.strokeStyle = m.params.enabled ? '#ff4fd8' : '#666';
			g.lineWidth = 4 / cam.scale;
			g.stroke();
		}
		for (const b of space.bodies) {
			const s = b.size;
			const px = s * cam.scale;
			const x = b.x - s / 2;
			const y = b.y - s / 2;
			const url = b.thing.pictures[0]?.url;
			const p = url ? picture(url) : null;
			if (px < 6 || !p?.ok) {
				g.fillStyle = p?.color ?? '#556';
				g.fillRect(x, y, s, s);
			} else {
				const iw = p.img.naturalWidth || 1;
				const ih = p.img.naturalHeight || 1;
				const k = Math.min(s / iw, s / ih);
				g.drawImage(p.img, b.x - (iw * k) / 2, b.y - (ih * k) / 2, iw * k, ih * k);
			}
			const fw = b === drag?.body ? 1 : focus.weight(b.thing.id);
			if (fw > 0.15) {
				g.strokeStyle = `rgba(255,233,79,${fw})`;
				g.lineWidth = (1 + 3 * fw) / cam.scale;
				g.strokeRect(x - 2 / cam.scale, y - 2 / cam.scale, s + 4 / cam.scale, s + 4 / cam.scale);
			}
			if (b.stuck && space.aggregate.on) {
				g.strokeStyle = '#7fd4ff';
				g.lineWidth = 1.5 / cam.scale;
				g.strokeRect(x, y, s, s);
			}
		}
		g.restore();
		// Labels in screen space, so they stay readable at any zoom, each as much as its focus.
		// A thing big on the screen gets a faint label of its own; the most focused are drawn last,
		// on top.
		g.textAlign = 'center';
		const labeled = [];
		for (const b of space.bodies) {
			const px = b.size * cam.scale;
			let w = focus.weight(b.thing.id);
			if (b === drag?.body) w = 1;
			if (px >= 90) w = Math.max(w, 0.2);
			const l = labelFor(b.thing.title, w);
			if (l) labeled.push({ b, l, w, px });
		}
		labeled.sort((a, b) => a.w - b.w);
		for (const { b, l, px } of labeled) {
			const sx = (b.x - cam.x) * cam.scale + W / 2;
			const sy = (b.y - cam.y) * cam.scale + H / 2 + px / 2 + l.size + 2;
			g.font = `${Math.round(l.size)}px system-ui, sans-serif`;
			const t = l.text;
			const tw = g.measureText(t).width;
			g.fillStyle = `rgba(0,0,0,${l.background})`;
			g.fillRect(sx - tw / 2 - 4, sy - l.size, tw + 8, l.size + 5);
			g.fillStyle = `rgba(232,232,238,${l.alpha})`;
			g.fillText(t, sx, sy);
		}
		g.font = 'bold 13px system-ui, sans-serif';
		for (const m of space.magnets) {
			const sx = (m.position.x - cam.x) * cam.scale + W / 2;
			const sy = (m.position.y - cam.y) * cam.scale + H / 2 - 24;
			label(g, m.search, sx, sy, 200, '#ff4fd8');
		}
	}

	/** @param {CanvasRenderingContext2D} g @param {string} text @param {number} x @param {number} y @param {number} max @param {string} [color] */
	function label(g, text, x, y, max, color = '#e8e8ee') {
		let t = text;
		while (t.length > 4 && g.measureText(t).width > max) t = t.slice(0, -2);
		if (t !== text) t = t.trimEnd() + '…';
		const w = g.measureText(t).width;
		g.fillStyle = 'rgba(0,0,0,0.6)';
		g.fillRect(x - w / 2 - 3, y - 11, w + 6, 15);
		g.fillStyle = color;
		g.fillText(t, x, y);
	}

	// Pointing.

	/** @type {import('@wwsff/craftspace').Body | undefined} */
	let hover;
	/** @type {{ kind: 'body' | 'magnet' | 'pan', body?: any, magnet?: any, x: number, y: number, ox: number, oy: number, moved: boolean, last: { x: number, y: number, t: number }[], wasPinned?: boolean } | null} */
	let drag = null;
	/** Pointers down, for a pinch. @type {Map<number, { x: number, y: number }>} */
	const pointers = new Map();
	let pinch = 0;

	/** @param {PointerEvent} e */
	function local(e) {
		const r = canvas.getBoundingClientRect();
		return { x: e.clientX - r.left, y: e.clientY - r.top };
	}

	/** @param {PointerEvent} e */
	function down(e) {
		canvas.setPointerCapture(e.pointerId);
		const p = local(e);
		pointers.set(e.pointerId, p);
		if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			pinch = Math.hypot(a.x - b.x, a.y - b.y);
			drag = null;
			return;
		}
		const w = toWorld(p.x, p.y);
		const magnet = space.magnetAt(w, 22 / cam.scale);
		const body = magnet ? undefined : space.bodyAt(w);
		if (magnet) drag = { kind: 'magnet', magnet, x: p.x, y: p.y, ox: magnet.position.x, oy: magnet.position.y, moved: false, last: [] };
		else if (body) {
			drag = { kind: 'body', body, x: p.x, y: p.y, ox: body.x, oy: body.y, moved: false, last: [], wasPinned: body.pinned };
			body.pinned = true;
		} else drag = { kind: 'pan', x: p.x, y: p.y, ox: cam.x, oy: cam.y, moved: false, last: [] };
		wake();
	}

	/** @param {PointerEvent} e */
	function move(e) {
		const p = local(e);
		if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
		if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			const d = Math.hypot(a.x - b.x, a.y - b.y);
			if (pinch) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch);
			pinch = d;
			wake();
			return;
		}
		if (!drag) {
			if (!space) return;
			const w = toWorld(p.x, p.y);
			const h = space.bodyAt(w);
			if (h !== hover) {
				hover = h;
				canvas.style.cursor = h ? 'pointer' : 'grab';
			}
			focus.pointAt(space.bodies.map((b) => ({ id: b.thing.id, x: b.x, y: b.y })), w, 140 / cam.scale);
			if (h) focus.raise(h.thing.id, 1);
			wake();
			return;
		}
		const dx = (p.x - drag.x) / cam.scale;
		const dy = (p.y - drag.y) / cam.scale;
		if (Math.hypot(p.x - drag.x, p.y - drag.y) > 4) drag.moved = true;
		if (drag.kind === 'pan') {
			cam.x = drag.ox - dx;
			cam.y = drag.oy - dy;
		} else if (drag.kind === 'magnet') {
			drag.magnet.position = { x: drag.ox + dx, y: drag.oy + dy };
		} else {
			drag.body.x = drag.ox + dx;
			drag.body.y = drag.oy + dy;
			drag.body.home = { x: drag.body.x, y: drag.body.y };
		}
		drag.last.push({ x: p.x, y: p.y, t: e.timeStamp });
		if (drag.last.length > 5) drag.last.shift();
		wake();
	}

	/** @param {PointerEvent} e */
	function up(e) {
		pointers.delete(e.pointerId);
		if (pointers.size < 2) pinch = 0;
		const d = drag;
		drag = null;
		if (!d) return;
		if (d.kind === 'body') {
			d.body.pinned = !!d.wasPinned;
			if (!d.moved) {
				if (e.shiftKey) focus.toggle(d.body.thing.id);
				else if (onopen) onopen(d.body.thing);
			} else if (d.last.length >= 2) {
				// A flick: the speed of the last few moves, kept.
				const a = d.last[0];
				const b = d.last[d.last.length - 1];
				const dt = Math.max(1, b.t - a.t) / 16;
				space.poke(d.body, ((b.x - a.x) / cam.scale / dt) * 0.8, ((b.y - a.y) / cam.scale / dt) * 0.8);
			}
		}
		save();
		wake();
	}

	/** @param {number} sx @param {number} sy @param {number} k */
	function zoomAt(sx, sy, k) {
		const before = toWorld(sx, sy);
		cam.scale = Math.min(20, Math.max(0.02, cam.scale * k));
		const after = toWorld(sx, sy);
		cam.x += before.x - after.x;
		cam.y += before.y - after.y;
	}

	/** @param {WheelEvent} e */
	function wheel(e) {
		e.preventDefault();
		const p = local(/** @type {any} */ (e));
		zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
		wake();
	}

	// The bar.

	function byFacet() {
		space.magnets = [];
		if (chosen) space.magnetsFor(chosen);
		wake();
	}
	function addSearch() {
		const q = search.trim();
		if (!q) return;
		space.addMagnet(q, { x: cam.x, y: cam.y });
		search = '';
		wake();
	}
	function toggleGravity() {
		gravity = !gravity;
		const b = space.bounds();
		const pad = 200;
		space.setWorld(
			gravity
				? { gravity: { x: 0, y: 0.6 }, walls: { on: true, wrap: false, x0: b.x0 - pad, y0: b.y0 - pad, x1: b.x1 + pad, y1: b.y1 + pad, bounce: 0.4 }, mass: 1 }
				: { gravity: { x: 0, y: 0 }, walls: { on: false }, mass: 0 }
		);
		wake();
	}
	function toggleSwirl() {
		swirl = !swirl;
		space.setWorld({ swirl: { x: cam.x, y: cam.y, strength: swirl ? 1.5 : 0, radius: Math.max(400, W / cam.scale) } });
		wake();
	}
	function toggleFizz() {
		fizz = !fizz;
		space.setWorld({ fizz: fizz ? 1.5 : 0 });
		wake();
	}
	function toggleCrystal() {
		crystal = !crystal;
		space.aggregate = { on: crystal, stickiness: 1, magnetSeeds: true };
		if (crystal) {
			if (!fizz) toggleFizz();
			space.scatter();
		} else for (const b of space.bodies) b.stuck = false;
		wake();
	}
	function reset() {
		try {
			localStorage.removeItem(KEY);
		} catch {}
		gravity = swirl = fizz = crystal = false;
		load();
	}

	onMount(() => {
		dpr = window.devicePixelRatio || 1;
		const ro = new ResizeObserver(() => {
			W = box.clientWidth;
			H = box.clientHeight;
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			canvas.style.width = `${W}px`;
			canvas.style.height = `${H}px`;
			if (!space) load();
			else wake();
		});
		ro.observe(box);
		canvas.addEventListener('wheel', wheel, { passive: false });
		return () => {
			ro.disconnect();
			canvas.removeEventListener('wheel', wheel);
			running = false;
		};
	});
</script>

<div class="craftspace">
	<div class="bar">
		<label
			>Magnets for <select bind:value={chosen} onchange={byFacet}>
				<option value="">nothing</option>
				{#each facets as f (f)}<option value={f}>{f}</option>{/each}
			</select></label
		>
		<form onsubmit={(e) => (e.preventDefault(), addSearch())}>
			<input bind:value={search} placeholder="Search magnet" aria-label="Add a magnet for a search" />
		</form>
		<button type="button" title="Kick every thing in a random direction" onclick={() => (space.shake(25), wake())}>Shake</button>
		<button type="button" title="Blow everything away from the middle of the view" onclick={() => (space.explode({ x: cam.x, y: cam.y }, 60, 3000), wake())}>Explode</button>
		<button type="button" title="Throw everything to random places" onclick={() => (space.scatter(), wake())}>Scatter</button>
		<button type="button" title="Line everything up in a grid" onclick={() => (space.grid(), wake())}>Grid</button>
		<button type="button" class:on={gravity} aria-pressed={gravity} title="Gravity down, walls around, big things heavier" onclick={toggleGravity}>Gravity</button>
		<button type="button" class:on={swirl} aria-pressed={swirl} title="A whirlpool at the middle of the view" onclick={toggleSwirl}>Swirl</button>
		<button type="button" class:on={fizz} aria-pressed={fizz} title="A random jiggle on everything" onclick={toggleFizz}>Fizz</button>
		<button type="button" class:on={crystal} aria-pressed={crystal} title="Diffusion-limited aggregation: things wander and stick to what has stuck, growing crystals from the magnets" onclick={toggleCrystal}>Crystal</button>
		<button type="button" title="Fit everything in view" onclick={() => (fit(), wake())}>Fit</button>
		<button type="button" title="Forget this browser's arrangement and start again" onclick={reset}>Reset</button>
		<span class="note">{count} things{settledNote ? `, ${settledNote}` : ''}</span>
	</div>
	<div class="stage" bind:this={box} style:height>
		<canvas
			bind:this={canvas}
			onpointerdown={down}
			onpointermove={move}
			onpointerup={up}
			onpointercancel={up}
			ondblclick={(e) => {
				const p = local(/** @type {any} */ (e));
				if (!space.bodyAt(toWorld(p.x, p.y))) (fit(), wake());
			}}
		></canvas>
	</div>
</div>

<style>
	.craftspace {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
		font-size: 0.85em;
	}
	.bar form {
		display: inline;
	}
	.bar input {
		width: 10em;
	}
	.bar button.on {
		background: #ff4fd8;
		color: #000;
	}
	.note {
		opacity: 0.7;
		margin-left: 4px;
	}
	.stage {
		position: relative;
		width: 100%;
		border-radius: 6px;
		overflow: hidden;
		background: #14161c;
	}
	canvas {
		display: block;
		touch-action: none;
		cursor: grab;
	}
</style>
