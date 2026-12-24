<script>
	/**
	 * Engelbart's mouse and keyset as working 3D models, plugged into a machine. Press keys and
	 * buttons with the pointer or several fingers, or play the keyset with the left hand on
	 * A S D F and the space bar and the mouse's buttons with J K L. Drag the mouse and its wheels
	 * turn, and the machine reads them. `port` says how the machine takes characters and motion
	 * (packages/cabinet/src/engelbart/adapters.ts); without one, what is typed shows here.
	 */
	import { onMount } from 'svelte';
	import { Carry, Chorder, KEYS, LEFT, MIDDLE, RIGHT, SHAPE, WheelMouse, buttonNumber, chordFor, strokeName, textFor } from '@wwsff/cabinet/engelbart';
	import { DESK, EngelbartView, MOUSE_AT } from './engelbart-view.js';

	/** @type {{ port?: import('@wwsff/cabinet/engelbart').Port | null, height?: number }} */
	let { port = null, height = 250 } = $props();

	/** @type {HTMLCanvasElement | undefined} */
	let canvas = $state();
	/** @type {EngelbartView | null} */
	let view = null;
	let problem = $state('');
	let under = $state(false);
	let typed = $state('');
	let said = $state('');
	let pending = $state('');
	let practice = $state(false);
	let goal = $state('');
	let score = $state({ hits: 0, misses: 0 });
	let keys = $state(0);
	let buttons = $state(0);
	let pots = $state.raw({ x: 128, y: 128 });
	let clunked = $state(false);
	let hot = '';
	let dirty = true;

	const mouse = new WheelMouse();
	[mouse.x, mouse.y] = MOUSE_AT;
	const carry = new Carry();

	const chorder = new Chorder((stroke, k) => {
		said = strokeName(stroke);
		const text = textFor(stroke, port ?? { name: '' });
		if (practice && k) {
			if (stroke.kind === 'text' && stroke.text === goal) {
				score.hits++;
				next();
			} else score.misses++;
			return;
		}
		// With no keys a button is the machine's own button too, if it has them.
		if (!k && port?.button) return;
		if (!text) return;
		if (port?.type) port.type(text);
		else typed = text === '\x7f' ? typed.slice(0, -1) : text === '\x17' ? typed.replace(/\S*\s*$/, '') : text === '\x15' ? '' : (typed + text.replace('\r', '\n')).slice(-400);
	});

	function sync() {
		keys = chorder.keys;
		buttons = chorder.buttons;
		pending = strokeName(chorder.pending);
		pots = mouse.read();
		dirty = true;
	}

	function next() {
		const all = 'abcdefghijklmnopqrstuvwxyz';
		let c = goal;
		while (c === goal) c = all[Math.floor(Math.random() * all.length)];
		goal = c;
	}

	/** @param {number} bit @param {boolean} down */
	function press(bit, down) {
		chorder.key(bit, down);
		sync();
	}
	/** @param {number} bit @param {boolean} down */
	function click(bit, down) {
		const was = chorder.buttons & bit;
		chorder.button(bit, down);
		// Held as a shift for the keyset it is not the machine's.
		if (!!was !== down && !chorder.keys && !practice) port?.button?.(buttonNumber(bit), down);
		sync();
	}

	let clunkTimer = 0;
	/** @param {number} dx @param {number} dy millimetres */
	function slide(dx, dy) {
		const x = Math.max(DESK.x0 + 260, Math.min(DESK.x1 - 40, mouse.x + dx));
		const y = Math.max(DESK.y0 + 55, Math.min(DESK.y1 - 50, mouse.y + dy));
		const r = mouse.move(x - mouse.x, y - mouse.y);
		if (r.clunk) {
			clunked = true;
			clearTimeout(clunkTimer);
			clunkTimer = window.setTimeout(() => (clunked = false), 500);
		}
		if (r.dx || r.dy) port?.aim?.(mouse.potX, mouse.potY);
		if (port?.move) {
			const d = carry.take(r.dx, r.dy, port.span ?? { x: 1152, y: 900 });
			if (d.dx || d.dy) port.move(d.dx, d.dy);
		}
		sync();
	}

	/** Each pointer down on the picture, and what it holds. @type {Map<number, { what: string, at: { x: number, y: number } | null, px: number, py: number }>} */
	const held = new Map();
	/** The height the hand holds the mouse at, so it stays under the pointer. */
	const GRIP = 40;

	/** @param {PointerEvent} e */
	function down(e) {
		if (!view || !canvas) return;
		canvas.focus({ preventScroll: true });
		e.preventDefault();
		try {
			canvas.setPointerCapture(e.pointerId);
		} catch {
			// A made-up pointer can't be captured.
		}
		const part = view.pick(e.clientX, e.clientY);
		const [kind, bit] = (part?.id ?? '').split('-');
		const what = kind === 'key' || kind === 'button' ? `${kind}-${bit}` : part?.group === 'mouse' ? (e.shiftKey ? 'twist' : 'mouse') : 'view';
		held.set(e.pointerId, { what, at: view.desk(e.clientX, e.clientY, GRIP), px: e.clientX, py: e.clientY });
		if (kind === 'key') press(Number(bit), true);
		if (kind === 'button') click(Number(bit), true);
	}
	/** @param {PointerEvent} e */
	function moved(e) {
		if (!view || !canvas) return;
		const h = held.get(e.pointerId);
		if (!h) {
			const p = view.pick(e.clientX, e.clientY);
			const is = p && /^(key|button)-/.test(p.id) ? p.id : p?.group === 'mouse' ? 'body' : '';
			canvas.style.cursor = is === 'body' ? 'grab' : is ? 'pointer' : 'default';
			if (is !== hot) {
				hot = is;
				dirty = true;
			}
			return;
		}
		if (h.what === 'mouse') {
			const at = view.desk(e.clientX, e.clientY, GRIP);
			if (at && h.at) slide(at.x - h.at.x, at.y - h.at.y);
			h.at = at;
		} else if (h.what === 'twist') {
			mouse.angle -= (e.clientX - h.px) * 0.01;
			dirty = true;
		} else if (h.what === 'view') {
			view.yaw += (e.clientX - h.px) * 0.006;
			view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + (e.clientY - h.py) * 0.006));
			under = view.pitch < 0;
			dirty = true;
		}
		h.px = e.clientX;
		h.py = e.clientY;
	}
	/** @param {PointerEvent} e */
	function up(e) {
		const h = held.get(e.pointerId);
		held.delete(e.pointerId);
		const [kind, bit] = (h?.what ?? '').split('-');
		if (kind === 'key') press(Number(bit), false);
		if (kind === 'button') click(Number(bit), false);
	}

	/** @type {Record<string, number>} */
	const KEY_OF = { KeyA: 16, KeyS: 8, KeyD: 4, KeyF: 2, Space: 1 };
	/** @type {Record<string, number>} */
	const BUTTON_OF = { KeyJ: LEFT, KeyK: MIDDLE, KeyL: RIGHT };
	/** @param {KeyboardEvent} e @param {boolean} isDown */
	function hostKey(e, isDown) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const k = KEY_OF[e.code];
		const b = BUTTON_OF[e.code];
		if (!k && !b) return;
		e.preventDefault();
		e.stopPropagation();
		if (e.repeat) return;
		if (k) press(k, isDown);
		else click(b, isDown);
	}
	function leave() {
		for (const b of [LEFT, MIDDLE, RIGHT]) if (chorder.buttons & b) port?.button?.(buttonNumber(b), false);
		chorder.release();
		held.clear();
		sync();
	}

	function flip() {
		if (!view) return;
		under = !under;
		view.pitch = under ? -0.95 : 0.95;
		view.yaw = 0;
		dirty = true;
	}
	function straighten() {
		mouse.angle = 0;
		if (view) [view.yaw, view.pitch, under] = [0, 0.95, false];
		dirty = true;
	}

	onMount(() => {
		try {
			view = new EngelbartView(/** @type {HTMLCanvasElement} */ (canvas), SHAPE.radius);
		} catch (e) {
			problem = e instanceof Error ? e.message : String(e);
			return;
		}
		let raf = 0;
		let size = '';
		const loop = () => {
			const now = `${canvas?.clientWidth} ${canvas?.clientHeight} ${devicePixelRatio}`;
			if (dirty || now !== size) {
				size = now;
				dirty = false;
				view?.draw({ keys: chorder.keys, buttons: chorder.buttons, x: mouse.x, y: mouse.y, angle: mouse.angle, lift: 0, wheels: mouse.wheels, hot });
			}
			raf = requestAnimationFrame(loop);
		};
		loop();
		return () => {
			cancelAnimationFrame(raf);
			view?.close();
		};
	});

	const hint = $derived(practice && goal ? chordFor(goal) : null);
