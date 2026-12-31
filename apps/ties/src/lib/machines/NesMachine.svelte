<script>
	// The NES in the Machine Room (packages/cabinet/KORZ-NES.md): the Korz NES, the Machine Room's
	// own, on the same Korz 6502 as the Apple ][ and the C64 in its `nes` flavor, drawn in this page.
	// Its first cartridge is Nintendo's unreleased SimCity (packages/cabinet/cartridges/simcity-nes/),
	// as the Video Game History Foundation recovered it.
	import { setContext, untrack } from 'svelte';
	import AboutPanel from '$lib/AboutPanel.svelte';
	import GuideDoc from '$lib/GuideDoc.svelte';
	import { guidePage } from '$lib/repo-docs.js';
	import MachineToolbar from '$lib/MachineToolbar.svelte';
	import Outline from '$lib/Outline.svelte';
	import { OutlineOrder } from '$lib/outline-order.svelte.js';
	import PagePrefs from '$lib/PagePrefs.svelte';
	import { keepsForReset } from '$lib/page-reset.svelte.js';
	import PieGuide from '$lib/PieGuide.svelte';
	import PlacesPie from '$lib/PlacesPie.svelte';
	import ShelfNote from '$lib/ShelfNote.svelte';
	import WebPanel from '$lib/WebPanel.svelte';
	import { stackFor } from '$lib/input-stack.js';
	import { pageArrangement } from '$lib/page-state.svelte.js';
	import { Shelf } from '$lib/shelf.svelte.js';
	import { toolbar } from '$lib/toolbar.svelte.js';
	import { webPanel } from '$lib/web-panel.svelte.js';
	import { tick } from 'svelte';
	import { CONTROLS, GAME_STATE, IN_CITY, NAMES, POWER_TYPE, WINDOW_HAND_X, WINDOW_HAND_Y, WINDOW_OPEN, WORDS, MAP_TOP, NameAngel, Steer, TOOLS, cityHandShown, keyAt, keyFor, promptFor } from '$lib/nes-simcity-angel.js';
	import PieMenu from '@hyperties/pie/PieMenu.svelte';
	import { pie } from '@hyperties/pie';
	import { Korz6502, Nes, WIDTH, HEIGHT, Player, Recorder, demoFromJson, demoToJson, snapshotFromJson, snapshotToJson } from '@wwsff/cabinet/korz/nes';

	/** @typedef {{ id: string, title: string, year: number, about: string }} Cart */
	/** @type {Cart[]} */
	const CARTS = [
		{
			id: 'simcity-nes',
			title: 'SimCity (NES prototype)',
			year: 1990,
			about: "Nintendo's SimCity for the NES, never released: the prototype of 20 December 1990, as the Video Game History Foundation recovered it."
		}
	];
	const REPO = 'https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/cabinet';

	/** @type {{ entry?: { id?: string, runs?: { machine?: string, cart?: string } } }} */
	let { entry } = $props();
	let current = $state(untrack(() => entry?.runs?.cart ?? CARTS[0].id));
	const cart = $derived(CARTS.find((c) => c.id === current) ?? CARTS[0]);

	/** @type {HTMLCanvasElement | null} */
	let canvas = $state(null);
	let status = $state('Loading the cartridge.');

	/**
	 * Speed and the picture: how fast the NES runs against the clock, 1× being a real NES's 60
	 * frames a second whatever the display's rate, and how often to draw a frame. Slower than 1×
	 * makes a fast cursor easier to steer; faster, with fewer frames drawn, lets the city grow
	 * while you watch. `max` runs as fast as the page allows.
	 */
	const SPEEDS = [0.5, 0.75, 1, 2, 4, 'max'];
	const DRAWS = [1, 2, 4, 8];
	const PREF = 'nes-speed';
	const kept = (() => {
		try {
			return JSON.parse(globalThis.localStorage?.getItem(PREF) ?? 'null') ?? {};
		} catch {
			return {};
		}
	})();
	/** @type {number | 'max'} */
	let speed = $state(SPEEDS.includes(kept.speed) ? kept.speed : 1);
	let drawEvery = $state(DRAWS.includes(kept.draw) ? kept.draw : 1);
	$effect(() => globalThis.localStorage?.setItem(PREF, JSON.stringify({ speed, draw: drawEvery })));

	/** The cartridge's battery-backed RAM, where SimCity saves its cities: kept in this browser. */
	const SRAM = (/** @type {string} */ id) => `nes-sram-${id}`;
	/** @param {Uint8Array} ram @param {string} id */
	function loadSram(ram, id) {
		const b64 = globalThis.localStorage?.getItem(SRAM(id));
		if (!b64) return;
		const bin = atob(b64);
		for (let i = 0; i < bin.length && i < ram.length; i++) ram[i] = bin.charCodeAt(i);
	}
	/** @param {Uint8Array} ram @param {string} id */
	function saveSram(ram, id) {
		let s = '';
		for (let i = 0; i < ram.length; i += 0x8000) s += String.fromCharCode(...ram.subarray(i, i + 0x8000));
		try {
			globalThis.localStorage?.setItem(SRAM(id), btoa(s));
		} catch {}
	}

	/** The controller, from the keyboard: the arrows, X and Z, Return and Right Shift. */
	/** @type {Record<string, import('@wwsff/cabinet/korz/nes').Button>} */
	const KEYS = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', KeyX: 'A', KeyZ: 'B', Enter: 'Start', ShiftRight: 'Select', Backspace: 'Select' };

	/** @type {Nes | null} */
	let nes = null;
	/** @type {Korz6502 | null} */
	let cpu = null;

	/**
	 * Snapshots and demos, kept in this browser. A demo is a snapshot and the controllers' changes
	 * after it, by frame: the Korz NES is deterministic, so it plays back exactly what was played.
	 * While one plays, the game you were playing waits in a snapshot, and comes back when it ends.
	 */
	const SNAPS = (/** @type {string} */ c) => `nes-snaps-${c}`;
	const DEMOS = (/** @type {string} */ c) => `nes-demos-${c}`;
	/** @type {{ name: string, at: string, json: string }[]} */
	let snaps = $state([]);
	/** @type {{ name: string, at: string, frames: number, json: string }[]} */
	let demos = $state([]);
	/** @type {import('@wwsff/cabinet/korz/nes').Recorder | null} */
	let recorder = $state(null);
	/** @type {import('@wwsff/cabinet/korz/nes').Player | null} */
	let player = $state(null);
	/** The game as it was before a demo started playing. @type {any} */
	let beforeDemo = null;
	let notice = $state('');
	const readList = (/** @type {string} */ k) => {
		try {
			return JSON.parse(globalThis.localStorage?.getItem(k) ?? '[]');
		} catch {
			return [];
		}
	};
	$effect(() => {
		snaps = readList(SNAPS(cart.id));
		demos = readList(DEMOS(cart.id));
	});
	/** @param {string} k @param {any[]} list */
	function keep(k, list) {
		try {
			globalThis.localStorage?.setItem(k, JSON.stringify(list));
			return true;
		} catch {
			notice = 'This browser has no room for another: delete one, or download it and load it later.';
			return false;
		}
	}
	const stamp = () => new Date().toLocaleString();
	function takeSnapshot() {
		if (!nes || !cpu) return;
		const next = [{ name: `Snapshot ${snaps.length + 1}`, at: stamp(), json: snapshotToJson(nes.snapshot(cpu, cart.id)) }, ...snaps];
		if (keep(SNAPS(cart.id), next)) (snaps = next), (notice = 'Snapshot taken.');
	}
	/** @param {string} json */
	function restoreSnapshot(json) {
		if (!nes || !cpu) return;
		stopDemo(false);
		nes.restore(cpu, snapshotFromJson(json));
		notice = 'Snapshot restored.';
		focusScreen();
	}
	/** @param {number} i */
	function deleteSnapshot(i) {
		const next = snaps.filter((_, j) => j !== i);
		if (keep(SNAPS(cart.id), next)) snaps = next;
	}
	function record() {
		if (!nes || !cpu) return;
		stopDemo(false);
		recorder = new Recorder(nes, cpu, cart.id);
		notice = 'Recording: play, then Stop.';
		focusScreen();
	}
	function stopRecording() {
		if (!nes || !recorder) return;
		const d = recorder.demo(nes, `Demo ${demos.length + 1}`);
		recorder = null;
		const next = [{ name: d.title, at: stamp(), frames: d.frames, json: demoToJson(d) }, ...demos];
		if (keep(DEMOS(cart.id), next)) (demos = next), (notice = `Recorded ${Math.round(d.frames / 60)} seconds.`);
	}
	/** @param {string} json */
	function playDemo(json) {
		if (!nes || !cpu) return;
		recorder = null;
		if (!player) beforeDemo = nes.snapshot(cpu, cart.id);
		player = new Player(nes, cpu, demoFromJson(json));
		notice = 'Playing the demo. Escape stops it and brings your game back.';
		focusScreen();
	}
	/** @param {boolean} back Put back the game that was being played. */
	function stopDemo(back = true) {
		if (!player) return;
		player = null;
		if (back && beforeDemo && nes && cpu) nes.restore(cpu, beforeDemo);
		beforeDemo = null;
		if (back) notice = 'The demo is over; your game is back.';
	}
	/** @param {number} i */
	function deleteDemo(i) {
		const next = demos.filter((_, j) => j !== i);
		if (keep(DEMOS(cart.id), next)) demos = next;
	}
	/** @param {string} text @param {string} name */
	function download(text, name) {
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
		a.download = name;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	}
	/** A snapshot or a demo file, into the lists. @param {Event} e */
	async function loadFile(e) {
		const input = /** @type {HTMLInputElement} */ (e.currentTarget);
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		const text = await file.text();
		try {
			const o = JSON.parse(text);
			if (o.inputs && o.start) {
				const next = [{ name: o.title ?? file.name, at: stamp(), frames: o.frames ?? 0, json: text }, ...demos];
				if (keep(DEMOS(cart.id), next)) (demos = next), (notice = `Loaded the demo ${file.name}.`);
			} else if (o.machine === 'nes' && o.cpu) {
				const next = [{ name: file.name.replace(/\.json$/, ''), at: stamp(), json: text }, ...snaps];
				if (keep(SNAPS(cart.id), next)) (snaps = next), (notice = `Loaded the snapshot ${file.name}.`);
			} else notice = `${file.name} is not an NES snapshot or demo.`;
		} catch {
			notice = `${file.name} is not an NES snapshot or demo.`;
		}
	}
	let generation = $state(0);
	function boot() {
		generation++;
	}

	$effect(() => {
		void generation;
		const id = cart.id;
		const el = canvas;
		if (!el) return;
		const g = el.getContext('2d');
		if (!g) return;
		const image = new ImageData(WIDTH, HEIGHT);
		let stopped = false;
		/** @type {number} */
		let raf = 0;
		/** @type {ReturnType<typeof setInterval> | undefined} */
		let saver;
		status = 'Loading the cartridge.';
		fetch(`/packs/nes/carts/${id}.nes`)
			.then((r) => {
				if (!r.ok) throw new Error(`HTTP ${r.status}`);
				return r.arrayBuffer();
			})
			.then((buf) => {
				if (stopped) return;
				const board = new Nes(new Uint8Array(buf));
				const sram = /** @type {any} */ (board.mapper).prgRam;
				if (sram) loadSram(sram, id);
				const cpu0 = new Korz6502(board, { korz: 'compile', flavor: 'nes' });
				board.attach(cpu0);
				cpu0.reset();
				nes = board;
				cpu = cpu0;
				// For a screen angel or the console: the running NES.
				/** @type {any} */ (globalThis).korzNes = board;
				if (sram) saver = setInterval(() => !player && saveSram(sram, id), 5000);
				let last = performance.now();
				let owed = 0;
				let shown = 0;
				let cyclesAt = board.cycles;
				let timeAt = last;
				const draw = () => {
					image.data.set(board.ppu.pixels);
					g.putImageData(image, 0, 0);
				};
				const loop = (/** @type {number} */ now) => {
					if (stopped) return;
					pad(board);
					const dt = Math.min(100, now - last);
					last = now;
					const budget = now + 12;
					if (speed === 'max') {
						while (performance.now() < budget) {
							beforeFrame(board);
							const f = board.ppu.frame;
							while (board.ppu.frame === f) cpu0.step();
							holdTaps(board);
							if (++shown % drawEvery === 0) draw();
						}
					} else {
						owed += (dt / 1000) * 60.0988 * speed;
						while (owed >= 1 && performance.now() < budget) {
							owed--;
							beforeFrame(board);
							const f = board.ppu.frame;
							while (board.ppu.frame === f) cpu0.step();
							holdTaps(board);
							if (++shown % drawEvery === 0) draw();
						}
						if (owed > 4) owed = 0;
					}
					if (now - timeAt > 1000) {
						const mhz = (board.cycles - cyclesAt) / ((now - timeAt) * 1000);
						status = `${player ? '▶ demo · ' : recorder ? '⏺ recording · ' : ''}${(mhz / 1.789773).toFixed(2)}× a real NES · ${speed === 'max' ? 'max' : `${speed}×`}, drawing every ${drawEvery === 1 ? 'frame' : `${drawEvery} frames`} · arrows, X = A, Z = B, Return = Start, Right Shift = Select`;
						cyclesAt = board.cycles;
						timeAt = now;
					}
					raf = requestAnimationFrame(loop);
				};
				raf = requestAnimationFrame(loop);
				el.focus();
			})
			.catch((e) => (status = `The cartridge did not load: ${e.message}`));
		return () => {
			stopped = true;
			cancelAnimationFrame(raf);
			if (saver) clearInterval(saver);
			if (player && beforeDemo && nes && cpu) nes.restore(cpu, beforeDemo);
			player = null;
			recorder = null;
			const sram = /** @type {any} */ (nes?.mapper)?.prgRam;
			if (sram) saveSram(sram, id);
			nes = null;
			cpu = null;
		};
	});

	/** A gamepad, in the standard mapping: the right face button is A, the bottom one B. @param {Nes} board */
	function pad(board) {
		const gp = globalThis.navigator?.getGamepads?.()?.find((p) => p);
		if (!gp) {
			padBits = 0;
			return;
		}
		const b = (/** @type {number} */ i) => !!gp.buttons[i]?.pressed;
		const ax = gp.axes[0] ?? 0;
		const ay = gp.axes[1] ?? 0;
		const held = { A: b(1), B: b(0) || b(2), Select: b(8), Start: b(9), Up: b(12) || ay < -0.5, Down: b(13) || ay > 0.5, Left: b(14) || ax < -0.5, Right: b(15) || ax > 0.5 };
		let bits = 0;
		['A', 'B', 'Select', 'Start', 'Up', 'Down', 'Left', 'Right'].forEach((n, i) => /** @type {any} */ (held)[n] && (bits |= 1 << i));
		padBits = bits;
		void board;
	}
	let padBits = 0;

	/** SimCity's screen angel: a text field for the game's letter grid (nes-simcity-angel.js). */
	const angel = new NameAngel();
	const steer = new Steer();
	/** Clicks waiting their turn, for a macro of several (a strip icon, then its menu's item), or a step that reads the game and acts, and the frames to wait between. @type {([number, number] | ((board: Nes) => void))[]} */
	let clicks = [];
	let clickWait = 0;
	/** Click a place, as a person would: the hand jumps there in the city, steers elsewhere, then A. @param {number} x @param {number} y */
	function clickAt(x, y) {
		const board = nes;
		if (!board) return;
		const poke = (/** @type {number} */ a, /** @type {number} */ v) => ((board.ram[a] = v), recorder?.poke(board, a, v));
		// A window open over the city: a click on the strip closes it (B), as clicking its tab
		// again should; anywhere else the window's own cursor goes straight there and A presses.
		if (board.ram[GAME_STATE] === IN_CITY && board.ram[WINDOW_OPEN]) {
			if (y < MAP_TOP) steer.press(0x02);
			else {
				poke(WINDOW_HAND_X, Math.max(0, Math.min(255, Math.round(x - 2))));
				poke(WINDOW_HAND_Y, Math.max(0, Math.min(239, Math.round(y - 1))));
				steer.press(0x01);
			}
			return;
		}
		if (instantHand && board.ram[GAME_STATE] === IN_CITY && cityHandShown(board.ram, board.ppu.oam)) steer.jump(x, y, (a, v) => ((board.ram[a] = v), recorder?.poke(board, a, v)));
		else steer.go(x, y);
	}
	/** Where the pie was opened, in the NES's pixels: the hand goes back there once a pie's choice is done. @type {[number, number] | null} */
	let returnTo = null;
	/** @param {([number, number] | ((board: Nes) => void))[]} list */
	function clickAll(list) {
		clicks = list.slice(1);
		clickWait = 0;
		const first = list[0];
		if (typeof first === 'function') nes && first(nes);
		else if (first) clickAt(...first);
	}
	let asking = $state(false);
	let askingWhich = $state(0);
	let typed = $state('');
	/** A text field on the name screens, for dictation; typing on the screen needs none. Kept in this browser. */
	const DICTATE = 'nes-name-field';
	let dictation = $state(globalThis.localStorage?.getItem(DICTATE) === 'on');
	$effect(() => globalThis.localStorage?.setItem(DICTATE, dictation ? 'on' : 'off'));
	/** @type {HTMLInputElement | null} */
	let nameField = $state(null);
	/**
	 * A click on the screen: on a name screen, the key under it, pressed at once (the hand warped
	 * there); anywhere else, the keys go to the NES. @param {PointerEvent} e
	 */
	function screenPointer(e) {
		if (asking && canvas) {
			const r = canvas.getBoundingClientRect();
			const k = keyAt(((e.clientX - r.left) / r.width) * WIDTH, ((e.clientY - r.top) / r.height) * HEIGHT);
			if (k) {
				e.preventDefault();
				angel.press(k);
				if (k === 'END') typed = sent = '';
				else if (k === 'BACK') (typed = typed.slice(0, -1)), (sent = typed.toUpperCase());
				else if (k === 'CLEAR') typed = sent = '';
				else if (typed.length < 10) (typed += k), (sent = typed.toUpperCase());
				nameField?.focus();
				return;
			}
		}
		// Anywhere else in SimCity: a button there, pressed. In the city the hand jumps there, if
		// the instant hand is on; elsewhere, or with it off, it is steered there with the pad.
		if (cart.id === 'simcity-nes' && canvas && !player && nes) {
			const r = canvas.getBoundingClientRect();
			const x = ((e.clientX - r.left) / r.width) * WIDTH;
			const y = ((e.clientY - r.top) / r.height) * HEIGHT;
			clicks = [];
			clickAt(x, y);
		}
		focusScreen();
	}
	/**
	 * SimCity's tools as a pie menu on the right button: a choice steers the hand to its icon in the
	 * tool panel and presses A, as you would. The zones and the city's services are pies of their own.
	 */
	/** @type {{ x: number, y: number, pie: any, pressed: boolean } | null} */
	let pieAt = $state(null);
	const toolItem = (/** @type {keyof typeof TOOLS} */ k) => {
		const t = TOOLS[k];
		return {
			label: t.label,
			about: t.about,
			action: () => {
				const board = nes;
				if (instantHand && board && cityHandShown(board.ram, board.ppu.oam)) steer.jump(t.x, t.y, (a, v) => ((board.ram[a] = v), recorder?.poke(board, a, v)));
				else steer.go(t.x, t.y);
			}
		};
	};
	/** A control's menu item: the strip's icon clicked, then the item in the menu it opens. */
	const controlItem = (/** @type {(typeof CONTROLS)[number]} */ c, /** @type {[string, number, number]} */ [label, x, y]) => ({ label, about: `${c.label}: ${label}`, action: () => clickAll([[c.x, c.y], [x, y]]) });
	const controlPie = (/** @type {(typeof CONTROLS)[number]} */ c) =>
		c.items.length
			? { label: c.label, about: `The ${c.label.toLowerCase()} menu`, submenu: pie({ count: c.items.length > 4 ? 6 : 4, center: { radius: 14 }, labels: { radius: 70 }, label: c.label }, c.items.map((it) => controlItem(c, /** @type {[string, number, number]} */ (it)))) }
			: { label: c.label, about: 'His advice for the city now', action: () => clickAll([[c.x, c.y]]) };
	const disasters = /** @type {(typeof CONTROLS)[number]} */ (CONTROLS.find((c) => c.label === 'Disasters'));
	/**
	 * A power plant of one kind: the chooser opened, a direction tapped if it shows the other kind
	 * (a direction toggles it, and sets the building's size with it), and A to take it.
	 * @param {string} label @param {number} want @param {string} about
	 */
	const powerItem = (label, want, about) => ({
		label,
		about,
		action: () =>
			clickAll([
				[TOOLS.plant.x, TOOLS.plant.y],
				(board) => {
					if (board.ram[POWER_TYPE] !== want) steer.press(0x80);
				},
				(board) => {
					void board;
					steer.press(0x01);
				}
			])
	});
	const toolsPie = pie({ count: 10, center: { radius: 14 }, labels: { radius: 80 }, label: 'SimCity' }, [
		toolItem('roads'),
		toolItem('power'),
		{ label: 'Zones', about: 'Residential, commercial, industrial, and parks', submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: 'Zones' }, [toolItem('residential'), toolItem('commercial'), toolItem('park'), toolItem('industrial')]) },
		{
			label: 'Power plant',
			about: 'Coal or nuclear, chosen for you, or the chooser to pick yourself',
			submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: 'Power plant' }, [
				powerItem('Coal', 0, 'Build Power Plant, coal, $3000'),
				powerItem('Nuclear', 1, 'Build Power Plant, nuclear, $5000'),
				{ label: 'Pick', about: 'The power plant chooser, to choose yourself', action: () => toolItem('plant').action() },
				undefined
			])
		},
		{ label: 'Disasters', about: 'Fire, flood, air crash, tornado, earthquake, the monster', submenu: pie({ count: 6, center: { radius: 14 }, labels: { radius: 70 }, label: 'Disasters' }, disasters.items.map((it) => controlItem(disasters, /** @type {[string, number, number]} */ (it)))) },
		toolItem('bulldoze'),
		toolItem('seaport'),
		{ label: 'Services', about: 'Police, fire and the stadium', submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: 'Services' }, [toolItem('police'), toolItem('fire'), toolItem('stadium'), undefined]) },
		toolItem('transit'),
		{ label: 'Controls', about: 'The strip over the tools: speed, options, disasters, windows, the game, and Dr. Wright', submenu: pie({ count: 8, center: { radius: 14 }, labels: { radius: 76 }, label: 'Controls' }, [...CONTROLS.map(controlPie), undefined, undefined]) }
	]);
	/** A name, typed for you on the name screen: the grid cleared, then the name, and the field showing it. @param {string} n */
	const nameItem = (n) => ({
		label: n,
		about: `Type ${n} and enter it`,
		action: () => {
			// Cleared, typed and entered: END ends the screen, as Return in the field does.
			angel.press('CLEAR');
			angel.type(n + '\n');
			typed = sent = n;
		}
	});
	/** The city's name: city names only. The favorite word has its own pie. */
	const namesPie = pie({ count: 4, center: { radius: 14 }, labels: { radius: 72 }, label: 'City names' }, [
		...NAMES.own.map(nameItem),
		{ label: 'Cities', about: 'The scenarios’ cities and some famous ones', submenu: pie({ count: 12, center: { radius: 14 }, labels: { radius: 92 }, label: 'Cities' }, NAMES.cities.map(nameItem)) },
		{ label: 'City library', about: 'The cities that come with Micropolis', submenu: pie({ count: 12, center: { radius: 14 }, labels: { radius: 92 }, label: 'City library' }, NAMES.library.map(nameItem)) }
	]);
	/** The favorite word's pie: eight kinds of words, eight of each. */
	const wordsPie = pie(
		{ count: 8, center: { radius: 14 }, labels: { radius: 76 }, label: 'Favorite words' },
		WORDS.map((g) => ({ label: g.label, about: g.about, submenu: pie({ count: 8, center: { radius: 14 }, labels: { radius: 76 }, label: g.label }, g.words.map(nameItem)) }))
	);
	/**
	 * The right button: the pie for what the game is doing now, the tools in the city, names on a
	 * name screen, and the browser's own menu where SimCity has nothing to offer.
	 * @param {MouseEvent} e
	 */
	function screenMenu(e) {
		if (cart.id !== 'simcity-nes' || player || !nes) return;
		const made = asking ? (askingWhich === 1 ? wordsPie : namesPie) : nes.ram[GAME_STATE] === IN_CITY ? toolsPie : null;
		if (!made) return;
		e.preventDefault();
		if (canvas && made === toolsPie) {
			const r = canvas.getBoundingClientRect();
			pieOpenedAt = [((e.clientX - r.left) / r.width) * WIDTH, ((e.clientY - r.top) / r.height) * HEIGHT];
		}
		pieAt = { x: e.clientX, y: e.clientY, pie: made, pressed: e.buttons !== 0 };
	}
	/** In the city, the hand jumps to a click instead of being steered there. Kept in this browser. */
	const INSTANT = 'nes-instant-hand';
	let instantHand = $state(globalThis.localStorage?.getItem(INSTANT) !== 'off');
	$effect(() => globalThis.localStorage?.setItem(INSTANT, instantHand ? 'on' : 'off'));
	/** The pies say what was chosen, unless turned off. */
	const TALK = 'nes-pie-talk';
	let talk = $state(globalThis.localStorage?.getItem(TALK) !== 'off');
	$effect(() => globalThis.localStorage?.setItem(TALK, talk ? 'on' : 'off'));
	/** @param {string} text */
	function say(text) {
		if (!talk || !globalThis.speechSynthesis) return;
		speechSynthesis.cancel();
		speechSynthesis.speak(new SpeechSynthesisUtterance(text));
	}
	/** @type {[number, number] | null} */
	let pieOpenedAt = null;
	/** @param {string} _id @param {any} item */
	function pieChose(_id, item) {
		pieAt = null;
		returnTo = pieOpenedAt;
		pieOpenedAt = null;
		if (typeof item?.action === 'function') {
			say(item.label?.replace(/[A-Z]{3,}/g, (w) => w.charAt(0) + w.slice(1).toLowerCase()) ?? '');
			item.action();
		}
		if (!asking) focusScreen();
	}
	/** What the game has been sent, to compare the field with. */
	let sent = '';
	/**
	 * The field changed, by typing, dictation or a paste: the game gets backspaces for what is
	 * gone and the new characters, so its name follows the field.
	 */
	function nameInput() {
		const now = typed.toUpperCase();
		let same = 0;
		while (same < now.length && same < sent.length && now[same] === sent[same]) same++;
		for (let i = sent.length; i > same; i--) angel.type('\b');
		angel.type(now.slice(same));
		sent = now;
	}
	/** @param {KeyboardEvent} e */
	function nameKey(e) {
		if (e.key === 'Enter') {
			e.preventDefault();
			angel.type('\n');
			typed = sent = '';
		} else if (e.key === 'Escape') {
			e.preventDefault();
			focusScreen();
		}
	}
	/**
	 * Between frames: the controllers as the demo has them, or as the keyboard and gamepad hold them
	 * now, noted by the recorder. Buttons change only here, which keeps a recording exact.
	 * @param {Nes} board
	 */
	function beforeFrame(board) {
		if (player) {
			if (!player.frame(board)) stopDemo(true);
			return;
		}
		const ram = board.ram;
		let held = cart.id === 'simcity-nes' ? angel.frame(ram, (a, v) => ((ram[a & 0x7ff] = v), recorder?.poke(board, a, v))) : -1;
		if (held < 0 && steer.busy) held = steer.frame(board.ppu.oam);
		// The next click of a macro, once the last one is done and its window has had time to open.
		if (held < 0 && !steer.busy && clicks.length && ++clickWait > 20) {
			clickWait = 0;
			const next = clicks.shift();
			if (typeof next === 'function') next(board);
			else if (next) clickAt(...next);
		}
		// The pie's choice done, and no window left open: the hand back where the pie was opened.
		if (held < 0 && !steer.busy && !clicks.length && returnTo && ++clickWait > 12) {
			const [rx, ry] = returnTo;
			returnTo = null;
			clickWait = 0;
			if (board.ram[GAME_STATE] === IN_CITY && !board.ram[WINDOW_OPEN] && cityHandShown(board.ram, board.ppu.oam)) steer.jump(rx, ry, (a, v) => ((board.ram[a] = v), recorder?.poke(board, a, v)), { press: false });
		}
		// The pad, or a key, takes the hand back from the angel.
		if ((keyBits | padBits) && steer.busy) (steer.target = null), (held = -1);
		board.pads[0] = held >= 0 ? held : keyBits | padBits;
		board.pads[1] = padBits;
		recorder?.frame(board);
		// The game asking for a name, or a different one: the field, empty, and the focus in it.
		const now = cart.id === 'simcity-nes' && angel.asking(ram);
		const which = angel.which(ram);
		if (now !== asking || (now && which !== askingWhich)) {
			asking = now;
			askingWhich = which;
			typed = sent = '';
			if (now) tick().then(() => (dictation ? nameField?.focus() : focusScreen()));
		}
	}
	let keyBits = 0;
	/** When each button went down, by frame, so a quick tap is held long enough for the game to read it. */
	const downAt = new Map();
	/** Buttons let go too soon, released once two frames have passed. @type {Map<number, number>} */
	const letGo = new Map();
	/** @param {KeyboardEvent} e @param {boolean} down */
	function key(e, down) {
		// On a name screen, what you type goes to the game's grid: letters and digits, Return its
		// END, Backspace its arrow. The arrows and the controller's keys still move the hand.
		if (asking && !e.metaKey && !e.ctrlKey && !e.altKey) {
			const k = e.key === 'Enter' ? '\n' : e.key === 'Backspace' ? '\b' : e.key.length === 1 ? e.key : '';
			if (k && keyFor(k)) {
				e.preventDefault();
				if (down) angel.type(k);
				return;
			}
		}
		if (e.code === 'Escape' && down && player) {
			e.preventDefault();
			stopDemo(true);
			return;
		}
		const button = KEYS[e.code];
		if (!button || !nes) return;
		e.preventDefault();
		const bit = 1 << ['A', 'B', 'Select', 'Start', 'Up', 'Down', 'Left', 'Right'].indexOf(button);
		const frame = nes.ppu.frame;
		if (down) {
			keyBits |= bit;
			downAt.set(bit, frame);
			letGo.delete(bit);
		} else if (frame - (downAt.get(bit) ?? -9) < 2) letGo.set(bit, (downAt.get(bit) ?? frame) + 2);
		else keyBits &= ~bit;
	}
	/** Once a frame: let go of the buttons whose two frames are up. @param {Nes} board */
	function holdTaps(board) {
		for (const [bit, at] of letGo)
			if (board.ppu.frame >= at) {
				keyBits &= ~bit;
				letGo.delete(bit);
			}
		void board;
	}

	/** The battery RAM as a .sav file, the form other NES emulators keep it in. */
	function exportSave() {
		const ram = /** @type {any} */ (nes?.mapper)?.prgRam;
		if (!ram) return;
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([ram], { type: 'application/octet-stream' }));
		a.download = `${cart.id}.sav`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	}
	/** A .sav file into the battery RAM, then the cartridge again, so the game reads it as it starts. @param {Event} e */
	async function importSave(e) {
		const file = /** @type {HTMLInputElement} */ (e.currentTarget).files?.[0];
		if (!file) return;
		const bytes = new Uint8Array(await file.arrayBuffer());
		const ram = new Uint8Array(0x10000);
		ram.set(bytes.subarray(0, ram.length));
		saveSram(ram, cart.id);
		// Cleaning up the running NES saves its RAM; it is written over by the file's after.
		const id = cart.id;
		boot();
		setTimeout(() => saveSram(ram, id), 0);
		/** @type {HTMLInputElement} */ (e.currentTarget).value = '';
	}

	/** @param {string} c */
	function open(c) {
		current = c;
	}

	const id = 'nes';
	const bar = toolbar(id);
	const shelf = new Shelf(`shelf:${id}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder(`${id}-outline-order`, [`${id}-howto`, `${id}-demos`, `${id}-carts`, `${id}-game`, `${id}-disassembly`, `${id}-korz`, `${id}-viewer`, `${id}-guide-room`, `${id}-pies`, `${id}-prefs`, `${id}-about`]);
	const plan = stackFor(`${id}-workstation`, undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: `${id}-howto`, name: 'How to play', title: 'How to play', hint: 'The keys, the gamepad, speed and the picture', group: 'program', essential: true },
			{ id: `${id}-demos`, name: 'Snapshots and demos', title: 'Snapshots and demos', hint: 'Save the machine as it is, and record play to show it off', group: 'program', essential: true },
			{ id: `${id}-carts`, name: 'Cartridges', title: 'Cartridges this NES plays', hint: 'Every cartridge here, one click each', group: 'program' },
			{ id: `${id}-game`, name: 'NES SimCity', title: 'SimCity for the NES', hint: 'The game Nintendo never released, and how it was found', group: 'program', essential: true },
			{ id: `${id}-disassembly`, name: 'The disassembly', title: "CaH4e3's disassembly", hint: 'The game as commented 6502 source, in the cartridge', group: 'program' },
			{ id: `${id}-korz`, name: 'The Korz NES', title: 'The Korz NES', hint: 'The emulator this NES runs on', group: 'program' },
			{ id: `${id}-guide-room`, title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
			{ id: `${id}-pies`, title: 'Pie menus', hint: 'How pie menus work, menus to try', group: 'guides' },
			{ id: `${id}-viewer`, title: 'The viewer', hint: 'Pages opened from links, beside the work', group: 'page', held: !!webPanel.view },
			{ id: `${id}-prefs`, title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
			{ id: `${id}-about`, title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
		];
		shelf.plan = plan?.on ? /** @type {import('$lib/shelf.svelte.js').ShelfPlan} */ (plan.params) : {};
	});
	$effect(() => {
		const off = [bar.offer('places', 'Places, as pie menus', placesButton, 'control', [`${id}-prefs`]), bar.offer('speed', 'Speed and the picture', speedButton, 'control', [`${id}-howto`]), bar.offer('snapshot', 'Take a snapshot', snapButton, 'control', [`${id}-demos`]), bar.offer('record', 'Record a demo', recordButton, 'control', [`${id}-demos`])];
		return () => off.forEach((f) => f());
	});
	const NODES = { [`${id}-howto`]: howtoNode, [`${id}-demos`]: demosNode, [`${id}-carts`]: cartsNode, [`${id}-game`]: gameNode, [`${id}-disassembly`]: disassemblyNode, [`${id}-korz`]: korzNode, [`${id}-viewer`]: viewerNode, [`${id}-guide-room`]: roomGuideNode, [`${id}-pies`]: piesNode, [`${id}-prefs`]: prefsNode, [`${id}-about`]: aboutNode };
	pageArrangement(id, bar, shelf, outline);
	const PREF_KEYS = [new RegExp(`^shelf:${id}$`), new RegExp(`^toolbar-${id}$`), new RegExp(`^${id}-`), new RegExp(`^outline:${id}-`)];
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js): the settings, and the saved cities.
	$effect(() => keepsForReset({ keys: PREF_KEYS }));
	/**
	 * The keys are the controller's from a click on the screen until a click anywhere else, read on
	 * the window, so they reach the NES wherever the page puts the focus. Typing in a field is left alone.
	 */
	let armed = $state(false);
	$effect(() => {
		/** @param {Event} e */
		const typing = (e) => e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
		/** @param {KeyboardEvent} e */
		const down = (e) => armed && !typing(e) && key(e, true);
		/** @param {KeyboardEvent} e */
		const up = (e) => armed && !typing(e) && key(e, false);
		/** @param {PointerEvent} e */
		const point = (e) => (armed = e.target === canvas);
		window.addEventListener('keydown', down, true);
		window.addEventListener('keyup', up, true);
		window.addEventListener('pointerdown', point, true);
		return () => {
			window.removeEventListener('keydown', down, true);
			window.removeEventListener('keyup', up, true);
			window.removeEventListener('pointerdown', point, true);
		};
	});
	const focusScreen = () => ((armed = true), canvas?.focus());
</script>

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet speedButton(/** @type {boolean} */ compact)}
	<label class="speed" title="How fast the NES runs: 1× is a real NES. Slower makes the cursor easier to steer; faster lets the city grow">⏩{compact ? '' : ' Speed'}
		<select
			value={String(speed)}
			onchange={(e) => {
				const v = e.currentTarget.value;
				speed = v === 'max' ? 'max' : Number(v);
				e.currentTarget.blur();
				focusScreen();
			}}
		>
			{#each SPEEDS as s (s)}<option value={String(s)}>{s === 'max' ? 'Max' : s === 0.5 ? '½×' : s === 0.75 ? '¾×' : `${s}×`}</option>{/each}
		</select>
	</label>
{/snippet}
{#snippet howtoNode()}
	<Outline id="{id}-howto" opened move={outline.move} title="How to play" hint="The keys, the gamepad, speed and the picture">
		<ul class="note howto">
			<li><strong>The controller:</strong> the arrow keys are the control pad, X is A, Z is B, Return is Start, and Right Shift (or Backspace) is Select. Click the screen first, so the keys go to it. A gamepad works too: the right face button is A, the bottom one B.</li>
			<li><strong>Names:</strong> on the name screens, just type: the angel puts the hand on each letter of the game's keyboard and presses A, Return is END and Backspace its arrow. There X and Z are letters; everywhere else they are A and B. You can also click the game's keys, or right-click for a pie of names. <label class="pick"><input type="checkbox" bind:checked={dictation} /> A text field to dictate into</label></li>
			<li><strong>Click to press:</strong> click a button or a place on the screen, and the angel moves the hand there and presses A: menus, the tools, the map. <label class="pick"><input type="checkbox" bind:checked={instantHand} /> In the city the hand jumps there at once</label>; off, you watch it steered.</li>
			<li><strong>Pies:</strong> the right button gives the pie for what the game is doing. In the city, SimCity's tools, with the zones and the city's services in pies of their own: a choice picks that tool in the panel for you. On the city's name screen, names to type and enter: SimCity's people, its scenarios' cities and famous ones, and the Micropolis city library. On the favorite word's, eight kinds of words: cheats, the Sim games, Maxis in-jokes, disasters, hacker words, food, critters and machines. <label class="pick"><input type="checkbox" bind:checked={talk} /> The pies say what you choose</label></li>
			<li><strong>SimCity:</strong> Start on the title screen opens the menu. Practice walks through the game with Dr. Wright's messages, A going on to the next. On the map the pad moves the hand; as Practice says, B with the pad shows the whole map.</li>
			<li><strong>Saving:</strong> the cartridge's battery-backed RAM, where SimCity keeps its city, is kept in this browser. "Reset this machine" on the base pie forgets it. <button type="button" onclick={exportSave}>Download the save</button> <label class="file">Load a save <input type="file" accept=".sav,application/octet-stream" onchange={importSave} /></label> as a .sav file, the form other NES emulators keep it in.</li>
		</ul>
		<p class="note">
			Speed
			{#each SPEEDS as s (s)}<label class="pick"><input type="radio" name="nes-speed" checked={speed === s} onchange={() => ((speed = s), focusScreen())} /> {s === 'max' ? 'max' : s === 0.5 ? '½×' : s === 0.75 ? '¾×' : `${s}×`}</label>{/each}
			· draw every
			{#each DRAWS as d (d)}<label class="pick"><input type="radio" name="nes-draw" checked={drawEvery === d} onchange={() => ((drawEvery = d), focusScreen())} /> {d === 1 ? 'frame' : d}</label>{/each}
		</p>
		<p class="note">1× is a real NES, 60 frames a second, whatever your display's rate. If the hand moves too fast to steer, ½× or ¾× slows the whole game. Faster, drawing every few frames, leaves the CPU the time and you still see the city grow: the same knob as Micropolis's simulation passes per picture.</p>
	</Outline>
{/snippet}
{#snippet demosNode()}
	<Outline id="{id}-demos" opened move={outline.move} title="Snapshots and demos" hint="Save the machine as it is, and record play to show it off">
		<p class="note">
			<button type="button" onclick={takeSnapshot}>📸 Take a snapshot</button>
			{#if recorder}<button type="button" onclick={stopRecording}>⏹ Stop recording</button>{:else}<button type="button" onclick={record}>⏺ Record a demo</button>{/if}
			{#if player}<button type="button" onclick={() => stopDemo(true)}>⏹ Stop the demo</button>{/if}
			<label class="file">Load a file <input type="file" accept=".json,application/json" onchange={loadFile} /></label>
		</p>
		{#if notice}<p class="note" aria-live="polite">{notice}</p>{/if}
		<p class="note">A snapshot is the whole NES at that moment, the saved city included. A demo is a snapshot and every button pressed after it; the Korz NES plays it back exactly, and when it ends your own game comes back as it was. Both are kept in this browser, and download as files to share.</p>
		{#if demos.length}
			<ul class="saved">
				{#each demos as d, i (d.at + d.name)}
					<li>
						<button type="button" onclick={() => playDemo(d.json)}>▶ {d.name}</button> <span class="year">{Math.round(d.frames / 60)} s · {d.at}</span>
						<button type="button" class="small" onclick={() => download(d.json, `${cart.id}-${d.name.replace(/\W+/g, '-').toLowerCase()}.demo.json`)}>Download</button>
						<button type="button" class="small" onclick={() => deleteDemo(i)}>Delete</button>
					</li>
				{/each}
			</ul>
		{/if}
		{#if snaps.length}
			<ul class="saved">
				{#each snaps as sn, i (sn.at + sn.name)}
					<li>
						<button type="button" onclick={() => restoreSnapshot(sn.json)}>↺ {sn.name}</button> <span class="year">{sn.at}</span>
						<button type="button" class="small" onclick={() => download(sn.json, `${cart.id}-${sn.name.replace(/\W+/g, '-').toLowerCase()}.snapshot.json`)}>Download</button>
						<button type="button" class="small" onclick={() => deleteSnapshot(i)}>Delete</button>
					</li>
				{/each}
			</ul>
		{/if}
	</Outline>
{/snippet}
{#snippet recordButton(/** @type {boolean} */ compact)}
	{#if recorder}<button type="button" title="Stop recording, and keep the demo" onclick={(e) => (stopRecording(), e.currentTarget.blur(), focusScreen())}>⏹{compact ? '' : ' Stop'}</button>{:else}<button type="button" title="Record a demo: a snapshot now, then every button you press" onclick={(e) => (record(), e.currentTarget.blur())}>⏺{compact ? '' : ' Record'}</button>{/if}
{/snippet}
{#snippet snapButton(/** @type {boolean} */ compact)}
	<button type="button" title="Take a snapshot: the whole NES as it is now, kept in this browser" onclick={(e) => (takeSnapshot(), e.currentTarget.blur(), focusScreen())}>📸{compact ? '' : ' Snapshot'}</button>
{/snippet}
{#snippet cartsNode()}
	<Outline id="{id}-carts" move={outline.move} title="Cartridges this NES plays" hint="Every cartridge here, one click each">
		<ul class="carts">
			{#each CARTS as c (c.id)}
				<li class:on={c.id === current}>
					<button type="button" onclick={() => (c.id === current ? boot() : open(c.id))}>{c.title}</button>
					<span class="year">{c.year}</span>
					<span class="about">{c.about}</span>
				</li>
			{/each}
		</ul>
	</Outline>
{/snippet}
{#snippet gameNode()}
	<Outline id="{id}-game" opened move={outline.move} href="{REPO}/cartridges/simcity-nes" title="SimCity for the NES" hint="The game Nintendo never released, and how it was found">
		<GuideDoc at="packages/cabinet/cartridges/simcity-nes/README.md" />
	</Outline>
{/snippet}
{#snippet disassemblyNode()}
	<Outline id="{id}-disassembly" move={outline.move} href="{REPO}/cartridges/simcity-nes/disassembly" title="CaH4e3's disassembly" hint="The game as commented 6502 source, in the cartridge">
		<p class="note">
			CaH4e3's complete, commented disassembly of the game, sixteen 8K banks of 6502 source for Matthew Dillon's DASM assembler, with his notes on how it works. It is in this cartridge as the VGHF archive has it, for the Machine Room's assembler and live coding tools to read: change the source, reassemble it into the running NES, and play the change at once.
		</p>
		<p class="note">
			<a href="{REPO}/cartridges/simcity-nes/disassembly">The disassembly</a> ·
			<a href="{REPO}/cartridges/simcity-nes/disassembly/doc/notes.txt">CaH4e3's notes</a> ·
			<a href="{REPO}/cartridges/simcity-nes/disassembly/ram.inc">The RAM, named</a> ·
			<a href="{REPO}/cartridges/simcity-nes/disassembly/bankF.inc">Bank F: reset and the NMI</a>
		</p>
	</Outline>
{/snippet}
{#snippet korzNode()}
	<Outline id="{id}-korz" move={outline.move} href={guidePage('packages/cabinet/KORZ-NES.md')} title="The Korz NES" hint="The emulator this NES runs on">
		<p class="note">
			The Korz NES is the Machine Room's own NES, in TypeScript, on the same Korz 6502 that runs the Apple ][ and the Commodore 64, in its NES flavor: the Ricoh 2A03's 6502, with decimal mode ignored. Around it are the PPU, drawn a scanline at a time, the controllers, and Nintendo's MMC5 with its extended attributes and scanline counter, all written from the NESdev Wiki's documentation. Its sound is not here yet.
		</p>
		<p class="note">
			<a href={guidePage('packages/cabinet/KORZ-NES.md')}>KORZ-NES.md</a> ·
			<a href="https://www.nesdev.org/wiki/">The NESdev Wiki</a> ·
			<a href="https://www.nesdev.org/wiki/MMC5">The MMC5</a>
		</p>
	</Outline>
{/snippet}
{#snippet roomGuideNode()}
	<Outline id="{id}-guide-room" move={outline.move} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work">
		<GuideDoc at="packages/cabinet/guides/machine-room.md" />
	</Outline>
{/snippet}
{#snippet viewerNode()}
	<WebPanel id="{id}-viewer" move={outline.move} />
{/snippet}
{#snippet piesNode()}
	<PieGuide machine={id} move={outline.move} />
{/snippet}
{#snippet prefsNode()}
	<Outline id="{id}-prefs" move={outline.move} title="Machine Room Preferences" hint="Back to how this page first came">
		<PagePrefs {bar} keys={PREF_KEYS} pies="{id}-pies" />
	</Outline>
{/snippet}
{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine={id} move={outline.move} />
{/snippet}

<p class="by">
	The Korz NES · Nintendo Entertainment System, MMC5 · {cart.title} ({cart.year}), recovered by the <a href="https://gamehistory.org/simcity/">Video Game History Foundation</a>
</p>
<p class="status" aria-live="polite">{status}</p>
{#if asking && dictation}
	<p class="ask">
		<label>{promptFor(askingWhich)}: <input bind:this={nameField} bind:value={typed} maxlength="10" autocomplete="off" spellcheck="false" onkeydown={nameKey} oninput={nameInput} /></label>
		<span class="hint">Type or dictate it, or click the game's keys: the angel puts the hand on each and presses A. Return is END.</span>
	</p>
{/if}
<div class="screen">
	{#key generation}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<canvas bind:this={canvas} width={WIDTH} height={HEIGHT} tabindex="0" aria-label="The NES's screen: click it, then the arrows, X, Z, Return and Right Shift are the controller" class:armed onpointerdown={(e) => e.button === 0 && screenPointer(e)} oncontextmenu={screenMenu}></canvas>
	{/key}
</div>
{#if pieAt}
	<PieMenu pie={pieAt.pie} at={pieAt} pressed={pieAt.pressed} onchoose={pieChose} oncancel={() => ((pieAt = null), focusScreen())} />
{/if}
<MachineToolbar {bar} label="The NES's toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="The NES's outline">
	{#if shelf.has(`${id}-about`) && !shelf.out(`${id}-about`)}{@render aboutNode(true)}{/if}
	{#each outline.order.filter((k) => shelf.out(k)) as k (k)}
		{@render NODES[k]?.()}
	{/each}
	<ShelfNote {shelf} />
</section>

<style>
	.by,
	.status {
		margin: 0.2rem 0 0.4rem;
		font-size: 0.85rem;
	}
	.status {
		min-height: 1.3em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.ask {
		margin: 0 0 0.4rem;
		font-size: 0.9rem;
	}
	.ask input {
		font: inherit;
		width: 12rem;
		text-transform: uppercase;
	}
	.hint {
		opacity: 0.7;
		margin-left: 0.5rem;
		font-size: 0.8rem;
	}
	.screen {
		aspect-ratio: 256 / 240;
		max-height: 85dvh;
		max-width: 100%;
		margin: 0 auto;
		background: #000;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
		image-rendering: pixelated;
		outline: none;
	}
	canvas.armed {
		outline: 2px solid #7fd4ff;
	}
	.panels {
		display: flex;
		flex-direction: column;
		margin-top: 0.6rem;
	}
	.carts {
		margin: 0;
		padding-left: 0;
		list-style: none;
	}
	.carts li.on button {
		font-weight: bold;
	}
	.year {
		opacity: 0.7;
		margin-left: 0.3rem;
	}
	.about {
		margin-left: 0.4rem;
		opacity: 0.85;
	}
	.howto {
		margin: 0.3rem 0 0;
		padding-left: 1.2rem;
	}
	.howto li {
		margin: 0.2rem 0;
	}
	.file input {
		width: 12rem;
	}
	.saved {
		margin: 0.3rem 0 0;
		padding-left: 0;
		list-style: none;
	}
	.saved li {
		margin: 0.15rem 0;
	}
	.small {
		font-size: 0.75rem;
	}
	.pick {
		margin-left: 0.4rem;
	}
	.note {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
</style>
