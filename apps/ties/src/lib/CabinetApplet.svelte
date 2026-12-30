<script>
	/**
	 * A running machine inside an article — a PDP-7 and Type 340, pointer as light pen,
	 * with a menu of programs (cabinet-programs.js). See apps/ties/CABINET-APPLET.md.
	 */
	import { OutlineOrder } from './outline-order.svelte.js';
	import { onMount, setContext, tick, untrack } from 'svelte';
	import PlacesPie from './PlacesPie.svelte';
	import ShelfNote from './ShelfNote.svelte';
	import GuideDoc from './GuideDoc.svelte';
	import { guidePage } from './repo-docs.js';
	import { Shelf } from './shelf.svelte.js';
	import { stackFor } from './input-stack.js';
	import { webPanel } from './web-panel.svelte.js';
	import { asset } from '$app/paths';
	import { Ksr33, endOf } from '@wwsff/cabinet/lines';
	import TextConsole from './TextConsole.svelte';
	import { consolePorts } from './console-ports.js';
	import { goto } from '$app/navigation';
	import { createBeeper } from './beeper.js';
	import { canvasPng, savePicture } from './save-image.js';
	import ScreenCopy from './ScreenCopy.svelte';
	import { canvasScreen } from './screen-copy.js';
	import { switchDrawing } from './switch-drawing.js';
	import {
		Pdp7,
		KorzPdp7,
		Type340,
		KorzType340,
		LightPen,
		PEN_COLORS,
		Clock,
		Teletype,
		TinyTitan,
		Cabinet,
		DemoPlayer,
		SessionRecorder,
		replaySession,
		isSession,
		printScreen,
		disassemble,
		explain,
		explainDisplay,
		Trace,
		Monitor,
		hoverAt,
		readTag,
		cornerAt,
		placesIn,
		cornerLimits,
		clampCorner,
		moveCorner,
		preview340,
		dist2,
		MODE,
		ST340_STOPPED,
		ST340_LPHIT,
		ST340_HEDGE,
		ST340_VEDGE,
		SnapshotLibrary,
		ByteShelf,
		openOpfsShelf,
		saveCabinet,
		loadCabinet,
		MemoryStore,
		toSvg,
		paperSvg
	} from '@wwsff/cabinet';
	import { changedNodes, implant, ringPhrase, ringStats, rspScene, sayPhrase } from '@wwsff/pixie';
	import { PROGRAMS, DEFAULT_PROGRAM } from './cabinet-programs.js';
	import { useApplets } from './applets.svelte.js';
	import { openAsked, snapshotAsked } from './snapshot-shelf.js';
	import { asParent } from './snapshot-parent.js';
	import RingView from './RingView.svelte';
	import RingTree from './RingTree.svelte';
	import RingControls from './RingControls.svelte';
	import { RingOutline } from './ring-outline.svelte.js';
	import RateSlider from './RateSlider.svelte';
	import { CHORD_KEYS_LIST, EMULATOR_KEYS_HELP, altKey, emulatorKey, nextTempo, prefixedKey } from './emulator-keys.js';
	import DancePanel from './DancePanel.svelte';
	import Outline from './Outline.svelte';
	import EngelbartPanel from './EngelbartPanel.svelte';
	import WebPanel from './WebPanel.svelte';
	import AboutPanel from './AboutPanel.svelte';
	import { pageArrangement, pagePart, pageReplay, watchPage } from './page-state.svelte.js';
	import MachineToolbar from './MachineToolbar.svelte';
	import { toolbar } from './toolbar.svelte.js';
	import { BusDance, speedLoad } from './bus-dance.svelte.js';
	import { challenges } from './challenges.svelte.js';
	import { Deltas, PDP7_VOICES, Tally, pages, switchesSeedText, switchesSeedWord, watchedName } from '@wwsff/cabinet/dance';
	import { forthCell } from '@wwsff/cabinet/forth-dict';
	import KorzBrowser from './KorzBrowser.svelte';
	import { block7Node, compiler7Node, dispatchNode, seaNode } from '@wwsff/cabinet/korz/inspect';
	import VoicePicker from '@hyperties/ui/VoicePicker.svelte';
	import VoiceTone from '@hyperties/ui/VoiceTone.svelte';
	import { currentVoice } from '@hyperties/ui/voice.svelte.js';
	import { keepsForReset, shelfKeys } from './page-reset.svelte.js';

	// `onprogram`, when given, owns the program menu: a pick is passed to it (the catalog page
	// navigates to that program's entry), and the applet switches when `spec.program` changes.
	let { spec, embedded = false, onprogram = undefined } = $props();
	/** The page's toolbar: what is pinned from About, the dance, and reading aloud beside it. */
	const aboutBar = toolbar('pdp7');
	$effect(() => aboutBar.offer('tty-speak', 'Speak', ttySpeakChip, 'control', ['pdp7-tty']));
	$effect(() => aboutBar.offer('copy-screen', 'Copy screen and Copy clip', copyButtons, 'control', []));
	/** The 340's tube at its canvas's own 1024 by 1024, for Copy screen and Copy clip. */
	const copyScreens = () => (canvasEl && displayOpen ? [canvasScreen(canvasEl)] : []);
	/** The outline's top-level nodes, first to last; a person can drag them into another order, kept here. */
	const ORDER = ['pdp7-viewer', 'pdp7-dance', 'pdp7-play', 'pdp7-prog', 'pdp7-tty', 'pdp7-engelbart', 'pdp7-guide-room', 'pdp7-regs', 'pdp7-mem', 'pdp7-rings', 'pdp7-debug', 'pdp7-snaps', 'pdp7-config', 'pdp7-about'];
	const outline = new OutlineOrder('pdp7-outline-order', ORDER);

	/**
	 * The shelf (shelf.svelte.js, WEBTOP.md), on the machine's own page, not where the cabinet is
	 * embedded in an article: the outline starts with the program's own places (Play, its panel,
	 * the teletype), and the rest wait in Places. What starts out is the PDP-7's layer's
	 * (packages/cabinet/input/layers/pdp7.yml).
	 */
	const placesShelf = new Shelf('shelf:pdp7');
	if (!untrack(() => embedded)) setContext('shelf', placesShelf);
	$effect(() => () => placesShelf.dispose());
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js): the page's own
	// settings, the cabinet's (its views, panels, the teletype's voice) and the games' scores.
	$effect(() => (embedded ? undefined : keepsForReset({ keys: [/^cabinet-/, /^dance-pdp7$/, ...shelfKeys('shelf:pdp7')], kept: 'saved music seeds' })));
	const pdp7Plan = stackFor('pdp7-workstation', undefined, [], []).options.places;
	const order = $derived(outline.order);
	const moveNode = outline.move;

	const programs = PROGRAMS.map((p) => p.createInstance?.() ?? p);
	const programById = (id) => programs.find((p) => p.id === id) ?? null;

	// The spec picks the first program; after that the menu owns it, or `onprogram` does.
	let programId = $state(untrack(() => spec.program ?? DEFAULT_PROGRAM));
	const program = $derived(programById(programId));

	// A `follows:` transclusion on the page shows the article for the program running.
	// monitor() reaches the running machine's core and symbols from the page, out of band.
	const board = useApplets();
	$effect(() => {
		if (!board) return;
		board[spec.id ?? 'cabinet'] = { program: programId, label: program?.label ?? '', help: program?.help ?? null, monitor: () => monitor };
	});
	// Each program opens the 340 or not (display: false); the reader can open or close it any time.
	let displayOpen = $state(untrack(() => programById(programId)?.display !== false));
	let switches = $state(0);

	// Four implementations of one PDP-7, each tested against the one before (SEA-OF-SLOTS.md).
	// `spec.cpu` picks one; without it, `?cpu=interpret` in the page's address does, so a link can
	// say which. The spec wins because a client-side navigation creates this before the address changes.
	const CPUS = [
		{ id: 'pdp7', label: 'switch statements, after SIMH', title: 'Pdp7: the TypeScript port of SIMH, the reference' },
		{ id: 'interpret', label: 'Korz interpreter', title: 'Searches the sea of slots on every dispatch' },
		{ id: 'resolve', label: 'Korz resolver', title: 'Dispatches through tables resolved from the slots' },
		{ id: 'compile', label: 'Korz compiler', title: 'Compiles runs of instructions into JavaScript functions' }
	];
	const CPU_DEFAULT = 'compile';
	const cpuFromPage = () => {
		const want = spec.cpu ?? (globalThis.location ? new URL(globalThis.location.href).searchParams.get('cpu') : null);
		return CPUS.some((c) => c.id === want) ? want : CPU_DEFAULT;
	};
	let cpuLevel = $state(untrack(cpuFromPage));

	// Forth cartridges: Mitch's kernel runs its own threads, or the Forth device runs them
	// (FORTH-DEVICE.md). Same image either way. The device is slots, so it needs a Korz CPU.
	const FORTHS = [
		{ id: 'software', label: 'software', title: "Mitch's kernel runs NEXT and the primitives on the PDP-7" },
		{ id: 'hardware', label: 'hardware', title: 'The Forth device runs NEXT, the primitives and FIND itself, a word per memory cycle' }
	];
	const FORTH_DEFAULT = 'hardware';
	const forthFromPage = () => {
		const want = spec.forth ?? (globalThis.location ? new URL(globalThis.location.href).searchParams.get('forth') : null);
		return FORTHS.some((f) => f.id === want) ? want : FORTH_DEFAULT;
	};
	let forthLevel = $state(untrack(forthFromPage));

	let canvasEl = $state(null);
	let figureEl = $state(null);
	let captionEl = $state(null);
	const SWITCH_BITS = Array.from({ length: 18 }, (_, i) => 0o400000 >>> i);
	let paused = $state(false);
	let fitSide = $state(null);
	let status = $state('loading');
	let error = $state(null);
	let running = $state(false);

	const size = $derived(Number(spec.size) || 1024);
	// The tube's side: a size the reader dragged to wins over the fitted one, and is kept.
	// The tube is square and centred, black letterbox left and right, never above or below.
	const SIDE_KEY = 'cabinet-display-side';
	let userSide = $state(untrack(() => Number(globalThis.localStorage?.getItem(SIDE_KEY)) || null));
	// The figure always fills the pane's width; the panels span it, whatever the tube.
	let figW = $state(0);
	const side = $derived(Math.min(userSide ?? fitSide ?? size, figW || Infinity));
	// The figure's height once the bottom edge has been dragged: a floor, so content taller
	// than it still shows, and height past the content goes to the growing panel.
	const HEIGHT_KEY = 'cabinet-height';
	// Every panel has its own grip now; the figure is as tall as its panels, so it ends in one grip.
	let figHeight = $state(null);
	store(HEIGHT_KEY, null);

	// The tube stays square and, with the console, menu and demo rows, fits the scrolling
	// pane it sits in. The reserve is fixed, not measured, so switching programs or starting
	// a demo never resizes the tube; the demo's caption lines and the rows a program adds
	// push what is below them down.
	const TITLE_ALLOWANCE = 12;
	const CAPTION_RESERVE = 130;
	const MIN_SIDE = 200;

	function scrollParent(el) {
		for (let e = el?.parentElement; e; e = e.parentElement) {
			const oy = getComputedStyle(e).overflowY;
			if (oy === 'auto' || oy === 'scroll') return e;
		}
		return document.documentElement;
	}

	function fit(scroller) {
		if (!figureEl) return;
		const width = figureEl.parentElement?.clientWidth ?? size;
		const height = scroller.clientHeight - CAPTION_RESERVE - TITLE_ALLOWANCE;
		fitSide = Math.floor(Math.max(MIN_SIDE, Math.min(size, width, height)));
	}

	// Edge drags. The figure's bottom edge sets its height, no shorter than the content. The
	// tube's edges scale the tube; it is centred, so start ± 2·dx keeps the edge under the pointer.
	let edgeDrag = $state(null);

	/** The figure's height with the growing panel at its own size, none of the spare. */
	function contentHeight() {
		if (!figureEl) return 0;
		const cs = getComputedStyle(figureEl);
		const below = parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth);
		const line = memEl?.querySelector('.mem-line')?.offsetHeight ?? 0;
		const bottom = captionEl?.getBoundingClientRect().bottom ?? figureEl.getBoundingClientRect().bottom;
		return bottom - figureEl.getBoundingClientRect().top + below - (memOpen ? (MEM_LINES - MEM_MIN_LINES) * line : 0) - (ringsGrow ? ringsExtra : 0) - (ttyOpen ? ttyExtra : 0);
	}

	function setHeight(want) {
		figHeight = Math.round(Math.max(want, contentHeight()));
	}
	function setSide(want) {
		userSide = Math.round(Math.max(MIN_SIDE / 2, Math.min(figW || 4096, want)));
	}

	function onEdgeDown(event, edge) {
		if (event.button !== 0) return;
		event.preventDefault();
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			// Synthetic pointers cannot be captured; the drag still tracks while over the edge.
		}
		edgeDrag = { edge, x0: event.clientX, y0: event.clientY, side0: side, h0: figureEl?.offsetHeight ?? side };
	}
	function onEdgeMove(event) {
		if (!edgeDrag) return;
		const d = edgeDrag;
		const dx = event.clientX - d.x0;
		const dy = event.clientY - d.y0;
		if (d.edge === 'bottom') setHeight(d.h0 + dy);
		else if (d.edge === 'tube-bottom') setSide(d.side0 + dy);
		else setSide(d.edge === 'tube-right' ? d.side0 + 2 * dx : d.side0 - 2 * dx);
	}
	function store(key, value) {
		try {
			if (value) localStorage.setItem(key, String(value));
			else localStorage.removeItem(key);
		} catch {
			// Blocked storage: the size lasts until the page is left.
		}
	}
	function onEdgeUp(event) {
		if (!edgeDrag && event.type !== 'keydown') return;
		edgeDrag = null;
		if (event.pointerId !== undefined && event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
		store(SIDE_KEY, userSide);
		store(HEIGHT_KEY, figHeight);
	}
	function onEdgeKey(event, edge) {
		const step = { ArrowLeft: -16, ArrowDown: 16, ArrowRight: 16, ArrowUp: -16 }[event.key];
		if (!step) return;
		event.preventDefault();
		if (edge === 'bottom') setHeight((figureEl?.offsetHeight ?? side) + step);
		else setSide(side + step);
		onEdgeUp(event);
	}
	/** Double-click: the height drops to the content, the tube fits the pane. */
	function onEdgeReset(edge) {
		if (edge === 'bottom') figHeight = null;
		else userSide = null;
		store(SIDE_KEY, userSide);
		store(HEIGHT_KEY, figHeight);
	}
	// Keys from before the figure and the tube were sized apart.
	for (const k of ['cabinet-side', 'cabinet-aspect', 'cabinet-width']) store(k, null);
	const EDGE_LABEL = {
		bottom: 'Cabinet height, bottom edge',
		'tube-left': 'Display size, left edge',
		'tube-right': 'Display size, right edge',
		'tube-bottom': 'Display size, bottom edge'
	};
	const EDGE_TITLE = {
		bottom: 'Drag to change the height; double-click for the content’s own height',
		'tube-left': 'Drag to resize the display; double-click to fit the pane',
		'tube-right': 'Drag to resize the display; double-click to fit the pane',
		'tube-bottom': 'Drag to resize the display; double-click to fit the pane'
	};
	const bootChunk = 100_000;

	// A PDP-7 memory cycle is 1.75 µs. Pacing is by wall clock, never by the monitor's
	// refresh rate; a stall longer than MAX_DT_MS is a hiccup, not a debt to repay.
	const CYCLES_PER_MS = 1000 / 1.75;
	const MAX_DT_MS = 250;
	// A frame runs the machine in chunks until it has caught up or spent its budget, so MAX is
	// as fast as this computer goes and the page still draws 60 times a second.
	const CHUNK_CYCLES = 25_000;
	const FRAME_BUDGET_MS = 10;
	const SPEEDS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 3, 5, 10, 20, 30, 50, 100, Infinity];
	let speed = $state(untrack(() => programById(programId)?.speed ?? 1));
	// An instruction is one cycle (operate, IOT) or two (memory reference), three when
	// indirect: 1× is 190,000 to 570,000 instructions a second, and even .001× is a blur.
	// Trace paces by instructions instead, this many ms apart, with the views following.
	const TRACES = [1000, 300, 100, 30];
	let traceMs = $state(0);
	let traceOwed = 0;
	const traceLabel = (ms) => (ms >= 1000 ? `${ms / 1000} s` : `.${String(ms / 1000).slice(2)} s`);
	/** One scale, slowest first: trace intervals, then multiples of a real PDP-7. */
	const RATES = [
		...TRACES.map((ms) => ({
			trace: ms,
			label: traceLabel(ms),
			title: `Trace: one instruction every ${ms >= 1000 ? `${ms / 1000} s` : `${ms} ms`}, the views following the PC`
		})),
		...SPEEDS.map((s) => ({
			speed: s,
			label: s === Infinity ? 'MAX' : `${String(s).replace(/^0/, '')}×`,
			title:
				s === Infinity
					? 'As fast as this computer can go'
					: s === 1
						? '1× is a real PDP-7: 571,429 memory cycles a second, 1.75 µs each'
						: `${s}× a real PDP-7: ${Math.round(571_429 * s).toLocaleString()} cycles a second${s > 10 ? ', if this computer keeps up' : ''}`
		}))
	];
	const rateIndex = $derived(
		traceMs ? RATES.findIndex((r) => r.trace === traceMs) : RATES.findIndex((r) => r.speed === speed)
	);

	function setRate(i) {
		const r = RATES[Math.max(0, Math.min(RATES.length - 1, i))];
		if (r.trace) setTrace(r.trace);
		else setSpeed(r.speed);
	}

	let lastNow = null;
	let owed = 0;

	let box = null;
	let cpu = null;
	/** The Forth device, when the program plugged one in. */
	let forthDev = null;
	let t340 = null;
	let pen = null;
	let pressedId = null;
	let monitor = null;
	let raf = 0;
	let player = null;
	let demoCaption = $state('');
	let demoOn = $state(false);
	/** The demo is waiting where the person took over: a click or key paused it, PLAY goes on from there. */
	let demoHeld = $state(false);
	const demoDriving = $derived(demoOn && !demoHeld);
	// The program's own switches (program.toggles: the DataHand's camera): which are on, and the last complaint.
	let toggleOn = $state({});
	let toggleNote = $state('');
	// Bumped when a slider moves, so the program's own get() is read again.
	let sliderTick = $state(0);
	const sliderValue = (s) => (sliderTick, s.get());
	/** Toggles that know their own state (on()) can change each other: read them all again. */
	function syncToggles() {
		const next = { ...toggleOn };
		for (const t of program?.toggles ?? []) if (t.on) next[t.id] = !!t.on();
		toggleOn = next;
	}
	function onSlider(s, event) {
		s.set(Number(event.currentTarget.value));
		sliderTick += 1;
		syncToggles();
	}

	// The 340 refreshes hundreds of times per browser frame. Showing only the last one
	// aliases: anything the program draws on some refreshes and not others (the ring
	// around the cross while the pen is on it) pops in and out. The eye on real glass
	// integrated every refresh, so we do too: each stroke's brightness is the fraction
	// of this batch's frames that drew it.
	const PHOSPHOR_FRAMES = 48;
	let batch = [];

	// The bus dance: each beat, what the CPU ran, which display blocks the 340 drew, and what the
	// Forth device did. Without a compiler the CPU is heard by where its PC was between runs.
	const dance = new BusDance(PDP7_VOICES, 'saucer');
	const danceBlocks = new Deltas();
	const dancePcs = new Tally();
	const danceStrokes = new Tally();
	const danceForth = new Deltas();
	let danceAt = { cycles: 0, ms: 0 };
	/** Where the pen was last, in 340 points, while it is down: its drags build the dance's tension. */
	let danceGrab = null;
	function danceHits() {
		const forth = forthDev?.stats;
		return {
			cpu: cpu?.compiler ? danceBlocks.step(cpu.compiler.list().map((b) => [b.entry, b.retired])) : dancePcs.take(),
			340: danceStrokes.take(),
			forth: forth ? danceForth.step([[0, forth.cells], [1, forth.handoffs], [2, forth.finds], [3, forth.hits]]) : []
		};
	}
	// The words the dance listens to, by name: a label, or a Forth variable found in the dictionary.
	// Looked up again every couple of seconds, since a Forth program can define one at any time.
	let danceCells = [];
	let danceLookup = { text: '', at: -Infinity };
	// A program's finish (program.finish: HILO's play-again, DUEL's halt) heard once, as it comes,
	// every frame, music or not: the dance cheers it, and the program's challenge counts it.
	let finished = false;
	/** Wins in a row toward the program's challenge; a loss, a reboot or another program starts it over. */
	let challengeRow = $state(0);
	function hearFinish() {
		if (!cpu) return;
		const done = program?.finish?.(cpu) ?? null;
		if (done && !finished) {
			dance.celebrate(done.score, done.pan ?? 0);
			const c = program?.challenge;
			if (c) {
				challengeRow = c.win(done) ? challengeRow + 1 : 0;
				if (challengeRow >= c.row) {
					challenges.complete(c.id, c.clue?.read(cpu) ?? null);
					challengeRow = 0;
					challengeNews = `${c.label}: done, ${c.row} in a row.`;
				} else challengeNews = challengeRow ? `${c.label}: ${challengeRow} of ${c.row}.` : '';
			}
		}
		finished = !!done;
	}
	/** What the challenge line last said happened, for screen readers. */
	let challengeNews = $state('');
	/** A challenge step's "show me": open the node it names, at the word it names, and bring it into view. */
	function showMe(show) {
		if (show.node === 'pdp7-mem') {
			memOpen = true;
			memView = 'code';
			memFollow = false;
			const at = show.symbol ? byName.get(show.symbol.toUpperCase()) : undefined;
			if (at !== undefined) memGo(at, true);
		}
		requestAnimationFrame(() => document.querySelector(`[data-outline="${show.node}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
	}
	function danceWatched() {
		if (!cpu) return [];
		ringListen();
		const ms = performance.now();
		if (danceLookup.text !== dance.listen || ms - danceLookup.at > 2000) {
			const labels = new Map(symbols.map((s) => [s.name.toLowerCase(), s.addr]));
			const read = (a) => cpu.read(a);
			danceCells = dance.listen
				.split(/\s+/)
				.filter(Boolean)
				.map((name) => ({ name, addr: forthCell(read, labels, watchedName(name).toLowerCase()) }))
				.filter((c) => c.addr >= 0);
			danceLookup = { text: dance.listen, at: ms };
			danceSpots = forthCell(read, labels, 'spots');
		}
		return danceCells.map((c) => ({ name: c.name, value: cpu.read(c.addr) }));
	}
	/**
	 * A drawing heard as it is finished. Each ring area the PIXIE rings panel shows (program.rings,
	 * by symbol) is looked at a few times a second while the dance plays; once it has changed and
	 * then held still for its `listen.quiet` ms (a drawing sequence over), what changed since it
	 * last held still is played back and said. What was there at first is not news.
	 */
	let ringHeard = {};
	const sameRing = (a, b) => a.beg === b.beg && a.words.length === b.words.length && a.words.every((w, i) => w === b.words[i]);
	function ringListen() {
		const ms = performance.now();
		for (const ring of ringsCfg) {
			const listen = ring.listen ?? {};
			if (listen === false) continue;
			const heard = (ringHeard[ring.key] ??= { settled: null, last: null, changedAt: 0, at: -Infinity });
			if (ms - heard.at < 250) continue;
			heard.at = ms;
			const shot = captureRings(ring);
			if (!shot.image) continue;
			const img = shot.image;
			if (!heard.settled) {
				heard.settled = img;
				heard.last = img;
				continue;
			}
			if (!sameRing(img, heard.last)) {
				heard.last = img;
				heard.changedAt = ms;
				continue;
			}
			if (heard.last === heard.settled || ms - heard.changedAt < (listen.quiet ?? 700)) continue;
			const scene = rspScene(img, shot.roots);
			const phrase = ringPhrase(scene, changedNodes(scene, heard.settled), { most: listen.most ?? 48 });
			heard.settled = img;
			if (phrase.tones.length) dance.flourish(phrase.tones, listen.say === false ? '' : sayPhrase(phrase));
		}
	}
	/** A ring's ♪: the whole structure played back, from a click, so the dance starts if it was off. */
	function hearRings(ring, scene) {
		if (!dance.on) dance.toggle();
		const phrase = ringPhrase(scene, null, { most: ring.listen?.most ?? 48 });
		dance.flourish(phrase.tones, sayPhrase(phrase));
	}
	const signed18 = (w) => (w & 0o400000 ? (w & 0o777777) - 0o1000000 : w & 0o777777);
	/** Where the pointer is on the tube, in 340 points, and whether its button is down; null off the tube. */
	let dancePointer = null;
	/** Forth's SPOTS, where a drawn hand's landmarks are, once found: fingertips are 4 8 12 16 20. */
	let danceSpots = -1;
	function dancePen(event, down) {
		if (!dance.on || !canvasEl) return;
		dancePointer = { ...gridFromEvent(event), down };
		dancePenNow();
	}
	/**
	 * The strokes of the last frame under the pointer, nearest first, how far along each it is and
	 * its tag; and the fingertip it is on. Every frame too, so a hand moving under a still pointer
	 * strums it.
	 */
	function dancePenNow() {
		if (!dance.on || !dancePointer) return;
		const { x, y, down } = dancePointer;
		const segs = t340?.lastFrame?.segments ?? [];
		const reach = 24;
		const read = cpu ? (a) => cpu.read(a) : null;
		const titles = new Map();
		const title = (tag) => {
			if (!tag || !read) return undefined;
			if (!titles.has(tag)) titles.set(tag, readTag(read, tag)?.title || undefined);
			return titles.get(tag);
		};
		const under = [];
		segs.forEach((s, i) => {
			if (!s.intensify) return;
			const dx = s.x1 - s.x0;
			const dy = s.y1 - s.y0;
			const len2 = dx * dx + dy * dy;
			const along = len2 ? Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / len2)) : 0;
			const d2 = (x - s.x0 - along * dx) ** 2 + (y - s.y0 - along * dy) ** 2;
			if (d2 <= reach * reach) under.push({ addr: s.addr, along, scan: i / segs.length, tag: title(s.tag), d2 });
		});
		under.sort((a, b) => a.d2 - b.d2);
		let tip = -1;
		if (read && danceSpots >= 0)
			for (let f = 0; f < 5 && tip < 0; f += 1) {
				const at = danceSpots + 2 * (4 * f + 4);
				const sx = signed18(read(at));
				const sy = signed18(read(at + 1));
				if ((sx || sy) && Math.hypot(x - sx, y - sy) <= reach) tip = f;
			}
		dance.pen({ x, y, down, under: under.slice(0, 3), tip });
	}
	function danceFrame(now) {
		hearFinish();
		dance.switches = switches;
		dance.frame(now, danceHits, danceGauges, danceWatched);
		dancePenNow();
	}
	function danceGauges() {
		const ms = performance.now();
		const cycles = box?.cycles ?? 0;
		const ratio = paused ? 0 : (cycles - danceAt.cycles) / Math.max(1, ms - danceAt.ms) / CYCLES_PER_MS;
		danceAt = { cycles, ms };
		return { load: speedLoad(ratio), fill: (t340?.lastFrame?.segments.length ?? 0) / 1500 };
	}

	function collectFrame(f) {
		if (dance.on) for (const s of f.segments) if (s.intensify) danceStrokes.add(s.block);
		batch.push(f);
		if (batch.length > PHOSPHOR_FRAMES) batch.shift();
	}

	function integrate(frames) {
		const seen = new Map();
		for (const f of frames) {
			for (const s of f.segments) {
				if (!s.intensify) continue;
				const key = `${s.x0},${s.y0},${s.x1},${s.y1}`;
				const hit = seen.get(key);
				if (hit) hit.n += 1;
				else seen.set(key, { s, n: 1 });
			}
		}
		return seen;
	}

	// Display knobs, burned in for now. They are the uniforms the WebGPU phosphor shader
	// will take later. floor and gamma lift the 340's low intensities (SRAST draws at 0)
	// so they read on a modern screen; contrast scales, brightness offsets.
	// Linear in intensity above the floor, so each of the 340's eight levels is an even step.
	const PHOSPHOR = { brightness: 0.04, contrast: 1.0, gamma: 1.0, floor: 0.35 };

	// 340 intensity (0..7) and coverage (fraction of integrated refreshes that drew it) to alpha.
	function phosphor(intensity, coverage) {
		const { brightness, contrast, gamma, floor } = PHOSPHOR;
		const i = Math.min(Math.max(intensity ?? 7, 0), 7) / 7;
		const level = floor + (1 - floor) * i ** gamma;
		const energy = level * (0.2 + 0.8 * coverage);
		return Math.min(1, Math.max(0, brightness + contrast * energy));
	}

	function drawSegments(ctx, seen, total) {
		const stroke = '#9fe8a0';
		ctx.strokeStyle = stroke;
		ctx.fillStyle = stroke;
		ctx.lineWidth = 1.5;
		ctx.lineCap = 'round';
		for (const { s, n } of seen.values()) {
			const alpha = phosphor(s.intensity, n / total);
			const y0 = 1023 - s.y0;
			const y1 = 1023 - s.y1;
			if (s.x0 === s.x1 && s.y0 === s.y1) {
				// Dots (the tracking spiral) land on few refreshes; a point on glass glows longer than that.
				ctx.globalAlpha = Math.min(1, alpha * 1.8 + 0.15);
				const d = Math.max(2, s.scale || 1);
				ctx.fillRect(s.x0 - d / 2, y0 - d / 2, d, d);
			} else {
				ctx.globalAlpha = alpha;
				// A brighter beam makes a bigger spot on the glass.
				ctx.lineWidth = 0.9 + 0.9 * (Math.min(Math.max(s.intensity ?? 7, 0), 7) / 7);
				ctx.beginPath();
				ctx.moveTo(s.x0, y0);
				ctx.lineTo(s.x1, y1);
				ctx.stroke();
			}
		}
		ctx.globalAlpha = 1;
	}

	// The phosphor screen: the glass keeps what the beam put on it and lets it go in real time,
	// whatever speed the machine runs at. Each stroke is added to the glow as the 340 draws it, the
	// glow fades by a fixed fraction a second and spreads a little into its neighbours, and the
	// beam's latest spot is drawn on top in the blue-white of P7's fast flash. At full speed the 340
	// passes over a picture hundreds of times a second and it holds steady; slowed down, the beam
	// can be seen drawing it a stroke at a time, and the strokes behind it fading.
	const GLOW = { persistence: 0.35, spread: 0.6, strokes: 200_000 };
	let fresh = [];
	let glowCanvas = null;
	let glowScratch = null;
	let glowAt = 0;
	function collectStroke(s) {
		if (screenMode !== 'phosphor' || !s.intensify) return;
		if (fresh.length < GLOW.strokes) fresh.push(s);
		else fresh[fresh.length - 1] = s;
	}
	function glowBuffers() {
		if (glowCanvas) return true;
		if (typeof OffscreenCanvas === 'undefined') return false;
		glowCanvas = new OffscreenCanvas(1024, 1024);
		glowScratch = new OffscreenCanvas(1024, 1024);
		return true;
	}
	function drawGlow(ctx) {
		if (!glowBuffers()) return;
		const g = glowCanvas.getContext('2d');
		const now = performance.now();
		const dt = glowAt ? Math.min(0.5, (now - glowAt) / 1000) : 0;
		glowAt = now;
		// Fade, and spread by a fraction of a pixel, through the scratch buffer.
		const keep = Math.exp(-dt / GLOW.persistence);
		const sc = glowScratch.getContext('2d');
		sc.globalCompositeOperation = 'copy';
		sc.filter = dt > 0 && GLOW.spread > 0 ? `blur(${GLOW.spread * Math.min(1, dt * 30)}px)` : 'none';
		sc.drawImage(glowCanvas, 0, 0);
		sc.filter = 'none';
		g.globalCompositeOperation = 'copy';
		g.globalAlpha = keep;
		g.drawImage(glowScratch, 0, 0);
		g.globalAlpha = 1;
		// The strokes drawn since the last frame, each once however often the 340 passed over it.
		// Lighten: a stroke brings the glass up to its own brightness, never past the phosphor's green.
		g.globalCompositeOperation = 'lighten';
		const seen = integrate([{ segments: fresh }]);
		const passes = Math.max(1, ...[...seen.values()].map((v) => v.n));
		g.strokeStyle = '#9fe8a0';
		g.fillStyle = '#9fe8a0';
		g.lineCap = 'round';
		for (const { s, n } of seen.values()) {
			const a = phosphor(s.intensity, Math.min(1, (n / passes) * 2));
			const y0 = 1023 - s.y0;
			if (s.x0 === s.x1 && s.y0 === s.y1) {
				g.globalAlpha = Math.min(1, a * 1.6);
				const d = Math.max(2, s.scale || 1);
				g.fillRect(s.x0 - d / 2, y0 - d / 2, d, d);
			} else {
				g.globalAlpha = a;
				g.lineWidth = 0.9 + 0.9 * (Math.min(Math.max(s.intensity ?? 7, 0), 7) / 7);
				g.beginPath();
				g.moveTo(s.x0, y0);
				g.lineTo(s.x1, 1023 - s.y1);
				g.stroke();
			}
		}
		g.globalAlpha = 1;
		g.globalCompositeOperation = 'source-over';
		ctx.drawImage(glowCanvas, 0, 0);
		// The beam's spot, slowed enough to be seen: where the last stroke ended.
		const last = fresh.at(-1);
		if (last && speed < 1) {
			ctx.save();
			ctx.globalCompositeOperation = 'lighter';
			ctx.fillStyle = 'rgba(200, 220, 255, 0.9)';
			ctx.beginPath();
			ctx.arc(last.x1, 1023 - last.y1, 3, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}
		fresh = [];
	}

	function drawFrame() {
		if (tty && ttyWaiting !== tty.waiting) ttyWaiting = tty.waiting;
		const canvas = canvasEl;
		if (!canvas || !t340) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.fillStyle = '#0a0f0a';
		ctx.fillRect(0, 0, 1024, 1024);
		// The steady display draws core as it is now through a shadow 340, so the picture holds still
		// however slowly the CPU runs. The editor only takes its handles from it: drawing one snapshot
		// would flicker whatever the program changes between refreshes (blink, SYMELEC's tracking net,
		// lists rebuilt every frame), which the integrated refreshes smooth as glass did.
		const edited = editOn || steadyScreen ? editPicture() : null;
		const frames = steadyScreen ? [{ segments: edited }] : batch.length ? batch : [{ segments: t340.lastFrame?.segments ?? t340.segments }];
		const seen = integrate(frames);
		if (screenMode === 'phosphor' && !editOn) drawGlow(ctx);
		else drawSegments(ctx, seen, frames.length);
		batch = [];
		const showPen = !editOn && ((player && !demoHeld) || pressedId !== null);
		if (showPen) sensePen(seen, frames.length);
		const hovered = editOn ? null : hoverTip();
		if (hovered && outlineOn) drawHover(ctx, hovered);
		if (showPen) drawPen(ctx);
		if (editOn) drawHandles(ctx, edited);
	}

	// The pointer is one tool at a time: a light pen in one of eight colors, or the editor.
	const TOOL_KEY = 'cabinet-tool';
	let tool = $state(untrack(() => {
		const t = globalThis.localStorage?.getItem(TOOL_KEY);
		return t === 'edit' ? 'edit' : Math.min(7, Math.max(0, Number(t) || 0));
	}));
	const editOn = $derived(tool === 'edit');
	let toolMenuOpen = $state(false);
	let toolMenuEl = $state(null);
	$effect(() => {
		if (!toolMenuOpen) return;
		const close = (e) => {
			if (!toolMenuEl?.contains(e.target)) toolMenuOpen = false;
		};
		const esc = (e) => e.key === 'Escape' && (toolMenuOpen = false);
		document.addEventListener('pointerdown', close, true);
		document.addEventListener('keydown', esc);
		return () => {
			document.removeEventListener('pointerdown', close, true);
			document.removeEventListener('keydown', esc);
		};
	});
	function setTool(t) {
		tool = t;
		store(TOOL_KEY, String(t));
		editGrab = null;
		editNote = t === 'edit' ? 'Drag the end of a line.' : '';
		if (!pen) return;
		if (t === 'edit') pen.enabled = false;
		else pen.color = PEN_COLORS[t];
	}

	// How the tube is drawn. 'machine': the 340's own refreshes, which flicker when the CPU is slow,
	// as the real one would. 'steady': core as it is now, redrawn every frame, whatever the CPU does.
	const SCREEN_KEY = 'cabinet-screen';
	let screenMode = $state(untrack(() => globalThis.localStorage?.getItem(SCREEN_KEY) ?? 'auto'));
	const steadyScreen = $derived(screenMode === 'steady' || (screenMode === 'auto' && (paused || traceMs > 0 || speed < 1)));
	function setScreenMode(m) {
		screenMode = m;
		fresh = [];
		glowCanvas?.getContext('2d').clearRect(0, 0, 1024, 1024);
		store(SCREEN_KEY, m);
	}

	// Edit mode: drag a corner of what the 340 draws by rewriting its two vector words in core.
	// The program's own structures don't change, so PIXIE's next recompile puts its picture back.
	let editGrab = null;
	let editAt = null;
	let editNote = $state('Drag the end of a line.');
	// Off unless asked for: the memory panel follows the words being edited.
	const EDIT_SHOW_KEY = 'cabinet-edit-show-memory';
	let editShow = $state(untrack(() => globalThis.localStorage?.getItem(EDIT_SHOW_KEY) === 'on'));
	let editWords = $state([]);
	function toggleEditShow() {
		editShow = !editShow;
		store(EDIT_SHOW_KEY, editShow ? 'on' : '');
		if (editShow) showEditWords();
	}
	function showEditWords() {
		if (!editShow || !editWords.length) return;
		const first = Math.min(...editWords);
		// Code view shows each word disassembled beside its source line, which is what a poke changes.
		openMemAt(first, memView === 'octal' || memView === 'trace' ? 'code' : undefined);
	}
	// Generous, so the nearest corner is picked without precise pointing.
	const EDIT_RADIUS = 40;

	function editPicture() {
		const start = t340.startAddr;
		return start >= 0 ? preview340((a) => cpu.read(a), start) : (t340.lastFrame?.segments ?? t340.segments);
	}

	let editHover = $state(false);
	let editDragging = $state(false);

	function drawHandles(ctx, segs) {
		const read = (a) => cpu.read(a);
		const near = editGrab ? null : editAt && cornerAt(segs, editAt.x, editAt.y, EDIT_RADIUS, read);
		if (editHover !== !!near) editHover = !!near;
		ctx.save();
		ctx.lineWidth = 1;
		ctx.strokeStyle = 'rgba(255, 210, 122, 0.45)';
		for (const s of segs) if (s.kind === 'vector' && s.intensify) ctx.strokeRect(s.x1 - 3, 1023 - s.y1 - 3, 6, 6);
		// Places set by POINT words: diamonds, since they move whatever is drawn from them.
		for (const p of placesIn(segs, read)) {
			ctx.beginPath();
			ctx.moveTo(p.x, 1023 - p.y - 5);
			ctx.lineTo(p.x + 5, 1023 - p.y);
			ctx.lineTo(p.x, 1023 - p.y + 5);
			ctx.lineTo(p.x - 5, 1023 - p.y);
			ctx.closePath();
			ctx.stroke();
		}
		// The words meeting at the corner hold at most 127 each way: the corner can't leave this box.
		const box = editGrab?.box;
		if (box) {
			ctx.fillStyle = 'rgba(255, 210, 122, 0.05)';
			ctx.strokeStyle = editGrab.pinned ? 'rgba(255, 140, 90, 0.7)' : 'rgba(255, 210, 122, 0.3)';
			ctx.setLineDash([6, 6]);
			ctx.fillRect(box.x0, 1023 - box.y1, box.x1 - box.x0, box.y1 - box.y0);
			ctx.strokeRect(box.x0, 1023 - box.y1, box.x1 - box.x0, box.y1 - box.y0);
			ctx.setLineDash([]);
		}
		const pick = editGrab ? { x: editGrab.x, y: editGrab.y } : near;
		if (pick) {
			ctx.lineWidth = 2;
			ctx.strokeStyle = editGrab?.refused ? '#ff6b6b' : '#ffd27a';
			ctx.strokeRect(pick.x - 8, 1023 - pick.y - 8, 16, 16);
		}
		ctx.restore();
	}

	function editDown(event) {
		const { x, y } = gridFromEvent(event);
		const corner = cornerAt(editPicture(), x, y, EDIT_RADIUS, (a) => cpu.read(a));
		if (!corner) {
			editNote = 'Nothing to grab here: point at the end of a line, or a diamond where text or a line starts.';
			return;
		}
		const box = cornerLimits((a) => cpu.read(a), corner);
		if (!box) {
			editNote = 'That line is cut short by the edge of the screen, so its word does not say where it ends.';
			return;
		}
		editGrab = { corner, box, x: corner.x, y: corner.y, refused: false, pinned: false };
		editDragging = true;
		const words = [corner.place?.xAt, corner.place?.yAt, corner.into?.addr, corner.outOf?.addr].filter((a) => a !== undefined);
		editWords = words;
		showEditWords();
		editNote = `${corner.place ? 'Placed by POINT words' : 'Corner'} ${corner.x},${corner.y}: words ${words.map((a) => oct(a, 5)).join(', ')}`;
		try {
			canvasEl.setPointerCapture(event.pointerId);
		} catch {
			// Synthetic pointers can't be captured; the drag still works while inside.
		}
		pressedId = event.pointerId;
	}

	function editMove(event) {
		const { x, y } = gridFromEvent(event);
		editAt = { x, y };
		if (!editGrab || event.pointerId !== pressedId) return drawFrame();
		// Outside the box, follow as far as the words allow, along whichever axis still can.
		const to = clampCorner(editGrab.corner, editGrab.box, x, y);
		editGrab.pinned = to.x !== x || to.y !== y;
		const c = editGrab.corner;
		if (to.x !== c.x || to.y !== c.y) {
			const pokes = moveCorner((a) => cpu.read(a), c, to.x, to.y);
			editGrab.refused = !pokes;
			if (pokes) {
				for (const [a, w] of pokes) monitor.poke(a, w);
				if (editShow && memOpen) refreshMem();
				const dx = to.x - c.x;
				const dy = to.y - c.y;
				editGrab.corner = {
					x: to.x,
					y: to.y,
					into: c.into && { ...c.into, x1: c.into.x1 + dx, y1: c.into.y1 + dy },
					outOf: c.outOf && { ...c.outOf, x0: c.outOf.x0 + dx, y0: c.outOf.y0 + dy },
					place: c.place
				};
				editGrab.x = to.x;
				editGrab.y = to.y;
			}
		}
		editNote = editGrab.pinned
			? 'At the edge: a vector word moves at most 127 each way, so the corner stops at the dashed box.'
			: `Corner ${editGrab.x},${editGrab.y}`;
		drawFrame();
	}

	function editUp(event) {
		if (event.pointerId !== pressedId) return;
		pressedId = null;
		editGrab = null;
		editDragging = false;
		if (canvasEl?.hasPointerCapture(event.pointerId)) canvasEl.releasePointerCapture(event.pointerId);
	}

	// penGlow: how much phosphor light the photocell sees, 0..1, eased so it swells and fades.
	// penFlash: 1 when the 340 latched a hit for this pen, decaying; the program saw it.
	let penGlow = 0;
	let penFlash = 0;
	let hitSeen = null;

	function sensePen(seen, total) {
		const r = pen.aperture;
		let light = 0;
		for (const { s, n } of seen.values()) {
			if (dist2(pen.x, pen.y, s.x0, s.y0, s.x1, s.y1) > r * r) continue;
			const a = phosphor(s.intensity, n / total);
			const dx = s.x1 - s.x0;
			const dy = s.y1 - s.y0;
			const len2 = dx * dx + dy * dy;
			if (len2 === 0) {
				light += a * Math.max(2, s.scale || 1);
				continue;
			}
			// Length of the stroke inside the aperture circle.
			const fx = s.x0 - pen.x;
			const fy = s.y0 - pen.y;
			const b = (fx * dx + fy * dy) / len2;
			const c = (fx * fx + fy * fy - r * r) / len2;
			const disc = Math.sqrt(Math.max(0, b * b - c));
			const t0 = Math.max(0, -b - disc);
			const t1 = Math.min(1, -b + disc);
			light += a * Math.max(0, t1 - t0) * Math.sqrt(len2);
		}
		// A full-bright line across the diameter reads 0.63; dense text saturates toward 1.
		const target = pen.enabled ? 1 - Math.exp(-light / (2 * r)) : 0;
		penGlow += (target - penGlow) * (target > penGlow ? 0.6 : 0.2);
		if (t340.lastHit !== hitSeen) {
			hitSeen = t340.lastHit;
			if (t340.lastHitPen === pen) penFlash = 1;
		} else penFlash *= 0.8;
	}

	// The pen is not on the tube; this is where it is and what it can see. On the glass the
	// ring fills with light in proportion to what the photocell reads, additively, so the
	// strokes under it stay visible.
	function drawPen(ctx) {
		const x = pen.x;
		const y = 1023 - pen.y;
		ctx.save();
		ctx.beginPath();
		ctx.arc(x, y, pen.aperture, 0, 2 * Math.PI);
		if (pen.enabled) {
			ctx.globalCompositeOperation = 'lighter';
			ctx.globalAlpha = Math.min(0.75, 0.08 + 0.45 * penGlow + 0.25 * penFlash);
			ctx.fillStyle = pen.color;
			ctx.fill();
			ctx.globalCompositeOperation = 'source-over';
		}
		ctx.globalAlpha = pen.enabled ? 0.8 + 0.2 * penFlash : 0.35;
		ctx.strokeStyle = pen.color;
		ctx.lineWidth = 1.5 + 1.5 * penFlash;
		ctx.stroke();
		if (penFlash > 0.05) {
			ctx.globalAlpha = 0.6 * penFlash;
			ctx.strokeStyle = '#ffffff';
			ctx.lineWidth = 1;
			ctx.stroke();
		}
		ctx.restore();
	}

	// Hovering is the pen held off the glass: the program can't see it, the page can.
	// After a rest, read the display list under the pointer and say what drew it.
	const HOVER_MS = 400;
	// The tip snaps in, survives a few frames of missed hits, then fades fast.
	const TIP_HOLD_MS = 300;
	const TIP_FADE_MS = 150;
	let rest = null;
	let penAt = null;
	let tip = $state.raw(null);
	let tipEl = $state(null);
	let tipLost = 0;
	// Embedded in a HyperTIES page the definition window is the place for this, so it starts off there.
	const TIPS_KEY = untrack(() => (embedded ? 'cabinet-tips-embedded' : 'cabinet-tips'));
	let tipsOn = $state(untrack(() => (globalThis.localStorage?.getItem(TIPS_KEY) ?? (embedded ? 'off' : 'on')) === 'on'));
	function setTips(on) {
		tipsOn = on;
		store(TIPS_KEY, on ? 'on' : 'off');
		if (!on) tip = null;
	}
	let outlineOn = $state(untrack(() => globalThis.localStorage?.getItem('cabinet-outline') !== 'off'));
	function setOutline(on) {
		outlineOn = on;
		store('cabinet-outline', on ? 'on' : 'off');
	}
	const TAIL = 44;

	// Measure the tip and keep it inside what is visible of the pane; the tail slides to the anchor.
	$effect(() => {
		const t = tip;
		const el = tipEl;
		if (!t || !el?.parentElement) return;
		const wrap = el.parentElement.getBoundingClientRect();
		const sp = scrollParent(figureEl);
		const vw = document.documentElement.clientWidth;
		const vh = document.documentElement.clientHeight;
		const pane = sp === document.documentElement ? { left: 0, top: 0, right: vw, bottom: vh } : sp.getBoundingClientRect();
		const M = 6;
		const minX = Math.max(pane.left, 0) + M - wrap.left;
		const maxX = Math.min(pane.right, vw) - M - wrap.left;
		const minY = Math.max(pane.top, 0) + M - wrap.top;
		const maxY = Math.min(pane.bottom, vh) - M - wrap.top;
		el.style.maxWidth = `${Math.max(120, Math.min(380, maxX - minX))}px`;
		const w = el.offsetWidth;
		const h = el.offsetHeight;
		const left = Math.max(minX, Math.min(t.px - 14, maxX - w));
		// Clear the hovered item's outline; a box too tall for either side falls back to the pointer.
		const fits = (y) => y >= minY && y + h <= maxY;
		let below = (t.bottom ?? t.py) + TAIL;
		let above = (t.top ?? t.py) - TAIL - h;
		if (!fits(below) && !fits(above)) {
			below = t.py + TAIL;
			above = t.py - TAIL - h;
		}
		const up = !fits(below) && (fits(above) || t.py - minY > maxY - t.py);
		const arrow = Math.max(10, Math.min(w - 10, t.px - left));
		el.style.left = `${wrap.left + left}px`;
		el.style.top = `${wrap.top + (up ? above : below)}px`;
		el.style.setProperty('--arrow', `${arrow}px`);
		el.style.transformOrigin = `${arrow}px ${up ? '100%' : '0'}`;
		el.classList.toggle('up', up);
	});
	let penHeld = $state(false);

	function showTip(t) {
		if (t && !tipsOn) return;
		if (t) {
			tipLost = 0;
			tip = t;
			return;
		}
		if (!tip || tip.gone) return;
		const now = performance.now();
		if (!tipLost) tipLost = now;
		if (now - tipLost >= TIP_HOLD_MS) fadeTip();
	}

	function fadeTip() {
		if (!tip || tip.gone) return;
		const t = { ...tip, gone: true };
		tip = t;
		tipLost = 0;
		setTimeout(() => {
			if (tip === t) tip = null;
		}, TIP_FADE_MS + 20);
	}

	function notePenAt(event) {
		const rect = canvasEl.getBoundingClientRect();
		penAt = { px: event.clientX - rect.left, py: event.clientY - rect.top, w: rect.width, h: rect.height };
	}

	function onHoverMove(event) {
		if (pressedId !== null || event.pointerType === 'touch' || !canvasEl) return;
		const rect = canvasEl.getBoundingClientRect();
		const px = event.clientX - rect.left;
		const py = event.clientY - rect.top;
		if (rest && Math.hypot(px - rest.px, py - rest.py) < 3) return;
		const { x, y } = gridFromEvent(event);
		rest = { gx: x, gy: y, px, py, w: rect.width, h: rect.height, since: performance.now() };
		fadeTip();
	}

	function onHoverLeave() {
		rest = null;
		dancePointer = null;
		dance.pen(null);
		if (pressedId === null) fadeTip();
	}

	const where = (a) => {
		const name = monitor?.label(a) ?? oct(a, 1);
		return name === oct(a, 1) ? oct(a, 1) : `${name} (${oct(a, 1)})`;
	};

	/** The generic machine view: what the 340 knows about the stroke, shown for every hover. */
	function machineLines(h) {
		const s = h.hit;
		const inside =
			h.keyKind === 'tag'
				? `tagged by the record at ${where(h.key)} (DTG)`
				: h.keyKind === 'block'
				? `in the block entered at ${where(h.key)}`
				: s.ret >= 0
					? `in subroutine ${where(h.key)}, returning to ${where(s.ret)}`
					: `in the DDS block linked at ${where(h.key)}`;
		const lines = [`${s.kind} from display word ${where(s.addr)}`, inside];
		if (h.text) lines.push(`spells “${h.text}”`);
		lines.push(
			`${h.group.length} strokes · pen ${s.pen ? 'can hit it' : 'blind'} · intensity ${s.intensity} · scale ${s.scale}`
		);
		lines.push(`drawn at cycle ${s.cycle.toLocaleString('en')} · frame ${s.frame.toLocaleString('en')}`);
		return lines;
	}

	/**
	 * Refresh the tooltip from the latest frame; returns the hover to outline, or null.
	 * Hovering waits for a rest; a pen on the glass captions what it is over at once.
	 */
	function hoverTip() {
		const held = pressedId !== null && pen && penAt;
		const at = held ? { ...penAt, gx: pen.x, gy: pen.y } : rest;
		if (!t340 || !at || (!held && performance.now() - rest.since < HOVER_MS)) {
			showTip(null);
			return null;
		}
		const segs = t340.lastFrame?.segments ?? t340.segments;
		const h = hoverAt(segs, at.gx, at.gy, held ? pen.aperture : Math.max(6, (10 * 1024) / at.w));
		if (!h) {
			showTip(null);
			return null;
		}
		let hint = null;
		try {
			/* A DTG tag is the program naming what it drew; it speaks first. */
			const tag = h.keyKind === 'tag' && cpu ? readTag((a) => cpu.read(a), h.key) : null;
			if (tag?.title || tag?.url) hint = { title: tag.title || tag.url, text: tag.title ? (tag.url ?? '') : '' };
			hint ??= program?.hint?.(h, segs) ?? null;
		} catch (e) {
			console.error('cabinet hint', e);
		}
		const pad = (8 * at.h) / 1024;
		showTip({
			px: at.px,
			py: at.py,
			top: ((1023 - h.box.y1) * at.h) / 1024 - pad,
			bottom: ((1023 - h.box.y0) * at.h) / 1024 + pad,
			hint,
			machine: machineLines(h),
			sensor: held ? penGlow : null,
			color: held ? pen.color : null,
			hit: held && penFlash > 0.5
		});
		return h;
	}

	function drawHover(ctx, h) {
		const pad = 8;
		ctx.save();
		ctx.globalAlpha = 0.55;
		ctx.strokeStyle = '#ffd27a';
		ctx.lineWidth = 2;
		ctx.setLineDash([6, 6]);
		ctx.strokeRect(
			h.box.x0 - pad,
			1023 - h.box.y1 - pad,
			h.box.x1 - h.box.x0 + 2 * pad,
			h.box.y1 - h.box.y0 + 2 * pad
		);
		ctx.restore();
	}

	let readout = $state('');
	let readoutExtra = $state('');
	/** The widest status this boot, so the menu row doesn't reflow as its numbers change. */
	let extraCh = $state(0);
	let penDown = $state(false);
	let fault = $state(null);
	let lastReadout = 0;
	let cyclesAtReadout = 0;
	/** Wall time spent in the machine, and the cycles it ran, since the last readout. */
	let runMs = 0;
	let runCycles = 0;
	let perf = $state.raw(null);

	/** Three significant figures in four characters, so the readout holds its width: 0.57, 5.71, 57.1, 571. */
	const sig3 = (x) => (x < 9.995 ? x.toFixed(2) : x < 99.95 ? x.toFixed(1) : x.toFixed(0));
	// These sit on numbers that change four times a second. A native title never finishes
	// its delay, so the explanation is a tooltip of our own (class gloss).
	const TIP_RATE = 'Millions of PDP-7 memory cycles per second. A real machine is 0.57: one cycle is 1.75 microseconds, and an instruction usually takes one. Not megabytes.';
	const TIP_REAL = 'How this compares with a real PDP-7, about 571,000 memory cycles a second. The speed slider sets it. 1× is real time.';
	const TIP_BUSY = 'Of the last quarter second, the share spent running the processor and its devices. The rest was drawing and waiting for the next frame.';
	const TIP_STOPPED = 'The processor is paused. Run continues from here, and the speed comes back.';

	/** A native title gives up when the text under it changes, and it takes a second when it doesn't. Keep the words and show them ourselves. */
	function showGloss(e) {
		const el = e.target instanceof Element ? e.target.closest('[title]') : null;
		if (!el || !figureEl?.contains(el)) return;
		const tip = el.getAttribute('title');
		if (!tip) return;
		el.dataset.tip = tip;
		el.removeAttribute('title');
	}

	function updateReadout(now) {
		if (now - lastReadout < 250) return;
		const wall = now - lastReadout || 1;
		const rate = ((box.cycles - cyclesAtReadout) * 1000) / wall;
		perf = { real: rate / (CYCLES_PER_MS * 1000), busy: Math.min(1, runMs / wall), ns: runCycles > 0 ? (runMs * 1e6) / runCycles : null };
		runMs = 0;
		runCycles = 0;
		lastReadout = now;
		cyclesAtReadout = box.cycles;
		const extra = program?.status(cpu);
		readout = `${sig3(rate / 1e6)}M/s`;
		penDown = pen.enabled;
		readoutExtra = extra ?? '';
		extraCh = Math.max(extraCh, readoutExtra.length);
		halted = cpu.halted;
		syncTrace();
		refreshMem();
		refreshRegs();
		refreshSlots();
	}

	// The Korz compiler steps one instruction at a time while a trace records, so the trace
	// records only while its view is showing.
	function syncTrace() {
		const want = memOpen && memView === 'trace' ? trace : null;
		if (cpu && cpu.trace !== want) cpu.trace = want;
	}

	// Core browser, four views of MEM_LINES lines: octal (MEM_COLS words a line), code (a
	// word a line, disassembled, beside the source line that assembled it), source (the
	// listing itself), trace (the last instructions executed). Clicking a word follows its
	// low 13 bits as an address; the trail remembers where you came from.
	const MEM_VIEWS = [
		['octal', 'octal', 'Octal words'],
		['code', 'code', 'Disassembled, beside the source line'],
		['source', 'source', 'The program’s source, commented'],
		['trace', 'trace', 'Instructions as executed, newest last']
	];
	const memViewFor = (p) => (p?.source || p?.sources ? 'source' : 'code');
	let memView = $state(untrack(() => memViewFor(programById(programId))));
	const MEM_COLS = $derived(memView === 'octal' ? (figW >= 420 ? 8 : 4) : 1);
	// Panels under the controls, as outline nodes: any set of them open at once, in one order.
	const PANELS_KEY = 'cabinet-panels';
	const panelsRaw = untrack(() => globalThis.localStorage?.getItem(PANELS_KEY) ?? null);
	const panelsStored = (panelsRaw ?? 'play').split(' ');
	let playOpen = $state(panelsStored.includes('play'));
	let memOpen = $state(panelsStored.includes('mem'));
	let regsOpen = $state(panelsStored.includes('regs'));
	// A teletype program opens the teletype, whether chosen from the menu or linked to directly.
	let ttyOpen = $state(panelsStored.includes('tty') || !!untrack(() => programById(programId)?.tty));
	let configOpen = $state(panelsStored.includes('config'));
	let ringsOpen = $state(panelsStored.includes('rings'));
	let slotsOpen = $state(panelsStored.includes('slots'));
	let korzOpen = $state(panelsStored.includes('korz'));
	let snapsOpen = $state(panelsStored.includes('snaps'));
	// A program's own panel (program.panel: the DataHand's), with its buttons, sliders and a canvas it draws.
	let progOpen = $state(panelsStored.includes('prog') || !!untrack(() => programById(programId)?.panel));
	let progCanvas = $state(null);
	let progInfo = $state('');
	let progPrompt = $state('');
	let progHint = $state('');
	const hasProgPanel = $derived(!!program?.panel);
	const shelfPlaces = $derived([
		{ id: 'pdp7-play', title: 'Play', hint: "Demos, recording and replaying what you do, and the program's challenge", group: 'program' },
		...(hasProgPanel ? [{ id: 'pdp7-prog', title: program.panel.label, hint: program.panel.title, group: 'program', required: true }] : []),
		{ id: 'pdp7-tty', title: 'Teletype', hint: 'What the program prints, and a keyboard', group: 'program', required: !!program?.tty },
		{ id: 'pdp7-engelbart', title: 'Engelbart Mouse and Keyset', hint: "Engelbart's mouse and five-key chord keyset, in 3D and working, plugged into this machine", group: 'machine' },
		{ id: 'pdp7-guide-room', title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
		{ id: 'pdp7-snaps', title: 'Snapshots', hint: 'Snapshots of this program: save, load, download, upload', group: 'machine' },
		{ id: 'pdp7-config', title: 'Settings', hint: 'Settings for the teletype and more', group: 'machine' },
		{ id: 'pdp7-dance', title: 'The bus dance', hint: "The machine's work as music", group: 'music' },
		{ id: 'pdp7-regs', title: 'Front panel and registers', hint: 'The AC switches, the processor, the display and the device flags', group: 'inside' },
		{ id: 'pdp7-mem', title: 'Memory', hint: '18-bit words of core', group: 'inside' },
		...(hasRings ? [{ id: 'pdp7-rings', title: 'PIXIE rings', hint: 'The ring structures in core, each in 3D and as an outline', group: 'inside' }] : []),
		{ id: 'pdp7-debug', title: "Korz: the CPU's and the 340's seas", hint: 'Which slot decides, what it costs, and the compiled code: live coding', group: 'inside' },
		{ id: 'pdp7-viewer', title: 'The viewer', hint: 'Pages opened from links, beside the machine', group: 'page', held: !!webPanel.view },
		{ id: 'pdp7-about', title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
	]);
	$effect(() => {
		placesShelf.places = embedded ? [] : shelfPlaces;
		placesShelf.plan = pdp7Plan?.on ? /** @type {import('./shelf.svelte.js').ShelfPlan} */ (pdp7Plan.params) : {};
	});
	// Slots and Korz sit in the Debugging node.
	let debugOpen = $state(untrack(() => slotsOpen || korzOpen));
	// Opened or closed in the outline: keep the set, let the newest hungry panel take the spare
	// height, and read what the opened ones show.
	let wasOpen = {};
	$effect(() => {
		const now = { play: playOpen, tty: ttyOpen, regs: regsOpen, mem: memOpen, rings: ringsOpen, config: configOpen, prog: progOpen, slots: slotsOpen, korz: korzOpen, snaps: snapsOpen };
		// A recording's panels are not kept; what is open when it ends is.
		const keeping = !pageReplay.playing;
		untrack(() => {
			for (const k in now) if (now[k] && !wasOpen[k]) opened(k);
			wasOpen = now;
			if (keeping) storePanels();
			refreshRegs();
			refreshSlots();
		});
	});
	function storePanels() {
		const open = { play: playOpen, tty: ttyOpen, regs: regsOpen, mem: memOpen, rings: ringsOpen, config: configOpen, prog: progOpen, slots: slotsOpen, korz: korzOpen, snaps: snapsOpen };
		store(PANELS_KEY, Object.keys(open).filter((k) => open[k]).join(' '));
	}
	// The last opened of these takes the figure's spare height; the others keep their size.
	const HUNGRY = ['mem', 'rings', 'tty'];
	let panelOrder = $state([]);
	// Panels a program opts into; PIXIE rings needs to know where ring structures live.
	const hasRings = $derived(ringsCfg.length > 0);
	// Each ring's node and its 3D view, open or not; the first ring showing its 3D takes the spare height.
	let ringNodeOpen = $state({});
	let ring3dOpen = $state({});
	let ringTreeOpen = $state({});
	const ringsGrowKey = $derived(ringsCfg.find((r) => ringNodeOpen[r.key] && ring3dOpen[r.key])?.key ?? null);
	const ringsGrow = $derived(ringsOpen && hasRings && ringsGrowKey !== null);
	const growId = $derived.by(() => {
		const open = { mem: memOpen, rings: ringsGrow, tty: ttyOpen };
		return [...panelOrder].reverse().find((k) => open[k]) ?? ['rings', 'mem', 'tty'].find((k) => open[k]) ?? null;
	});
	let ringsExtra = $state(0);
	let ttyExtra = $state(0);
	function opened(id) {
		if (HUNGRY.includes(id)) panelOrder = [...panelOrder.filter((k) => k !== id), id];
	}
	function togglePanel(id, e) {
		const open = { play: playOpen, tty: ttyOpen, regs: regsOpen, mem: memOpen, rings: ringsOpen, config: configOpen, prog: progOpen, slots: slotsOpen, korz: korzOpen, snaps: snapsOpen };
		if (e.shiftKey) for (const k in open) open[k] = k === id;
		else open[id] = !open[id];
		if (open[id]) opened(id);
		playOpen = open.play;
		ttyOpen = open.tty;
		regsOpen = open.regs;
		memOpen = open.mem;
		ringsOpen = open.rings;
		configOpen = open.config;
		slotsOpen = open.slots;
		korzOpen = open.korz;
		snapsOpen = open.snaps;
		progOpen = open.prog;
		if (open.slots || open.korz) debugOpen = true;
		storePanels();
		refreshRegs();
		refreshSlots();
	}
	/**
	 * A demo script focuses a panel: it opens it if the program has it, never closes one, and
	 * scrolls it on screen, all of it if it fits and its top if it doesn't. "display" is the tube.
	 */
	async function showPanel(id) {
		const open = { play: playOpen, tty: ttyOpen, regs: regsOpen, mem: memOpen, rings: ringsOpen, config: configOpen, prog: progOpen, slots: slotsOpen, korz: korzOpen, snaps: snapsOpen };
		if (id === 'display') displayOpen = true;
		else if (id in open && !open[id] && (id !== 'rings' || hasRings) && (id !== 'prog' || hasProgPanel)) togglePanel(id, {});
	}
	function openMemAt(addr, view) {
		if (!memOpen) {
			memOpen = true;
			opened('mem');
			storePanels();
		}
		if (view && memView !== view) setView(view);
		// Following the PC would pull the view straight back off the address.
		memFollow = !!cpu && addr === cpu.pc;
		memGo(addr, true);
	}

	const MODE_NAME = Object.fromEntries(Object.entries(MODE).map(([name, n]) => [n, name.toLowerCase()]));
	let clock = null;
	let halted = $state(false);

	// A HLT is read, not patched: the program's halt spec explains it from core and says where to start again.
	let haltInfo = $state(null);
	let haltTimer = null;
	const HALT_AUTO_MS = 3000;
	const scoresKey = (id) => `cabinet-scores-${id}`;
	function loadScores(id) {
		try {
			return JSON.parse(localStorage.getItem(scoresKey(id)) ?? '{}') ?? {};
		} catch {
			return {};
		}
	}
	let scores = $state(untrack(() => loadScores(programId)));
	let haltAuto = $state(untrack(() => globalThis.localStorage?.getItem(`cabinet-halt-auto-${programId}`) === 'on'));
	function setHaltAuto(on) {
		haltAuto = on;
		store(`cabinet-halt-auto-${programId}`, on ? 'on' : '');
		if (on && haltInfo?.restart !== undefined) armHaltAuto();
		else clearTimeout(haltTimer);
	}
	function armHaltAuto() {
		clearTimeout(haltTimer);
		haltTimer = setTimeout(() => haltInfo && onHaltGo(haltInfo.restart), HALT_AUTO_MS);
	}

	function noteHalt() {
		if (haltInfo || !cpu?.halted) return;
		const spec = program?.halt;
		const said = spec?.explain?.(cpu) ?? null;
		const at = oct(cpu.pc, 4);
		haltInfo = {
			title: said?.title ?? `Halted at ${at}`,
			text: said?.text ?? (said ? '' : 'The program stopped itself. Continue runs on from here.'),
			restart: said ? spec.restart : undefined,
			at
		};
		if (said?.score && (!player || demoHeld)) {
			scores = { ...scores, [said.score]: (scores[said.score] ?? 0) + 1 };
			try {
				localStorage.setItem(scoresKey(programId), JSON.stringify(scores));
			} catch {
				// Blocked storage: the tally lasts until the page is left.
			}
		}
		if (haltAuto && haltInfo.restart !== undefined) armHaltAuto();
	}

	function clearHalt() {
		clearTimeout(haltTimer);
		haltInfo = null;
	}

	/** Lift HLT and run from pc, or on from where it stopped; recorded so a replay does the same. */
	function onHaltGo(pc) {
		if (!cpu) return;
		cpu.halted = false;
		if (pc !== undefined) cpu.pc = pc;
		recorder?.record(box.cycles, 'go', cpu.pc);
		clearHalt();
		halted = false;
		paused = false;
		canvasEl?.focus({ preventScroll: true });
	}

	function onClearScores() {
		scores = {};
		store(scoresKey(programId), '');
	}
	let regs = $state.raw(null);
	function refreshRegs() {
		if (!regsOpen || !cpu || !t340 || !box) return;
		regs = {
			pc: cpu.pc,
			ac: cpu.ac,
			link: cpu.link,
			mq: cpu.mq,
			sc: cpu.sc,
			ion: cpu.ion,
			irq: cpu.irqLine,
			halted: cpu.halted,
			cycles: box.cycles,
			dac: t340.dac,
			mode: MODE_NAME[t340.mode] ?? String(t340.mode),
			x: t340.x,
			y: t340.y,
			scale: t340.scale,
			intensity: t340.intensity,
			lp: t340.lpEna,
			running: !(t340.status & ST340_STOPPED),
			hit: !!(t340.status & ST340_LPHIT),
			edge: !!(t340.status & (ST340_HEDGE | ST340_VEDGE)),
			frame: t340.frame,
			kbd: !!tty?.kbdFlag,
			tto: !!tty?.ttoFlag,
			clkOn: !!clock?.on,
			clkFlag: !!clock?.flag
		};
	}
	// SLOTS: each sea's slots by selector, which slots decide the next instruction and the next
	// display word, and what the emulator costs. The lists are rebuilt only when a sea changes.
	let slotsView = $state.raw(null);
	let slotsKey = '';
	let slotsCpu = null;
	// Which SLOTS rows are open, remembered; closed, each is its one summary line.
	const SLOTS_FOLDS_KEY = 'cabinet-slots-folds';
	const slotsFolds = $state(
		untrack(() => {
			const open = (globalThis.localStorage?.getItem(SLOTS_FOLDS_KEY) ?? '').split(' ');
			return Object.fromEntries(['cost', 'jit', 'forth', 'cpu', 'd340'].map((k) => [k, open.includes(k)]));
		})
	);
	$effect(() => {
		store(SLOTS_FOLDS_KEY, Object.keys(slotsFolds).filter((k) => slotsFolds[k]).join(' '));
	});
	function seaList(sea) {
		return sea.selectors().map((selector) => {
			const shape = sea.shape(selector);
			const slots = sea.slots(selector).map((s) => ({ by: s.by, layer: s.layer, guard: sea.guardText(s) }));
			const dims = shape.dims.map((d) => (shape.kinds[d] ? `${d} (${shape.kinds[d]} kinds)` : d));
			return { selector, dims, size: shape.size, table: shape.table, slots };
		});
	}
	// KORZ: the tree KorzBrowser walks, read from the machine each time it asks.
	const korzWord = (a) => `${oct(a, 5)}  ${oct(cpu.read(a), 6)}  ${dis(cpu.read(a))}`;
	function korzRoots() {
		const out = [];
		if (cpu?.compiler) out.push(compiler7Node(cpu.compiler, korzWord));
		if (cpu?.sea) out.push(seaNode('cpu', 'PDP-7 CPU sea', cpu.sea));
		if (t340?.sea) out.push(seaNode('340', 'Type 340 sea', t340.sea));
		if (out.length) out.push(dispatchNode());
		else out.push({ id: 'none', label: 'No Korz structures', note: 'the switch-statement CPU has none; pick a Korz level in the CPU menu' });
		return out;
	}
	function korzFollow() {
		const b = cpu?.compiler?.containing(cpu.pc)[0];
		return b ? block7Node(b, korzWord) : null;
	}
	function whyRows(selector, lines) {
		const chain = lines.filter((l) => l.order >= 0).sort((a, b) => a.order - b.order);
		const others = lines.filter((l) => l.order < 0);
		const why = others.slice(0, 40).map((l) => `${l.slot}: ${l.reason}`).join('\n');
		return { selector, chain, others: others.length, why: others.length > 40 ? `${why}\n…` : why };
	}
	function refreshSlots() {
		if (!slotsOpen || !cpu || !box) return;
		const seas = [];
		if (cpu.sea) seas.push(['PDP-7 CPU', cpu.sea]);
		if (t340?.sea) seas.push(['Type 340 display', t340.sea]);
		const key = seas.map(([, s]) => s.generation).join(' ');
		const lists =
			slotsCpu === cpu && slotsKey === key && slotsView
				? slotsView.lists
				: seas.map(([name, sea]) => ({ name, total: sea.slots().length, selectors: seaList(sea) }));
		slotsCpu = cpu;
		slotsKey = key;
		const d = t340?.nextWhy?.() ?? null;
		const ir = cpu.whyAt ? cpu.read(cpu.pc) : 0;
		const cpuWhy = cpu.whyAt ? cpu.whyAt(cpu.pc).map((s) => whyRows(s.selector, s.lines)) : null;
		slotsView = {
			lists,
			pc: cpu.pc,
			ir,
			irText: cpu.whyAt ? dis(ir) : '',
			cpuWhy,
			d340: d && { addr: d.addr, word: d.word, mode: MODE_NAME[d.mode] ?? String(d.mode), ...whyRows('word', d.lines) },
			pending: !!t340?.sea && !d,
			compiler: cpu.compiler ? { built: cpu.compiler.built, invalidated: cpu.compiler.invalidated } : null,
			forth: forthDev ? { ...forthDev.stats } : null
		};
	}
	/** Keep the PC in view (code, source, octal) or the newest instruction (trace). */
	let memFollow = $state(true);
	let pcNow = $state(-1);
	let trace = null;
	let traceNote = $state('');
	let traceBack = $state(0);
	let traceRows = $state.raw([]);
	// Every source map the program offers, and the one shown, chosen per program and remembered.
	let sourceMaps = $state.raw([]);
	let sourceId = $state('');
	const SOURCE_KEY = (id) => `cabinet-source-${id}`;
	const sourceMap = $derived(sourceMaps.find((m) => m.meta?.id === sourceId) ?? sourceMaps[0] ?? null);
	function pickSource(id) {
		sourceId = id;
		store(SOURCE_KEY(programId), id);
		if (memView === 'source') srcTop = Math.max(0, srcLineFor(memFocus >= 0 ? memFocus : pcNow) - 2);
		refreshMem();
	}
	let sourceFor = null;
	let sourceStatus = $state('');
	let srcTop = $state(0);
	// The memory panel's own height in lines, set by its grip; spare figure height adds to it.
	const MEM_LINES_KEY = 'cabinet-mem-lines';
	let MEM_MIN_LINES = $state(untrack(() => Math.max(4, Math.min(200, Number(globalThis.localStorage?.getItem(MEM_LINES_KEY)) || 8))));
	let MEM_LINES = $state(untrack(() => MEM_MIN_LINES));
	const MEM_PAGE = $derived(MEM_COLS * MEM_LINES);
	const CORE = 8192;
	let memBase = $state(0o5640);
	let memFocus = $state(-1);
	let memWords = $state([]);
	let memChanged = $state([]);
	let memTrail = $state([]);
	let memShownBase = -1;
	let memEl = $state(null);

	const oct = (n, width) => n.toString(8).padStart(width, '0');

	// The running program's symbols, set at boot. byAddr: address -> names; byName: upper case.
	let symbols = $state([]);
	const symbolsByName = $derived([...symbols].sort((a, b) => a.name.localeCompare(b.name)));
	const byAddr = $derived.by(() => {
		const m = new Map();
		for (const s of symbols) m.set(s.addr, [...(m.get(s.addr) ?? []), s.name]);
		return m;
	});
	const byName = $derived(new Map(symbols.map((s) => [s.name.toUpperCase(), s.addr])));
	const byAddrSorted = $derived([...symbols].sort((a, b) => a.addr - b.addr));

	/** NAME+offset for an address: the nearest symbol at or below it, within 200 octal. */
	function symbolic(addr) {
		let lo = 0;
		let hi = byAddrSorted.length - 1;
		let best = null;
		while (lo <= hi) {
			const mid = (lo + hi) >> 1;
			if (byAddrSorted[mid].addr <= addr) {
				best = byAddrSorted[mid];
				lo = mid + 1;
			} else hi = mid - 1;
		}
		if (!best || addr - best.addr > 0o200) return '';
		return addr === best.addr ? best.name : `${best.name}+${oct(addr - best.addr, 1)}`;
	}

	// Symbols in the program's own case: SYMELEC's are upper case, the light pen test's lower.
	const upperCase = $derived(symbols.length > 0 && symbols[0].name === symbols[0].name.toUpperCase());
	function dis(word) {
		if (sourceMap?.meta?.dialect === 'as7') return disassemble(word, symbolic, 'as7');
		const text = disassemble(word, symbolic);
		return upperCase ? text.toUpperCase() : text;
	}

	// On unless turned off: a plain-English line beside each word in the code view.
	const EXPLAIN_KEY = 'cabinet-explain';
	let explainOn = $state(untrack(() => globalThis.localStorage?.getItem(EXPLAIN_KEY) !== 'off'));
	function toggleExplain() {
		explainOn = !explainOn;
		store(EXPLAIN_KEY, explainOn ? '' : 'off');
		refreshMem();
	}
	// Display words the shadow 340 fetched, and the mode each was read in; refreshed with the view.
	let displayModes = $state.raw(new Map());
	// Every address the program has started the 340 at: SYMELEC alternates its menu and its picture.
	let displayStarts = new Set();
	function says(at, w) {
		const si = sourceMap?.line.get(at);
		if (si !== undefined && /\(variable\)\s*$/.test(sourceMap.lines[si]?.text ?? '')) return `a variable, holding ${w} in decimal`;
		const mode = displayModes.get(at);
		return mode === undefined ? explain(w, symbolic) : `340: ${explainDisplay(w, mode, symbolic)}`;
	}

	// The focused (else the PC's) line's place on its scanned page, when the program has a scan map.
	const scanAt = $derived.by(() => {
		const addr = memFocus >= 0 ? memFocus : pcNow;
		const i = sourceMap?.line.get(addr);
		const place = i === undefined ? null : sourceMap.lines[i]?.scan;
		if (!place?.rects.length) return null;
		const x0 = Math.min(...place.rects.map((r) => r.x));
		const y0 = Math.min(...place.rects.map((r) => r.y));
		const y1 = Math.max(...place.rects.map((r) => r.y + r.h));
		// Always the same window on the paper, centred on the line, so nothing moves but the paper.
		const left = Math.max(place.printLeft, x0 - 750);
		return { addr, place, view: `${left} ${Math.round((y0 + y1) / 2 - 120)} 1700 240` };
	});
	const hasScans = $derived(!!sourceMap?.lines.some((l) => l.scan));

	/** The source line for an address, or the next one that has an address. */
	function srcLineFor(addr) {
		const exact = sourceMap?.line.get(addr);
		if (exact !== undefined) return exact;
		const lines = sourceMap?.lines ?? [];
		let best = -1;
		for (let i = 0; i < lines.length; i += 1) {
			const a = lines[i].addr;
			if (a !== null && a > addr && (best < 0 || a < lines[best].addr)) best = i;
		}
		return Math.max(best, 0);
	}

	function loadSource() {
		const id = programId;
		if (sourceFor === id) return;
		sourceFor = id;
		sourceMaps = [];
		if (!program?.source && !program?.sources) {
			sourceStatus = 'No source for this program.';
			return;
		}
		sourceStatus = 'Loading the source…';
		Promise.resolve(program.sources ? program.sources() : program.source().then((s) => (s ? [s] : [])))
			.then((maps) => {
				if (sourceFor !== id) return;
				sourceMaps = maps ?? [];
				const saved = globalThis.localStorage?.getItem(SOURCE_KEY(id));
				sourceId = sourceMaps.some((m) => m.meta?.id === saved) ? saved : (sourceMaps[0]?.meta?.id ?? '');
				sourceStatus = sourceMaps.length ? '' : 'No source for this program.';
				srcTop = Math.max(0, srcLineFor(memBase) - 2);
			})
			.catch((e) => {
				sourceStatus = `The source did not load: ${e?.message ?? e}`;
			});
	}
	$effect(() => {
		void programId;
		if (memOpen && (memView === 'code' || memView === 'source')) untrack(loadSource);
	});

	function refreshMem() {
		if (!cpu || !memOpen) return;
		pcNow = cpu.pc;
		if (memFollow) {
			if (memView === 'trace') traceBack = 0;
			else if (memView === 'source') {
				const l = srcLineFor(pcNow);
				if (l < srcTop || l >= srcTop + MEM_LINES) srcTop = Math.max(0, l - 2);
			} else if (pcNow < memBase || pcNow >= memBase + MEM_PAGE) {
				const a = memView === 'code' ? pcNow - 2 : pcNow;
				memBase = ((a - (a % MEM_COLS)) + CORE) % CORE;
			}
		}
		if (memView === 'trace') {
			traceRows = trace?.window(MEM_LINES, traceBack) ?? [];
			traceNote = trace ? `${traceBack ? `${traceBack.toLocaleString()} back; ` : ''}${trace.held.toLocaleString()} held of ${trace.count.toLocaleString()} executed` : '';
			return;
		}
		if (memView === 'code' && explainOn && t340?.startAddr >= 0) {
			// Insertion order stays fixed, so a word reached from two starts always gets the same reading.
			if (displayStarts.size < 8) displayStarts.add(t340.startAddr);
			const modes = new Map();
			for (const start of displayStarts) preview340((a) => cpu.read(a), start, 20_000, modes);
			displayModes = modes;
		}
		const next = Array.from({ length: MEM_PAGE }, (_, i) => cpu.read((memBase + i) % CORE));
		memChanged = memShownBase === memBase && memWords.length === next.length ? next.map((w, i) => w !== memWords[i]) : [];
		memWords = next;
		memShownBase = memBase;
	}

	function memGo(addr, remember = false) {
		const a = ((addr % CORE) + CORE) % CORE;
		if (remember) memTrail = [...memTrail.slice(-31), memBase];
		memFocus = a;
		memBase = a - (a % MEM_COLS);
		if (memView === 'source') srcTop = Math.max(0, srcLineFor(a) - 2);
		if (memView === 'trace') memView = 'code';
		refreshMem();
	}

	function pcInView() {
		if (memView === 'source') {
			const l = srcLineFor(pcNow);
			return l >= srcTop && l < srcTop + MEM_LINES;
		}
		return pcNow >= memBase && pcNow < memBase + MEM_PAGE;
	}

	/** One instruction, then stop. The PC is brought into view if the step left it. */
	function onStep() {
		if (!box || status !== 'live') return;
		paused = true;
		try {
			box.step();
			fault = null;
		} catch (e) {
			fault = e instanceof Error ? e.message : String(e);
		}
		switches = cpu.switches;
		halted = cpu.halted;
		noteHalt();
		drawFrame();
		refreshMem();
		refreshRegs();
		if (memOpen && memView !== 'trace' && !pcInView()) showPc();
	}

	function showPc() {
		if (memView === 'trace') memView = 'code';
		if (memView === 'source') srcTop = Math.max(0, srcLineFor(pcNow) - 2);
		else {
			const a = (pcNow - (memView === 'code' ? 2 : 0) + CORE) % CORE;
			memBase = a - (a % MEM_COLS);
		}
		refreshMem();
	}

	// Reset is pulled, not clicked: drag the button down its track and let go at the bottom.
	// Letting go early, or leaving, puts it back.
	const RESET_PULL = 44;
	let resetPull = $state(-1);
	let resetFrom = 0;
	function onResetDown(e) {
		if (e.button !== 0) return;
		e.preventDefault();
		try {
			e.currentTarget.setPointerCapture(e.pointerId);
		} catch {
			// no live pointer to capture; moves still arrive while over the button
		}
		resetFrom = e.clientY;
		resetPull = 0;
	}
	function onResetMove(e) {
		if (resetPull >= 0) resetPull = Math.max(0, Math.min(RESET_PULL, e.clientY - resetFrom));
	}
	function onResetUp() {
		const go = resetPull >= RESET_PULL;
		resetPull = -1;
		if (go) onReset();
	}
	function onResetKey(e) {
		if (e.key === 'Escape') resetPull = -1;
		if (e.key !== 'ArrowDown') return;
		e.preventDefault();
		resetPull = Math.min(RESET_PULL, Math.max(0, resetPull) + RESET_PULL / 4);
		if (resetPull >= RESET_PULL) setTimeout(onResetUp, 150);
	}

	// The KSR-33 on devices 03/04, a Ksr33 (packages/cabinet/src/lines/tty.ts) that TextConsole
	// draws, registered as the port pdp7 tty (console-ports.js). Its paper is a list of lines and
	// a carriage column: CR returns the carriage, LF feeds the paper, so CR LF, LF CR and a lone
	// CR over a line all print the way the machine drove them. The keyboard sends upper case
	// with the eighth bit set, as a KSR-33 does; Return is CR, Backspace and Delete are RUBOUT.
	const TTY_FONT_KEY = 'cabinet-tty-font';
	// The teletype alone is the whole show for a program without a display, so its height is kept apart.
	const ttyHeightKey = $derived(program.display === false ? 'cabinet-paper-height' : 'cabinet-tty-height');
	const TTY_FONTS = { xs: 0.55, s: 0.65, m: 0.8, l: 1, xl: 1.3 };
	let tty = null;
	const ksr = new Ksr33();
	/** The teletype's end of the line: what the program prints is heard there; what is typed comes out of it into the machine. */
	const ttyEnd = endOf((text) => ttyWrite(text));
	ksr.plug(ttyEnd.line);
	/** @type {TextConsole | undefined} */
	let ttyTerm = $state();
	let ttyBlank = $state(true);
	/**
	 * The teletype driver lives here, on the host's side, not in the program. Each program sets
	 * these when chosen (program.ttyConfig); the settings panel changes them until the next one.
	 * duplex half: the paper prints keys as typed (a KSR-33's local copy); full: the program echoes.
	 * input raw: every key goes straight to the machine; line: the line is edited here, sent on Return.
	 * wrap false: long lines scroll sideways; true: they wrap at the right edge.
	 * upcase true: typed, pasted and spoken text goes in upper case, as on a KSR-33.
	 * bindings: { 'Ctrl-S': 'stop' | 'go' | 'prefix' | { send: code } }.
	 * 'prefix' is the emulator's own Emacs-style prefix, ^\ (no PDP-7 program uses FS): the key
	 * after it, unshifted, is a command to the cabinet (CHORD_KEYS_LIST: [ ] speed, \ 1×, Space
	 * stop or run, . step, - = dance tempo, ? help), and ^\ again sends a ^\. Alt with the same
	 * keys does the same without the prefix.
	 */
	const TTY_DEFAULTS = {
		duplex: 'half',
		input: 'raw',
		wrap: false,
		upcase: true,
		bindings: { 'Ctrl-S': 'stop', 'Ctrl-Q': 'go', 'Ctrl-\\': 'prefix' }
	};
	// TODO ^T, as on TOPS-20 and in the UMD hack to the Unix kernel's tty driver: print the
	// system's status (program, PC, cycles, speed, load, what it waits on) on the paper without
	// the program's help, a binding whose action reads the cabinet, not the CPU. The OS a
	// cartridge installs hooks in its own status, the way UNIX would show its process table and
	// Forth its stacks. Rate-limit it to once a second or so: at UMD, holding ^T down on
	// autorepeat bogged the system down and raised the very load it reported. What it shows,
	// light odometer and load averages included: packages/cabinet/LIGHT-ODOMETER.md.
	let ttyCfg = $state(untrack(() => ttyConfigFor(programById(programId))));
	let ttyFont = $state(untrack(() => globalThis.localStorage?.getItem(TTY_FONT_KEY) || 'm'));
	let ttyHeight = $derived.by(() => {
		const n = Number(globalThis.localStorage?.getItem(ttyHeightKey));
		return n >= 60 ? n : null;
	});
	let ttyCols = $state(0);
	const ttyLocal = $derived(ttyCfg.duplex === 'half');
	// The driver's settings are the teletype's discipline: duplex is the local copy, input the
	// mode. A line is edited with Backspace, RUBOUT and ^U; every other control key goes at once.
	const TTY_IMMEDIATE = String.fromCharCode(...Array.from({ length: 32 }, (_, i) => i).filter((c) => ![0o10, 0o12, 0o15, 0o25].includes(c)));
	$effect(() => {
		ksr.disc = { ...ksr.disc, echo: ttyCfg.duplex === 'half', mode: ttyCfg.input === 'line' ? 'cooked' : 'raw', upcase: !!ttyCfg.upcase, erase: '\x7f\b', kill: '\x15', werase: '', reprint: '', eof: '', immediate: TTY_IMMEDIATE };
	});
	onMount(() => consolePorts.add('pdp7', 'tty', ksr));
	onMount(() =>
		ksr.on((e) => {
			if (e.kind === 'bell') beep();
			else if (e.kind === 'paper') ttyBlank = ksr.paper.text === '';
			else if (e.kind === 'heard' || e.kind === 'echo') {
				ttyBlank = false;
				if (e.kind === 'heard' && !ttyOpen) ttyUnread += e.text.length;
			}
		})
	);

	// PIXIE rings: one entry a ring area, each naming by label or octal address the cells holding
	// its bounds and its root names. A program's list (program.rings), edited in CONFIG.
	let ringsCfg = $state(untrack(() => ringsConfigFor(programById(programId))));
	function ringsConfigFor(p) {
		const list = Array.isArray(p?.rings) ? p.rings : p?.rings ? [p.rings] : [];
		return list.map((r, i) => ({ key: r.id ?? `ring${i}`, label: r.label ?? `Ring ${i + 1}`, beg: '', end: '', roots: '', ...r }));
	}
	function addRing() {
		let n = ringsCfg.length + 1;
		while (ringsCfg.some((r) => r.key === `ring${n}`)) n += 1;
		ringsCfg.push({ key: `ring${n}`, label: `Ring ${n}`, beg: '', end: '', roots: '' });
	}
	function ringAddr(text) {
		const t = text.trim();
		if (/^[0-7]+$/.test(t)) return Number.parseInt(t, 8);
		return byName.get(t.toUpperCase()) ?? null;
	}
	function captureRings(ring) {
		if (!cpu) return { error: 'No machine.' };
		const begAt = ringAddr(ring.beg);
		const endAt = ringAddr(ring.end);
		if (begAt === null || endAt === null) return { error: 'Name the start and end cells in CONFIG.' };
		const beg = cpu.read(begAt) & 0o17777;
		const end = cpu.read(endAt) & 0o17777;
		if (end <= beg || end - beg > 0o20000) return { error: `No structure yet (${oct(beg, 5)} to ${oct(end, 5)}).` };
		const words = [];
		for (let a = beg; a < end; a += 1) words.push(cpu.read(a) & 0o777777);
		const roots = [];
		const names = [];
		const cells = new Set();
		for (const r of ring.roots.split(/[\s,]+/).filter(Boolean)) {
			const at = ringAddr(r);
			if (at === null) return { error: `Unknown root ${r}.` };
			cells.add(at);
			names.push(r);
			roots.push(cpu.read(at) & 0o777777);
		}
		for (const at of ring.names ? nameList(ring) : []) {
			if (cells.has(at)) continue;
			cells.add(at);
			names.push((byAddr.get(at)?.[0] ?? oct(at, 5)).toUpperCase());
			roots.push(cpu.read(at) & 0o777777);
		}
		return { image: { beg, end, savins: roots[0] ?? 0o100000, words }, roots, names };
	}
	// RSPPIX's permanent names: INIT pushes each name's cell from the word BOT holds up to the
	// word TOP+1 holds, TOP holding the limit. The garbage collector starts from these.
	function nameList(ring) {
		const bot = ringAddr(ring.implant?.bot ?? '');
		const top = ringAddr(ring.implant?.top ?? '');
		if (bot === null || top === null) return [];
		const from = cpu.read(bot) & 0o17777;
		const to = cpu.read(top + 1) & 0o17777;
		const limit = cpu.read(top) & 0o17777;
		if (to <= from || to > limit || to - from > 64) return [];
		const out = [];
		for (let a = from; a < to; a += 1) out.push(cpu.read(a) & 0o17777);
		return out;
	}
	// Put a ring image (a file) into the running machine's ring area: the ring names its free
	// list and permanent name list in implant, as RSPPIX keeps them.
	function implantRings(ring, image) {
		if (!cpu) throw new Error('No machine.');
		const at = (t) => {
			const a = ringAddr(t ?? '');
			if (a === null) throw new Error(`Name the ${t || 'ring'} cell in CONFIG.`);
			return a;
		};
		const more = ring.implant ?? {};
		const root = ring.roots.split(/[\s,]+/).filter(Boolean)[0];
		const cells = { beg: at(ring.beg), end: at(ring.end), savins: at(root) };
		for (const k of ['free', 'endres', 'bot', 'top']) if (more[k]) cells[k] = at(more[k]);
		return implant(image, (a) => cpu.read(a), (a, w) => cpu.write(a, w), cells);
	}
	// Words pasted back from outline YAML, each to its own address, all inside the ring's area.
	function pokeRings(ring, words) {
		const shot = captureRings(ring);
		if (!shot.image) throw new Error(shot.error);
		const { beg, end } = shot.image;
		for (const a of words.keys()) if (a < beg || a >= end) throw new Error(`${oct(a, 5)} is outside ${ring.label}, ${oct(beg, 5)} to ${oct(end, 5)}.`);
		for (const [a, w] of words) cpu.write(a, w & 0o777777);
		return words.size;
	}
	/**
	 * What each ring holds, a few times a second while the panel is open: the image the outline
	 * reads and the counts the table shows. Rebuilt only when a ring's words change.
	 */
	let ringShots = $state.raw({});
	function refreshRingShots() {
		const next = {};
		for (const ring of ringsCfg) {
			const shot = captureRings(ring);
			const was = ringShots[ring.key];
			if (!shot.image) next[ring.key] = { error: shot.error };
			else if (was?.image && sameRing(was.image, shot.image) && was.rootsKey === `${shot.roots.join(' ')} ${shot.names.join(' ')}`) next[ring.key] = was;
			else {
				const roots = shot.roots.map((word, i) => ({ name: shot.names[i] ?? `root ${i + 1}`, word }));
				next[ring.key] = { image: shot.image, roots, rootsKey: `${shot.roots.join(' ')} ${shot.names.join(' ')}`, stats: ringStats(rspScene(shot.image, shot.roots)) };
			}
		}
		if (Object.keys(next).some((k) => next[k] !== ringShots[k]) || Object.keys(next).length !== Object.keys(ringShots).length) ringShots = next;
		for (const [k, shot] of Object.entries(next)) {
			const ol = ringOutlines[k];
			if (!ol || ol.image === (shot.image ?? null)) continue;
			ol.image = shot.image ?? null;
			ol.roots = shot.roots ?? [];
		}
	}
	$effect(() => {
		if (!ringsOpen || !ringsCfg.length) return;
		void ringsCfg.map((r) => `${r.beg} ${r.end} ${r.roots} ${r.names}`).join();
		untrack(refreshRingShots);
		const id = setInterval(refreshRingShots, 400);
		return () => clearInterval(id);
	});
	/**
	 * Each ring area's outline, shared by its controls and its tree: made when the program or
	 * its rings change, kept per program and ring so the person's opens and closes come back.
	 */
	const ringOutlineCache = new Map();
	let ringOutlines = $state.raw({});
	$effect.pre(() => {
		const pid = programId;
		const cfg = ringsCfg;
		untrack(() => {
			const out = {};
			for (const r of cfg) {
				const k = `${pid}:${r.key}`;
				let ol = ringOutlineCache.get(k);
				if (!ol) {
					ol = new RingOutline(k, (a, how) => pickRing(a, how));
					ringOutlineCache.set(k, ol);
				}
				const shot = ringShots[r.key];
				if (shot?.image && ol.image !== shot.image) {
					ol.image = shot.image;
					ol.roots = shot.roots;
				}
				out[r.key] = ol;
			}
			ringOutlines = out;
		});
	});
	const titanDirOf = (ring) => `rings/${String(programId).toLowerCase().replace(/[^a-z0-9-]+/g, '-')}/${String(ring.key).toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`;
	const ringsTotal = $derived.by(() => {
		const shots = ringsCfg.map((r) => ringShots[r.key]?.stats).filter(Boolean);
		return { rings: ringsCfg.length, cells: shots.reduce((s, x) => s + x.cells, 0), words: shots.reduce((s, x) => s + x.words, 0), chains: shots.reduce((s, x) => s + x.rings + x.lists, 0) };
	});
	/**
	 * One word picked across the rings' 3D views, their outlines and memory, and one pointed at.
	 * A click opens memory there; moving through the outline by key follows in memory if open.
	 */
	let ringFocus = $state(-1);
	let ringHover = $state(-1);
	function pickRing(addr, how = 'click') {
		ringFocus = addr;
		if (how === 'click') openMemAt(addr);
		else if (memOpen) {
			memFollow = false;
			memGo(addr);
		}
	}
	// Picked in memory (a click on a word follows its pointer): the rings follow if it is theirs.
	$effect(() => {
		const a = memFocus;
		if (a < 0 || a === untrack(() => ringFocus)) return;
		const shots = untrack(() => ringShots);
		if (Object.values(shots).some((s) => s.image && a >= s.image.beg && a < s.image.end)) ringFocus = a;
	});
	// Picked anywhere: each ring's outline finds the row, opening the way to it, and its 3D
	// view keeps the pick.
	$effect(() => {
		const a = ringFocus;
		const outlines = ringOutlines;
		untrack(() => {
			for (const ol of Object.values(outlines))
				if (ol.image && a >= ol.image.beg && a < ol.image.end) {
					ol.reveal(a);
					ol.keepPick(a);
				}
		});
	});
	// A kept 3D view's pick comes back with the page.
	$effect(() => {
		const outlines = ringOutlines;
		untrack(() => {
			if (ringFocus >= 0) return;
			const a = Object.values(outlines).find((ol) => (ol.sceneView?.at ?? -1) >= 0)?.sceneView?.at;
			if (a !== undefined) ringFocus = a;
		});
	});
	const pickIn = (ol) => (ol?.image && ringFocus >= ol.image.beg && ringFocus < ol.image.end ? ringFocus : undefined);
	// A word's own label, if it has one: nearest-label offsets say nothing inside a ring area.
	const ringName = (a) => byAddr.get(a)?.[0] ?? '';
	const ringSummary = (s) => (s ? `${s.cells} cells, ${s.rings} rings, ${s.lists} lists, ${s.names} names; ${oct(s.reached, 0)} of ${oct(s.words, 0)} words reached` : '');

	function ttyConfigFor(p) {
		const c = p?.ttyConfig ?? {};
		return { ...TTY_DEFAULTS, upcase: !p?.lowerCase, ...c, bindings: { ...TTY_DEFAULTS.bindings, ...(c.bindings ?? {}) } };
	}
	/** Keys the program has not read. */
	let ttyWaiting = $state(0);
	let ttyUnread = $state(0);
	let ttyRecAt = -1;
	let ttyRecCodes = [];

	function ttyReset() {
		ksr.setPaper('');
		consolePorts.reset('pdp7', 'tty');
		ttyUnread = 0;
	}

	/** The teletype's saved paper, without ringing the bell again. */
	function showPrinted(text) {
		ttyUnread = 0;
		ksr.reprint(text);
	}

	/**
	 * The bell, ^G: beeper.js. The ASR-33 recording is fetched when the applet mounts and the first
	 * ring waits for it. Muting silences the sound, not the flash.
	 */
	const TTY_MUTE_KEY = 'cabinet-tty-mute';
	let ttyMute = $state(untrack(() => globalThis.localStorage?.getItem(TTY_MUTE_KEY) === '1'));
	const beeper = createBeeper({ resolve: asset });
	beeper.muted = untrack(() => ttyMute);
	function setMute(on) {
		ttyMute = on;
		beeper.muted = on;
		store(TTY_MUTE_KEY, on ? '1' : '');
	}
	onMount(() => beeper.preload());
	function beep() {
		beeper.ring();
	}

	/**
	 * For screen readers: what the machine prints, spoken once it pauses, partial lines and
	 * prompts included. The echo of a line just typed is skipped, since the reader heard it typed.
	 */
	let ttyAnnounce = $state('');
	// Speak: the same words aloud through speech.js, for anyone without a screen reader on.
	const TTY_SPEAK_KEY = 'cabinet-tty-speak';
	let ttySpeak = $state(untrack(() => globalThis.localStorage?.getItem(TTY_SPEAK_KEY) === '1'));
	let speech = null;
	async function speechReady() {
		if (!globalThis.speechSynthesis) return null;
		if (!speech) {
			const { SpeechSystem } = await import('@hyperties/ui/speech.js');
			speech = new SpeechSystem();
			await speech.ready;
		}
		return speech;
	}
	async function sayAloud(text) {
		const s = await speechReady();
		if (!s || !ttySpeak) return;
		// The newest output matters most: cut off whatever is still being read.
		const id = ++talkId;
		s.cancel();
		// Fingers in ears: the session that could hear this is aborted, so none of its results,
		// however late they come, get typed in. Ears open when this utterance (not a cancelled
		// one) ends, after the tail of the sound has left the speakers.
		talking = true;
		deafen();
		const done = () => id === talkId && setTimeout(() => id === talkId && stopTalking(), 300);
		clearInterval(talkWatch);
		// Some browsers drop the end event; when the synthesizer has gone quiet, the talk is over.
		talkWatch = setInterval(() => {
			if (id !== talkId) return clearInterval(talkWatch);
			if (!speechSynthesis.speaking && !speechSynthesis.pending) {
				clearInterval(talkWatch);
				done();
			}
		}, 1000);
		const opts = { rate: 1.1, onEnd: done, onError: done };
		const speechVoice = currentVoice();
		if (speechVoice) s.speakWithVoice(text, speechVoice, opts);
		else s.speak(text, { voiceType: 'male', language: 'en', ...opts });
	}
	let talkId = 0;
	let talking = false;
	let talkWatch = null;
	function stopTalking() {
		talkId += 1;
		talking = false;
		clearInterval(talkWatch);
		hearAgain();
	}
	function setSpeak(on) {
		ttySpeak = on;
		store(TTY_SPEAK_KEY, on ? '1' : '');
		if (on) sayAloud('Speaking.');
		else {
			speech?.cancel();
			stopTalking();
		}
	}
	let ttySaid = '';
	let ttySayTimer = null;
	let ttyEchoSkip = '';
	let ttyHeardTyped = false;
	function ttyHear(code, typed = false) {
		const c = code & 0o177;
		const ch = c === 0o15 || c === 0o12 ? ' ' : c >= 0o40 && c < 0o177 ? String.fromCharCode(c) : '';
		if (!ch) return;
		if (typed !== ttyHeardTyped) ttySaid += ' ';
		ttyHeardTyped = typed;
		if (ttyEchoSkip && ch === ttyEchoSkip[0]) {
			ttyEchoSkip = ttyEchoSkip.slice(1);
			return;
		}
		ttyEchoSkip = '';
		ttySaid += ch;
		clearTimeout(ttySayTimer);
		ttySayTimer = setTimeout(() => {
			const text = ttySaid.replace(/\s+/g, ' ').trim();
			ttySaid = '';
			if (!text) return;
			// Same words twice still get read: clear the region, then fill it.
			ttyAnnounce = '';
			requestAnimationFrame(() => (ttyAnnounce = text.slice(-600)));
			if (ttySpeak) sayAloud(text.slice(-600));
		}, 350);
	}

	/** A whole line to the machine, as if typed and Return pressed: voice and dictation use it. */
	function sendLine(text) {
		const line = text.replace(/[\r\n]/g, '');
		ttyEchoSkip = [...(ttyCfg.upcase ? line.toUpperCase() : line)].filter((ch) => charCode(ch) >= 0).join('');
		ksr.typeLine(line);
	}

	/** Text that reached the paper without keys, dictated: a number game waits for a pause, so spelled numbers become digits. */
	let dictated = '';
	let dictateTimer = null;
	function onTtyText(text) {
		if (!program?.spoken || !ttyCfg.autoEnter) return false;
		dictated += text;
		clearTimeout(dictateTimer);
		dictateTimer = setTimeout(() => {
			const said = dictated;
			dictated = '';
			if (said.trim()) sendSpoken(said);
		}, ttyCfg.autoEnter);
		return true;
	}
	/** A line that arrived without keystrokes, from dictation or the microphone, as the program wants it spoken. */
	function sendSpoken(text) {
		if (!program?.spoken) return sendLine(text);
		// Number games: the number goes in, "return" or "enter" is Return, and anything else is just talk.
		const said = program.spoken(text);
		const n = said.match(/\d+/)?.[0];
		if (n) sendLine(n);
		else if (/\b(return|enter)\b/i.test(said)) sendLine('');
		else voiceNote = `ignored “${text}”`;
	}

	let SpeechRecognition = $state(null);
	$effect(() => {
		SpeechRecognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;
	});
	let listening = $state(false);
	let voiceNote = $state('');
	let recognizer = null;
	const VOICE_ERRORS = {
		'not-allowed': 'the microphone is blocked for this page',
		'service-not-allowed': 'this browser has no speech service here; try Chrome or Safari',
		network: "this browser's speech service can't be reached; try Chrome or Safari",
		'no-speech': 'no speech heard',
		'audio-capture': 'no microphone found',
		aborted: ''
	};
	/**
	 * One phrase per recognition session, restarted as soon as it ends. In continuous mode Chrome
	 * holds a phrase as interim until the next one starts, so one number arrived with the next.
	 * The status says "listening" only once the browser reports the microphone open.
	 *
	 * `recognizer` is the one live session. A session that is replaced or aborted is forgotten:
	 * every handler checks it is still `recognizer`, so nothing it says arrives late.
	 */
	function toggleVoice() {
		ttyTerm?.focus();
		if (listening) {
			listening = false;
			deafen();
			voiceNote = '';
			return;
		}
		listening = true;
		voiceNote = 'starting the microphone…';
		hearAgain();
	}
	function deafen() {
		const rec = recognizer;
		recognizer = null;
		if (!rec) return;
		rec.abort();
		if (listening) voiceNote = 'not listening while the machine speaks';
	}
	function hearAgain() {
		if (!listening || talking || recognizer || !SpeechRecognition) return;
		const rec = new SpeechRecognition();
		recognizer = rec;
		rec.lang = navigator.language || 'en-US';
		rec.interimResults = true;
		rec.continuous = false;
		rec.onaudiostart = () => {
			if (recognizer === rec && !voiceNote.startsWith('heard')) voiceNote = 'listening';
		};
		rec.onresult = (e) => {
			if (recognizer !== rec) return;
			for (let i = e.resultIndex; i < e.results.length; i++) {
				const r = e.results[i];
				const said = r?.[0]?.transcript?.trim() ?? '';
				if (!r?.isFinal) {
					voiceNote = `hearing “${said}”`;
					continue;
				}
				voiceNote = said ? `heard “${said}”` : 'listening';
				if (said) sendSpoken(said);
			}
		};
		rec.onend = () => {
			if (recognizer !== rec || !listening) return;
			try {
				rec.start();
			} catch {
				recognizer = null;
				listening = false;
				voiceNote = 'the microphone stopped';
			}
		};
		rec.onerror = (e) => {
			if (recognizer !== rec || e.error === 'no-speech' || e.error === 'aborted') return;
			recognizer = null;
			listening = false;
			voiceNote = VOICE_ERRORS[e.error] ?? `speech recognition failed: ${e.error}`;
			console.warn('cabinet: speech recognition', e.error, e.message);
		};
		try {
			rec.start();
		} catch (err) {
			recognizer = null;
			listening = false;
			voiceNote = `speech recognition failed: ${err instanceof Error ? err.message : err}`;
		}
	}

	/** A character as this program's keyboard sends it: upper case on a KSR-33, lower for UNIX; controls and RUBOUT as they are. */
	function charCode(ch) {
		if (ch === '\n') return 0o15;
		const c = (ttyCfg.upcase ? ch.toUpperCase() : ch).charCodeAt(0);
		if (c < 0o40 || c === 0o177) return c;
		return c < (ttyCfg.upcase ? 0o140 : 0o177) ? c : -1;
	}

	/** What a key sends and prints: the program may map both; otherwise the eighth bit set, and the key itself on the paper. */
	const keyOf = (c) => program?.ttyKey?.(c) ?? { send: c | 0o200, echo: c };

	// The local copy is the program's echo of the key; a bare CR for Return, as the KSR-33
	// prints it: SYMELEC sends the LF after a line.
	ksr.echoOf = (ch) => {
		const c = charCode(ch);
		if (c < 0) return '';
		const echo = keyOf(c).echo;
		return echo === null || echo === undefined ? '' : String.fromCharCode(echo & 0o177);
	};

	// The buttons under the paper are the program's bindings that send a key: UNIX's ^C is ALT MODE.
	ksr.assist = () => ({
		controls: Object.entries(ttyCfg.bindings)
			.filter(([, b]) => b && typeof b === 'object' && typeof b.send === 'number')
			.map(([key, b]) => ({ key, ch: String.fromCharCode(b.send), does: b.label ?? `sends ${oct(b.send, 3)}` })),
		examples: []
	});

	/** Typing from a script (a demo's operator, a recording played back), which is not recorded; a person's typing takes the demo over. */
	let scripted = false;

	/** What the teletype's keyboard sent, into the machine: each key mapped by the program, the keys recorded. */
	function ttyWrite(text) {
		if (!tty) return;
		if (player && !demoHeld && !scripted) holdDemo();
		const codes = [];
		for (const ch of text) {
			const c = charCode(ch);
			if (c < 0) continue;
			codes.push(c);
			const k = keyOf(c);
			tty.type(k.send);
			dance.touch({ kind: 'key', code: c });
			if (ttyLocal && k.echo !== null && k.echo !== undefined) {
				ttyHear(k.echo, true);
				dance.printed(k.echo);
			}
		}
		ttyWaiting = tty.waiting;
		if (!recorder || scripted || !codes.length) return;
		ttyRecCodes = ttyRecAt === box.cycles ? [...ttyRecCodes, ...codes] : codes;
		ttyRecAt = box.cycles;
		recorder.record(box.cycles, 'tty', ...ttyRecCodes);
	}

	/** Keys typed at the teletype as a person would, codes as the keyboard makes them. */
	function ttyType(codes) {
		for (const c of codes) ksr.key(String.fromCharCode(c));
	}

	/** Keys from a script: the paper shows what it types, as it shows yours. */
	function scriptType(text) {
		scripted = true;
		try {
			for (const ch of text) ksr.key(ch);
		} finally {
			scripted = false;
		}
	}

	/** A demo's operator at the keyboard. */
	function demoType(text) {
		scriptType(text);
	}

	/** Every key the teletype knows, from this program's bindings: the help under the paper. */
	const ttyKeys = $derived.by(() => {
		/** @type {[string, string][]} */
		const rows = [
			['Return', 'CR'],
			['Backspace', 'RUBOUT'],
			['Escape', 'ALT MODE (033)'],
			['Ctrl-letter', 'the control code']
		];
		if (ttyCfg.input === 'line') rows.push(['Ctrl-U', 'erase the line being typed'], ['Return', 'send the line']);
		/** @type {Record<string, string>} */
		const does = { stop: 'stop the machine', go: 'run it again', prefix: "the emulator's prefix: the next key is a command (below)" };
		for (const [key, b] of Object.entries(ttyCfg.bindings)) {
			if (b && typeof b === 'object') rows.push([key, `sends ${b.send.toString(8).padStart(3, '0')}`]);
			else if (does[b]) rows.push([key, does[b]]);
		}
		const prefix = Object.entries(ttyCfg.bindings).find(([, b]) => b === 'prefix')?.[0];
		/** @type {[string, string][]} */
		const commands = prefix
			? [
					...CHORD_KEYS_LIST.map(([k, d]) => /** @type {[string, string]} */ ([`${prefix} ${k}`, d])),
					[`${prefix} Return`, 'jiggle: flip a console switch at random'],
					[`${prefix} ?`, 'list these'],
					[`${prefix} ${prefix}`, `send a real ${prefix}`]
				]
			: [];
		return { rows, commands, alt: CHORD_KEYS_LIST.map(([k, d]) => /** @type {[string, string]} */ ([`Alt-${k.replace(' or ', ' or Alt-')}`, d])) };
	});

	/** The prefix is waiting for its command. */
	let ttyPrefix = $state(false);
	/** One line under the paper, as in Emacs's echo area: the prefix, a command done, help. */
	let ttyEcho = $state('');
	let ttyEchoTimer = 0;
	/** @param {string} text */
	function echo(text, ms = 3000) {
		ttyEcho = text;
		clearTimeout(ttyEchoTimer);
		if (ms) ttyEchoTimer = setTimeout(() => (ttyEcho = ''), ms);
	}

	const PREFIX = '^\\';
	/** @type {Record<string, string>} */
	const CODE_LABELS = { BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Period: '.', ArrowUp: '↑', ArrowDown: '↓' };

	/** The key after the prefix. @param {KeyboardEvent} e */
	function prefixKey(e) {
		if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
		ttyPrefix = false;
		if (e.ctrlKey && e.code === 'Backslash') {
			ttyType([0o34]);
			echo('');
		} else if (e.key === 'Enter') {
			const i = jiggle();
			echo(`${PREFIX} Return jiggled switch ${i}: ${(switches & SWITCH_BITS[i]) !== 0 ? 'up' : 'down'}`);
		} else if (e.key === '?') echo(`${PREFIX} then ${CHORD_KEYS_LIST.map(([k, d]) => `${k} ${d.split(',')[0]}`).join('; ')}`, 8000);
		else {
			const cmd = prefixedKey(e);
			if (cmd) {
				runCommand(cmd);
				echo(`${PREFIX} ${e.key === ' ' ? 'Space' : e.key} ${COMMAND_SAYS[cmd]()}`);
			} else echo(`${PREFIX} ${e.key} is undefined. ${PREFIX} ? for help.`);
		}
	}

	/** @type {Record<import('./emulator-keys.js').EmulatorCommand, () => string>} */
	const COMMAND_SAYS = {
		slower: () => `slower: ${RATES[rateIndex]?.label ?? ''}`,
		faster: () => `faster: ${RATES[rateIndex]?.label ?? ''}`,
		normal: () => '1×',
		pause: () => (paused ? 'stopped' : 'running'),
		step: () => 'one instruction',
		tempoDown: () => `dance ${dance.bpm} bpm`,
		tempoUp: () => `dance ${dance.bpm} bpm`
	};

	/** The keys the cabinet takes before the teletype does: the prefix, Alt commands, the program's bindings. True when taken. @param {KeyboardEvent} e */
	function ttyOwnKey(e) {
		if (ttyPrefix) {
			e.preventDefault();
			e.stopPropagation();
			prefixKey(e);
			return true;
		}
		const alt = altKey(e);
		if (alt) {
			e.preventDefault();
			e.stopPropagation();
			runCommand(alt);
			echo(`Alt-${CODE_LABELS[e.code] ?? e.code.replace(/^(Key|Digit|Arrow)/, '')} ${COMMAND_SAYS[alt]()}`);
			return true;
		}
		// Copy wins over ^C when something on the paper is selected; ^V is always paste.
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && String(globalThis.getSelection?.() ?? '')) return true;
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') return true;
		const name =
			e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'Backslash'
				? 'Ctrl-\\'
				: e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1
					? `Ctrl-${e.key.toUpperCase()}`
					: e.key;
		const bound = ttyCfg.bindings[name];
		if (bound) {
			e.preventDefault();
			e.stopPropagation();
			if (bound === 'stop') paused = true;
			else if (bound === 'go') paused = false;
			else if (bound === 'prefix') {
				ttyPrefix = true;
				echo(`${PREFIX}-`, 0);
			}
			else if (typeof bound.send === 'number') ttyType([bound.send]);
			return true;
		}
		return false;
	}

	/** The teletype's paper box, once its console is drawn. */
	const ttyEl = $derived(ttyTerm?.paper() ?? null);

	/** How many characters fit across the paper, for programs that want to know (a SIGWINCH). */
	function measureTty() {
		if (!ttyEl) return;
		const probe = document.createElement('span');
		probe.textContent = '0'.repeat(100);
		probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
		ttyEl.appendChild(probe);
		const ch = probe.getBoundingClientRect().width / 100;
		probe.remove();
		const style = getComputedStyle(ttyEl);
		const inner = ttyEl.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
		const cols = ch > 0 ? Math.floor(inner / ch) : 0;
		if (cols > 0 && cols !== ttyCols) {
			ttyCols = cols;
			if (cpu) program?.onTtyResize?.({ cpu, cols });
		}
	}

	$effect(() => {
		if (!ttyEl) return;
		const ro = new ResizeObserver(() => measureTty());
		ro.observe(ttyEl);
		return () => ro.disconnect();
	});
	$effect(() => {
		void ttyFont;
		void ttyCfg.wrap;
		untrack(() => requestAnimationFrame(() => measureTty()));
	});

	/**
	 * A bottom grip: drag or arrow keys change a size; `get` and `set` work in pixels. The grip
	 * follows the pointer by where the grip is now, not where the drag began, so the page
	 * scrolling or reflowing under it can't make it jump; the page keeps its height while dragging.
	 */
	function gripDrag(e, get, set) {
		e.preventDefault();
		const grip = e.currentTarget;
		const hold = e.clientY - grip.getBoundingClientRect().top;
		const root = document.documentElement;
		root.style.minHeight = `${root.scrollHeight}px`;
		grip.setPointerCapture(e.pointerId);
		const move = (m) => set(get() + m.clientY - grip.getBoundingClientRect().top - hold);
		const up = () => {
			root.style.minHeight = '';
			grip.removeEventListener('pointermove', move);
			grip.removeEventListener('pointerup', up);
			grip.removeEventListener('pointercancel', up);
		};
		grip.addEventListener('pointermove', move);
		grip.addEventListener('pointerup', up);
		grip.addEventListener('pointercancel', up);
	}
	function gripKey(e, get, set, step) {
		if (e.key === 'ArrowUp') set(get() - step);
		else if (e.key === 'ArrowDown') set(get() + step);
		else return;
		e.preventDefault();
	}
	const memLinePx = () => memEl?.querySelector('.mem-line')?.offsetHeight || 16;
	const memGet = () => MEM_MIN_LINES * memLinePx();
	function memSet(px) {
		const n = Math.max(4, Math.min(200, Math.round(px / memLinePx())));
		if (n === MEM_MIN_LINES) return;
		MEM_MIN_LINES = n;
		store(MEM_LINES_KEY, n);
		fitGrow();
	}
	// Panels without a size of their own get one from their grip; unset, they fit their content.
	const PANEL_H_KEY = (id) => `cabinet-panel-h-${id}`;
	// The SLOTS rows' explanations: four lines for the CPU, two for the 340, scrolled past that.
	const PANEL_DEFAULT_H = { scan: 200, 'slots-cpu': 80, 'slots-340': 42 };
	const PANEL_MIN_H = { 'slots-cpu': 20, 'slots-340': 20 };
	let panelH = $state(
		untrack(() =>
			Object.fromEntries(
				['regs', 'front', 'play', 'config', 'scan', 'prog', 'slots', 'slots-cpu', 'slots-340'].map((id) => [id, Number(globalThis.localStorage?.getItem(PANEL_H_KEY(id))) || PANEL_DEFAULT_H[id] || 0])
			)
		)
	);
	function setPanelH(id, px) {
		panelH = { ...panelH, [id]: Math.round(Math.max(PANEL_MIN_H[id] ?? 40, Math.min(3000, px))) };
		store(PANEL_H_KEY(id), panelH[id]);
	}
	const panelGet = (e, id) => panelH[id] || e.currentTarget.previousElementSibling?.offsetHeight || 40;
	function panelGrip(e, id) {
		gripDrag(e, () => panelGet(e, id), (px) => setPanelH(id, px));
	}
	function panelGripKey(e, id) {
		gripKey(e, () => panelGet(e, id), (px) => setPanelH(id, px), 16);
	}
	const RINGS_HEIGHT_KEY = 'cabinet-rings-height';
	let ringsHeight = $state(untrack(() => Math.max(120, Math.min(2000, Number(globalThis.localStorage?.getItem(RINGS_HEIGHT_KEY)) || 260))));
	function ringsSet(px) {
		ringsHeight = Math.round(Math.max(120, Math.min(2000, px)));
		store(RINGS_HEIGHT_KEY, ringsHeight);
	}
	$effect(() => {
		if (ttyOpen) untrack(() => (ttyUnread = 0));
	});

	/** Scroll by whole lines in the current view; leaving the PC stops following it. */
	function memScroll(n) {
		if (!n) return;
		memFollow = false;
		memFocus = -1;
		if (memView === 'source') {
			const max = Math.max(0, (sourceMap?.lines.length ?? 0) - MEM_LINES);
			srcTop = Math.max(0, Math.min(max, srcTop + n));
		} else if (memView === 'trace') {
			traceBack = Math.max(0, Math.min(Math.max(0, (trace?.held ?? 0) - MEM_LINES), traceBack - n));
		} else memBase = (((memBase + n * MEM_COLS) % CORE) + CORE) % CORE;
		refreshMem();
	}

	// The page's arrangement, for a recording (page-state.svelte.js); each node adds itself.
	pageArrangement('pdp7', aboutBar, placesShelf, outline);
	$effect(() => pagePart('pdp7:folds', () => ({ slots: slotsFolds, trees: ringTreeOpen }), (v) => {
		Object.assign(slotsFolds, v.slots);
		ringTreeOpen = v.trees ?? {};
	}));
	/** What this page shows of the machine: the memory window, unless it follows the PC, the speed, the tube and the tool. */
	$effect(() =>
		pagePart(
			'pdp7:views',
			() => ({ view: memView, follow: memFollow, ...(memFollow ? {} : { base: memBase, top: srcTop }), speed, screen: screenMode, side: userSide, height: figHeight, tool, source: sourceId }),
			(v) => {
				if (v.view !== memView && MEM_VIEWS.some(([id]) => id === v.view)) setView(v.view);
				memFollow = !!v.follow;
				if (typeof v.base === 'number') memBase = v.base;
				if (typeof v.top === 'number') srcTop = v.top;
				if (typeof v.speed === 'number') speed = v.speed;
				if (typeof v.screen === 'string') screenMode = v.screen;
				userSide = typeof v.side === 'number' ? v.side : null;
				figHeight = typeof v.height === 'number' ? v.height : null;
				if (v.tool === 'edit' || PEN_COLORS[v.tool]) {
					tool = v.tool;
					if (pen && tool !== 'edit') pen.color = PEN_COLORS[tool];
				}
				if (sourceMaps.some((m) => m.meta?.id === v.source)) sourceId = v.source;
				queueMicrotask(refreshMem);
			}
		)
	);

	function setView(v) {
		memView = v;
		memShownBase = -1;
		if (v === 'octal') memBase -= memBase % MEM_COLS;
		if (v === 'source') srcTop = Math.max(0, srcLineFor(memFocus >= 0 ? memFocus : memBase) - 2);
		queueMicrotask(refreshMem);
	}

	// Wheel and trackpad: pixels of travel per line, and the most lines a second, so a
	// flick never outruns the eye. Ctrl is slow, plain is reading speed, shift fast,
	// shift and ctrl together cross core in a second.
	const WHEEL = { slow: [40, 8], plain: [14, 24], fast: [5, 90], super: [1, 1500] };
	let wheelDebt = 0;
	let wheelFrac = 0;
	let wheelRate = 24;
	let wheelRaf = 0;
	let wheelLast = 0;
	function onMemWheel(e) {
		e.preventDefault();
		const speed = e.shiftKey && e.ctrlKey ? 'super' : e.shiftKey ? 'fast' : e.ctrlKey ? 'slow' : 'plain';
		const [px, rate] = WHEEL[speed];
		// macOS turns shift+wheel into horizontal travel.
		let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
		if (e.deltaMode === 1) d *= 16;
		else if (e.deltaMode === 2) d *= 16 * MEM_LINES;
		wheelRate = rate;
		const cap = Math.max(1, rate * 0.2);
		wheelDebt = Math.max(-cap, Math.min(cap, wheelDebt + d / px));
		if (!wheelRaf) {
			wheelLast = performance.now();
			wheelRaf = requestAnimationFrame(drainWheel);
		}
	}
	function drainWheel(now) {
		const dt = Math.min(now - wheelLast, 50) / 1000;
		wheelLast = now;
		const can = wheelRate * dt;
		const step = Math.max(-can, Math.min(can, wheelDebt));
		wheelDebt -= step;
		wheelFrac += step;
		const n = Math.trunc(wheelFrac);
		wheelFrac -= n;
		memScroll(n);
		wheelRaf = Math.abs(wheelDebt) > 0.01 ? requestAnimationFrame(drainWheel) : 0;
	}

	function memBack() {
		if (!memTrail.length) return;
		memBase = memTrail[memTrail.length - 1];
		memTrail = memTrail.slice(0, -1);
		memFocus = -1;
		refreshMem();
	}

	/** An octal address, a symbol, or symbol+octal offset. */
	function memAddrInput(event) {
		const text = event.currentTarget.value.trim().toUpperCase();
		const m = text.match(/^([A-Z][A-Z0-9]*)?(?:([+-])?([0-7]+))?$/);
		const base = m?.[1] ? byName.get(m[1]) : 0;
		if (m && base !== undefined && (m[1] || m[3])) {
			const off = m[3] ? parseInt(m[3], 8) * (m[2] === '-' ? -1 : 1) : 0;
			memGo(base + off, true);
		}
		event.currentTarget.value = oct(memBase, 5);
	}

	function memSymbolPick(event) {
		const addr = Number(event.currentTarget.value);
		event.currentTarget.value = '';
		if (Number.isInteger(addr)) memGo(addr, true);
	}

	$effect(() => {
		if (!memOpen) return;
		untrack(() => {
			memShownBase = -1;
			refreshMem();
		});
	});

	// Height the figure has past its content goes to the growing panel. contentHeight() takes
	// its extra back out, so the size settles instead of feeding itself.
	function fitGrow() {
		const spare = figHeight ? Math.max(0, Math.floor(figHeight - contentHeight())) : 0;
		const line = memEl?.querySelector('.mem-line')?.offsetHeight;
		const lines = growId === 'mem' && line ? MEM_MIN_LINES + Math.floor(spare / line) : MEM_MIN_LINES;
		const rings = growId === 'rings' ? spare : 0;
		const tty = growId === 'tty' ? spare : 0;
		if (rings !== ringsExtra) ringsExtra = rings;
		if (tty !== ttyExtra) ttyExtra = tty;
		if (lines !== MEM_LINES) {
			MEM_LINES = lines;
			refreshMem();
		}
	}
	$effect(() => {
		void [figHeight, memOpen, memEl, MEM_COLS, growId, MEM_MIN_LINES];
		untrack(fitGrow);
		tick().then(() => untrack(fitGrow));
	});
	$effect(() => {
		if (!captionEl) return;
		const ro = new ResizeObserver(() => untrack(fitGrow));
		ro.observe(captionEl);
		return () => ro.disconnect();
	});

	$effect(() => {
		const el = memEl;
		if (!el) return;
		el.addEventListener('wheel', onMemWheel, { passive: false });
		return () => el.removeEventListener('wheel', onMemWheel);
	});

	// A mouse is not a light pen. SYMELEC takes a lightbutton left under the pen for
	// about 250 ms as a second tap: S opens an element, then the F now under the pen
	// closes it. So a press that has not moved sees for PEN_TAP_CYCLES of machine time
	// and then goes blind until it moves, and a click shorter than PEN_MIN_CYCLES is
	// held that long, so it cannot fall between frames or be lost at a slow speed.
	const PEN_MIN_CYCLES = 20_000;
	const PEN_TAP_CYCLES = 100_000;
	const PEN_MOVE_PX = 4;
	let press = null;

	function penDeadline() {
		if (!press || !pen) return Infinity;
		if (press.lifted) return press.at + PEN_MIN_CYCLES;
		if (!press.moved && pen.enabled) return press.at + PEN_TAP_CYCLES;
		return Infinity;
	}

	function penRules() {
		if (!press || !pen) return;
		const held = box.cycles - press.at;
		if (press.lifted) {
			if (held < PEN_MIN_CYCLES) return;
			pen.enabled = false;
			press = null;
			recordPen();
		} else if (!press.moved && pen.enabled && held >= PEN_TAP_CYCLES) {
			pen.enabled = false;
			recordPen();
		}
	}

	/** Run the machine, stopping at each pen deadline so a tap is the same length at every speed. */
	function runMachine(cycles) {
		let left = cycles;
		while (left > 0) {
			const n = Math.max(1, Math.min(left, penDeadline() - box.cycles));
			box.run(n);
			if (dance.on && !cpu.compiler) dancePcs.add(cpu.pc, n);
			left -= n;
			penRules();
		}
	}

	/** One instruction; a demo or replay still gets its events at their cycles. */
	function traceStep() {
		if (!player || demoHeld) {
			box.step();
			if (dance.on && !cpu.compiler) dancePcs.add(cpu.pc);
			penRules();
			return;
		}
		player.advance((n) => box.run(n), 1);
		demoCaption = player.caption;
		switches = cpu.switches;
		if (player.done) stopDemo();
	}

	function setSpeed(s) {
		speed = s;
		traceMs = 0;
	}

	function setTrace(ms) {
		if (traceMs === ms) return;
		traceMs = ms;
		traceOwed = ms;
	}

	// Schedule first, then work: one bad frame must not stop the machine.
	function loop(now) {
		if (!running || !box) return;
		raf = requestAnimationFrame(loop);
		if (document.hidden) {
			lastNow = null;
			return;
		}
		if (progOpen && progCanvas && program?.panel?.draw) {
			try {
				const instructions = program.panel.instructions?.();
				progPrompt = instructions?.title ?? '';
				progHint = instructions?.detail ?? '';
				progInfo = program.panel.draw(progCanvas, { box, t340 }) ?? '';
			} catch (e) {
				progInfo = String(e?.message ?? e);
			}
		}
		const dt = lastNow === null || paused ? 0 : Math.min(now - lastNow, MAX_DT_MS);
		lastNow = now;
		if (paused) {
			owed = 0;
			drawFrame();
			updateReadout(now);
			danceFrame(now);
			return;
		}
		if (traceMs) {
			try {
				traceOwed = Math.min(traceOwed + dt, 4 * traceMs);
				let stepped = false;
				while (traceOwed >= traceMs) {
					traceOwed -= traceMs;
					traceStep();
					stepped = true;
				}
				if (stepped) {
					halted = cpu.halted;
					noteHalt();
					refreshMem();
					refreshRegs();
					if (memOpen && memView !== 'trace' && !pcInView()) showPc();
				}
				drawFrame();
				updateReadout(now);
				danceFrame(now);
				fault = null;
			} catch (e) {
				fault = e instanceof Error ? e.message : String(e);
				console.error('cabinet', e);
			}
			return;
		}
		owed = speed === Infinity ? Infinity : owed + dt * CYCLES_PER_MS * speed;
		try {
			const t0 = performance.now();
			const c0 = box.cycles;
			for (let first = true; owed >= 1 && (first || (performance.now() - t0 < FRAME_BUDGET_MS && !cpu.halted)); first = false) {
				const cycles = Math.min(Math.floor(owed), CHUNK_CYCLES);
				owed -= cycles;
				if (player && !demoHeld) {
					player.advance((n) => box.run(n), cycles);
					demoCaption = player.caption;
					switches = cpu.switches;
					if (player.done) {
						stopDemo();
						break;
					}
				} else {
					runMachine(cycles);
				}
			}
			// What a frame couldn't run is dropped, not owed: a slow computer runs slower, not in bursts.
			owed = speed === Infinity ? 0 : Math.min(owed, CHUNK_CYCLES);
			if (box.cycles !== c0) {
				runMs += performance.now() - t0;
				runCycles += box.cycles - c0;
				noteHalt();
			}
			drawFrame();
			updateReadout(now);
			danceFrame(now);
			fault = null;
		} catch (e) {
			fault = e instanceof Error ? e.message : String(e);
			console.error('cabinet', e);
		}
	}

	function gridFromEvent(event) {
		const canvas = canvasEl;
		if (!canvas) return { x: 0, y: 0 };
		const rect = canvas.getBoundingClientRect();
		const px = Math.min(1023, Math.max(0, ((event.clientX - rect.left) / rect.width) * 1024));
		const py = Math.min(1023, Math.max(0, ((event.clientY - rect.top) / rect.height) * 1024));
		return { x: Math.round(px), y: Math.round(1023 - py) };
	}

	function penAperture(event) {
		if (event.pointerType === 'pen') return 16;
		if (event.pointerType === 'touch') return 14;
		return 12;
	}

	// Button down = pen aimed at the glass; button up = pen lifted, sees nothing.
	function onPointerDown(event) {
		// The tube takes the keyboard when touched, for programs played from the console.
		canvasEl?.focus({ preventScroll: true });
		if (!pen || !canvasEl || event.button !== 0) return;
		if (player && !demoHeld) holdDemo();
		event.preventDefault();
		event.stopPropagation();
		danceGrab = gridFromEvent(event);
		dance.touch({ kind: 'press' });
		dancePen(event, true);
		if (editOn) return editDown(event);
		rest = null;
		notePenAt(event);
		penHeld = true;
		try {
			canvasEl.setPointerCapture(event.pointerId);
		} catch {
			// Synthetic or already-released pointers cannot be captured; tracking still works.
		}
		pressedId = event.pointerId;
		press = { at: box.cycles, x: event.clientX, y: event.clientY, moved: false, lifted: false };
		pen.aperture = penAperture(event);
		const { x, y } = gridFromEvent(event);
		pen.point(x, y);
		pen.enabled = true;
		recordPen();
	}

	function onPointerMove(event) {
		if (danceGrab) {
			const g = gridFromEvent(event);
			dance.touch({ kind: 'drag', distance: Math.hypot(g.x - danceGrab.x, g.y - danceGrab.y) });
			danceGrab = g;
		}
		dancePen(event, pressedId !== null);
		if (editOn && t340) return editMove(event);
		onHoverMove(event);
		if (!pen || event.pointerId !== pressedId) return;
		notePenAt(event);
		pen.aperture = penAperture(event);
		const { x, y } = gridFromEvent(event);
		pen.point(x, y);
		if (press && !press.moved && Math.hypot(event.clientX - press.x, event.clientY - press.y) > PEN_MOVE_PX) {
			press.moved = true;
			pen.enabled = true;
		}
		recordPen();
	}

	function onPointerUp(event) {
		if (danceGrab) {
			danceGrab = null;
			dance.touch({ kind: 'release' });
			dancePen(event, false);
		}
		if (editOn) return editUp(event);
		if (event.pointerId !== pressedId) return;
		pressedId = null;
		penHeld = false;
		if (pen && press && box.cycles - press.at < PEN_MIN_CYCLES) press.lifted = true;
		else if (pen) {
			press = null;
			pen.enabled = false;
			recordPen();
		}
		if (canvasEl?.hasPointerCapture(event.pointerId)) canvasEl.releasePointerCapture(event.pointerId);
	}

	/** What the last print or copy did, on its button for a moment. */
	let printed = $state('');
	/** @param {MouseEvent} event */
	async function onPrintScreen(event) {
		if (!t340) return;
		const svg = new Blob([printScreen(t340, { size: 1024 })], { type: 'image/svg+xml' });
		printed = await savePicture(event, svg, 'image/svg+xml', `${programId}-screen.svg`).then(
			(how) => (how.startsWith('copied') ? '✅' : ''),
			(e) => (console.error('print screen', e), '❌')
		);
		if (printed) setTimeout(() => (printed = ''), 1200);
	}

	/**
	 * A fresh PDP-7 with the chosen program booted to its first picture. Throws if the picture never comes.
	 * The program's typeAhead is typed at the teletype first, unless a scripted demo will do its own typing.
	 */
	function bootMachine({ typeAhead = true } = {}) {
		stopDemo();
		snapFrom = undefined;
		const coreWords = program.coreWords ?? 8192;
		cpu = cpuLevel === 'pdp7' ? new Pdp7({ coreWords }) : new KorzPdp7({ coreWords, korz: cpuLevel });
		displayStarts = new Set();
		trace = new Trace();
		syncTrace();
		traceBack = 0;
		pen = new LightPen({ aperture: 12, name: 'pointer', index: tool === 'edit' ? 0 : tool, enabled: false });
		press = null;
		const display = {
			fetch: (/** @type {number} */ a) => cpu.read(a),
			store: (/** @type {number} */ a, /** @type {number} */ w) => cpu.write(a, w),
			pens: [pen],
			onFrame: collectFrame,
			onSegment: collectStroke
		};
		t340 =
			cpuLevel === 'pdp7'
				? new Type340(display)
				: new KorzType340({ ...display, korz: cpuLevel === 'interpret' ? 'interpret' : 'resolve' });
		const extra = program.peripherals?.({ cpu }) ?? [];
		extraCh = 0;
		ttyReset();
		ttyRecAt = -1;
		tty = new Teletype({
			printCycles: 1000,
			onPrint: (c) => {
				ttyEnd.hear(String.fromCharCode(c & 0o177));
				ttyHear(c);
				dance.printed(c);
			}
		});
		clock = new Clock({ cpu });
		box = new Cabinet({
			cpu,
			devices: [t340, tty, clock, new TinyTitan(), ...extra]
		});
		t340.clock = () => box.cycles;
		batch = [];
		forthDev = program.boot({ cpu, box, extra, patches: spec.patches ?? undefined, forth: forthLevel })?.forthDevice ?? null;
		if (ttyCols) program.onTtyResize?.({ cpu, cols: ttyCols });
		if (typeAhead && program.typeAhead) demoType(program.typeAhead);
		symbols = program.symbols?.() ?? [];
		challengeRow = 0;
		challengeNews = '';
		finished = false;
		dance.listen = program.listen ?? '';
		dance.regions = pages(program.coreWords ?? CORE);
		monitor = new Monitor({
			memory: cpu,
			symbols,
			size: 8192,
			onPoke: (addr, words) => recorder?.record(box.cycles, 'poke', addr, ...words)
		});
		// Inspector handle: $0.cabinet in devtools reaches the live machine; .monitor.poke('fuel', 777).
		canvasEl.cabinet = { cpu, t340, pen, box, monitor, program: programId };
		program.activate?.();
		// The URL's ?seed=0o123456 overrides the program's own switches, even ones it reads as controls.
		const seeded = globalThis.location ? switchesSeedWord(new URLSearchParams(globalThis.location.search).get('seed') ?? '') : null;
		if (seeded !== null) cpu.switches = seeded;
		switches = cpu.switches;
		// An assembled program has no source until its first boot has assembled it.
		if (sourceFor === programId && !sourceMaps.length) {
			sourceFor = null;
			if (memOpen && (memView === 'code' || memView === 'source')) loadSource();
		}
		// A teletype-only program has no picture to wait for.
		for (let i = 0; program.display !== false && i < 30 && !t340.lastFrame; i += 1) {
			box.run(bootChunk);
			if (cpu.halted) break;
		}
		if (program.display !== false && !t340.lastFrame && t340.segments.length < 100) {
			throw new Error('boot picture did not appear');
		}
	}

	/** Reboot and run the program's scripted demo, or with replay, the recorded session. */
	function startDemo(replay = false) {
		pressedId = null;
		stopRecording();
		bootMachine({ typeAhead: replay });
		if (replay && session) pageReplay.begin();
		const script = replay
			? session && replaySession(replayHandlers(), session, 'Replaying the recording')
			: program.demo?.({ cpu, pen, type: demoType, show: showPanel });
		if (!script) return;
		player = new DemoPlayer(script);
		demoCaption = '';
		demoOn = true;
		playOpen = true;
	}

	// What a session can drive. Kinds without a handler are skipped.
	function replayHandlers() {
		return {
			sw: (v) => (cpu.switches = Number(v)),
			tty: (...codes) => {
				scriptType(String.fromCharCode(...codes.map(Number)));
			},
			pen: (x, y, down, aperture) => {
				if (aperture) pen.aperture = Number(aperture);
				pen.point(Number(x), Number(y));
				pen.enabled = !!down;
			},
			poke: (addr, ...words) => monitor?.poke(Number(addr), words.map(Number)),
			page: (id, json) => pageReplay.event(String(id), String(json)),
			go: (pc) => {
				cpu.halted = false;
				cpu.pc = Number(pc);
				clearHalt();
			}
		};
	}

	/** Engelbart's keyset types at the teletype, and his mouse holds the light pen: any button puts it on the glass. @type {import('@wwsff/cabinet/engelbart').Port} */
	const keysetPort = {
		name: 'the teletype and the light pen',
		capitals: true,
		type: (text) => scriptType(text),
		span: { x: 1024, y: 1024 },
		move: (dx, dy) => {
			if (!pen) return;
			rest = null;
			const to = (/** @type {number} */ n) => Math.max(0, Math.min(1023, n));
			pen.point(to(pen.x + dx), to(pen.y - dy));
			recordPen();
		},
		button: (_n, down) => {
			if (!pen) return;
			pen.enabled = down;
			recordPen();
		}
	};

	function recordPen() {
		recorder?.record(box.cycles, 'pen', pen.x, pen.y, pen.enabled ? 1 : 0, pen.aperture);
	}

	function stopDemo() {
		if (player) pageReplay.end();
		player = null;
		demoOn = false;
		demoHeld = false;
		if (pen) pen.enabled = false;
	}

	/** A press anywhere in the cabinet takes the demo over before it lands, so the press does what it says;
	 * the demo's own PAUSE and PLAY buttons are left to toggle it. @param {PointerEvent} ev */
	function reachIn(ev) {
		if (!player || demoHeld) return;
		if (/** @type {HTMLElement | null} */ (ev.target)?.closest?.('[data-demo-control]')) return;
		holdDemo();
	}

	/** The person reached in: the demo waits where it is, and the pen, keys and editor are theirs. */
	function holdDemo() {
		demoHeld = true;
		if (pen) pen.enabled = false;
	}

	/** PLAY: the demo picks up where it was held; the pen is its own again. */
	function resumeDemo() {
		pressedId = null;
		penHeld = false;
		press = null;
		if (pen) pen.enabled = false;
		demoHeld = false;
	}

	// A recorded session per program, kept in this browser.
	const sessionKey = (id) => `cabinet-session-${id}`;
	function loadSession(id) {
		try {
			const s = JSON.parse(localStorage.getItem(sessionKey(id)) ?? 'null');
			return isSession(s) && s.program === id ? s : null;
		} catch {
			return null;
		}
	}
	let session = $state(null);
	let recorder = null;
	let unwatchPage = () => {};
	$effect(() => () => {
		unwatchPage();
		if (player) pageReplay.end();
	});
	let recording = $state(false);
	const canDemo = $derived(!!program?.demo);

	async function onRecord() {
		if (recording) {
			stopRecording();
			return;
		}
		await onReset();
		if (status !== 'live') return;
		recorder = new SessionRecorder(programId, cpu.switches, box.cycles);
		unwatchPage = watchPage((id, json) => recorder?.record(box.cycles, 'page', id, json));
		recording = true;
		canvasEl?.focus({ preventScroll: true });
	}

	function stopRecording() {
		if (!recorder) return;
		unwatchPage();
		const s = recorder.finish(box.cycles);
		recorder = null;
		recording = false;
		// Only the page as it was at the start: nothing was done.
		if (s.events.every(([at, kind]) => at === 0 && kind === 'page')) return;
		session = s;
		try {
			localStorage.setItem(sessionKey(s.program), JSON.stringify(s));
		} catch {
			// Storage full or blocked: the session still replays until the page is left.
		}
	}

	let shot = $state('');

	/** @param {MouseEvent} event */
	async function onCopyScreen(event) {
		const canvas = canvasEl;
		if (!canvas) return;
		try {
			shot = (await savePicture(event, canvasPng(canvas), 'image/png', `${programId}-screen.png`)).startsWith('copied') ? '✅' : '';
		} catch (e) {
			shot = '❌';
			console.error('copy screen', e);
		}
		if (shot) setTimeout(() => (shot = ''), 1200);
	}

	function onDownloadSession() {
		if (!session) return;
		const blob = new Blob([JSON.stringify(session)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `${session.program}-session.json`;
		a.click();
		URL.revokeObjectURL(url);
	}

	// Snapshots of the selected program. The origin private file system holds them; local storage
	// is the fallback. A zip is the same directory, downloaded or uploaded.
	let snaps = $state([]);
	let snapName = $state('');
	let snapSel = $state('');
	let snapNote = $state('');
	let snapWhere = $state('');
	let snapFile = $state(null);
	/** @type {Promise<SnapshotLibrary> | null} */
	let shelfPromise = null;

	function shelf() {
		if (!shelfPromise) {
			shelfPromise = (async () => {
				try {
					const lib = new SnapshotLibrary(await openOpfsShelf());
					snapWhere = 'Kept in this browser.';
					return lib;
				} catch {
					const lib = new SnapshotLibrary(new ByteShelf(localStorage));
					snapWhere = 'Kept in this browser, in local storage.';
					return lib;
				}
			})();
		}
		return shelfPromise;
	}

	function snapWhen(ms) {
		return ms ? new Date(ms).toLocaleString() : '';
	}

	async function refreshSnaps() {
		const id = programId;
		try {
			const rows = await (await shelf()).list(id);
			if (programId !== id) return;
			snaps = rows;
			if (!rows.some((row) => row.slug === snapSel)) snapSel = rows[0]?.slug ?? '';
		} catch (e) {
			snapNote = e?.message ?? String(e);
		}
	}

	$effect(() => {
		const id = programId;
		if (!snapsOpen) return;
		untrack(() => {
			void id;
			refreshSnaps();
		});
	});

	function pickSnap(row) {
		snapSel = row.slug;
		snapName = row.name;
		snapNote = '';
	}

	/** What the 340 shows, or else the teletype's paper, as a snapshot's PICTURE.svg (CARTRIDGES.md §7a). */
	function snapPicture() {
		const segs = t340?.lastFrame?.segments ?? [];
		if (segs.some((s) => s.intensify)) return toSvg(segs, { size: 512 });
		return ksr.paper.text ? paperSvg(ksr.paper.lines) : null;
	}

	/** The snapshot this PDP-7 continued from: the last it loaded or was saved as since it booted. @type {import('@wwsff/cabinet').SnapshotParent | undefined} */
	let snapFrom;

	async function onSnapSave() {
		if (demoDriving) holdDemo();
		if (status !== 'live' || !box) return;
		paused = true;
		try {
			const cab = box;
			const pic = snapPicture();
			/** @type {import('@wwsff/cabinet').Snapshottable} */
			const saving = pic
				? {
						cycles: cab.cycles,
						saveSnapshot: (store, id) => {
							saveCabinet(store, cab, id);
							store.put('PICTURE.svg', pic);
						},
						loadSnapshot() {}
					}
				: cab;
			const info = await (await shelf()).create(saving, { name: snapName || program?.label || 'snapshot', cartridge: programId, from: snapFrom });
			snapFrom = asParent(info);
			snapSel = info.slug;
			snapName = info.name;
			snapNote = `Saved ${info.name}.`;
			await refreshSnaps();
		} catch (e) {
			snapNote = e?.message ?? String(e);
		}
	}

	async function onSnapLoad() {
		if (!snapSel || !box || status !== 'live') return;
		if (demoDriving) holdDemo();
		paused = true;
		try {
			stopDemo();
			const info = await (await shelf()).load(snapSel, box);
			snapFrom = asParent(info);
			switches = cpu.switches;
			halted = cpu.halted;
			showPrinted(tty.printed());
			refreshMem();
			refreshRegs();
			snapNote = `Loaded ${info.name}.`;
		} catch (e) {
			snapNote = e?.message ?? String(e);
		}
	}

	/** The address's ?snapshot= into the booted machine, which then runs on from there. @param {Map<string, Uint8Array>} files @param {import('@wwsff/cabinet').SnapshotParent} [from] */
	function putAsked(files, from) {
		if (!box) throw new Error('The PDP-7 did not start.');
		stopDemo();
		const store = new MemoryStore();
		for (const [path, bytes] of files) store.put(path, bytes);
		loadCabinet(store, box);
		snapFrom = from;
		switches = cpu.switches;
		halted = cpu.halted;
		showPrinted(tty.printed());
		refreshMem();
		refreshRegs();
	}

	async function onSnapRename() {
		if (!snapSel) return;
		try {
			const info = await (await shelf()).rename(snapSel, snapName);
			snapSel = info.slug;
			snapName = info.name;
			snapNote = `Renamed to ${info.name}.`;
			await refreshSnaps();
		} catch (e) {
			snapNote = e?.message ?? String(e);
		}
	}

	async function onSnapReplace() {
		if (!snapSel || status !== 'live' || !box) return;
		if (demoDriving) holdDemo();
		paused = true;
		try {
			const info = await (await shelf()).replace(snapSel, box, snapFrom);
			snapFrom = asParent(info);
			snapNote = `Replaced ${info.name}.`;
			await refreshSnaps();
		} catch (e) {
			snapNote = e?.message ?? String(e);
		}
	}

	async function onSnapDelete() {
		const row = snaps.find((s) => s.slug === snapSel);
		if (!row) return;
		if (!confirm(`Delete snapshot “${row.name}”?`)) return;
		try {
			await (await shelf()).remove(row.slug);
			snapNote = `Deleted ${row.name}.`;
			await refreshSnaps();
		} catch (e) {
			snapNote = e?.message ?? String(e);
		}
	}

	async function onSnapDownload() {
		if (!snapSel) return;
		try {
			const file = await (await shelf()).exportZip(snapSel);
			const blob = new Blob([file.bytes], { type: 'application/zip' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = file.name;
			a.click();
			URL.revokeObjectURL(url);
			snapNote = `Downloaded ${file.name}.`;
		} catch (e) {
			snapNote = e?.message ?? String(e);
		}
	}

	async function onSnapUpload(event) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		try {
			const info = await (await shelf()).importZip(new Uint8Array(await file.arrayBuffer()), programId);
			snapSel = info.slug;
			snapName = info.name;
			snapNote = info.cartridge === programId ? `Uploaded ${info.name}.` : `Uploaded ${info.name} for ${info.cartridge}.`;
			await refreshSnaps();
		} catch (e) {
			snapNote = e?.message ?? String(e);
		}
	}

	/** Load the program's tapes, boot it, and keep the machine running. */
	async function boot(opts = {}) {
		status = 'booting';
		error = null;
		fault = null;
		stopDemo();
		recorder = null;
		recording = false;
		pressedId = null;
		held.clear();
		clearHalt();
		await program.load?.();
		bootMachine(opts);
		cyclesAtReadout = 0;
		status = 'live';
	}

	async function onToggle(t) {
		const owner = program;
		const want = !toggleOn[t.id];
		toggleNote = want && t.starting ? t.starting : '';
		toggleOn = { ...toggleOn, [t.id]: want };
		try {
			const pending = t.set(want);
			syncToggles();
			const on = await pending;
			if (program !== owner) return;
			toggleOn = { ...toggleOn, [t.id]: !!on };
			toggleNote = '';
			syncToggles();
		} catch (e) {
			if (program !== owner) return;
			toggleOn = { ...toggleOn, [t.id]: false };
			toggleNote = `${t.label} ${e?.message ?? e}`;
		}
	}

	function stopToggles() {
		program?.dispose?.();
		for (const t of program?.toggles ?? []) if (toggleOn[t.id] && !t.on) t.set(false).catch((e) => console.error('cabinet toggle cleanup', e));
		toggleOn = {};
		toggleNote = '';
	}

	/** Reboot the program on another implementation of the CPU, and keep the choice in the address. */
	function onCpu(event) {
		cpuLevel = event.currentTarget.value;
		const url = new URL(location.href);
		if (cpuLevel === CPU_DEFAULT) url.searchParams.delete('cpu');
		else url.searchParams.set('cpu', cpuLevel);
		goto(url, { replaceState: true, noScroll: true, keepFocus: true });
		onReset();
	}

	/** Reboot the Forth with the device plugged in or out, and keep the choice in the address. */
	function onForth(event) {
		forthLevel = event.currentTarget.value;
		const url = new URL(location.href);
		if (forthLevel === FORTH_DEFAULT) url.searchParams.delete('forth');
		else url.searchParams.set('forth', forthLevel);
		goto(url, { replaceState: true, noScroll: true, keepFocus: true });
		onReset();
	}

	function onProgram(event) {
		const id = event.currentTarget.value;
		if (onprogram) {
			event.currentTarget.value = programId;
			onprogram(id);
		} else switchProgram(id);
	}

	$effect(() => {
		const id = spec.program;
		if (onprogram && id && id !== untrack(() => programId)) untrack(() => switchProgram(id));
	});

	async function switchProgram(id) {
		const next = programById(id);
		if (!next) return;
		stopRecording();
		stopToggles();
		programId = next.id;
		ttyCfg = ttyConfigFor(next);
		ringsCfg = ringsConfigFor(next);
		ringHeard = {};
		ringShots = {};
		ringFocus = -1;
		ringHover = -1;
		memView = memViewFor(next);
		memFollow = true;
		memShownBase = -1;
		ksr.typing = '';
		session = loadSession(next.id);
		scores = loadScores(next.id);
		haltAuto = localStorage.getItem(`cabinet-halt-auto-${next.id}`) === 'on';
		displayOpen = next.display !== false;
		if (next.tty && !ttyOpen) togglePanel('tty', {});
		if (next.panel && !progOpen) togglePanel('prog', {});
		setSpeed(next.speed ?? 1);
		queueMicrotask(syncToggles);
		await onReset();
	}

	async function onReset() {
		paused = false;
		try {
			await boot();
			drawFrame();
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
			status = 'error';
		}
	}

	let copied = $state(false);

	/** The error with enough context to paste into a bug report. */
	async function copyError() {
		const report = [
			`cabinet: ${program?.label ?? programId} (${programId})`,
			`page: ${location.href}`,
			`when: ${new Date().toISOString()}`,
			`browser: ${navigator.userAgent}`,
			'',
			error
		].join('\n');
		try {
			await navigator.clipboard.writeText(report);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			// No clipboard permission: the text is selectable, so select it for the reader.
			const pre = figureEl?.querySelector('.err');
			if (pre) getSelection()?.selectAllChildren(pre);
		}
	}

	function onSwitch(bit) {
		if (!cpu) return;
		switches ^= bit;
		cpu.switches = switches;
		recorder?.record(box.cycles, 'sw', switches);
	}

	const drawing = switchDrawing({
		on: (i) => (switches & SWITCH_BITS[i]) !== 0,
		set: (i, on) => void (((switches & SWITCH_BITS[i]) !== 0) !== on && onSwitch(SWITCH_BITS[i])),
		live: () => status === 'live'
	});

	/** The AC switches as a music seed, a program's `switches:` line in cabinet-programs.js. */
	const switchesSeed = {
		machine: 'pdp7',
		where: "a program's entry in apps/ties/src/lib/cabinet-programs.js",
		text: () => `switches: ${switchesSeedText(switches)},`,
		digits: () => switchesSeedText(switches),
		/** @param {string} text */
		paste: (text) => {
			const word = switchesSeedWord(text);
			if (word === null || !cpu) return false;
			switches = word;
			cpu.switches = switches;
			recorder?.record(box.cycles, 'sw', switches);
			return true;
		}
	};

	/** Flip one of the 18 switches at random, which twists the music; the switch's number. */
	function jiggle() {
		const i = Math.floor(Math.random() * SWITCH_BITS.length);
		onSwitch(SWITCH_BITS[i]);
		return i;
	}

	// Keys held right now, by KeyboardEvent.code. Two keys may share a switch.
	const held = new Set();

	function onKey(event, down) {
		const key = program?.keys?.[event.code];
		if (!key || !cpu) return;
		if (player && !demoHeld) holdDemo();
		event.preventDefault();
		if (down === held.has(event.code)) return;
		if (down) held.add(event.code);
		else held.delete(event.code);
		const holding = [...held].some((c) => program.keys[c].bit === key.bit);
		const set = program.keysActiveLow ? !holding : holding;
		switches = set ? switches | key.bit : switches & ~key.bit;
		cpu.switches = switches;
		recorder?.record(box.cycles, 'sw', switches);
	}

	/** The emulator's own keys, anywhere but a field or the teletype's paper. @param {KeyboardEvent} e */
	function onCommandKey(e) {
		const cmd = emulatorKey(e) ?? altKey(e);
		const t = /** @type {HTMLElement | null} */ (e.target);
		if (!cmd || e.defaultPrevented || t?.closest?.('input, textarea, select, [contenteditable], [role="textbox"]')) return;
		e.preventDefault();
		runCommand(cmd);
	}

	/** @param {import('./emulator-keys.js').EmulatorCommand} cmd */
	function runCommand(cmd) {
		if (cmd === 'tempoDown' || cmd === 'tempoUp') {
			dance.bpm = nextTempo(dance.bpm, cmd === 'tempoUp' ? 1 : -1);
			return;
		}
		if (status !== 'live') return;
		if (player && !demoHeld) holdDemo();
		if (cmd === 'slower' || cmd === 'faster') setRate(rateIndex + (cmd === 'faster' ? 1 : -1));
		else if (cmd === 'normal') setSpeed(1);
		else if (cmd === 'pause') paused = !paused;
		else onStep();
	}

	function releaseKeys() {
		for (const code of [...held]) onKey({ code, preventDefault() {} }, false);
	}

	/** The PDP-7's registers, read now, for a peek: the PC, AC, link and MQ in octal, and what it is doing. */
	function regsMenu() {
		const live = status === 'live' && !!cpu;
		const r = (/** @type {string} */ name, /** @type {number} */ v, /** @type {number} */ w, /** @type {string} */ about) => ({ label: `${name} ${oct(v, w)}`, readout: true, about });
		return [
			...(live
				? [
						r('PC', cpu.pc, 5, 'The program counter: the address of the next instruction'),
						r('AC', cpu.ac, 6, 'The accumulator, 18 bits'),
						{ label: `L ${cpu.link ? 1 : 0}  MQ ${oct(cpu.mq ?? 0, 6)}`, readout: true, about: 'The link bit, and the EAE’s MQ register' },
						{ label: cpu.halted ? 'Halted' : paused ? 'Paused' : 'Running', readout: true, about: `${box?.cycles ?? 0} cycles since it was booted` }
					]
				: [{ label: status || 'Starting', readout: true }]),
			{ label: paused ? 'Run' : 'Pause', about: paused ? 'Let it run' : 'Stop it where it is', run: () => (paused = !paused), disabled: !live, whyDisabled: `The machine isn't running yet (${status || 'starting'}): wait for it to start` },
			{ label: 'Step', about: 'One instruction, then stop', run: onStep, disabled: !live, whyDisabled: `The machine isn't running yet (${status || 'starting'}): wait for it to start` },
			{ label: 'Reboot', about: 'Load the program again and start it', run: () => onReset() }
		];
	}

	/** Memory, for a peek: the word at the PC, and the way to it. */
	function memMenu() {
		if (status !== 'live' || !cpu) return [{ label: status || 'Starting', readout: true }];
		return [
			{ label: `${oct(cpu.pc, 5)}: ${oct(cpu.read(cpu.pc), 6)}`, readout: true, about: 'The word at the PC, in octal' },
			{ label: 'Show the PC', about: 'The memory panel at the PC, following it', run: showPc }
		];
	}

	/** What the Play node publishes on its frame's view menu: the same as its row of buttons. */
	function playMenu() {
		const live = status === 'live';
		return [
			{ label: demoHeld ? 'Play on' : demoOn ? 'Pause' : 'Demo', about: demoHeld ? 'Go on from where you took over' : demoOn ? 'Pause the demo here' : 'Reboot and play the demo', run: () => onDemo(false), disabled: !live || (!demoOn && !canDemo), whyDisabled: !live ? `The machine isn't running yet (${status || 'starting'})` : 'This program has no demo recorded' },
			{ label: recording ? 'Stop recording' : 'Record', about: recording ? 'Stop recording what you do' : 'Reboot and record what you do', run: () => (recording ? stopRecording() : onRecord()), disabled: !live, whyDisabled: `The machine isn't running yet (${status || 'starting'})` },
			{ label: 'Replay', about: 'Replay the recording from a fresh boot', run: () => onDemo(true), disabled: !live || recording || demoOn || !session, whyDisabled: !live ? `The machine isn't running yet (${status || 'starting'})` : recording ? 'Still recording: stop recording first' : demoOn ? 'The demo is playing: pause it first' : 'Nothing is recorded yet: Record first' },
			{ label: 'Download', about: 'Download the recording as JSON', run: onDownloadSession, disabled: !session || recording, whyDisabled: recording ? 'Still recording: stop recording first' : 'Nothing is recorded yet: Record first' }
		];
	}

	function onDemo(replay = false) {
		if (player) {
			if (demoHeld) resumeDemo();
			else holdDemo();
			return;
		}
		if (replay ? !session : !canDemo) return;
		try {
			startDemo(replay);
		} catch (e) {
			error = e instanceof Error ? e.message : String(e);
			status = 'error';
		}
	}

	function onVisibility() {
		if (!document.hidden && running) drawFrame();
	}

	onMount(() => {
		let cancelled = false;

		(async () => {
			try {
				if (!program) {
					throw new Error(`unknown program: ${spec.program}`);
				}
				if (spec.machine && spec.machine !== 'pdp7') {
					throw new Error(`unknown machine: ${spec.machine}`);
				}

				session = loadSession(programId);
				// The machine in a snapshot has had its typing done.
				const asked = !embedded && !!snapshotAsked();
				await boot({ typeAhead: !asked });
				if (cancelled) return;
				syncToggles();
				if (asked) await openAsked(programId, putAsked);
				if (cancelled) return;

				if (spec.demo && canDemo && !asked) startDemo();
				running = true;
				drawFrame();
				raf = requestAnimationFrame(loop);
			} catch (e) {
				error = e instanceof Error ? e.message : String(e);
				status = 'error';
			}
		})();

		document.addEventListener('visibilitychange', onVisibility);

		const scroller = scrollParent(figureEl);
		const ro = new ResizeObserver(() => fit(scroller));
		ro.observe(scroller);
		if (figureEl?.parentElement) ro.observe(figureEl.parentElement);
		fit(scroller);

		return () => {
			ro.disconnect();
			stopToggles();
			cancelled = true;
			running = false;
			if (raf) cancelAnimationFrame(raf);
			dance.player.stop();
			document.removeEventListener('visibilitychange', onVisibility);
		};
	});
</script>

<svelte:window onkeydown={onCommandKey} onpointermove={drawing.move} onpointerup={drawing.up} onpointercancel={drawing.up} />

{#if spec.title}
	<p class="headline"><strong>{spec.title}</strong></p>
{/if}
{#snippet overlay(inline)}
	<div class="overlay" class:inline class:failed={!!error} aria-live="polite">
		{#if error}
			<div class="err-box">
				<div class="err-head">
					<span>{program?.label ?? 'Cabinet'} failed</span>
					<button type="button" onclick={copyError}>{copied ? 'Copied' : 'Copy'}</button>
				</div>
				<pre class="err">{error}</pre>
			</div>
		{:else}
			<p>{status === 'booting' ? `Booting ${program?.label ?? ''}…` : 'Loading…'}</p>
		{/if}
	</div>
{/snippet}
{#snippet toolMenu()}
	{@const color = editOn ? '#ffd27a' : PEN_COLORS[tool]}
	<span class="tool-menu" bind:this={toolMenuEl}>
		<button
			type="button"
			class="tool-button"
			style:--pen={color}
			aria-haspopup="menu"
			aria-expanded={toolMenuOpen}
			aria-label={editOn ? 'Tool: edit 340 instructions' : `Tool: light pen ${tool + 1}, ${penDown ? 'down' : 'up'}`}
			title={editOn
				? 'Editing 340 instructions in core. Click to choose a light pen or the display.'
				: `Light pen ${tool + 1}, ${penDown ? 'on the glass' : 'lifted'}. Click to choose a pen, the editor, or the display.`}
			onclick={() => (toolMenuOpen = !toolMenuOpen)}
		>
			{#if editOn}<span class="tool-arrow" aria-hidden="true">↖</span>{:else}<span class="hand">✍️</span><span>{penDown ? '⬇️' : '⬆️'}</span>{/if}
		</button>
		{#if toolMenuOpen}
			<span class="tool-pop" role="menu" aria-label="Pointer tool and display">
				<span class="tool-head">Light pen</span>
				<span class="tool-pens">
					{#each PEN_COLORS as c, i (i)}
						<button
							type="button"
							role="menuitemradio"
							class="pen-swatch"
							class:on={tool === i}
							aria-checked={tool === i}
							aria-label="Light pen {i + 1}"
							title="Light pen {i + 1}: the pointer is the program's light pen, in this color"
							style:--pen={c}
							onclick={() => ((toolMenuOpen = false), setTool(i))}
						></button>
					{/each}
				</span>
				<button
					type="button"
					role="menuitemradio"
					class="tool-item"
					class:on={editOn}
					aria-checked={editOn}
					title="Low-level 340 instruction editor: drag the end of a line and its vector words in core change, live, only as far as those words can reach. The light pen is put away and the program hears nothing. The program may redraw over your edit (PIXIE does when it next recompiles)."
					onclick={() => ((toolMenuOpen = false), setTool('edit'))}><span class="tool-arrow" aria-hidden="true">↖</span> Edit 340 instructions</button
				>
				<span class="tool-head">Display</span>
				{#each [['auto', 'Auto: steady below 1× or stopped'], ['steady', "Steady: core as it is now, every frame"], ['machine', "Machine: the 340's own refreshes, flicker and all"], ['phosphor', 'Phosphor: glows where the beam draws and fades in real time; slow the speed to watch the beam']] as [m, label] (m)}
					<button
						type="button"
						role="menuitemradio"
						class="tool-item"
						class:on={screenMode === m}
						aria-checked={screenMode === m}
						onclick={() => ((toolMenuOpen = false), setScreenMode(m))}>{label}</button
					>
				{/each}
			</span>
		{/if}
	</span>
{/snippet}

{#snippet haltPanel(inline)}
	<div class="halt" class:inline role="status" aria-live="polite">
		<div class="halt-box">
			<div class="halt-title">{haltInfo.title}</div>
			{#if haltInfo.text}<div class="halt-text">{haltInfo.text}</div>{/if}
			<div class="halt-machine">HLT at {haltInfo.at}{haltInfo.restart !== undefined ? `, read from core; the program is unchanged` : ''}</div>
			{#if program?.halt?.scores && Object.keys(scores).length}
				<div class="halt-score">
					{#each Object.entries(program.halt.scores) as [key, name] (key)}<span>{name} {scores[key] ?? 0}</span>{/each}
					<button type="button" class="link" title="Forget the tally kept in this browser" onclick={onClearScores}>clear</button>
				</div>
			{/if}
			<div class="halt-buttons">
				{#if haltInfo.restart !== undefined}
					<button type="button" title="Start at {oct(haltInfo.restart, 4)}, as the operator did" onclick={() => onHaltGo(haltInfo.restart)}>Play again</button>
				{/if}
				<button type="button" title="Lift the halt and run on from {haltInfo.at}" onclick={() => onHaltGo()}>Continue</button>
				<button type="button" title="Reload the program from scratch" onclick={onReset}>Reset</button>
			</div>
			{#if haltInfo.restart !== undefined}
				<label class="halt-auto"><input type="checkbox" checked={haltAuto} onchange={(e) => setHaltAuto(e.currentTarget.checked)} /> Play again by itself</label>
			{/if}
		</div>
	</div>
{/snippet}
{#snippet copyButtons(compact = false)}
	<ScreenCopy screens={copyScreens} {compact} />
{/snippet}

{#snippet ttySpeakChip(compact = false)}
	{#if globalThis.speechSynthesis}
		<button
			type="button"
			class="chip"
			class:on={ttySpeak}
			aria-pressed={ttySpeak}
			aria-label="Read what the machine prints aloud"
			title="Read what the machine prints aloud, for when no screen reader is on"
			onpointerdown={(e) => e.preventDefault()}
			onclick={() => setSpeak(!ttySpeak)}>{ttySpeak ? '🗣' : '🤐'}{compact ? '' : ' SPEECH'}</button
		>
	{/if}
{/snippet}
{#snippet edgeGrip(edge)}
	<div
		class="edge {edge}"
		class:dragging={edgeDrag?.edge === edge}
		role="slider"
		tabindex="0"
		aria-label={EDGE_LABEL[edge]}
		aria-orientation={edge.endsWith('bottom') ? 'vertical' : 'horizontal'}
		aria-valuemin={MIN_SIDE}
		aria-valuemax={4096}
		aria-valuenow={edge === 'bottom' ? (figHeight ?? side) : edge.startsWith('tube') ? side : figW}
		title={EDGE_TITLE[edge]}
		onpointerdown={(e) => onEdgeDown(e, edge)}
		onpointermove={onEdgeMove}
		onpointerup={onEdgeUp}
		onpointercancel={onEdgeUp}
		ondblclick={() => onEdgeReset(edge)}
		onkeydown={(e) => onEdgeKey(e, edge)}
	></div>
{/snippet}
<figure class="cabinet-applet" data-applet="cabinet" bind:this={figureEl} bind:clientWidth={figW} style:min-height={figHeight ? `${figHeight}px` : null} onpointerover={showGloss} onfocusin={showGloss} onpointerdowncapture={reachIn}>
	<!-- The program comes first, so opening or closing the display never moves the menu. -->
	<div class="row menu top">
		<select
			class="program"
			aria-label="Program"
			title={program?.title}
			value={programId}
			disabled={status === 'booting'}
			onchange={onProgram}
		>
			{#each PROGRAMS as p (p.id)}
				<option value={p.id}>{p.label}</option>
			{/each}
		</select>
		<select
			class="program cpu"
			aria-label="CPU implementation"
			title={CPUS.find((c) => c.id === cpuLevel)?.title}
			value={cpuLevel}
			disabled={status === 'booting'}
			onchange={onCpu}
		>
			{#each CPUS as c (c.id)}
				<option value={c.id} title={c.title}>CPU: {c.label}</option>
			{/each}
		</select>
		{#if program?.forthDevice}
			<select
				class="program cpu"
				aria-label="Forth implementation"
				title={cpuLevel === 'pdp7' ? 'The Forth device is Korz slots: pick a Korz CPU to plug it in' : FORTHS.find((f) => f.id === forthLevel)?.title}
				value={cpuLevel === 'pdp7' ? 'software' : forthLevel}
				disabled={status === 'booting'}
				onchange={onForth}
			>
				{#each FORTHS as f (f.id)}
					<option value={f.id} title={f.title} disabled={f.id === 'hardware' && cpuLevel === 'pdp7'}>Forth: {f.label}</option>
				{/each}
			</select>
		{/if}
		{#if fault}
			<span class="fault" title={fault}>fault: {fault}</span>
		{:else}
			<span class="readout">
				{#if paused}
					<span class="gloss" data-tip={TIP_STOPPED}>stopped</span>
				{:else}
					<span class="fig rate gloss" data-tip={TIP_RATE}>{readout}</span>
					{#if perf}
						<span class="fig real gloss" data-tip={TIP_REAL}>{sig3(perf.real)}× real</span>
						<span class="fig busy gloss" data-tip={TIP_BUSY}>{Math.round(perf.busy * 100)}% busy</span>
					{/if}
				{/if}
				{#if !paused && readoutExtra}
					<span class="fig extra gloss" data-tip={program?.statusTitle ?? 'A reading from this program’s own variables.'} style:min-width={`${extraCh}ch`}>{readoutExtra}</span>
				{/if}
			</span>
			{#if displayOpen}{@render toolMenu()}{/if}
		{/if}
	</div>
	<button
		type="button"
		class="row display-bar"
		data-panel="display"
		aria-expanded={displayOpen}
		aria-controls="cabinet-tube"
		title={displayOpen ? 'Close the display' : 'Open the display'}
		data-keep-focus
		onclick={() => (displayOpen = !displayOpen)}
		><span class="caret" aria-hidden="true">{displayOpen ? '▾' : '▸'}</span>PDP-7 / 340 DISPLAY</button
	>
	{#if !displayOpen && status !== 'live'}
		{@render overlay(true)}
	{/if}
	{#if !displayOpen && haltInfo && status === 'live'}
		{@render haltPanel(true)}
	{/if}
	<!-- The machine's screens, side by side: one target for pointer lock, as on the SPARCstation, if a screen here ever wants it. The 340 doesn't: the light pen points at the tube. -->
	<div class="screens">
	<div class="tube-wrap" id="cabinet-tube" data-panel="display" style:width="{side}px" hidden={!displayOpen}>
		<canvas
			bind:this={canvasEl}
			width="1024"
			height="1024"
			class="tube"
			class:live={status === 'live'}
			class:held={penHeld}
			class:editing={editOn}
			class:can-grab={editOn && editHover}
			class:grabbing={editOn && editDragging}
			tabindex="0"
			aria-label="{program?.label ?? 'PDP-7'} display{program?.keyHelp ? `. ${program.keyHelp}` : ''}"
			onkeydown={(e) => onKey(e, true)}
			onkeyup={(e) => onKey(e, false)}
			onblur={releaseKeys}
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onpointerup={onPointerUp}
			onpointercancel={onPointerUp}
			onpointerleave={onHoverLeave}
		></canvas>
		{#if tip}
			<div
				class="tip"
				bind:this={tipEl}
				class:gone={tip.gone}
				role="tooltip"
			>
				{#if tip.hint}
					<div class="tip-title">{tip.hint.title}</div>
					{#if tip.hint.text}<div class="tip-text">{tip.hint.text}</div>{/if}
				{/if}
				<div class="tip-machine">
					{#each tip.machine as line, i (i)}<div>{line}</div>{/each}
				</div>
				{#if tip.sensor !== null}
					<div class="tip-sensor" class:hit={tip.hit} style:--pen={tip.color}>
						<span class="tip-meter"><span style:width="{Math.round(tip.sensor * 100)}%"></span></span>
						{tip.hit ? 'pen hit' : 'pen sees'}
					</div>
				{/if}
			</div>
		{/if}
		{#if displayOpen && haltInfo && status === 'live'}
			{@render haltPanel(false)}
		{/if}
		{#if displayOpen && status !== 'live'}
			{@render overlay(false)}
		{/if}
		{#each ['tube-left', 'tube-right', 'tube-bottom'] as edge (edge)}
			{@render edgeGrip(edge)}
		{/each}
	</div>
	</div>
	<!-- Fixed order: key help, the strip of tabs, then compartments in tab order. -->
	<figcaption bind:this={captionEl}>
		{#if editOn}
			<div class="row app keys edit-row">
				<p aria-live="polite">↖ {editNote}</p>
				<button
					type="button"
					class="mem-view"
					class:on={editShow}
					aria-pressed={editShow}
					title="Show the words you grab in the memory panel, disassembled beside their source, and watch them change as you drag"
					onclick={toggleEditShow}>show in memory</button
				>
			</div>
		{:else if program?.keyHelp}
			<p class="row app keys">Click the tube, then: {program.keyHelp}</p>
		{/if}
		{#snippet frontPanel()}
		<div class="row panel sized" data-panel="regs" role="group" aria-label="PDP-7 console: AC switches, bit 0 on the left" style:height={panelH.front ? `${panelH.front}px` : null}>
			{#each { length: 6 } as _, g (g)}
				<span class="sw-group">
					{#each SWITCH_BITS.slice(g * 3, g * 3 + 3) as bit, j (j)}
						{@const i = g * 3 + j}
						{@const label = program?.switchLabels?.[i] ?? ''}
						<button
							type="button"
							class="switch"
							class:on={(switches & bit) !== 0}
							class:named={label !== ''}
							class:dim={!!program?.switchLabels && label === ''}
							aria-pressed={(switches & bit) !== 0}
							aria-label="AC switch {i}{label ? `, ${label}` : ''}"
							title="AC switch {i}{label ? `: ${label}` : ''}: {(switches & bit) !== 0 ? 'up' : 'down'}. Press its top half to put it up, its bottom half down; drag across the switches to draw them that way."
							disabled={status !== 'live'}
							data-switch={i}
							onpointerdown={(e) => drawing.down(e, i)}
							onclick={(e) => drawing.click(e, i)}></button
						>
					{/each}
				</span>
			{/each}
			<button
				type="button"
				class="switch jiggle"
				title="Jiggle: flip one switch at random, which twists the music (^\\ Return on the teletype). A program that reads the switches as controls feels it too."
				disabled={status !== 'live'}
				onclick={jiggle}>🎲 JIGGLE</button
			>
			<span class="octal" title="AC switches, octal">{switches.toString(8).padStart(6, '0')}</span>
		</div>
		{@render grip('front', 'console')}
		{/snippet}
		{#snippet playRow()}
		<div class="row app demo-row sized" data-panel="play" role="group" aria-label="Play" style:height={panelH.play ? `${panelH.play}px` : null}>
			{#if program?.demo}
				<button
					type="button"
					class="demo"
					data-demo-control
					disabled={status !== 'live' || (demoOn ? false : recording)}
					title={demoHeld ? 'Play: the demo goes on from where you took over' : demoOn ? 'Pause the demo here; a click anywhere or a key does too' : program.demoTitle}
					onclick={() => onDemo(false)}>{demoHeld ? 'PLAY' : demoOn ? 'PAUSE' : 'DEMO'}</button
				>
			{/if}
			<button
				type="button"
				class="icon"
				class:rec={recording}
				aria-label={recording ? 'Stop recording' : 'Record'}
				title={recording
					? 'Stop recording and keep it'
					: 'Record: reboot, then record switches, keys, pen and what you do to the page until pressed again'}
				disabled={status !== 'live'}
				onclick={onRecord}>⏺️</button
			>
			<button
				type="button"
				class="icon"
				aria-label={demoHeld ? 'Play' : demoOn ? 'Pause' : 'Replay recording'}
				data-demo-control
				title={demoHeld ? 'Play: go on from where you took over' : demoOn ? 'Pause here; a click anywhere or a key does too' : 'Replay the recording from a fresh boot'}
				disabled={status !== 'live' || recording || (!demoOn && !session)}
				onclick={() => onDemo(true)}>{demoHeld ? '▶️' : demoOn ? '⏸️' : '📼'}</button
			>
			<button
				type="button"
				class="icon"
				aria-label="Download recording"
				title="Download the recording as JSON"
				disabled={!session || recording}
				onclick={onDownloadSession}>⬇️</button
			>
			<label
				data-demo-control
				title="A recording also keeps the page: which panels were open, the toolbar, the music, the memory view. On, a replay shows them here, and puts yours back at the end. Off, it plays the machine alone and leaves your page as it is."
				><input type="checkbox" checked={pageReplay.follow} onchange={(e) => pageReplay.setFollow(e.currentTarget.checked)} /> Replay page changes</label
			>
			{#if demoOn || recording}
				<span class="demo-caption" aria-live="polite">{demoHeld ? 'Paused: yours now. PLAY goes on from here; Reset ends it.' : demoOn ? demoCaption : 'Recording. ⏺ again to stop.'}</span>
			{/if}
		</div>
		{@render grip('play', 'play')}
		{/snippet}
		{#snippet progRow()}
		<div class="row app prog-row sized" data-panel="prog" role="group" aria-label={program.panel.label} style:height={panelH.prog ? `${panelH.prog}px` : null}>
			<div class="prog-controls">
				{#each program?.toggles ?? [] as t (t.id)}
					<button
						type="button"
						class="icon"
						class:wide={t.label.length > 2}
						class:on={toggleOn[t.id]}
						aria-pressed={!!toggleOn[t.id]}
						title={t.title}
						disabled={status !== 'live'}
						onclick={() => onToggle(t)}>{t.label}</button
					>
				{/each}
				{#each program?.sliders ?? [] as s (s.id)}
					<label class="pslider" title={s.title}
						>{s.label}<input
							type="range"
							min={s.min}
							max={s.max}
							value={sliderValue(s)}
							aria-label={s.title}
							oninput={(e) => onSlider(s, e)}
						/></label
					>
				{/each}
				{#if toggleNote}<span class="demo-caption" aria-live="polite">{toggleNote}</span>{/if}
			</div>
			{#if progPrompt}
				<div class="hand-instructions" role="status">
					<strong>{progPrompt}</strong>
					<div>{progHint}</div>
				</div>
			{/if}
			<div class="prog-view">
				<canvas bind:this={progCanvas} class="prog-canvas" width="640" height="480" aria-label={program.panel.canvasLabel ?? program.panel.label}></canvas>
				<pre class="prog-info">{progInfo}</pre>
			</div>
		</div>
		{@render grip('prog', program.panel.label)}
		{/snippet}
		<div class="row ctl">
				<button
					type="button"
					class="icon"
					aria-label={paused ? 'Run' : 'Stop'}
					disabled={status !== 'live'}
					title={paused ? 'Run: continue from where the machine stopped (\\)' : 'Stop the processor (\\)'}
					onclick={() => (paused = !paused)}>{paused ? '▶️' : '⏸️'}</button
				>
				<button
					type="button"
					class="icon"
					aria-label="Step"
					disabled={status !== 'live'}
					title="Step: stop, then execute one instruction ([)"
					onclick={onStep}>⏭️</button
				>
				<RateSlider rates={RATES} index={rateIndex} onpick={setRate} keys={EMULATOR_KEYS_HELP} />
				{#if embedded}
					<!-- Embedded, there is no toolbar to hold the dance's button. -->
					<span class="speech-chip">{@render ttySpeakChip(true)}</span>
					<button
						type="button"
						class="chip"
						class:on={dance.on}
						aria-pressed={dance.on}
						title="{dance.on ? 'Stop' : 'Play'} the bus dance: hear the PDP-7, the 340 and the Forth device work, each its own instrument, over a saucer hum that rises with the speed. Its controls are under VM Radio."
						onclick={() => dance.toggle()}><span aria-hidden="true">{dance.on ? '⏹️' : '▶️'}</span> DANCE <span aria-hidden="true">💃</span></button
					>
				{/if}
				<span class="reset-pull">
					{#if resetPull >= 0}
						<span class="reset-track" style:height="{RESET_PULL}px" aria-hidden="true"
							><span class="reset-hint" class:armed={resetPull >= RESET_PULL}>RESET</span></span
						>
					{/if}
					<button
						type="button"
						class="icon"
						aria-label="Reset: pull down to confirm"
						disabled={status === 'booting'}
						title="Reset: drag down and let go to clear core and boot {program?.label ?? 'the program'} again. Keys: arrow down."
						style:transform={resetPull > 0 ? `translateY(${resetPull}px)` : undefined}
						onpointerdown={onResetDown}
						onpointermove={onResetMove}
						onpointerup={onResetUp}
						onpointercancel={() => (resetPull = -1)}
						onkeydown={onResetKey}
						onblur={() => (resetPull = -1)}>🔄</button
					>
				</span>
				<span class="buttons">
					<button
						type="button"
						class="icon"
						aria-label="Open the tube as SVG in a new tab"
						title="Open the tube as SVG in a new tab, its vectors as drawn. Shift-click: put it on the clipboard (as a picture in Chrome and Edge, as SVG text elsewhere). Option-click: download it."
						disabled={status !== 'live'}
						onclick={onPrintScreen}>{printed || '🖨️'}</button
					>
					<button
						type="button"
						class="icon"
						aria-label="Open the tube as PNG in a new tab"
						title="Open the tube as PNG in a new tab, the picture as it glows. Shift-click: put it on the clipboard. Option-click: download it."
						disabled={status !== 'live'}
						onclick={onCopyScreen}>{shot || '📷'}</button
					>
				</span>
		</div>
		{#snippet viewerNode()}
			<WebPanel id="pdp7-viewer" move={moveNode} />
		{/snippet}
		{#snippet danceNode(away = false)}
			<div class="row dance-row" style:display={away ? 'none' : null} data-panel="dance" role="group" aria-label="VM Radio: the bus dance">
				<DancePanel
					{away}
					id="pdp7"
					move={moveNode}
					title="VM Radio: the bus dance"
					{dance}
					chip
					listen
					twist
					jiggle={status === 'live' ? jiggle : undefined}
					seed={status === 'live' ? switchesSeed : undefined}
					speech="tty-speak"
				/>
			</div>
		{/snippet}
		{#snippet playNode()}
			<Outline
				id="pdp7-play"
				icon="🎬"
				menu={playMenu}
				move={moveNode}
				title="Play"
				hint="Demos, recording and replaying what you do, and the program's challenge"
				bind:open={playOpen}
				summary={recording ? 'recording' : demoOn ? (demoHeld ? 'paused, yours now' : 'playing the demo') : challengeRow ? `${program.challenge.label} ${challengeRow}/${program.challenge.row}` : ''}
			>
				{@render playRow()}
				{#if program?.challenge}
					{@const c = program.challenge}
					{@const when = challenges.when(c.id)}
					<p class="challenge" class:done={!!when}>
						<strong>Challenge: {c.label}.</strong>
						{c.goal}
						<span class="challenge-row"
							>{when ? `Done ${new Date(when).toLocaleDateString()}.` : ''}
							{challengeRow ? `${challengeRow} of ${c.row} in a row.` : when ? 'Again?' : ''}</span
						>
						{#if c.clue && challenges.clue(c.id)}<span class="challenge-clue">Your {c.clue.label}: <code>{challenges.clue(c.id)}</code>.</span>{/if}
						<span class="sr-only" aria-live="polite">{challengeNews}</span>
					</p>
					{#if c.how?.length}
						<details class="challenge-how">
							<summary>How</summary>
							<ol>
								{#each c.how as step, i (i)}
									<li>
										{step.text}
										{#if step.show}<button type="button" class="show-me" onclick={() => showMe(step.show)}>Show me</button>{/if}
									</li>
								{/each}
							</ol>
						</details>
					{/if}
				{/if}
			</Outline>
		{/snippet}
		{#snippet progNode()}
			{#if hasProgPanel}
				<Outline id="pdp7-prog" move={moveNode} title={program.panel.label} hint={program.panel.title} bind:open={progOpen}>
					{@render progRow()}
				</Outline>
			{/if}
		{/snippet}
		{#snippet ttyNode()}
			<Outline id="pdp7-tty" icon="📠" move={moveNode} title="Teletype" hint="What the program prints, and a keyboard" bind:open={ttyOpen} summary={ttyUnread ? `${ttyUnread > 999 ? '999+' : ttyUnread} new characters` : ''}>
				{@render ttyRow()}
			</Outline>
		{/snippet}
		{#snippet engelbartNode()}
			<Outline id="pdp7-engelbart" icon="🖱️" move={moveNode} title="Engelbart Mouse and Keyset" hint="Engelbart's mouse and five-key chord keyset, in 3D and working, plugged into this machine"><EngelbartPanel port={keysetPort} /></Outline>
		{/snippet}
		{#snippet regsNode()}
			<Outline id="pdp7-regs" icon="🎛️" menu={regsMenu} move={moveNode} title="Front panel and registers" hint="The AC switches, the processor, the display and the device flags" bind:open={regsOpen} summary={halted ? 'Halted' : ''}>
				{@render frontPanel()}
				{#if regs}{@render regsBody()}{/if}
			</Outline>
		{/snippet}
		{#snippet memNode()}
			<Outline id="pdp7-mem" icon="🧠" menu={memMenu} move={moveNode} title="Memory" hint="{CORE / 1024}K of 18-bit words" bind:open={memOpen}>
				{@render memBody()}
			</Outline>
		{/snippet}
		{#snippet ringsNode()}
			{#if hasRings}
				<Outline
					id="pdp7-rings"
					move={moveNode}
					title="PIXIE rings"
					hint="The ring structures in core, each in 3D and as an outline"
					summary={`${ringsTotal.rings} ${ringsTotal.rings === 1 ? 'area' : 'areas'}, ${ringsTotal.cells} cells, ${ringsTotal.chains} chains`}
					bind:open={ringsOpen}
				>
					{@render ringsBody()}
				</Outline>
			{/if}
		{/snippet}
		{#snippet debugNode()}
			<Outline id="pdp7-debug" move={moveNode} title="Korz: the CPU's and the 340's seas, their slots and the compiled code" hint="The Korz seas behind the CPU and the 340: which slot decides, what it costs, and the JavaScript the resolver and the compiler generated. Read-only." bind:open={debugOpen}>
				<Outline id="pdp7-slots" title="Slots" hint="Which slot decides the next instruction and display word, and what the emulator costs" bind:open={slotsOpen}>
					{@render slotsBody()}
				</Outline>
				<Outline id="pdp7-korz" title="Korz Browser" hint="Browse the seas, their slots, and the JavaScript the resolver and the compiler generated. Read-only." bind:open={korzOpen}>
					{@render korzBody()}
				</Outline>
			</Outline>
		{/snippet}
		{#snippet snapsNode()}
			<Outline id="pdp7-snaps" icon="📸" move={moveNode} title="Snapshots" hint="Snapshots of this program: save, load, rename, delete, download, upload" bind:open={snapsOpen}>
				{@render snapsBody()}
			</Outline>
		{/snippet}
		{#snippet configNode()}
			<Outline id="pdp7-config" icon="🔧" move={moveNode} title="Settings" hint="Settings for the teletype and more. Each program sets them for you when you choose it." bind:open={configOpen}>
				{@render configBody()}
			</Outline>
		{/snippet}
		{#snippet aboutNode(away = false)}
			{#if !embedded}<AboutPanel {away} bar={aboutBar} machine="pdp7" move={moveNode} />{/if}
		{/snippet}
		<!-- The panels, as an outline: each node opens and closes on its own, and remembers; drag a grip to reorder. -->
		<WebPanel id="pdp7-popup" top />
		{#if !embedded}<MachineToolbar bar={aboutBar} label="The PDP-7's toolbar">
		{#snippet lead()}<PlacesPie button={false} handle shelf={placesShelf} />{/snippet}
	</MachineToolbar>{/if}
		{#if !embedded}<PlacesPie button={false} side={true} shelf={placesShelf} />{/if}
		{#if !embedded && placesShelf.has('pdp7-dance') && !placesShelf.out('pdp7-dance')}{@render danceNode(true)}{/if}
		{#if !embedded && placesShelf.has('pdp7-about') && !placesShelf.out('pdp7-about')}{@render aboutNode(true)}{/if}
		{#each order.filter((k) => embedded || placesShelf.out(k)) as key (key)}
			{@const NODES = { 'pdp7-guide-room': roomGuideNode, 'pdp7-viewer': viewerNode, 'pdp7-dance': danceNode, 'pdp7-play': playNode, 'pdp7-prog': progNode, 'pdp7-tty': ttyNode, 'pdp7-engelbart': engelbartNode, 'pdp7-regs': regsNode, 'pdp7-mem': memNode, 'pdp7-rings': ringsNode, 'pdp7-debug': debugNode, 'pdp7-snaps': snapsNode, 'pdp7-config': configNode, 'pdp7-about': aboutNode }}
			{@render NODES[key]?.()}
		{/each}
		{#if !embedded}<ShelfNote shelf={placesShelf} />{/if}
		{#snippet roomGuideNode()}
			<Outline id="pdp7-guide-room" move={moveNode} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work: the outline, Places, the pies, the toolbar">
				<GuideDoc at="packages/cabinet/guides/machine-room.md" />
			</Outline>
		{/snippet}
		{#snippet memGrip()}
			<button
				type="button"
				class="tty-grip"
				aria-label="Memory height: drag, or arrow keys a line at a time"
				title="Drag to show more or fewer lines"
				onpointerdown={(e) => gripDrag(e, memGet, memSet)}
				onkeydown={(e) => gripKey(e, memGet, memSet, memLinePx())}
			></button>
		{/snippet}
		{#snippet grip(id, label)}
			<button
				type="button"
				class="tty-grip"
				aria-label="{label} height: drag, or arrow keys"
				title="Drag to make the {label} panel taller or shorter"
				onpointerdown={(e) => panelGrip(e, id)}
				onkeydown={(e) => panelGripKey(e, id)}
			></button>
		{/snippet}
		{#snippet whoRan(s)}
			<span class="who" title="{s.selector}: the question asked. {s.chain.map((l) => l.slot).join(' → ')} answered it.">
				<span class="why-sel">{s.selector}</span>
				{#each s.chain as l (l.order)}<b class="why-ran">{l.slot.split(':')[0]}</b>{/each}
			</span>
		{/snippet}
		{#snippet whyLine(s)}
			<div class="reg-line why-line">
				<span class="why-sel" title="The selector: the question being asked">{s.selector}</span>
				{#each s.chain as l (l.order)}<b class="why-ran" title={l.reason}>{l.slot}</b>{/each}
				{#if s.others}<span class="reg dim" title={s.why}>{s.others} others ruled out</span>{/if}
			</div>
		{/snippet}
		{#snippet ttyRow()}
			<div class="row app tty" data-panel="tty">
				{#if program?.help}
					<p class="tty-help">
						{program.help.text}
						{#each program.help.links ?? [] as link (link.href)}
							<a href={link.href} target="_blank" rel="noopener">{link.label} <span aria-hidden="true">↗</span></a>
						{/each}
					</p>
				{/if}
				<div class="tty-term" data-keep-focus onfocusout={() => ttyPrefix && ((ttyPrefix = false), echo(''))}>
					{#key programId}
					<TextConsole
						bind:this={ttyTerm}
						bind:height={ttyHeight}
						tty={ksr}
						label="Teletype"
						look="paper"
						rows={program.display === false ? 24 : 9.6}
						font={TTY_FONTS[ttyFont]}
						wrap={ttyCfg.wrap}
						extra={ttyExtra}
						heightKey={ttyHeightKey}
						speaks={false}
						rings={false}
						settings={false}
						onkey={ttyOwnKey}
						ontext={onTtyText}
					>
						{#snippet tools()}
							{#if SpeechRecognition}
								<button
									type="button"
									class="chip"
									class:on={listening}
									aria-pressed={listening}
									aria-label={listening ? 'Listening. Speak a line; press to stop' : 'Speak a line to the machine'}
									title="Speak lines until pressed again; each is sent as if typed, with Return"
									onpointerdown={(e) => e.preventDefault()}
									onclick={toggleVoice}>🎤</button
								>
							{/if}
							{@render ttySpeakChip(true)}
							<button
								type="button"
								class="chip"
								class:on={!ttyMute}
								aria-pressed={!ttyMute}
								aria-label={ttyMute ? 'The bell is muted; press to unmute' : 'Mute the bell'}
								title={ttyMute ? 'The bell (^G) is muted; the paper still flashes' : 'Mute the bell (^G); the paper still flashes'}
								onpointerdown={(e) => e.preventDefault()}
								onclick={() => setMute(!ttyMute)}>{ttyMute ? '🔕' : '🔔'}</button
							>
						{/snippet}
					</TextConsole>
					{/key}
				</div>
				<div class="tty-echo-row">
					<p class="tty-echo" aria-live="polite">{ttyEcho || ' '}</p>
					<button type="button" class="tty-keys" aria-describedby="tty-keys-help"><span aria-hidden="true">⌨️</span> Keys
						<span class="tty-keys-help" id="tty-keys-help" role="tooltip">
							<strong>On the paper</strong>
							<span class="tty-keys-table">
								{#each ttyKeys.rows as [key, does], i (i)}<kbd>{key}</kbd><span>{does}</span>{/each}
							</span>
							{#if ttyKeys.commands.length}
								<strong>The emulator's commands</strong>
								<span class="tty-keys-table">
									{#each ttyKeys.commands as [key, does], i (i)}<kbd>{key}</kbd><span>{does}</span>{/each}
								</span>
							{/if}
							<strong>Or with Alt (Option), no prefix, anywhere on the page</strong>
							<span class="tty-keys-table">
								{#each ttyKeys.alt as [key, does], i (i)}<kbd>{key}</kbd><span>{does}</span>{/each}
							</span>
							<strong>Off the paper</strong>
							<span>{EMULATOR_KEYS_HELP} Select text on the paper to copy it; paste types it in.</span>
						</span>
					</button>
				</div>
				<div class="sr-only" aria-live="polite" aria-atomic="true">{ttyAnnounce}</div>
				{#if voiceNote}<p class="mem-hint" role="status">🎤 {voiceNote}</p>{/if}
				<div class="tty-bar">
					<span class="mem-hint"
						>{#if ttyWaiting}{ttyWaiting} {ttyWaiting === 1 ? 'key' : 'keys'} not read yet{paused ? ': the machine is stopped' : traceMs || speed < 0.1 ? ': the machine is running slowly' : ''}.{:else if ttyBlank}Click the paper and type.{/if}</span
					>
				</div>
			</div>
		{/snippet}
		{#snippet regsBody()}
			<div class="row app regs sized" data-panel="regs" role="group" aria-label="Registers" style:height={panelH.regs ? `${panelH.regs}px` : null}>
				<div class="reg-line">
					<span class="reg-dev">CPU</span>
					<button type="button" class="reg" title="Program counter. Show it in memory." onclick={() => openMemAt(regs.pc)}
						>PC <b>{oct(regs.pc, 5)}</b> <span class="reg-sym">{symbolic(regs.pc)}</span></button
					>
					<button type="button" class="reg" title="Accumulator. Go to the address in its low 13 bits." onclick={() => openMemAt(regs.ac & 0o17777)}
						>AC <b>{oct(regs.ac, 6)}</b></button
					>
					<span class="reg" title="Link">L <b>{regs.link}</b></span>
					<span class="reg" title="EAE multiplier-quotient">MQ <b>{oct(regs.mq, 6)}</b></span>
					<span class="reg" title="EAE step counter">SC <b>{oct(regs.sc, 2)}</b></span>
					<span class="lamp" class:on={regs.ion} title="Interrupts enabled">ION</span>
					<span class="lamp" class:on={regs.irq} title="A device is asking for an interrupt">IRQ</span>
					<span class="lamp red" class:on={regs.halted} title="Halted">HLT</span>
					<span class="reg dim reg-count" title="Memory cycles since boot">{regs.cycles.toLocaleString()}</span>
				</div>
				<div class="reg-line">
					<span class="reg-dev">340</span>
					<button type="button" class="reg" title="Display address counter: the display's own PC. Show it in memory, as octal." onclick={() => openMemAt(regs.dac, 'octal')}
						>DAC <b>{oct(regs.dac, 5)}</b> <span class="reg-sym">{symbolic(regs.dac)}</span></button
					>
					<span class="reg reg-mode" title="Display mode: how the next word is decoded"><b>{regs.mode}</b></span>
					<span class="reg" title="Beam position">X <b>{oct(regs.x, 4)}</b> Y <b>{oct(regs.y, 4)}</b></span>
					<span class="reg" title="Scale and intensity">S <b>{regs.scale}</b> I <b>{regs.intensity}</b></span>
					<span class="lamp" class:on={regs.running} title="The display is cycling through its file">RUN</span>
					<span class="lamp" class:on={regs.lp} title="Light pen enabled">LP</span>
					<span class="lamp" class:on={regs.hit} title="Light pen hit">HIT</span>
					<span class="lamp" class:on={regs.edge} title="The beam ran off the grid">EDGE</span>
					<span class="reg dim" title="Refresh frames drawn">frame <span class="reg-count short">{regs.frame.toLocaleString()}</span></span>
				</div>
				<div class="reg-line">
					<span class="reg-dev">TTY</span>
					<span class="lamp" class:on={regs.kbd} title="A key is waiting for the program">KBD</span>
					<span class="lamp" class:on={regs.tto} title="The printer is done and ready">TTO</span>
					<span class="reg-dev">CLK</span>
					<span class="lamp" class:on={regs.clkOn} title="Clock on">ON</span>
					<span class="lamp" class:on={regs.clkFlag} title="Clock tick waiting">FLAG</span>
				</div>
			</div>
			{@render grip('regs', 'registers')}
		{/snippet}
		{#snippet slotsBody()}
		{#if slotsView}
			<div class="row app regs slots sized" data-panel="slots" role="group" aria-label="Slots" style:height={panelH.slots ? `${panelH.slots}px` : null}>
				<details class="fold" bind:open={slotsFolds.cost}>
					<summary>
						<span class="reg-dev wide" title="What the emulator costs in real time">COST</span>
						{#if perf}
							<span class="reg gloss" data-tip="Nanoseconds of real time per simulated memory cycle, processor and devices together, over the last quarter second. A real PDP-7 takes 1,750."><b class="fig ns">{perf.ns === null ? '–' : perf.ns.toFixed(1)}</b> ns</span>
							<span class="reg gloss" data-tip="How many times faster than a real PDP-7 the emulator could run if it did nothing else: 1,750 ns divided by its time per cycle."><b class="fig times">{perf.ns ? `${Math.round(1750 / perf.ns).toLocaleString()}×` : '–'}</b> max</span>
							<span class="reg gloss" data-tip="Of the last quarter second, the share spent running the processor and its devices. The rest was drawing and waiting for the next frame."><b class="fig pct">{Math.round(perf.busy * 100)}%</b> busy</span>
						{/if}
					</summary>
					<p class="fold-text">Measured over the last quarter second. A real PDP-7 takes 1,750 ns a memory cycle. "Max" is what the emulator could do if it did nothing else; each frame gives the machine at most 10 ms, so at MAX on the slider it runs a little below that.</p>
				</details>
				{#if slotsView.compiler}
					<details class="fold" bind:open={slotsFolds.jit}>
						<summary>
							<span class="reg-dev wide" title="The Korz compiler: runs of PDP-7 instructions compiled to JavaScript">JIT</span>
							<span class="reg" title="Runs of PDP-7 instructions compiled to JavaScript functions since boot"><b>{slotsView.compiler.built.toLocaleString()}</b> built</span>
							<span class="reg" title="Compiled blocks thrown away because a store changed a word they were compiled from"><b>{slotsView.compiler.invalidated.toLocaleString()}</b> dropped</span>
						</summary>
						<p class="fold-text">A block is a run of PDP-7 instructions compiled to one JavaScript function. A store into a word a block came from throws the block away, and it is compiled again the next time control gets there. PDP-7 code writes into itself all the time: JMS stores its return address in the subroutine's first word. The KORZ panel shows each block's JavaScript.</p>
					</details>
				{/if}
				{#if slotsView.forth}
					<details class="fold" bind:open={slotsFolds.forth}>
						<summary>
							<span class="reg-dev wide" title="The Forth device: PDP-7 Forth's inner interpreter and dictionary lookup as slots">FORTH</span>
							<span class="reg" title="Forth thread cells the device ran itself, without the PDP-7 executing NEXT"><b>{slotsView.forth.cells.toLocaleString()}</b> cells</span>
							<span class="reg" title="Code words handed back to the PDP-7 to run as instructions: EMIT, a 340 IOT, a CODE word you wrote"><b>{slotsView.forth.handoffs.toLocaleString()}</b> to CPU</span>
							<span class="reg" title="Times the device stepped aside and let Mitch's code run"><b>{slotsView.forth.declined.toLocaleString()}</b> declined</span>
							<span class="reg" title="Dictionary lookups answered from the device's own table, and how many found the word">FIND <b>{slotsView.forth.hits.toLocaleString()}/{slotsView.forth.finds.toLocaleString()}</b></span>
						</summary>
						<p class="fold-text">The device runs Forth's threads itself. It hands code words back to the PDP-7, and it declines when NEXT is patched, extend mode is on, an interrupt is waiting, or it meets a cell it doesn't recognize. Every FIND it answers is checked against the header in core.</p>
					</details>
				{/if}
				{#if !slotsView.cpuWhy}
					<div class="reg-line"><span class="reg dim">The switch-statement CPU and its 340 have no slots. Pick a Korz level in the CPU menu to see them.</span></div>
				{:else}
					<details class="fold" bind:open={slotsFolds.cpu}>
						<summary>
							<span class="reg-dev wide" title="The PDP-7 processor's sea of slots">CPU</span>
							<button type="button" class="reg" title="The instruction at the PC, the next one the CPU runs. Click to show it in memory." onclick={(e) => (e.preventDefault(), openMemAt(slotsView.pc, 'code'))}
								><b>{oct(slotsView.pc, 5)}</b> {oct(slotsView.ir, 6)} <b>{slotsView.irText}</b></button
							>
							{#each slotsView.cpuWhy as s (s.selector)}{@render whoRan(s)}{/each}
						</summary>
						<div class="why-box" style:height="{panelH['slots-cpu']}px">
							{#each slotsView.cpuWhy as s (s.selector)}
								{@render whyLine(s)}
							{/each}
						</div>
						{@render grip('slots-cpu', 'CPU slots')}
					</details>
					{#if slotsView.d340 || slotsView.pending}
						<details class="fold" bind:open={slotsFolds.d340}>
							<summary>
								<span class="reg-dev wide" title="The Type 340 display's sea of slots">340</span>
								{#if slotsView.d340}
									<button type="button" class="reg" title="The display word at DAC, the next one the 340 decodes, and its mode. Click to show it in memory." onclick={(e) => (e.preventDefault(), openMemAt(slotsView.d340.addr, 'octal'))}
										><b>{oct(slotsView.d340.addr, 5)}</b> {oct(slotsView.d340.word, 6)} <b>{slotsView.d340.mode}</b></button
									>
									{@render whoRan(slotsView.d340)}
								{:else}
									<span class="reg dim" title="The light pen stopped the display in the middle of a vector">finishing a vector</span>
								{/if}
							</summary>
							<div class="why-box" style:height="{panelH['slots-340']}px">
								{#if slotsView.d340}{@render whyLine(slotsView.d340)}{/if}
							</div>
							{@render grip('slots-340', '340 slots')}
						</details>
					{/if}
					{#each slotsView.lists as sea (sea.name)}
						<details class="fold sea">
							<summary title="Every slot in this sea, by selector. A selector is one kind of question the machine asks, such as which code runs this opcode."
								><span class="reg-dev wide">SEA</span> {sea.name}: <b>{sea.total}</b> slots, <b>{sea.selectors.length}</b> {sea.selectors.length === 1 ? 'selector' : 'selectors'}</summary
							>
							{#each sea.selectors as sel (sel.selector)}
								<details class="sea-sel">
									<summary
										title={sel.table
											? 'Resolved, this selector is a table indexed by these dimensions: one entry per combination, each the chain of slots that answers there. A dimension with kinds is indexed by kind: values every slot treats alike are one kind.'
											: 'A table over these dimensions would be too big to build, so the resolver and the compiler leave this selector to the interpreter, which searches its slots on every call. The compiler still inlines the chain wherever it knows the coordinates when it compiles.'}
										><b>{sel.selector}</b> {sel.slots.length} slots · {sel.table ? 'table' : 'interpreted, a table would be'} {sel.size.toLocaleString()} over {sel.dims.join(' × ') || 'nothing'}</summary
									>
									{#each sel.slots as slot, i (i)}
										<div class="slot-row">
											<span class="slot-guard" title="The guard: the coordinates this slot answers for. A more specific guard wins.">{slot.guard}</span>
											{#if slot.layer !== 'machine'}<span class="slot-layer" title="Observe and patch slots run before the machine's own, and can pass on to it with next().">{slot.layer}</span>{/if}
											<span class="slot-by" title="Who installed it, and what it does">{slot.by}</span>
										</div>
									{/each}
								</details>
							{/each}
						</details>
					{/each}
				{/if}
			</div>
			{@render grip('slots', 'slots')}
		{/if}
		{/snippet}
		{#snippet korzBody()}
			<div class="row app korz-row" data-panel="korz" role="group" aria-label="Korz">
				<KorzBrowser
					roots={korzRoots}
					follow={korzFollow}
					onOpen={(a) => openMemAt(a, 'code')}
					machine="pdp7"
					dumpInfo={() => ({ rung: cpuLevel, program: programId, cycles: box?.cycles ?? 0, pc: cpu?.pc ?? null })}
				/>
			</div>
		{/snippet}
		{#snippet memBody()}
		<div class="row app mem" data-panel="mem">
			<div bind:this={memEl}>
				<div class="mem-bar mem-views" role="group" aria-label="View">
					{#each MEM_VIEWS as [id, label, hint] (id)}
						<button type="button" class="mem-view" class:on={memView === id} aria-pressed={memView === id} title={hint} onclick={() => setView(id)}>{label}</button>
					{/each}
					<button
						type="button"
						class="mem-view"
						class:on={memFollow}
						aria-pressed={memFollow}
						title={memView === 'trace' ? 'Keep the newest instruction in view' : 'Keep the PC in view'}
						onclick={() => {
							memFollow = !memFollow;
							refreshMem();
						}}>{memView === 'trace' ? 'live' : 'follow\u00a0PC'}</button
					>
					{#if memView === 'code'}
						<button
							type="button"
							class="mem-view"
							class:on={explainOn}
							aria-pressed={explainOn}
							title="Say what each word does in plain English; display words are read as the 340 reads them"
							onclick={toggleExplain}>explain</button
						>
					{/if}
					{#if sourceMaps.length > 1 && (memView === 'code' || memView === 'source')}
						<select
							class="mem-symbols mem-source-pick"
							aria-label="Which source to show"
							title={sourceMap?.meta?.origin ?? 'Which source to show'}
							value={sourceMap?.meta?.id}
							onchange={(e) => pickSource(e.currentTarget.value)}
						>
							{#each sourceMaps as m (m.meta.id)}
								<option value={m.meta.id}>{m.meta.label}</option>
							{/each}
						</select>
					{/if}
					{#if pcNow >= 0}
						<button type="button" class="mem-view mem-pc-go" title="Show the PC" onclick={showPc}>👉 PC {oct(pcNow, 5)} {symbolic(pcNow)}</button>
					{/if}
				</div>
				<div class="mem-bar">
					<button type="button" class="icon" aria-label="Back" title="Back" disabled={!memTrail.length} onclick={memBack}>◀</button>
					<input
						class="mem-addr"
						aria-label="Address: octal, a symbol, or symbol+offset"
						title="Octal, a symbol, or symbol+offset. Enter to go."
						value={oct(memBase, 5)}
						onchange={memAddrInput}
					/>
					<button type="button" class="icon" aria-label="Page up" title="Page up" onclick={() => memScroll(-MEM_LINES)}>▲</button>
					<button type="button" class="icon" aria-label="Page down" title="Page down" onclick={() => memScroll(MEM_LINES)}>▼</button>
					{#if symbols.length}
						<select class="mem-symbols" aria-label="Go to symbol" title="{symbols.length} symbols" onchange={memSymbolPick}>
							<option value="">{symbolic(memFocus >= 0 ? memFocus : memBase) || 'symbol'} ▾</option>
							{#each symbolsByName as s, i (i)}
								<option value={s.addr}>{s.name} {oct(s.addr, 5)}</option>
							{/each}
						</select>
					{:else}
						<span class="mem-hint">no symbols</span>
					{/if}
				</div>
				{#if memView === 'code'}
					{#each { length: MEM_LINES } as _, line (line)}
						{@const at = (memBase + line) % CORE}
						{@const w = memWords[line] ?? 0}
						{@const si = sourceMap?.line.get(at)}
						{@const src = si === undefined ? null : sourceMap.lines[si]}
						{@const differs = src?.word != null && src.word !== w}
						<div class="mem-line code" class:pc={at === pcNow} class:focus={at === memFocus} class:edited={editOn && editWords.includes(at)}>
							<span class="mem-pc" aria-label={at === pcNow ? 'PC' : undefined}>{at === pcNow ? '👉' : ''}</span>
							<span class="mem-at">{oct(at, 5)}</span>
							<span class="mem-label">{byAddr.get(at)?.[0] ?? ''}</span>
							<span class="mem-oct" class:changed={memChanged[line]}>{oct(w, 6)}</span>
							<button
								type="button"
								class="mem-word mem-op"
								title="{differs ? `The source assembled ${oct(src.word, 6)}. ` : ''}Go to {symbolic(w & 0o17777) || oct(w & 0o17777, 5)}"
								onclick={() => memGo(w & 0o17777, true)}>{dis(w)}</button
							>
							<span class="mem-src" class:differs title={differs ? `Core differs from the source, which assembled ${oct(src.word, 6)}: ${src.text}` : src?.text}
								>{differs ? '≠ ' : ''}{src?.text.trim() ?? ''}{#if explainOn}<span class="mem-says">{src?.text.trim() ? ' / ' : '/ '}{says(at, w)}</span>{/if}</span
							>
						</div>
					{/each}
					{#if sourceStatus}<p class="mem-hint">{sourceStatus}</p>{/if}
				{:else if memView === 'source'}
					{#if sourceMap}
						{#each { length: MEM_LINES } as _, line (line)}
							{@const l = sourceMap.lines[srcTop + line]}
							{@const isPc = l?.addr != null && l.addr === pcNow}
							<div class="mem-line source" class:pc={isPc} class:focus={l?.addr != null && l.addr === memFocus}>
								<span class="mem-pc" aria-label={isPc ? 'PC' : undefined}>{isPc ? '👉' : ''}</span>
								<span class="mem-at">{l?.addr != null ? oct(l.addr, 5) : ''}</span>
								<span class="mem-src" title={l?.text}>{l?.text ?? ''}</span>
								{#if l?.page != null && sourceMap.meta?.scanUrl && l.addr != null && (l.addr === memFocus || l.addr === pcNow)}
									<a class="mem-scan" href={sourceMap.meta.scanUrl(l.page)} target="_blank" rel="noopener" title="The scanned page this line was printed on ({sourceMap.meta.kind === 'listing' ? 'listing page' : 'scan page'} {l.page})">scan</a>
								{/if}
							</div>
						{/each}
					{:else}
						<p class="mem-hint">{sourceStatus}</p>
					{/if}
					{#if hasScans}
						{@render memGrip()}
						<div class="mem-scanbox" style:height="{panelH.scan}px">
							{#if scanAt}
								<a class="mem-scanstrip" href={scanAt.place.url} target="_blank" rel="noopener" title="{oct(scanAt.addr, 5)} on the scanned page; green boxes measured from the ink, red ones predicted. Click for the whole page.">
									<svg viewBox={scanAt.view} preserveAspectRatio="xMinYMid meet" role="img" aria-label="The line on the scanned listing page">
										<image href={scanAt.place.url} width={scanAt.place.width} height={scanAt.place.height} />
										{#each scanAt.place.rects as r, i (i)}
											<rect x={r.x - 6} y={r.y - 6} width={r.w + 12} height={r.h + 12} class:ink={r.ink} />
										{/each}
									</svg>
								</a>
							{:else}
								<p class="mem-hint">No scanned line for {oct(memFocus >= 0 ? memFocus : pcNow, 5)}.</p>
							{/if}
						</div>
						{@render grip('scan', 'scan')}
					{/if}
				{:else if memView === 'trace'}
					{#each traceRows as e (e.n)}
						<div class="mem-line trace" class:focus={e.pc === memFocus}>
							<span class="mem-at">{oct(e.pc, 5)}</span>
							<span class="mem-label wide">{symbolic(e.pc)}</span>
							<span class="mem-oct">{oct(e.word, 6)}</span>
							<button type="button" class="mem-word mem-op" title="See it in the code view" onclick={() => memGo(e.pc, true)}>{dis(e.word)}</button>
							<span class="mem-src">AC {oct(e.ac, 6)}</span>
						</div>
					{/each}
					<p class="mem-hint">{traceNote}</p>
				{:else}
				{#each { length: MEM_LINES } as _, line (line)}
					{@const at = (memBase + line * MEM_COLS) % CORE}
					{@const hasPc = ((pcNow - at + CORE) % CORE) < MEM_COLS}
					<div class="mem-line">
						<span class="mem-pc" aria-label={hasPc ? 'PC on this line' : undefined}>{hasPc ? '👉' : ''}</span>
						<span class="mem-at">{oct(at, 5)}</span>
						{#each { length: MEM_COLS } as _, col (col)}
							{@const i = line * MEM_COLS + col}
							{@const w = memWords[i] ?? 0}
							<button
								type="button"
								class="mem-word"
								class:changed={memChanged[i]}
								class:edited={editOn && editWords.includes((at + col) % CORE)}
								class:focus={(at + col) % CORE === memFocus}
								class:pc={(at + col) % CORE === pcNow}
								class:sym={byAddr.has((at + col) % CORE)}
								title="{byAddr.get((at + col) % CORE)?.join(' ') ?? symbolic((at + col) % CORE)} {oct((at + col) % CORE, 5)}: {oct(w, 6)} → {symbolic(w & 0o17777) || oct(w & 0o17777, 5)}"
								onclick={() => memGo(w & 0o17777, true)}>{oct(w, 6)}</button
							>
						{/each}
					</div>
				{/each}
				{/if}
			</div>
			{#if !(memView === 'source' && sourceMap && hasScans)}
				{@render memGrip()}
			{/if}
		</div>
		{/snippet}
		{#snippet ringsBody()}
			<div class="row app" data-panel="rings">
				<table class="ring-stats">
					<thead>
						<tr><th>Ring area</th><th>At</th><th>Words</th><th>Reached</th><th>Cells</th><th>Rings</th><th>Lists</th><th>Names</th><th>Blocks</th><th>Depth</th></tr>
					</thead>
					<tbody>
						{#each ringsCfg as ring (ring.key)}
							{@const shot = ringShots[ring.key]}
							{@const st = shot?.stats}
							<tr>
								<td>{ring.label}</td>
								{#if st}
									<td><button type="button" class="ring-at" title="Open memory at the start of {ring.label}" onclick={() => openMemAt(shot.image.beg)}>{oct(shot.image.beg, 5)}</button></td>
									<td>{oct(st.words, 0)}</td>
									<td>{oct(st.reached, 0)}</td>
									<td>{st.cells}</td>
									<td>{st.rings}</td>
									<td>{st.lists}</td>
									<td>{st.names}</td>
									<td>{st.blocks}</td>
									<td>{st.depth}</td>
								{:else}
									<td colspan="9" class="mem-hint">{shot?.error ?? ''}</td>
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
				<p class="mem-hint ring-stats-note">Words and addresses in octal. Reached: the words the walk from the roots arrives at; the rest is the free list and garbage.</p>
			</div>
			{#each ringsCfg as ring, i (ring.key)}
				<Outline id="pdp7-ring-{ring.key}" title={ring.label} hint="{ring.beg} to {ring.end}, from {ring.roots}" summary={ringSummary(ringShots[ring.key]?.stats)} opened={i === 0} bind:open={ringNodeOpen[ring.key]}>
					<Outline id="pdp7-ring-{ring.key}-controls" title="Controls" hint="Navigate the structure, its views, importing and exporting it, and editing it" opened>
						{#if ringOutlines[ring.key]}
							<div class="ring-app">
								<RingControls
									outline={ringOutlines[ring.key]}
									label={ring.label}
									titanDir={titanDirOf(ring)}
									idBase="pdp7-ring-{ring.key}"
									name={ringName}
									implant={ring.implant ? (image) => implantRings(ring, image) : null}
									poke={(words) => pokeRings(ring, words)}
								/>
							</div>
						{/if}
					</Outline>
					<Outline
						id="pdp7-ring-{ring.key}-tree"
						title="Tree"
						hint="The same words as an outline, read as RSPPIX reads them: rings, their elements by name, each element's words. Arrows move and open, Space opens or closes, Enter picks."
						opened
						bind:open={ringTreeOpen[ring.key]}
					>
						{#if ringOutlines[ring.key]}
							<RingTree outline={ringOutlines[ring.key]} name={ringName} focus={ringFocus} hoverAt={ringHover} onHover={(a) => (ringHover = a ?? -1)} />
						{/if}
					</Outline>
					<Outline id="pdp7-ring-{ring.key}-3d" title="3D" hint="Drag to turn, shift-drag to pan, wheel to zoom; click a word to pick it here, in the tree and in memory" opened bind:open={ring3dOpen[ring.key]}>
						<div class="row app">
							<RingView
								capture={() => captureRings(ring)}
								implant={ring.implant ? (image) => implantRings(ring, image) : null}
								hear={(scene) => hearRings(ring, scene)}
								name={ringName}
								toScene={rspScene}
								focus={ringFocus}
								hoverAt={ringHover}
								onHover={(a) => (ringHover = a ?? -1)}
								onPick={(a) => pickRing(a)}
								height={ringsHeight + (ring.key === ringsGrowKey ? ringsExtra : 0)}
								view={ringOutlines[ring.key]?.sceneView ?? null}
								viewRev={ringOutlines[ring.key]?.sceneRev ?? 0}
								onView={(state) => ringOutlines[ring.key]?.keepScene({ ...state, at: pickIn(ringOutlines[ring.key]) })}
							/>
							<button
								type="button"
								class="tty-grip"
								aria-label="Rings height: drag, or arrow keys"
								title="Drag to make the 3D views taller or shorter"
								onpointerdown={(e) => gripDrag(e, () => ringsHeight, ringsSet)}
								onkeydown={(e) => gripKey(e, () => ringsHeight, ringsSet, 20)}
							></button>
						</div>
					</Outline>
				</Outline>
			{/each}
		{/snippet}
		{#snippet snapsBody()}
			<div class="row app snaps" data-panel="snaps" role="group" aria-label="Snapshots">
				<div class="snap-bar">
					<input class="snap-name" bind:value={snapName} placeholder="Name" aria-label="Snapshot name" disabled={status !== 'live'} />
					<button type="button" class="chip" title="Save the machine now as a new snapshot" disabled={status !== 'live'} onclick={onSnapSave}>Save</button>
					<button type="button" class="chip" title="Load the selected snapshot into this machine" disabled={!snapSel || status !== 'live'} onclick={onSnapLoad}>Load</button>
					<button type="button" class="chip" title="Rename the selected snapshot" disabled={!snapSel} onclick={onSnapRename}>Rename</button>
					<button type="button" class="chip" title="Overwrite the selected snapshot with the machine now" disabled={!snapSel || status !== 'live'} onclick={onSnapReplace}>Replace</button>
					<button type="button" class="chip" title="Delete the selected snapshot" disabled={!snapSel} onclick={onSnapDelete}>Delete</button>
					<button type="button" class="chip" title="Download the selected snapshot as a zip" disabled={!snapSel} onclick={onSnapDownload}>Download</button>
					<button type="button" class="chip" title="Upload a snapshot zip" onclick={() => snapFile?.click()}>Upload</button>
					<input bind:this={snapFile} class="snap-file" type="file" accept=".zip,application/zip" onchange={onSnapUpload} />
				</div>
				<p class="mem-hint">{snapWhere}{snapNote ? ` ${snapNote}` : ''}</p>
				<ul class="snap-list">
					{#each snaps as row (row.slug)}
						<li>
							<button type="button" class="snap" class:on={snapSel === row.slug} onclick={() => pickSnap(row)}>
								<span class="snap-title">{row.name}</span>
								<span class="snap-meta">{row.slug} · {snapWhen(row.time)} · {row.cycles} cycles</span>
							</button>
						</li>
					{/each}
					{#if snaps.length === 0}<li class="mem-hint">No snapshots of {program?.label ?? 'this program'} yet.</li>{/if}
				</ul>
			</div>
		{/snippet}
		{#snippet configBody()}
			<div class="row app config sized" data-panel="config" role="group" aria-label="Configuration" style:height={panelH.config ? `${panelH.config}px` : null}>
				<h4 class="config-head">Display</h4>
				<label class="mem-hint" title="Hover or hold the pen still over something on the tube to see what drew it"
					><input type="checkbox" checked={tipsOn} onchange={(e) => setTips(e.currentTarget.checked)} /> Tooltips on the tube</label
				>
				<label class="mem-hint" title="Draw a dashed box around whatever the pen or pointer is over"
					><input type="checkbox" checked={outlineOn} onchange={(e) => setOutline(e.currentTarget.checked)} /> Outline what the pen is over</label
				>
				<p class="mem-hint">Each program sets the rest for you when you choose it.</p>
				<h4 class="config-head">Teletype</h4>
				<div class="tty-cfg">
					{#each [['duplex', 'Duplex', [['half', 'HALF'], ['full', 'FULL']], 'Half: the paper prints each key as typed. Full: only what the program echoes.'], ['input', 'Input', [['raw', 'RAW'], ['line', 'LINE']], 'Line: edit here with Backspace and ^U, Return sends the line.'], ['wrap', 'Long lines', [[false, 'SCROLL'], [true, 'WRAP']], ''], ['upcase', 'Case', [[true, 'UPPER'], [false, 'AS TYPED']], 'Upper: typed, pasted and spoken text goes in upper case, as on a KSR-33.']] as [key, label, choices, hint]}
						<span class="tty-cfg-label">{label}</span>
						<span class="tty-cfg-row">
							{#each choices as [value, text]}
								<button type="button" class="chip" class:on={ttyCfg[key] === value} aria-pressed={ttyCfg[key] === value} title={hint} onclick={() => (ttyCfg[key] = value)}>{text}</button>
							{/each}
						</span>
					{/each}
					<span class="tty-cfg-label">Speak</span>
					<span class="tty-cfg-row">
						{#each [[false, 'OFF'], [true, 'ON']] as [value, text]}
							<button type="button" class="chip" class:on={ttySpeak === value} aria-pressed={ttySpeak === value} title="Read what the machine prints aloud, for when no screen reader is on" onclick={() => setSpeak(value)}>{text}</button>
						{/each}
					</span>
					{#if globalThis.speechSynthesis}
						<span class="tty-cfg-label">Voice</span>
						<span class="tty-cfg-row"><VoicePicker /></span>
						<span class="tty-cfg-row"><VoiceTone /></span>
					{/if}
					<span class="tty-cfg-label">Bell</span>
					<span class="tty-cfg-row">
						{#each [[false, 'ON'], [true, 'MUTE']] as [value, text] (text)}
							<button type="button" class="chip" class:on={ttyMute === value} aria-pressed={ttyMute === value} title="The ^G bell. Muted, the paper still flashes." onclick={() => setMute(value)}>{text}</button>
						{/each}
					</span>
					<span class="tty-cfg-label">Type</span>
					<span class="tty-cfg-row">
						{#each Object.keys(TTY_FONTS) as f}
							<button
								type="button"
								class="chip"
								class:on={ttyFont === f}
								aria-pressed={ttyFont === f}
								onclick={() => {
									ttyFont = f;
									store(TTY_FONT_KEY, f);
								}}>{f.toUpperCase()}</button
							>
						{/each}
						<span class="mem-hint">{ttyCols ? `${ttyCols} columns` : ''}{ttyCols && program?.onTtyResize ? `, told to ${program.label}` : ''}</span>
					</span>
					<span class="tty-cfg-label">Keys</span>
					<span class="tty-cfg-row mem-hint"
						>{Object.entries(ttyCfg.bindings)
							.map(([k, v]) => `${k.replace('Ctrl-', '^')} ${typeof v === 'string' ? v : `sends ${v.label ?? oct(v.send, 3)}`}`)
							.join(' · ')}</span
					>
				</div>
				<h4 class="config-head">PIXIE rings</h4>
				{#each ringsCfg as ring, i (ring.key)}
					<div class="tty-cfg">
						<span class="tty-cfg-label">Name</span>
						<span class="tty-cfg-row"
							><input type="text" class="rings-cfg" title="What the PIXIE rings panel calls this area" spellcheck="false" bind:value={ring.label} />
							<button type="button" class="chip" title="Stop showing {ring.label}" onclick={() => ringsCfg.splice(i, 1)}>Remove</button></span
						>
						{#each [['beg', 'Start', 'The cell holding the first word of the ring area'], ['end', 'End', 'The cell holding the word after the last'], ['roots', 'Roots', 'Cells holding ring names to start from, separated by spaces']] as [key, label, hint] (key)}
							<span class="tty-cfg-label">{label}</span>
							<span class="tty-cfg-row"><input type="text" class="rings-cfg" title={hint} placeholder="label or octal" spellcheck="false" bind:value={ring[key]} /></span>
						{/each}
						{#if ring.implant?.bot && ring.implant?.top}
							<span class="tty-cfg-label">Names</span>
							<label class="tty-cfg-row" title="Also start from every permanent name RSPPIX keeps, {ring.implant.bot} to {ring.implant.top}: the garbage collector's roots"><input type="checkbox" bind:checked={ring.names} /> and every name on RSPPIX's list</label>
						{/if}
						{#if ring.implant}
							<span class="tty-cfg-label">Load</span>
							<span class="tty-cfg-row mem-hint">free list {ring.implant.free}, reserve {ring.implant.endres}, names {ring.implant.bot} to {ring.implant.top}</span>
						{/if}
					</div>
				{/each}
				<div class="tty-cfg">
					<span class="tty-cfg-label"></span>
					<span class="tty-cfg-row"><button type="button" class="chip" title="Show another ring area: name the cells holding its bounds and roots" onclick={addRing}>Add a ring area</button></span>
				</div>
			</div>
			{@render grip('config', 'configuration')}
		{/snippet}
	</figcaption>
</figure>

<style>
	/* The row's own spacing applies to the chip inside. */
	.speech-chip {
		display: contents;
	}
	.headline {
		margin: 0 0 0.4rem;
	}
	.edge {
		position: absolute;
		z-index: 2;
		touch-action: none;
	}
	.edge.tube-left,
	.edge.tube-right {
		top: 0;
		bottom: 0;
		width: 6px;
		cursor: ew-resize;
		z-index: 3;
	}
	.edge.tube-left {
		left: -3px;
	}
	.edge.tube-right {
		right: -3px;
	}
	.edge.tube-bottom {
		left: 0;
		right: 0;
		bottom: -3px;
		height: 6px;
		cursor: ns-resize;
		z-index: 3;
	}
	.edge.bottom {
		left: 0;
		right: 0;
		bottom: -4px;
		height: 8px;
		cursor: ns-resize;
	}
	.edge:hover,
	.edge:focus-visible,
	.edge.dragging {
		background: rgba(159, 232, 160, 0.35);
		outline: none;
	}
	.cabinet-applet {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		margin: 0.4rem 0;
		padding: 0;
		border: 1px solid var(--ink, #000);
		background: #000;
		color: #9fe8a0;
	}
	.screens {
		display: flex;
		justify-content: center;
		gap: 0.4rem;
		max-width: 100%;
	}
	.tube-wrap {
		position: relative;
		max-width: 100%;
		aspect-ratio: 1;
		margin: 0 auto;
	}
	.tube-wrap[hidden] {
		display: none;
	}
	.row.menu.top {
		border-top: none;
		font-size: 0.75rem;
	}
	.row.display-bar {
		box-sizing: border-box;
		width: 100%;
		min-height: 0;
		padding: 0.1rem 0.5rem;
		gap: 0.35rem;
		font: inherit;
		font-family: ui-monospace, monospace;
		font-size: 0.65rem;
		letter-spacing: 0.08em;
		color: #6fae70;
		background: #0a120a;
		border: none;
		border-top: 1px solid #333;
		border-bottom: 1px solid #333;
		border-radius: 0;
		cursor: pointer;
		text-align: left;
	}
	.row.display-bar:hover,
	.row.display-bar:focus-visible {
		color: #9fe8a0;
		outline: none;
	}
	.display-bar .caret {
		width: 0.8em;
	}
	.overlay.inline {
		position: static;
		padding: 0.4rem 0.5rem;
		place-items: start;
		background: none;
	}
	.tube {
		display: block;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: default;
		opacity: 0.35;
		transition: opacity 0.2s;
	}
	.tube.live {
		opacity: 1;
		/* Pen off the glass: a ring the size of its view. On the glass: a dot, out of the way. */
		cursor:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Ccircle cx='12' cy='12' r='7' fill='none' stroke='%23000' stroke-width='3' opacity='.5'/%3E%3Ccircle cx='12' cy='12' r='7' fill='none' stroke='%23ffd27a' stroke-width='1.3'/%3E%3C/svg%3E")
				12 12,
			crosshair;
	}
	/* On the glass the canvas draws the pen: a ring lit by what it sees. */
	.tube.live.held {
		cursor: none;
	}
	/* Sharp, never a hand: the tip is the point, and nothing covers what it points at. */
	.tube.live.editing {
		cursor: crosshair;
	}
	.tube.live.editing.can-grab,
	.tube.live.editing.grabbing {
		cursor:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Cpath d='M1 1 L1 12 L4 9 L7 15 L9 14 L6 8 L11 8 Z' fill='%23ffd27a' stroke='%23000' stroke-width='1'/%3E%3C/svg%3E")
				1 1,
			default;
	}
	/* Fixed, so a tip past the page's edge never adds a scrollbar that resizes the tube. */
	.tip {
		position: fixed;
		/* Over every control, the reset pull and the tool menu included. */
		z-index: 10;
		width: max-content;
		max-width: 380px;
		padding: 0.35rem 0.5rem;
		pointer-events: none;
		font: 0.7rem/1.35 ui-monospace, monospace;
		/* The cursor ring's amber, not phosphor green: this is the modern overlay, not PIXIE. */
		color: #ffd27a;
		background: rgb(22 14 2 / 0.94);
		border: 1px solid #8a6424;
		border-radius: 6px;
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.5);
		animation: tip-pop 70ms ease-out;
	}
	.tip.gone {
		opacity: 0;
		transition: opacity 150ms ease-out;
	}
	@keyframes tip-pop {
		from {
			scale: 0.9;
		}
	}
	/* The caption's tail, long enough to reach past the item's outline back to the pen. */
	.tip::before {
		content: '';
		position: absolute;
		left: calc(var(--arrow, 14px) - 6px);
		top: -44px;
		width: 12px;
		height: 44px;
		background: #8a6424;
		clip-path: polygon(50% 0, 100% 100%, 0 100%);
	}
	.tip.up::before {
		top: auto;
		bottom: -44px;
		clip-path: polygon(0 0, 100% 0, 50% 100%);
	}
	.tip-sensor {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin-top: 0.25rem;
		color: #c9a15a;
	}
	.tip-sensor.hit {
		color: #fff4d0;
	}
	.tip-meter {
		width: 5rem;
		height: 0.4rem;
		border: 1px solid var(--pen, #8a6424);
		border-radius: 2px;
		overflow: hidden;
	}
	.tip-meter > span {
		display: block;
		height: 100%;
		background: var(--pen, #ffd27a);
	}
	.tip-title {
		color: #ffd27a;
		font-weight: 600;
	}
	.tip-text {
		margin: 0.1rem 0 0.3rem;
		color: #fff0cc;
		font-family: system-ui, sans-serif;
		font-size: 0.75rem;
	}
	.tip-machine {
		color: #c9a15a;
	}
	.overlay {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		font-size: 0.85rem;
		color: #9fe8a0;
		background: rgba(0, 0, 0, 0.75);
		pointer-events: none;
	}
	.demo-caption {
		font-family: ui-monospace, monospace;
		font-size: 0.72rem;
		color: #ffd27a;
	}
	.halt {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 12%;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}
	.halt.inline {
		position: static;
		padding: 0.4rem 0;
	}
	.halt-box {
		pointer-events: auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
		padding: 0.6rem 1rem;
		max-width: 80%;
		background: rgba(0, 0, 0, 0.82);
		border: 1px solid #c9a15a;
		border-radius: 6px;
		color: #9fe8a0;
		font-size: 0.8rem;
		text-align: center;
	}
	.halt-title {
		color: #ffd27a;
		font-size: 1.1rem;
		font-weight: bold;
	}
	.halt-machine {
		color: #c9a15a;
		font-family: ui-monospace, monospace;
		font-size: 0.7rem;
	}
	.halt-score {
		display: flex;
		gap: 0.8rem;
		font-family: ui-monospace, monospace;
	}
	.halt-buttons {
		display: flex;
		gap: 0.4rem;
	}
	.halt-auto {
		font-size: 0.7rem;
	}
	.halt .link {
		background: none;
		border: none;
		padding: 0;
		color: #c9a15a;
		text-decoration: underline;
		cursor: pointer;
	}
	.overlay.failed {
		place-items: stretch;
		background: rgba(0, 0, 0, 0.88);
		pointer-events: auto;
	}
	.err-box {
		display: flex;
		flex-direction: column;
		min-height: 0;
		padding: 0.5rem;
	}
	.err-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
		padding-bottom: 0.35rem;
		color: #f88;
		font-weight: bold;
	}
	.overlay .err {
		flex: 1;
		min-height: 0;
		margin: 0;
		padding: 0.4rem;
		overflow: auto;
		color: #f88;
		font-size: 0.7rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		user-select: text;
		border: 1px solid #533;
	}
	figcaption {
		font-size: 0.75rem;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		padding: 0.3rem 0.5rem;
		min-height: 1.5rem;
		border-top: 1px solid #333;
	}
	.row.menu {
		justify-content: space-between;
		align-items: baseline;
	}
	/* Wraps between octal digits, never inside one. */
	.row.panel {
		flex-wrap: wrap;
		gap: 2px 0.3rem;
		font-family: ui-monospace, monospace;
	}
	.sw-group {
		display: flex;
		gap: 1px;
		margin-right: 0.3rem;
		touch-action: none;
	}
	.row.menu {
		flex-wrap: wrap;
	}
	.row.app {
		display: block;
		min-height: 0;
	}
	/* One box for every icon button, whatever the emoji's own metrics. */
	.icon {
		box-sizing: border-box;
		height: 1.4rem;
		padding: 0;
		line-height: 1;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}
	.icon {
		width: 1.8rem;
		font-size: 0.8rem;
	}
	.icon.rec {
		background: #a22;
	}
	.icon.wide {
		width: auto;
		padding: 0.15rem 0.5rem;
		white-space: nowrap;
		gap: 0.3rem;
	}
	.prog-row {
		flex-direction: column;
		align-items: stretch;
		gap: 0.3rem;
		overflow: auto;
	}
	.prog-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
	}
	.hand-instructions {
		border-left: 3px solid #ffd27a;
		padding: 0.4rem 0.6rem;
		background: #262416;
		color: #fff0b3;
		font-size: 0.85rem;
		line-height: 1.4;
	}
	.prog-view {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: flex-start;
		min-height: 0;
	}
	.prog-canvas {
		width: min(100%, 320px);
		aspect-ratio: 4 / 3;
		background: #000;
		border: 1px solid #333;
	}
	.prog-info {
		margin: 0;
		font-size: 0.7rem;
		line-height: 1.25;
		color: #9f9;
		white-space: pre;
	}
	.pslider {
		display: inline-flex;
		align-items: center;
		gap: 0.15rem;
		font-size: 0.7rem;
		font-family: monospace;
	}
	.pslider input {
		width: 3.2rem;
	}
	.icon.on {
		background: #6b5420;
		outline: 1px solid #ffd27a;
	}
	.tool-menu {
		position: relative;
		display: inline-flex;
		align-self: center;
		margin-left: 0.4rem;
	}
	.tool-button {
		display: inline-flex;
		align-items: center;
		padding: 0 0.2rem;
		line-height: 1;
		background: none;
		border: 2px solid var(--pen);
		border-radius: 6px;
		cursor: pointer;
	}
	.tool-button .hand {
		font-size: 1.6em;
		margin-right: -0.12em;
	}
	.tool-arrow {
		color: #ffd27a;
		font-size: 1.3em;
		font-weight: bold;
	}
	.tool-pop {
		position: absolute;
		right: 0;
		top: calc(100% + 4px);
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 15rem;
		padding: 0.4rem;
		background: rgb(22 14 2 / 0.96);
		border: 1px solid #8a6424;
		border-radius: 6px;
	}
	.tool-head {
		color: #c9a15a;
		font-size: 0.65rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	.tool-pens {
		display: flex;
		gap: 4px;
	}
	.tool-item {
		text-align: left;
		font-size: 0.75rem;
	}
	.tool-item.on {
		outline: 1px solid #ffd27a;
	}
	.pen-swatch {
		width: 1.3rem;
		height: 1.3rem;
		padding: 0;
		border: 1px solid #000;
		border-radius: 2px;
		background: var(--pen);
		opacity: 0.45;
		cursor: pointer;
	}
	.pen-swatch.on {
		opacity: 1;
		outline: 2px solid #fff;
		outline-offset: 1px;
	}
	.row.demo-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
	}
	.demo-row .demo {
		height: 1.4rem;
		padding: 0 0.4em;
		flex-shrink: 0;
	}
	/* Its own line, two lines tall, only while a demo runs or a recording is made. */
	.demo-row .demo-caption {
		flex: 1 0 100%;
		min-height: 2.6em;
		line-height: 1.3;
		white-space: normal;
	}
	/* A notched slot; the puck snaps from notch to notch and shows only its own label. */
	.reset-pull {
		position: relative;
		display: inline-flex;
	}
	.reset-pull button {
		position: relative;
		z-index: 3;
		touch-action: none;
		background: #000;
	}
	/* The track hangs below the button, over whatever is under the header. */
	.reset-track {
		position: absolute;
		z-index: 2;
		top: 0;
		left: -2px;
		right: -2px;
		box-sizing: content-box;
		padding-bottom: 1.4rem;
		border: 1px dashed #9fe8a0;
		background: #000;
		display: flex;
		align-items: flex-start;
		justify-content: center;
	}
	.reset-hint {
		margin-top: 1.6rem;
		font-size: 0.5rem;
		opacity: 0.6;
		padding: 0 2px;
	}
	.reset-hint.armed {
		opacity: 1;
		color: #000;
		background: #f66;
	}
	.program {
		font: inherit;
		font-size: 0.62rem;
		max-width: 14rem;
		min-width: 5rem;
		flex: 0 1 auto;
		padding: 0.1rem 0.2rem;
		border: 1px solid #9fe8a0;
		background: #000;
		color: inherit;
	}
	/* A paddle, as on the PDP-10's page: its lit half is the half it is thrown to. */
	.switch:not(.jiggle) {
		width: 0.9rem;
		height: 1.3rem;
		padding: 0;
		border: 1px solid #777;
		border-radius: 2px;
		background: linear-gradient(#ddd 50%, #888 50%);
	}
	.switch:not(.jiggle).on {
		background: linear-gradient(#c90 50%, #ddd 50%);
	}
	.switch:not(.jiggle).dim {
		opacity: 0.55;
	}
	.switch.jiggle {
		margin-left: 6px;
		padding: 0.1rem 0.4em;
	}
	.keys {
		font-size: 0.68rem;
		opacity: 0.8;
	}
	.edit-row {
		display: flex;
		align-items: center;
		gap: 0.6em;
	}
	.edit-row p {
		margin: 0;
		flex: 1;
	}
	.edit-row .mem-view {
		font: inherit;
		background: #000;
		color: inherit;
		border: 1px solid #555;
		padding: 0 0.4em;
		white-space: nowrap;
		cursor: pointer;
	}
	.edit-row .mem-view.on {
		background: #ffd27a;
		color: #000;
	}
	.mem-says {
		opacity: 0.65;
		font-style: italic;
	}
	.mem-line.edited,
	.mem-word.edited {
		box-shadow: inset 3px 0 0 #ffd27a;
	}
	.tube:focus,
	.tube:focus-visible {
		outline: none;
	}
	.octal {
		margin-left: auto;
		font-size: 0.7rem;
		opacity: 0.8;
	}
	.readout,
	.fault {
		font-family: ui-monospace, monospace;
		font-size: 0.62rem;
		opacity: 0.8;
		white-space: nowrap;
	}
	.readout {
		flex-shrink: 0;
		display: inline-flex;
		align-items: baseline;
		gap: 0.7em;
	}
	/* The number underneath changes constantly, which dismisses a native title before it appears. */
	.gloss {
		cursor: help;
	}
	.cabinet-applet [data-tip]:not(.edge) {
		position: relative;
	}
	.cabinet-applet [data-tip]:hover::after,
	.cabinet-applet [data-tip]:focus-visible::after {
		content: attr(data-tip);
		position: absolute;
		z-index: 30;
		top: calc(100% + 6px);
		left: 0;
		width: max-content;
		max-width: 18rem;
		padding: 0.35rem 0.5rem;
		background: #16120c;
		color: #fff4d6;
		border: 1px solid #8a6424;
		border-radius: 4px;
		box-shadow: 0 4px 14px rgb(0 0 0 / 0.55);
		font-family: system-ui, sans-serif;
		font-size: 0.75rem;
		font-weight: 450;
		line-height: 1.35;
		letter-spacing: 0;
		text-align: left;
		text-transform: none;
		white-space: normal;
		pointer-events: none;
	}
	.readout .gloss:hover::after,
	.readout .gloss:focus-visible::after {
		left: auto;
		right: 0;
	}
	.row:has([data-tip]:hover),
	.row:has([data-tip]:focus-visible) {
		position: relative;
		z-index: 6;
	}
	/* Fixed slots: a digit coming or going would otherwise reflow the whole menu row. */
	.fig {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.fig.rate {
		min-width: 7ch;
	}
	.fig.real {
		min-width: 10ch;
	}
	.fig.busy {
		min-width: 9ch;
	}
	b.fig {
		display: inline-block;
	}
	.fig.ns {
		min-width: 5ch;
	}
	.fig.times {
		min-width: 6ch;
	}
	.fig.pct {
		min-width: 4ch;
	}
	.row.mem {
		font-family: ui-monospace, monospace;
		font-size: 0.68rem;
		line-height: 1.25;
		padding-top: 0.2rem;
		padding-bottom: 0.2rem;
	}
	.row.ctl {
		flex-wrap: wrap;
		gap: 0.35rem;
		font-family: ui-monospace, monospace;
	}
	.row.ctl .buttons {
		margin-left: auto;
	}
	/* The dance's outline node, the width of the figure. */
	.row.dance-row {
		display: block;
		padding-top: 0.2rem;
		padding-bottom: 0.2rem;
		font-family: ui-monospace, monospace;
		font-size: 0.7rem;
	}
	.chips {
		display: flex;
		flex-shrink: 0;
		gap: 2px;
	}
	.chip {
		text-transform: uppercase;
		height: 1.4rem;
		padding: 0 0.4em;
		white-space: nowrap;
		border-color: #555;
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
	}
	.chip.on {
		background: #9fe8a0;
		color: #000;
		border-color: #9fe8a0;
	}
	.chip.bell {
		background: #ffe680;
		color: #000;
	}
	.chip-lamp.hlt {
		color: #f55;
	}
	.chip-count {
		font-size: 0.85em;
		padding: 0 0.3em;
		border-radius: 0.6em;
		background: #ffe680;
		color: #000;
	}
	.snap-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3em;
		align-items: baseline;
		margin-bottom: 0.3em;
	}
	.snap-name {
		box-sizing: border-box;
		min-width: 8em;
		flex: 1;
		margin: 0;
		padding: 0.15rem 0.45rem;
		border: 1px solid #9fe8a0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.62rem;
		line-height: normal;
	}
	.snap-file {
		display: none;
	}
	.snap-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.snap {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2em 0.8em;
		width: 100%;
		text-align: left;
		padding: 0.15em 0.4em;
		border-color: transparent;
		background: transparent;
	}
	.snap.on {
		background: #9fe8a0;
		color: #000;
	}
	.snap-title {
		font-weight: 600;
	}
	.snap-meta {
		opacity: 0.75;
	}
	.row.regs {
		font-family: ui-monospace, monospace;
		font-size: 0.66rem;
		line-height: 1.5;
	}
	.reg-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 0.9ch;
	}
	.reg-dev {
		width: 3ch;
		opacity: 0.45;
	}
	.reg-dev:not(:first-child) {
		margin-left: 1ch;
	}
	.reg {
		white-space: nowrap;
		opacity: 0.85;
	}
	.reg b {
		font-weight: normal;
		color: #d8ffd8;
	}
	.reg.dim {
		opacity: 0.45;
	}
	.reg-dev.wide {
		width: 5ch;
	}
	.why-line {
		padding-left: 5.9ch;
	}
	.why-sel {
		opacity: 0.55;
		min-width: 4ch;
	}
	.why-ran {
		font-weight: normal;
		color: #d8ffd8;
	}
	.why-ran + .why-ran::before {
		content: '→ ';
		opacity: 0.5;
	}
	.slots details.sea-sel {
		margin-left: 8ch;
	}
	.slots .fold > summary {
		display: block;
		list-style: none;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		opacity: 1;
	}
	.slots .fold > summary::-webkit-details-marker {
		display: none;
	}
	.slots .fold > summary::before {
		content: '▸';
		display: inline-block;
		width: 1.4ch;
		opacity: 0.5;
	}
	.slots .fold[open] > summary::before {
		content: '▾';
	}
	.slots .fold > summary > * {
		margin-right: 0.9ch;
	}
	.slots .fold > summary .reg-dev {
		display: inline-block;
	}
	.slots .fold-text {
		margin: 0.1em 0 0.3em 7.3ch;
		max-width: 70ch;
		opacity: 0.7;
		white-space: normal;
	}
	.slots .why-box {
		overflow: auto;
	}
	.slots .why-line {
		flex-wrap: nowrap;
		white-space: nowrap;
		overflow: hidden;
		height: 1.4em;
		line-height: 1.4em;
		padding-left: 7.3ch;
	}
	.who .why-ran {
		margin-left: 0.5ch;
	}
	.slots summary {
		cursor: pointer;
		opacity: 0.85;
	}
	.slot-row {
		display: flex;
		gap: 1ch;
		margin-left: 2ch;
	}
	.slot-guard {
		min-width: 22ch;
		opacity: 0.6;
	}
	.slot-layer {
		color: #ffd27a;
	}
	/* Fixed widths for every field whose text changes, so a line always wraps in the same place. */
	.reg-sym,
	.reg-mode,
	.reg-count {
		display: inline-block;
		vertical-align: bottom;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.reg-sym {
		width: 10ch;
	}
	.reg-mode {
		width: 6ch;
	}
	.reg-count {
		width: 13ch;
		text-align: right;
	}
	.reg-count.short {
		width: 9ch;
		text-align: left;
	}
	button.reg {
		all: unset;
		cursor: pointer;
		white-space: nowrap;
		opacity: 0.85;
		text-decoration: underline dotted;
		text-underline-offset: 2px;
	}
	.lamp {
		padding: 0 0.35ch;
		border: 1px solid #3a5a3a;
		opacity: 0.4;
	}
	.lamp.on {
		opacity: 1;
		background: #9fe8a0;
		color: #000;
		border-color: #9fe8a0;
	}
	.lamp.red.on {
		background: #f55;
		border-color: #f55;
	}
	.tty-echo-row {
		display: flex;
		align-items: baseline;
		gap: 8px;
	}
	.tty-echo {
		flex: 1;
		min-width: 0;
		margin: 0;
		min-height: 1.3em;
		font: 0.8rem/1.3 ui-monospace, monospace;
		opacity: 0.75;
		white-space: pre;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.tty-keys {
		position: relative;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		font-size: 0.75rem;
		color: color-mix(in srgb, currentColor 80%, transparent);
		cursor: help;
		white-space: nowrap;
	}
	.tty-keys-help {
		display: none;
		position: absolute;
		right: 0;
		bottom: 100%;
		z-index: 20;
		width: min(30rem, 90vw);
		padding: 10px 12px;
		border-radius: 6px;
		background: #111;
		color: #eee;
		border: 1px solid #555;
		box-shadow: 0 4px 18px rgba(0, 0, 0, 0.5);
		font-size: 0.8rem;
		line-height: 1.4;
		white-space: normal;
		cursor: auto;
	}
	.tty-keys:hover .tty-keys-help,
	.tty-keys:focus .tty-keys-help,
	.tty-keys:focus-within .tty-keys-help {
		display: grid;
		gap: 6px;
	}
	.tty-keys-table {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 2px 12px;
	}
	.tty-keys-help kbd {
		font: 0.78rem ui-monospace, monospace;
		color: #ffd27a;
	}
	.tty-help {
		margin: 0 0 3px;
		font-size: 0.72rem;
		line-height: 1.35;
	}
	.tty-help a {
		margin-left: 0.4em;
		white-space: nowrap;
	}
	.config-head {
		margin: 0.3rem 0 0.2rem;
		font-size: 0.75rem;
	}
	.tty-cfg {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 3px 8px;
		align-items: center;
		margin-top: 4px;
		font-size: 0.7rem;
	}
	.ring-stats {
		border-collapse: collapse;
		font: 0.75rem ui-monospace, monospace;
	}
	.ring-stats th,
	.ring-stats td {
		padding: 0 0.8ch;
		text-align: right;
		white-space: nowrap;
	}
	.ring-stats th:first-child,
	.ring-stats td:first-child {
		padding-left: 0;
		text-align: left;
	}
	.ring-stats th {
		font-weight: 600;
		opacity: 0.7;
	}
	.ring-at {
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.ring-at:hover {
		text-decoration: underline;
	}
	.ring-stats-note {
		margin: 0.2rem 0 0.3rem;
	}
	.rings-cfg {
		font: inherit;
		font-family: ui-monospace, monospace;
		width: 14em;
	}
	.tty-cfg-row {
		display: flex;
		flex-wrap: wrap;
		gap: 2px;
		align-items: center;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.challenge {
		margin: 0.4em 0 0.2em;
		font-size: 0.9em;
		line-height: 1.35;
	}
	.challenge.done strong::after {
		content: ' ✓';
	}
	.challenge-row {
		font-weight: 600;
	}
	.challenge-how {
		font-size: 0.9em;
		margin: 0 0 0.3em;
	}
	.challenge-how ol {
		margin: 0.2em 0;
		padding-left: 1.6em;
	}
	.show-me {
		margin-left: 0.4em;
		font-size: 0.9em;
	}
	.tty-bar {
		display: flex;
		align-items: center;
		margin-top: 2px;
	}
	.mem-bar {
		display: flex;
		align-items: center;
		gap: 2px;
		margin-bottom: 2px;
	}
	.mem-addr {
		width: 6ch;
		font: inherit;
		background: #000;
		color: inherit;
		border: 1px solid #555;
		padding: 0 0.2em;
	}
	.mem-hint {
		margin-left: 0.5em;
		opacity: 0.5;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	/* A blank source line is still a line; without the floor it collapses and the view shrinks. */
	.mem-line {
		display: flex;
		gap: 0.6ch;
		min-height: 1.25em;
	}
	.mem-at {
		opacity: 0.5;
		margin-right: 0.4ch;
	}
	/* Every line keeps the gutter, so the columns hold still as the PC moves. */
	.mem-pc {
		flex: 0 0 2.2ch;
		margin-right: -0.4ch;
		text-align: center;
		font-size: 0.9em;
	}
	.mem-views .mem-pc-go {
		margin-left: 0.5em;
		border-color: #6a6a20;
		color: #ffe680;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.mem-word {
		all: unset;
		cursor: pointer;
	}
	.mem-word:hover {
		background: #333;
	}
	.mem-word.sym {
		text-decoration: underline dotted;
		text-underline-offset: 2px;
	}
	.mem-scan {
		margin-left: 0.5em;
		font-size: 0.85em;
		white-space: nowrap;
	}
	.sized {
		overflow: auto;
		box-sizing: border-box;
	}
	.mem-scanbox {
		margin-top: 0.3em;
		background: #fff;
		overflow: hidden;
	}
	.mem-scanbox .mem-hint {
		color: #555;
		padding: 0.5em;
	}
	.mem-scanstrip {
		display: block;
		height: 100%;
	}
	.mem-scanstrip svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	.mem-scanstrip rect {
		fill: rgb(230 0 0 / 0.1);
		stroke: #e00;
		stroke-width: 4;
	}
	.mem-scanstrip rect.ink {
		fill: rgb(0 170 0 / 0.12);
		stroke: #0a0;
	}
	.mem-symbols {
		font: inherit;
		max-width: 12rem;
		background: #000;
		color: inherit;
		border: 1px solid #555;
	}
	.mem-word.changed {
		color: #000;
		background: #9f9;
	}
	.mem-word.focus,
	.mem-line.focus {
		outline: 1px solid currentColor;
	}
	.mem-word.pc,
	.mem-line.pc {
		background: #3a3a10;
		color: #ffe680;
	}
	.mem-views .mem-view {
		font: inherit;
		text-transform: uppercase;
		background: #000;
		color: inherit;
		border: 1px solid #555;
		padding: 0 0.4em;
		white-space: nowrap;
		cursor: pointer;
	}
	.mem-views .mem-view.on {
		background: #9fe8a0;
		color: #000;
	}
	.mem-line.code,
	.mem-line.source,
	.mem-line.trace {
		white-space: pre;
	}
	.mem-label {
		width: 6ch;
		flex-shrink: 0;
		overflow: hidden;
	}
	.mem-label.wide {
		width: 10ch;
	}
	.mem-oct {
		flex-shrink: 0;
		opacity: 0.6;
	}
	.mem-oct.changed {
		color: #000;
		background: #9f9;
		opacity: 1;
	}
	.mem-op {
		width: 16ch;
		flex-shrink: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.mem-src {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		opacity: 0.75;
	}
	.mem-src.differs {
		color: #ffb080;
		opacity: 1;
	}
	.pen {
		display: inline-flex;
		align-items: center;
		vertical-align: middle;
		gap: 0;
		line-height: 1;
	}
	.pen .hand {
		font-size: 1.9em;
		margin-right: -0.12em;
		position: relative;
		top: -0.12em;
	}
	.fault {
		color: #f88;
	}
	.buttons {
		display: flex;
		gap: 0.35rem;
		flex-shrink: 0;
	}
	/* One size for every text button; .icon sizes emoji, which is not text. */
	button {
		font: inherit;
		font-size: 0.62rem;
		padding: 0.15rem 0.45rem;
		border: 1px solid #9fe8a0;
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.35;
		cursor: default;
	}
</style>