</script>

<div class="engelbart">
	{#if problem}<p>{problem}</p>{/if}
	<canvas
		bind:this={canvas}
		style:height="{height}px"
		tabindex="0"
		aria-label="Engelbart's keyset and mouse. The keyset is A, S, D, F and Space; the mouse's buttons are J, K and L."
		onpointerdown={down}
		onpointermove={moved}
		onpointerup={up}
		onpointercancel={up}
		onkeydown={(e) => hostKey(e, true)}
		onkeyup={(e) => hostKey(e, false)}
		onblur={leave}
	></canvas>
	<div class="row">
		<span class="lamps" title="The keys down now, left to right: 16, 8, 4, 2, 1">
			{#each KEYS as bit (bit)}<i class:on={keys & bit} class:want={hint && hint.keys & bit}></i>{/each}
		</span>
		<span class="lamps round" title="The mouse's buttons">
			{#each [LEFT, MIDDLE, RIGHT] as bit (bit)}<i class:on={buttons & bit}></i>{/each}
		</span>
		<output title="What letting go would send, then what was sent">{pending || said || ' '}</output>
		<span class="pots" class:clunked title="The wheels' two potentiometers, as the computer reads them">{pots.x}, {pots.y}</span>
		<button type="button" aria-pressed={under} title="See the wheels from under the desk" onclick={flip}>Under</button>
		<button type="button" title="Turn the mouse and the view straight again" onclick={straighten}>Straighten</button>
		<button
			type="button"
			aria-pressed={practice}
			title="Letters to play, with the keys to press. Nothing goes to the machine."
			onclick={() => {
				practice = !practice;
				score = { hits: 0, misses: 0 };
				if (practice) next();
			}}>Practice</button
		>
	</div>
	{#if practice}<p>Play <b>{goal}</b>. Right {score.hits}, wrong {score.misses}.</p>{/if}
	{#if !port?.type && typed}<pre>{typed}</pre>{/if}
	<p class="note">
		<a href="https://en.wikipedia.org/wiki/Douglas_Engelbart" target="_blank" rel="noreferrer">Douglas Engelbart</a> and Bill English built the mouse and the chord keyset at SRI, and Engelbart showed them in <a href="https://en.wikipedia.org/wiki/The_Mother_of_All_Demos" target="_blank" rel="noreferrer">the Mother of All Demos</a> in 1968.
		{port ? `Plugged into ${port.name}.` : ''} Left hand: A S D F Space. Mouse buttons: J K L. Drag the mouse; Shift-drag turns it. Hold K for capitals, J for figures.
		<a href="https://www.righto.com/2025/03/mother-of-all-demos-usb-keyset-interface.html" target="_blank" rel="noreferrer">SRI's card</a>
	</p>
</div>

<style>
	.engelbart {
		display: grid;
		gap: 0.3rem;
	}
	canvas {
		width: 100%;
		display: block;
		touch-action: none;
		border-radius: 4px;
		background: #15171a;
	}
	canvas:focus-visible {
		outline: 2px solid #58a6ff;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.lamps {
		display: inline-flex;
		gap: 3px;
	}
	.lamps i {
		width: 9px;
		height: 18px;
		border: 1px solid #888;
		border-radius: 2px;
	}
	.lamps.round i {
		width: 11px;
		height: 11px;
		border-radius: 50%;
	}
	.lamps i.want {
		border-color: #f0a020;
		box-shadow: inset 0 0 0 1px #f0a020;
	}
	.lamps i.on {
		background: #58a6ff;
	}
	output {
		min-width: 3.5rem;
		font: 600 1rem ui-monospace, monospace;
	}
	.pots {
		font-family: ui-monospace, monospace;
		font-variant-numeric: tabular-nums;
	}
	.pots.clunked {
		color: #f05040;
	}
	p {
		margin: 0;
	}
	.note {
		font-size: 0.85em;
		opacity: 0.8;
	}
	pre {
		margin: 0;
		white-space: pre-wrap;
	}
</style>
