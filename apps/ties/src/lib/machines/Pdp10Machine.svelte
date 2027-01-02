<script>
	/**
	 * The PDP-10 running a PDP-10 entry of the catalog (packages/cabinet/machine-room/): ITS on the cabinet's KA10,
	 * logged in and at the entry's program, or a RIM tape on the bare machine. The console
	 * teletype is the screen; under it the toolbar, then the outline: the programs and what to
	 * type into them, the console (paper or a glass screen, its baud rate, speaking and its bell),
	 * how it runs (and the data switches), the bus dance, the packs, the tests, preferences and
	 * About. Anything with a 📌 goes in the toolbar.
	 */
	import { OutlineOrder } from '../outline-order.svelte.js';
	import { onMount, setContext, tick, untrack } from 'svelte';
	import PlacesPie from '../PlacesPie.svelte';
	import ShelfNote from '../ShelfNote.svelte';
	import GuideDoc from '../GuideDoc.svelte';
	import { guidePage } from '../repo-docs.js';
	import { Shelf } from '../shelf.svelte.js';
	import { stackFor } from '../input-stack.js';
	import { webPanel } from '../web-panel.svelte.js';
	import { launchUrl } from '@wwsff/catalog';
	import { dataSwitchesSeedText, dataSwitchesSeedWord } from '@wwsff/cabinet/dance';
	import { disassemble10 } from '@wwsff/cabinet/ka10';
	import { paperSvg } from '@wwsff/cabinet';
	import AboutPanel from '../AboutPanel.svelte';
	import WebPanel from '../WebPanel.svelte';
	import { switchDrawing } from '../switch-drawing.js';
	import DancePanel from '../DancePanel.svelte';
	import MachineToolbar from '../MachineToolbar.svelte';
	import Pdp10Memory from '../Pdp10Memory.svelte';
	import Outline from '../Outline.svelte';
	import EngelbartPanel from '../EngelbartPanel.svelte';
	import PagePrefs from '../PagePrefs.svelte';
	import { keepsForReset } from '../page-reset.svelte.js';
	import PieGuide from '../PieGuide.svelte';
	import Pinnable from '../Pinnable.svelte';
	import VoicePicker from '@hyperties/ui/VoicePicker.svelte';
	import VoiceTone from '@hyperties/ui/VoiceTone.svelte';
	import { toolbar } from '../toolbar.svelte.js';
	import { CATALOG_BASE, catalog } from '../catalog.js';
	import { COMPASS, PROGRAMS, runLine } from '../its-programs.js';
	import { BAUDS, RATES, TCTYP, TOPS10_PACKS, VIEWS, ZOOM_TIP, pdp10 } from '../pdp10.svelte.js';
	import RateSlider from '../RateSlider.svelte';
	import { STYLES } from '../bus-dance.svelte.js';
	import EasterEggs from '../EasterEggs.svelte';
	import SnapshotsPanel from '../SnapshotsPanel.svelte';
	import TapePanel from '../TapePanel.svelte';
	import { pageArrangement, pagePart } from '../page-state.svelte.js';
	import { cartridgeOf, openAsked, snapshotAsked } from '../snapshot-shelf.js';
	import KorzDump from '../KorzDump.svelte';
	import { CODE_MONKEY_MS, eggs } from '../easter-eggs.svelte.js';
	import { ABOUT } from '../game-about.js';
	import GameAbout from '../GameAbout.svelte';
	import MudArrival from '../MudArrival.svelte';
	import JobPie from '../JobPie.svelte';
	import LispsPanel from '../LispsPanel.svelte';
	import LispDuel from '../LispDuel.svelte';
	import ZorkDashboard from '../ZorkDashboard.svelte';
	import ZorkMap from '../ZorkMap.svelte';
	import ZorkStart from '../ZorkStart.svelte';
	import CastVoices from '../CastVoices.svelte';
	import { Cast } from '../cast.svelte.js';
	import TextConsole from '../TextConsole.svelte';
	import ScreenCopy from '../ScreenCopy.svelte';
	import { textScreen } from '../screen-copy.js';
	import { consolePorts } from '../console-ports.js';

	/** @type {{ entry: import('@wwsff/catalog').Entry, values: Record<string, unknown> }} */
	let { entry, values } = $props();

	/** A program by its id, for the panels and briefs. @param {string} id */
	const byId = (id) => /** @type {import('../its-programs.js').ItsProgram} */ (PROGRAMS.find((p) => p.id === id));

	const tape = $derived(entry.runs?.boot === 'tape');
	const mine = $derived(String(entry.runs?.program ?? 'ddt'));
	// An entry with runs.mapSpace (Zork's Map as a CraftSpace) opens Zork Map drawn as a space
	// (ZorkMap.svelte reads this as it starts).
	if (untrack(() => entry.runs?.mapSpace)) globalThis.localStorage?.setItem('zork-map-space', 'on');
	const program = $derived(PROGRAMS.find((p) => p.id === mine));
	/** The prompt the program waits at, while it is the last thing printed (its-programs.js `asks`). */
	const ask = $derived.by(() => {
		if (!program?.asks || pdp10.phase) return null;
		const tail = pdp10.lines.slice(-14).join('\n').replace(/\s+$/, '');
		return program.asks.find((a) => new RegExp(a.when).test(tail)) ?? null;
	});

	/** MUD's cast: your voice and the narrator's, read by the console while MUD runs. */
	const cast = new Cast('mud');
	/** Zork's, the same two parts. */
	const zorkCast = new Cast('zork');
	/** The cast reading the console now, if the program has one. */
	const playCast = $derived(mine === 'mud' ? cast : mine === 'zork' ? zorkCast : null);
	/** In the game: from the program's `play` prompt until it asks a name again or the monitor is back. */
	let playing = $state(false);
	/** What the arrival card was given, typed an answer at a time as MUD asks; null when done. @type {{ name: string, sex: string, password: string } | null} */
	let arriving = $state(null);
	let arrivalMessage = $state('');
	let skipped = $state(false);
	/** The prompts already answered for this arrival, each as its id and where it printed. */
	let answered = new Set();
	const at = (/** @type {string} */ id) => `${id}:${pdp10.printed}`;
	/** The prompts at which the program has gone and TOPS-10's monitor waits. */
	const AT_MONITOR = ['died', 'over', 'monitor', 'no-logout', 'out'];
	/** The program's own prompts, from its first question on. */
	const IN_GAME = ['name', 'retry', 'sex', 'password', 'known', 'command'];
	const atMonitor = $derived(!!ask && AT_MONITOR.includes(ask.id));
	/** Each program node's open, by program id; the Outline keeps it until the scene changes. @type {Record<string, boolean | undefined>} */
	const opens = $state({});
	/** What to type, open; undefined leaves it as the person last had it. */
	let programsOpen = $state(/** @type {boolean | undefined} */ (undefined));
	// A program's page opens what to type for it on every visit, whatever was closed before.
	$effect.pre(() => {
		if (tape) return;
		const m = mine;
		untrack(() => {
			opens[m] = true;
			programsOpen = true;
		});
	});
	/** Where the person is: in the game, or at TOPS-10's monitor after it. */
	const scene = $derived(playing || (!!ask && IN_GAME.includes(ask.id)) ? 'game' : mine === 'mud' && atMonitor ? 'monitor' : '');
	// At the monitor, the game's node closes and the monitor's opens; back in, the other way.
	$effect(() => {
		if (!scene) return;
		const there = scene === 'monitor';
		untrack(() => {
			opens.monitor = there;
			opens[mine] = !there;
			if (!there) againHidden = false;
		});
	});
	/** The Play again card put away, until the next game ends. */
	let againHidden = $state(false);
	/** Back into MUD from the monitor; logged in again first if K/F logged out. */
	function playAgain() {
		if (ask?.id === 'out') pdp10.typeSteps([{ keys: 'login 100,100\r', wait: 'Password:' }, { keys: 'demo1\r', wait: '\n.' }, { keys: 'run mud\r' }]);
		else pdp10.type('run mud\r');
		toBottom();
		focusConsole();
	}
	const arrival = $derived(mine === 'mud' && !arriving && !skipped && (ask?.id === 'name' || ask?.id === 'retry'));
	/** Zork's start card put away, for the rest of the visit. */
	let zorkAway = $state(false);
	const zorkStart = $derived(mine === 'zork' && !zorkAway);
	const asked = $derived(
		arrival ? 'MUD asks who you are: fill in the card, or type it yourself.' : zorkStart ? 'Choose how Zork sounds, then Play Zork.' : (ask?.say ?? '')
	);
	/** Put Zork's card away and give the console the keys, and the key typed on the card, if any. @param {KeyboardEvent} [e] */
	function playZork(e) {
		zorkAway = true;
		focusConsole();
		if (e) onkeydown(e);
	}

	$effect(() => {
		pdp10.voice.cast = playCast;
		pdp10.voice.says = program?.says ?? null;
	});
	$effect(() => pdp10.setClocked(playing && !!program?.clock));
	$effect(() => {
		const id = ask?.id;
		if (!id || !program?.play) return;
		if (id === program.play) {
			playing = true;
			skipped = false;
		} else if (['name', ...AT_MONITOR].includes(id)) {
			if (playing && (id === 'died' || id === 'over')) eggs.hatch('pdp10');
			playing = false;
		}
		if (!arriving || answered.has(at(id))) return;
		answered.add(at(id));
		if (id === 'sex') pdp10.type(arriving.sex);
		else if (id === 'password' || id === 'known') pdp10.type(`${arriving.password}\r`, false);
		else if (id === 'retry') {
			arrivalMessage = `MUD can't call you ${arriving.name}: pick another name.`;
			if (cast.player.toLowerCase() === arriving.name.toLowerCase()) cast.player = '';
			cast.keep();
			arriving = null;
		} else if (id === program.play) {
			cast.player = arriving.name;
			cast.keep();
			arriving = null;
		} else if (AT_MONITOR.includes(id)) arriving = null;
	});

	$effect(() => eggs.placed(['pdp10-prefs']));

	/** Zork has had the console since the ITS egg last hatched: DDT getting it back, by quit, SAVE or ^Z, hatches it. */
	let zorked = false;
	$effect(() => {
		const all = pdp10.jobs;
		// A boot, Start again's too, is the page typing to DDT, not the person leaving Zork.
		if (!all || pdp10.phase) {
			zorked = false;
			return;
		}
		const tree = all.trees.find((t) => t.tty === 0);
		const job = all.jobs.find((j) => j.number === tree?.current);
		if (!job) return;
		if (/^ZORK/.test(job.xjname || job.jname)) zorked = true;
		else if (zorked && job.jname === 'HACTRN') {
			zorked = false;
			eggs.hatch('its');
		}
	});

	/**
	 * The KA10's own count, from when the boot's typing is done, since Zoom flies the boot through a
	 * hundred million or so. Zoom runs 12 million a second while the machine answers, the real speed
	 * half a million: a minute and a half of answers, or half an hour left alone. In a game on the
	 * machine's clock (MUD) the count goes no faster than a KA10 at its own pace in the time spent,
	 * so a faster speed set for the game doesn't bring it in minutes.
	 */
	const MONKEY = 1_000_000_000;
	/** The stats the count last moved at, with this page's clock then, in seconds. @type {{ instructions: number, seconds: number, wall: number } | null} */
	let monkeyAt = null;
	let monkeyCount = 0;
	/** The billion has gone by this boot: one try, even when another video was up and it stayed in. */
	let monkeyed = false;
	/** The boot has shown a phase: the next time there is none, its typing is done. */
	let phased = false;
	$effect(() => {
		const s = pdp10.stats;
		if (!s) {
			monkeyAt = null;
			monkeyCount = 0;
			monkeyed = false;
			phased = false;
		} else if (pdp10.phase) phased = true;
		else if (phased && !monkeyed) {
			const last = monkeyAt;
			const wall = performance.now() / 1000;
			monkeyAt = { instructions: s.instructions, seconds: s.seconds, wall };
			// A snapshot loaded from earlier in a run starts the count again from there.
			if (!last || s.instructions < last.instructions) monkeyCount = 0;
			else {
				const ran = s.instructions - last.instructions;
				const simulated = s.seconds - last.seconds;
				monkeyCount += program?.clock && simulated > 0 ? ran * Math.min(1, (wall - last.wall) / simulated) : ran;
			}
			if (monkeyCount >= MONKEY) {
				monkeyed = true;
				eggs.hatch('cycles');
			}
		}
	});

	/** Programs to write programs with: ITS's job names and TOPS-10's program names. */
	const CODING = new Set(['MIDAS', 'FAIL', 'STINK', 'PALX', 'LISP', 'COMPLR', 'MUDDLE', 'MDL', 'TECO', 'EMACS', 'MACRO', 'COMPIL', 'FORTRA', 'F40', 'LINK', 'LOADER', 'SOS', 'BASIC', 'ALGOL', 'COBOL', 'BLISS', 'CREF']);
	/** A coding program running, counted from when the page has finished starting the machine. @type {ReturnType<typeof setTimeout> | undefined} */
	let codeTimer;
	$effect(() => {
		const names = system === 'tops10' ? (pdp10.jobs10 ?? []).map((j) => j.program) : (pdp10.jobs?.jobs ?? []).flatMap((j) => [j.jname, j.xjname]);
		const now = !pdp10.phase && names.some((n) => CODING.has(n));
		if (!now) {
			clearTimeout(codeTimer);
			codeTimer = undefined;
		} else codeTimer ??= setTimeout(() => eggs.hatch('code'), CODE_MONKEY_MS);
	});
	$effect(() => () => clearTimeout(codeTimer));

	/** @param {{ name: string, sex: string, password: string }} a */
	function enter(a) {
		cast.keep();
		arrivalMessage = '';
		answered = new Set(ask ? [at(ask.id)] : []);
		arriving = a;
		pdp10.type(`${a.name}\r`);
		toBottom();
		focusConsole();
	}
	/** The About of the game the page runs, if it has one: Zork's or MUD's. */
	const gameAbout = $derived(ABOUT[mine]);
	/** The system the entry boots, and its programs: ITS's, or TOPS-10's. */
	const system = $derived(entry.runs?.boot === 'tops10' ? 'tops10' : 'its');
	const SYSTEM_NAMES = { its: 'ITS', tops10: 'TOPS-10' };
	/** What a snapshot of this entry is of: the system it boots, or the bare machine a tape runs on. */
	const snapOf = $derived(entry.runs?.boot === 'tape' ? 'tape' : system);
	/** The address's ?snapshot=, loaded once the KA10 has started. */
	let shelfAsked = snapshotAsked();
	$effect(() => {
		if (!shelfAsked || !pdp10.stats) return;
		shelfAsked = '';
		openAsked(cartridgeOf(entry), (files) => pdp10.restore(files));
	});
	/** The entry that lists all of the system's programs. A program's own page lists it and the system's prompt. */
	const HOST = { its: { program: 'ddt', entry: 'its' }, tops10: { program: 'monitor', entry: 'tops-10' } };
	const whole = $derived(mine === HOST[system].program || !program);
	const installed = $derived(PROGRAMS.filter((p) => (p.system ?? 'its') === system));
	const offered = $derived(installed.filter((p) => whole || p.id === mine || p.id === HOST[system].program));
	const wholeEntry = $derived(offered.length === installed.length ? undefined : catalog.entry(HOST[system].entry));
	const programs = $derived([...offered].sort((a, b) => Number(b.id === mine) - Number(a.id === mine)));
	const its = catalog.entry('its');

	/** Engelbart's keyset types at the console teletype. ITS and TOPS-10 take rubout and control U. @type {import('@wwsff/cabinet/engelbart').Port} */
	const keysetPort = { name: 'the console teletype', type: (text) => pdp10.type(text) };
	/** The jobs panel on ITS, after the program there that shows the same. */
	const PEEK = 'PEEK at ITS Jobs';
	const ORDER = ['pdp10-viewer', 'pdp10-programs', 'pdp10-game', 'pdp10-zork-map', 'pdp10-zork', 'pdp10-guide-room', 'pdp10-pies', 'pdp10-console', 'pdp10-run', 'pdp10-mem', 'pdp10-duel', 'pdp10-jobs', 'pdp10-lisps', 'pdp10-dance', 'pdp10-disks', 'pdp10-engelbart', 'pdp10-korz', 'pdp10-tape', 'pdp10-snaps', 'pdp10-prefs', 'pdp10-about'];
	const outline = new OutlineOrder('pdp10-outline-order', ORDER);

	/**
	 * The shelf (shelf.svelte.js, WEBTOP.md): the outline starts with what to type and the program's
	 * own place, and the rest wait in Places. What starts out is the KA10's layer's
	 * (packages/cabinet/input/layers/pdp10.yml). Kept per system and program in this browser.
	 */
	const shelf = new Shelf(`shelf:pdp10:${untrack(() => `${system}:${mine ?? ''}`)}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const shelfPlaces = $derived([
		{ id: 'pdp10-programs', title: system === 'tops10' ? 'TOPS-10 Programs: what to type' : 'ITS Commands and Programs: what to type', hint: 'Programs to run, and what to type to them', group: 'program' },
		...(gameAbout ? [{ id: 'pdp10-game', title: gameAbout.title, hint: 'Its history, where it came from, and songs about it', group: 'program' }] : []),
		...(mine === 'zork' ? [{ id: 'pdp10-zork-map', title: "Zork's map", hint: "The dungeon, drawn as you find it, from the game's source and its memory", group: 'program', essential: !!entry.runs?.mapSpace }] : []),
		...(mine === 'zork' ? [{ id: 'pdp10-zork', title: 'Zork Dashboard', hint: "Where everyone is and what they carry, read out of Zork's memory. It gives the game away", group: 'program' }] : []),
		...(system === 'its' && entry.runs?.boot !== 'tape' ? [{ id: 'pdp10-duel', title: 'Lisp Duel', hint: 'Two Lisps on two terminals, casting changes of number base at each other', group: mine === 'lisp' ? 'program' : 'inside' }] : []),
		{ id: 'pdp10-guide-room', title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
		{ id: 'pdp10-pies', title: 'Pie menus: how to use them, and menus to try', hint: 'How pie menus work, menus to try, and the code, notes, papers and videos behind them', group: 'guides' },
		{ id: 'pdp10-console', title: 'Console', hint: 'The console teletype, its paper and its keys', group: 'machine' },
		{ id: 'pdp10-run', title: 'Run: the KA10', hint: 'Starting again, how fast it runs, and what it has done', group: 'machine' },
		{ id: 'pdp10-engelbart', title: 'Engelbart Mouse and Keyset', hint: "Engelbart's mouse and five-key chord keyset, in 3D and working, plugged into this machine", group: 'machine' },
		{ id: 'pdp10-disks', title: 'Disks: the four RP03 packs', hint: 'The packs it boots from', group: 'machine' },
		{ id: 'pdp10-tape', title: 'Record and replay', hint: 'Record what you do to the machine and this page, and play it back', group: 'machine' },
		{ id: 'pdp10-snaps', title: 'Snapshots', hint: 'Save the machine as it is, and come back to it later', group: 'machine' },
		...(pdp10.dance ? [{ id: 'pdp10-dance', title: 'The bus dance', hint: "The machine's work as music", group: 'music' }] : []),
		{ id: 'pdp10-mem', title: 'Memory', hint: "The KA10's memory and registers", group: 'inside' },
		{ id: 'pdp10-jobs', title: 'Jobs', name: system === 'its' ? PEEK : undefined, shortName: system === 'its' ? 'PEEK' : undefined, hint: 'What the system is running, live', group: mine === 'zork' ? 'program' : 'inside' },
		...(system === 'its' && entry.runs?.boot !== 'tape' ? [{ id: 'pdp10-lisps', title: 'Lisps: globals and GC roots', name: mine === 'zork' ? 'MDL Data' : undefined, hint: mine === 'zork' ? "Zork's own variables and objects, live: search for one, and open it to see what is inside" : 'Every MacLisp and MDL running, its global variables, what its garbage collector starts from, and what is inside them', group: mine === 'zork' ? 'program' : 'inside' }] : []),
		{ id: 'pdp10-korz', title: 'Korz: the emulator, its rungs and the sea to come', hint: 'Which emulator runs it: live coding', group: 'inside' },
		{ id: 'pdp10-viewer', title: 'The viewer', hint: 'Pages opened from links, beside the machine', group: 'page', held: !!webPanel.view },
		{ id: 'pdp10-prefs', title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
		{ id: 'pdp10-about', title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
	]);
	const pdp10Plan = stackFor('pdp10-workstation', undefined, [], []).options.places;
	$effect(() => {
		shelf.places = shelfPlaces;
		shelf.plan = pdp10Plan?.on ? /** @type {import('../shelf.svelte.js').ShelfPlan} */ (pdp10Plan.params) : {};
	});
	const order = $derived(outline.order);
	const moveNode = outline.move;

	const PREF_KEYS = [/^shelf:pdp10/, /^toolbar-pdp10$/, /^pdp10-/, /^outline:pdp10-/, /^dance-pdp10$/, /^cast-/, /^zork-map$/, /^easter-eggs$/];
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS }));
	const packNames = $derived(system === 'tops10' ? TOPS10_PACKS : ['rp03.2', 'rp03.3', 'rp03.0', 'rp03.1']);

	/** The glass or display screen, when the console is one. @type {HTMLElement | undefined} */
	let paper = $state();
	/** The paper's frame, around the TextConsole. @type {HTMLDivElement | undefined} */
	let termBox = $state();
	/** What shows of the console, glass, display or paper, drawn as a picture for Copy screen and Copy clip. */
	const copyScreens = () => {
		const el = pdp10.view === 'paper' ? termBox?.querySelector('.paper:not(.hidden)') : paper;
		return el instanceof HTMLElement ? [textScreen(el)] : [];
	};
	/** The paper, the machine room's console (TextConsole). @type {TextConsole | undefined} */
	let term = $state();
	/** Keys to the console, whichever view it is. */
	function focusConsole() {
		if (pdp10.view === 'paper') term?.focus();
		else paper?.focus({ preventScroll: true });
	}
	// Adventure knows only upper case: the console types it that way while it runs.
	$effect(() => {
		pdp10.tty.disc = { ...pdp10.tty.disc, upcase: !!program?.caps };
	});
	let copied = $state(false);
	let focused = $state(false);

	/** The paper's height in pixels, the person's, kept; null is the default. */
	const HEIGHT_KEY = 'pdp10-paper-height';
	const MIN_HEIGHT = 100;
	/** @type {number | null} */
	let height = $state(readHeight());
	/** @type {{ y: number, from: number } | null} */
	let sizing = $state(null);

	function readHeight() {
		const n = Number(globalThis.localStorage?.getItem(HEIGHT_KEY));
		return Number.isFinite(n) && n >= MIN_HEIGHT ? n : null;
	}
	/** Set the height, keeping the newest line in sight if it was. @param {number | null} to */
	function resize(to) {
		const el = paper;
		const bottom = !!el && el.scrollHeight - el.scrollTop - el.clientHeight < 4;
		height = to === null ? null : Math.round(Math.max(MIN_HEIGHT, to));
		if (bottom) tick().then(() => el && (el.scrollTop = el.scrollHeight));
	}
	function keepHeight() {
		try {
			if (height === null) globalThis.localStorage?.removeItem(HEIGHT_KEY);
			else globalThis.localStorage?.setItem(HEIGHT_KEY, String(height));
		} catch {
			/* Storage forbidden: the height lasts until the page goes. */
		}
	}
	/** @param {PointerEvent} e */
	function gripdown(e) {
		if (e.button !== 0 || !paper) return;
		e.preventDefault();
		/** @type {HTMLElement} */ (e.currentTarget).setPointerCapture(e.pointerId);
		sizing = { y: e.clientY, from: paper.offsetHeight };
	}
	/** @param {PointerEvent} e */
	function gripmove(e) {
		if (sizing) resize(sizing.from + e.clientY - sizing.y);
	}
	function gripup() {
		if (!sizing) return;
		sizing = null;
		keepHeight();
	}
	/** A line at a time, five with Shift. @param {KeyboardEvent} e */
	function gripkey(e) {
		if (!paper || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
		e.preventDefault();
		const line = 1.25 * parseFloat(getComputedStyle(paper).fontSize);
		resize(paper.offsetHeight + (e.key === 'ArrowDown' ? 1 : -1) * line * (e.shiftKey ? 5 : 1));
		keepHeight();
	}

	/** A click on the paper is for typing, unless it was to select text to copy. */
	function onpointerup() {
		if (!globalThis.getSelection?.()?.toString()) focusConsole();
	}

	/** Keys typed with nothing else taking them go to the console too; the paper takes its own. @param {KeyboardEvent} e */
	function onwindowkey(e) {
		if (pdp10.view === 'paper') return;
		if (e.target === document.body || e.target === document.documentElement) onkeydown(e);
	}

	const restart = () => pdp10.start(entry, values);

	/** @param {KeyboardEvent} e */
	function onkeydown(e) {
		if (e.metaKey) return;
		let s = '';
		if (e.key === 'Enter') s = '\r';
		else if (e.key === 'Escape') s = '\x1b';
		else if (e.key === 'Backspace' || e.key === 'Delete') s = '\x7f';
		else if (e.key === 'Tab') s = '\t';
		else if (e.key in MOTION) {
			e.preventDefault();
			if (pdp10.view === 'display') pdp10.type(MOTION[e.key]);
			else if (pdp10.view === 'paper' && paper) {
				const line = paper.querySelector('.line')?.getBoundingClientRect().height || 16;
				const page = paper.clientHeight - line;
				const by = { ArrowUp: -line, ArrowDown: line, PageUp: -page, PageDown: page, Home: -paper.scrollHeight, End: paper.scrollHeight }[e.key];
				if (by) paper.scrollBy({ top: by });
			}
			return;
		} else if (e.ctrlKey && e.key.length === 1) {
			const c = e.key.toUpperCase().charCodeAt(0);
			if (c >= 64 && c < 96) s = String.fromCharCode(c - 64);
		} else if (e.key.length === 1 && !e.altKey) s = program?.caps ? e.key.toUpperCase() : e.key;
		if (!s) return;
		e.preventDefault();
		pdp10.type(s);
		toBottom();
	}

	/** @param {ClipboardEvent} e */
	function onpaste(e) {
		const text = e.clipboardData?.getData('text/plain');
		if (!text) return;
		e.preventDefault();
		const typed = text.replace(/\r?\n/g, '\r');
		pdp10.type(program?.caps ? typed.toUpperCase() : typed);
		toBottom();
	}

	/** @param {string} keys */
	function send(keys) {
		pdp10.type(keys);
		toBottom();
		focusConsole();
	}

	/** @param {import('../its-programs.js').ItsLine} line */
	function sendLine(line) {
		// A caps program (Adventure) knows only upper case, so the compass and words type it that way.
		const up = (/** @type {string} */ keys) => (program?.caps ? keys.toUpperCase() : keys);
		if (line.steps) pdp10.typeSteps(line.steps.map((s) => (s.keys ? { ...s, keys: up(s.keys) } : s)));
		else pdp10.type(up(line.keys ?? ''));
		toBottom();
		focusConsole();
	}

	/** Typing on the paper brings it back to the line being typed on, and it follows again. */
	function toBottom() {
		following = true;
		if (paper) paper.scrollTop = paper.scrollHeight;
		term?.toBottom();
	}

	/** A soundtrack button: the dance on, in this style. @param {import('@wwsff/cabinet/dance').Style} style */
	function playStyle(style) {
		if (!pdp10.dance.on) pdp10.dance.toggle();
		pdp10.dance.setStyle(style);
		focusConsole();
	}

	async function copyPaper() {
		await navigator.clipboard.writeText(pdp10.text);
		copied = true;
		setTimeout(() => (copied = false), 1500);
	}

	// The paper follows what is printed, unless the person has scrolled back to read.
	let following = true;
	$effect.pre(() => {
		void pdp10.lines;
		if (paper) following = paper.scrollHeight - paper.scrollTop - paper.clientHeight < 40;
		tick().then(() => {
			if (paper && following) paper.scrollTop = paper.scrollHeight;
		});
	});

	const bar = toolbar('pdp10');
	pageArrangement('pdp10', bar, shelf, outline);
	/** How the console is shown. */
	$effect(() => pagePart('pdp10:views', () => ({ view: pdp10.view }), (v) => (pdp10.view = v.view)));
	$effect(() => {
		/** @type {Record<string, import('svelte').Snippet<[boolean]>>} */
		const panels = { ddt: ddtPanel, macsyma: macsymaPanel, lisp: lispPanel, logo: logoPanel, emacs: emacsPanel, teco: tecoPanel, animal: animalPanel, doctor: doctorPanel, zork: zorkPanel, adventure: adventurePanel, haunt: hauntPanel, shrdlu: shrdluPanel, mud: mudPanel, monitor: monitorPanel };
		/** @type {Record<string, import('svelte').Snippet>} */
		const briefs = { ddt: ddtBrief, macsyma: macsymaBrief, lisp: lispBrief, logo: logoBrief, emacs: emacsBrief, teco: tecoBrief, animal: animalBrief, doctor: doctorBrief, zork: zorkBrief, adventure: adventureBrief, haunt: hauntBrief, shrdlu: shrdluBrief, mud: mudBrief, monitor: monitorBrief };
		const off = [
			bar.offer('restart', 'Start again', restartButton, 'control', ['pdp10-run']),
			bar.offer('speed', 'Speed', speedMenu, 'control', ['pdp10-run']),
			bar.offer('baud', "the console's baud rate", baudMenu, 'control', ['pdp10-console']),
			bar.offer('tty-view', 'Paper, glass or display', viewSwitch, 'control', ['pdp10-console']),
			bar.offer('tty-speak', 'Speak', speakToggle, 'control', ['pdp10-console']),
			bar.offer('tty-hush', 'Hush', hushButton, 'control', ['pdp10-console']),
			bar.offer('tty-bell', 'The bell', bellToggle, 'control', ['pdp10-console']),
			bar.offer('pdp10-switches', 'Data switches', switchesPanel, 'panel', ['pdp10-run'], switchesBrief),
			bar.offer('altmode', 'Altmode', altmodeKey, 'control', ['pdp10-programs', 'pdp10-prog-ddt']),
			bar.offer('ctrl-z', 'Control-Z', ctrlZKey, 'control', ['pdp10-programs', 'pdp10-prog-ddt']),
			bar.offer('ctrl-g', 'Control-G', ctrlGKey, 'control', ['pdp10-programs', 'pdp10-prog-ddt']),
			bar.offer('copy-paper', 'Copy the paper', copyButton, 'control', ['pdp10-run']),
			bar.offer('copy-screen', 'Copy screen and Copy clip', copyScreenButtons, 'control', ['pdp10-run']),
			bar.offer('readout', 'the speed readout', readout, 'control', ['pdp10-run']),
			bar.offer('pdp10-stats', 'Running', statsPanel, 'panel', ['pdp10-run'], statsBrief),
			bar.offer('pdp10-packs', 'The packs', packsPanel, 'panel', ['pdp10-disks']),
			...offered.map((p) => bar.offer(`prog-${p.id}`, p.title, panels[p.id], 'panel', ['pdp10-programs', `pdp10-prog-${p.id}`], briefs[p.id])),
			...(gameAbout ? [bar.offer(`about-${gameAbout.id}`, gameAbout.title, gamePanel, 'panel', ['pdp10-game'])] : [])
		];
		return () => off.forEach((f) => f());
	});

	const mb = (/** @type {number} */ n) => `${(n / 1e6).toFixed(1)} MB`;
	const tty = (/** @type {number | null} */ n) => (n === null ? '' : `T${n.toString(8).padStart(2, '0')}`);
	/** While the jobs table is up, which jobs have a Lisp or an MDL in them. */
	function watchWorlds() {
		pdp10.watch('jobs', { worlds: true });
		return () => pdp10.watch('jobs', null);
	}
	/** Every job, tree by tree, each under its superior. */
	const jobRows = $derived.by(() => {
		const all = pdp10.jobs;
		if (!all) return [];
		const byNumber = new Map(all.jobs.map((j) => [j.number, j]));
		const depth = (/** @type {import('@wwsff/cabinet/ka10').ItsJob} */ j) => {
			let d = 0;
			for (let k = j; k.superior !== null && d < 64; d++) {
				const up = byNumber.get(k.superior);
				if (!up) break;
				k = up;
			}
			return d;
		};
		return all.trees.flatMap((tree) =>
			tree.jobs.flatMap((n) => {
				const job = byNumber.get(n);
				return job ? [{ tree, job, depth: depth(job), typed: n === tree.current }] : [];
			})
		);
	});
	/** What SYSTAT's states mean: 6.03's S.MAC, its QUEUES, RWAITS and CODES. */
	const WAITS = /** @type {Record<string, string>} */ ({
		'^C': 'stopped at the monitor',
		CW: 'a command waits for core',
		RN: 'running',
		WS: 'I/O wait satisfied',
		TS: 'terminal I/O wait satisfied',
		DS: 'disk I/O wait satisfied',
		AU: 'waiting to alter a disk UFD',
		MQ: 'waiting for a monitor disk buffer',
		DA: 'waiting for disk space',
		CB: 'waiting for the disk core-block scan',
		D1: 'waiting for the DECtape control',
		D2: 'waiting for the second DECtape control',
		DC: 'waiting for the data control',
		CA: 'waiting for core to be locked',
		IO: 'I/O wait',
		TI: 'terminal I/O wait',
		DI: 'disk I/O wait',
		SL: 'sleeping',
		EW: 'event wait',
		NA: 'napping, a sleep under a second',
		JD: 'waiting for DAEMON',
		ST: 'stopped'
	});
	const jobsSummary = $derived.by(() => {
		if (system === 'tops10') {
			const jobs = pdp10.jobs10;
			if (!jobs) return pdp10.running ? 'TOPS-10 not up yet' : 'not running';
			const cty = jobs.find((j) => j.tty === 'CTY');
			return `${jobs.length} ${jobs.length === 1 ? 'job' : 'jobs'}${cty ? ` · the CTY's job ${cty.running ? 'runs' : 'stopped after'} ${cty.program || 'nothing yet'}` : ''}`;
		}
		const all = pdp10.jobs;
		if (!all) return pdp10.running ? 'ITS not up yet' : 'not running';
		const at = jobRows.find((r) => r.typed && r.tree.tty === 0);
		return `${all.jobs.length} jobs · ${all.trees.filter((t) => t.tty !== null).length} at terminals${at ? ` · the console types to ${at.job.jname}` : ''}`;
	});
	const s = $derived(pdp10.stats);
	const runSummary = $derived(
		pdp10.error
			? pdp10.error
			: pdp10.phase ||
					(pdp10.halt && !pdp10.running
						? `halted at ${pdp10.halt.pc}`
						: s
							? `${s.mips.toFixed(1)} MIPS · ${Math.floor(s.seconds)} s simulated · ${s.fast ? 'flat out' : 'real time'}`
							: 'not running yet')
	);
	// What the frames publish on their view menus: readouts of the KA10's state, the speeds as a dial.
	const runMenu = () => [
		{ label: runSummary || 'Starting', readout: true, about: 'What the KA10 is doing' },
		{
			label: 'Speed',
			about: 'How fast the KA10 runs',
			ordered: true,
			items: RATES.map((r) => ({ label: `${r.label ?? `${r.rate}×`}${r.rate === pdp10.rate ? ' ✓' : ''}`, about: r.title, run: () => pdp10.setRate(r.rate) }))
		},
		{ label: `Zoom${pdp10.zoom ? ' ✓' : ''}`, about: ZOOM_TIP, run: () => pdp10.toggleZoom() },
		{ label: 'Start again', about: `Start ${pdp10.title || entry.title} again from the tape: everything ITS wrote is gone`, run: restart }
	];
	const disksMenu = () => [{ label: disksSummary, readout: true, about: 'The four RP03 packs, fetched a chunk at a time as ITS reads them' }];
	const disksSummary = $derived(
		tape ? 'no packs: a tape on the bare machine' : s ? `${mb(s.packs.reduce((n, p) => n + p.bytes, 0))} fetched · ${s.packs.reduce((n, p) => n + p.dirty, 0)} blocks changed` : 'not read yet'
	);
	const PDP10_DOC = 'https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/PDP10.md';
	/** What the halves switch has handed the SIMH port since the start, by opcode. */
	const handedOver = $derived.by(() => {
		const handed = s?.coprocessed ?? [];
		if (!handed.length) return 'idle: the halves switch runs every instruction itself';
		const total = handed.reduce((n, [, c]) => n + c, 0);
		return `the halves switch's coprocessor: ${total.toLocaleString('en')} instructions so far (${handed.map(([op, c]) => `${disassemble10(op * 2 ** 27).name ?? op.toString(8)} ${c.toLocaleString('en')}`).join(', ')})`;
	});
	/** The KA10 has no sea yet, so its dump is the rungs, the worker's last stats and the snapshot. */
	const korzDumpRoots = () => [
		{
			id: 'rungs',
			label: 'Rungs',
			text: [
				`SIMH port (Ka10): the reference; on this page ${pdp10.stats ? handedOver : "the halves switch's coprocessor"}`,
				'Halves switch (Ka10Halves): runs the KA10',
				'Korz sea: not built (PDP10.md, the KA10 as a sea)'
			].join('\n')
		},
		{ id: 'stats', label: 'Stats', note: 'the worker’s last report', text: JSON.stringify(pdp10.stats, (_, v) => (typeof v === 'bigint' ? v.toString() : v), 2) ?? 'null' }
	];

	/** The data switches as a music seed, an entry's `switches:`, in its RUNS.yml. */
	const seed = {
		machine: 'pdp10',
		where: "an entry's RUNS.yml in packages/cabinet/machine-room/",
		text: () => `switches: "${dataSwitchesSeedText(pdp10.switches)}"`,
		digits: () => dataSwitchesSeedText(pdp10.switches),
		/** @param {string} text */
		paste: (text) => {
			const word = dataSwitchesSeedWord(text);
			if (word === null) return false;
			pdp10.setSwitches(word);
			return true;
		}
	};
	// Never switch 0: ITS stops in DDT while it is up.
	/** Set the data switches at random, all but switch 0, which would stop ITS in DDT. */
	const jiggle = () => pdp10.setSwitches(Math.floor(Math.random() * 2 ** 35));
	const VIEW_ICONS = { paper: '📜', glass: '🖥', display: '📺' };
	/** On the display, the motion keys as EMACS takes them: Control-P, N, B, F, A, E, V, and Altmode V. On paper they scroll the paper; on glass they do nothing. @type {Record<string, string>} */
	const MOTION = { ArrowUp: '\x10', ArrowDown: '\x0e', ArrowLeft: '\x02', ArrowRight: '\x06', Home: '\x01', End: '\x05', PageDown: '\x16', PageUp: '\x1bv' };
	const DRAW = ' Press its top half to put it up, its bottom half down; drag across the switches to draw them that way.';
	const drawing = switchDrawing({ on: (bit) => pdp10.switchOn(bit), set: (bit, on) => void (pdp10.switchOn(bit) !== on && pdp10.flip(bit)) });

	onMount(() => consolePorts.add('pdp10', 'tty', pdp10.tty));
	onMount(() => {
		pdp10.start(entry, values);
		focusConsole();
		return () => pdp10.stop();
	});
</script>

{#snippet restartButton(compact = false)}
	<button aria-label="Start again" title="Start {pdp10.title || entry.title} again from the tape: everything ITS wrote is gone" onclick={restart}>{compact ? '⏻' : '⏻ Start again'}</button>
{/snippet}

{#snippet speedMenu(compact = false)}
	<span class="speed">
		{#if !compact}<span>Speed</span>{/if}
		<RateSlider label="The KA10's speed, slowest to fastest" rates={RATES} index={Math.max(0, RATES.findIndex((r) => r.rate === pdp10.rate))} onpick={(i) => pdp10.setRate(RATES[i]?.rate ?? 1)} />
		<label title={ZOOM_TIP}><input type="checkbox" checked={pdp10.zoom} onchange={() => pdp10.toggleZoom()} /> Zoom</label>
	</span>
{/snippet}

{#snippet baudMenu(compact = false)}
	<label title="How fast the console prints, on this page's clock, whatever speed the KA10 runs at. {BAUDS.find((b) => b.baud === pdp10.baud)?.title}.">
		{compact ? '⌨' : 'Console'}
		<select aria-label="How fast the console prints" value={pdp10.baud} onchange={(e) => pdp10.setBaud(Number(e.currentTarget.value))}>
			{#each BAUDS as b (b.baud)}<option value={b.baud} title={b.title}>{b.label}</option>{/each}
		</select>
	</label>
	<button
		class="flush"
		aria-label="Print what is waiting"
		disabled={!pdp10.waiting}
		title={pdp10.waiting ? `${pdp10.waiting.toLocaleString()} characters ITS has sent are waiting to print: print them all now` : 'Nothing is waiting to print'}
		onclick={() => pdp10.flush()}>⏩</button
	>
{/snippet}

{#snippet viewSwitch(compact = false)}
	<span class="views" role="group" aria-label="The console: paper, glass or a display">
		{#each VIEWS as v (v.id)}
			<button aria-pressed={pdp10.view === v.id} aria-label={v.label} class={{ on: pdp10.view === v.id }} title={v.title} onclick={() => pdp10.setView(v.id)}
				>{VIEW_ICONS[v.id]}{compact ? '' : ` ${v.label}`}</button
			>
		{/each}
	</span>
{/snippet}

{#snippet hushButton(compact = false)}
	<button aria-label="Hush" title="Hush: stop talking now and drop what was waiting to be read. Speak stays on for what ITS prints next." onclick={() => pdp10.voice.hush()}>🤫{compact ? '' : ' Hush'}</button>
{/snippet}

{#snippet speakToggle(compact = false)}
	<button
		aria-pressed={pdp10.voice.speak}
		aria-label="Speak"
		class={{ on: pdp10.voice.speak }}
		title={pdp10.voice.speak
			? 'Speaking: what ITS prints is read aloud when it pauses, not the echo of what you type. Click to stop.'
			: 'Speak: read aloud what ITS prints, when it pauses. Screen readers hear it either way.'}
		onclick={() => pdp10.voice.setSpeak(!pdp10.voice.speak)}>{pdp10.voice.speak ? '🗣' : '🤐'}{compact ? '' : ' Speak'}</button
	>
{/snippet}

{#snippet bellToggle(compact = false)}
	<button
		aria-pressed={!pdp10.bellMuted}
		aria-label="Bell"
		class={{ ringing: pdp10.ringing }}
		title={pdp10.bellMuted ? 'The bell is muted: Control-G only flashes. Click to hear it.' : "The bell: Control-G rings a Model 33's bell. Click to mute it."}
		onclick={() => pdp10.muteBell(!pdp10.bellMuted)}>{pdp10.bellMuted ? '🔕' : '🔔'}{compact ? '' : ' Bell'}</button
	>
{/snippet}

{#snippet switchesPanel()}
	<div class="switches" role="group" aria-label="The 36 data switches, bit 0 at the left">
		{#each Array.from({ length: 12 }, (_, g) => g) as g (g)}
			<span class="triad">
				{#each [0, 1, 2] as k (k)}
					{@const bit = g * 3 + k}
					{@const on = pdp10.switchOn(bit)}
					<button
						class={['switch', { on }]}
						aria-pressed={on}
						aria-label="Data switch {bit}"
						title={bit === 0
							? `Data switch 0: ${on ? 'up' : 'down'}. ITS looks at it on every clock tick and, while it is up, stops in DDT (SWITCH 0 IS UP; put it down, then Altmode P goes on). The jiggle leaves it alone, and a boot puts it down.${DRAW}`
							: `Data switch ${bit}: ${on ? 'up' : 'down'}. A program reads the switches with .RDSW; the bus dance's music turns on them.${DRAW}`}
						data-switch={bit}
						onpointerdown={(e) => drawing.down(e, bit)}
						onclick={(e) => drawing.click(e, bit)}
					></button>
				{/each}
			</span>
		{/each}
		<code class="octal" title="The switches in octal, bit 0 first">{dataSwitchesSeedText(pdp10.switches).slice(2)}</code>
	</div>
{/snippet}

{#snippet altmodeKey(compact = false)}
	<button aria-label="Altmode" title="Altmode, the Escape key: DDT's command character" onclick={() => send('\x1b')}>{compact ? 'Alt' : 'Altmode'}</button>
{/snippet}

{#snippet ctrlZKey(compact = false)}
	<button aria-label="Control-Z, back to DDT" title="Control-Z: stop the program and go back to DDT" onclick={() => send('\x1a')}>{compact ? '^Z' : '^Z Back to DDT'}</button>
{/snippet}

{#snippet ctrlGKey(compact = false)}
	<button aria-label="Control-G, quit" title="Control-G: quit what Lisp or MACSYMA is doing, back to its prompt" onclick={() => send('\x07')}>{compact ? '^G' : '^G Quit'}</button>
{/snippet}

{#snippet copyScreenButtons(compact = false)}
	<ScreenCopy screens={copyScreens} {compact} />
{/snippet}

{#snippet copyButton(compact = false)}
	<button aria-label={copied ? 'Copied' : 'Copy the paper'} title="Copy everything on the paper as text" onclick={copyPaper}>{copied ? '✓' : compact ? '📋' : '📋 Copy the paper'}</button>
{/snippet}

{#snippet readout()}
	<span class="readout" title="Millions of instructions a second, and whether it is running flat out or at a KA10's own pace">
		{#if s}{s.mips.toFixed(1)} MIPS {s.fast ? '⏩' : '▶'}{:else}–{/if}
	</span>
{/snippet}

{#snippet statsPanel()}
	<dl class="facts">
		<dt>Doing</dt>
		<dd>{pdp10.phase || (pdp10.running ? 'Running' : pdp10.halt ? 'Halted' : 'Stopped')}</dd>
		{#if s}
			<dt>PC</dt>
			<dd>{s.pc.toString(8).padStart(6, '0')}</dd>
			<dt>Instructions</dt>
			<dd>{s.instructions.toLocaleString()}</dd>
			<dt>Simulated</dt>
			<dd>{s.seconds.toFixed(1)} s</dd>
			<dt>Speed</dt>
			<dd>{s.mips.toFixed(2)} MIPS, {s.fast ? 'flat out' : 'real time'}</dd>
		{/if}
	</dl>
{/snippet}

{#snippet packsPanel()}
	{#if tape}
		<p class="note">This entry runs a paper tape on the bare machine; the packs are not attached.</p>
		{#if pdp10.halt}
			<p class={['verdict', pdp10.halt.pass ? 'pass' : 'fail']}>
				Halted at {pdp10.halt.pc}: {pdp10.halt.pass ? 'pass' : `fail, it passes by halting at ${entry.runs?.pass}`}.
			</p>
		{/if}
		<p class="note">
			HHTEST is the ITS build's test of the "hack hack" for 340 display interrupts, punched on paper tape. It passes by halting at 201.
			{#if its}<a href={launchUrl(its, {}, { base: CATALOG_BASE })}>Boot ITS</a>{/if}
		</p>
	{:else}
		<table class="packs">
			<thead><tr><th>Unit</th><th>Pack</th><th>Chunks</th><th>Fetched</th><th>Changed</th></tr></thead>
			<tbody>
				{#each packNames as name, u (name)}
					{@const p = s?.packs[u]}
					<tr><td>{u}</td><td>{name}</td><td>{p?.chunks ?? 0}</td><td>{mb(p?.bytes ?? 0)}</td><td>{p?.dirty ?? 0} blocks</td></tr>
				{/each}
			</tbody>
		</table>
		{#if s}<p class="note">The RP10 has read {s.reads.toLocaleString()} times and written {s.writes.toLocaleString()}.</p>{/if}
	{/if}
{/snippet}

{#snippet lineButton(/** @type {import('../its-programs.js').ItsLine} */ line)}
	<button class="typed" title="Type {line.title.toLowerCase()}" onclick={() => sendLine(line)}>{line.label}</button>
{/snippet}

{#snippet programPanel(/** @type {import('../its-programs.js').ItsProgram} */ p)}
	{@const run = runLine(p)}
	<div class="program">
		<p class="note">{p.about}</p>
		{#if p.see?.length}
			<p class="note">
				{#each p.see as s (s.url)}<a class="see" href={s.url} target="_blank" rel="noopener noreferrer" data-view data-name={s.label} data-about={s.title} title="{s.title}. Opens in the viewer; ⌘-click for a new tab."><span aria-hidden="true">📍</span> {s.label}</a> {/each}
			</p>
		{/if}
		<dl class="ends">
			{#if run}<dt>Start</dt><dd>{@render lineButton(run)}</dd>{/if}
			<dt>{p.id === 'ddt' || p.id === 'monitor' ? 'Log out' : 'Quit'}</dt>
			<dd>{@render lineButton(p.quit)} <span class="what">{p.quit.title}</span></dd>
		</dl>
		{#if p.play && p.id === mine && !playing}
			<p class="note">The directions and the words come once you are in: {p.title} asks who you are first.</p>
		{:else}
			{#if p.compass}
				<div class="rose" role="group" aria-label="Directions">
					{#each COMPASS.filter((d) => p.compass === true || (Array.isArray(p.compass) && p.compass.includes(d.keys.trim()))) as dir (dir.label)}
						<button class="typed" style:grid-area={dir.area} aria-label={dir.title} title={dir.title} onclick={() => sendLine(dir)}>{dir.label}</button>
					{/each}
				</div>
			{/if}
			{#each p.words ?? [] as group (group.title)}
				<p class="words"><b>{group.title}</b> {#each group.lines as line (line.label)}{@render lineButton(line)} {/each}</p>
			{/each}
		{/if}
		{#if p.styles?.length}
			<p class="words" role="group" aria-label="Music">
				<b>Music</b>
				<button
					aria-pressed={pdp10.dance.on}
					class={{ on: pdp10.dance.on }}
					title={pdp10.dance.on ? 'The bus dance is playing the game: click to stop it' : 'Play the bus dance under the game: each room its tune, fights tense, points a fanfare'}
					onclick={() => {
						pdp10.dance.toggle();
						focusConsole();
					}}>♫ Music</button
				>
				{#each p.styles as id (id)}
					{@const style = STYLES.find((x) => x.id === id)}
					<button aria-pressed={pdp10.dance.on && pdp10.dance.style === id} class={{ on: pdp10.dance.on && pdp10.dance.style === id }} title={style?.title} onclick={() => playStyle(id)}>{style?.label ?? id}</button>
				{/each}
			</p>
		{/if}
		{#if p.lines.length}
			<ol class="lines">
				{#each p.lines as line (line.label)}
					<li>{@render lineButton(line)} <span class="what">{line.title}</span></li>
				{/each}
			</ol>
		{/if}
	</div>
{/snippet}

{#snippet programBrief(/** @type {import('../its-programs.js').ItsProgram} */ p)}
	{@const run = runLine(p)}
	{#if run}{@render lineButton(run)}{/if}{@render lineButton(p.quit)}
{/snippet}
{#snippet ddtBrief()}{@render programBrief(byId('ddt'))}{/snippet}
{#snippet macsymaBrief()}{@render programBrief(byId('macsyma'))}{/snippet}
{#snippet lispBrief()}{@render programBrief(byId('lisp'))}{/snippet}
{#snippet logoBrief()}{@render programBrief(byId('logo'))}{/snippet}
{#snippet emacsBrief()}{@render programBrief(byId('emacs'))}{/snippet}
{#snippet tecoBrief()}{@render programBrief(byId('teco'))}{/snippet}
{#snippet animalBrief()}{@render programBrief(byId('animal'))}{/snippet}
{#snippet doctorBrief()}{@render programBrief(byId('doctor'))}{/snippet}
{#snippet zorkBrief()}{@render programBrief(byId('zork'))}{/snippet}
{#snippet adventureBrief()}{@render programBrief(byId('adventure'))}{/snippet}
{#snippet hauntBrief()}{@render programBrief(byId('haunt'))}{/snippet}
{#snippet shrdluBrief()}{@render programBrief(byId('shrdlu'))}{/snippet}
{#snippet mudBrief()}{@render programBrief(byId('mud'))}{/snippet}
{#snippet monitorBrief()}{@render programBrief(byId('monitor'))}{/snippet}
{#snippet switchesBrief()}
	<code title="The data switches in octal, bit 0 first">{dataSwitchesSeedText(pdp10.switches).slice(2)}</code>
	<button aria-label="Jiggle" title="Jiggle: set the data switches at random, which twists the music" onclick={jiggle}>🎲</button>
{/snippet}
{#snippet statsBrief()}
	<span>{pdp10.phase || (pdp10.running ? 'Running' : pdp10.halt ? 'Halted' : 'Stopped')}</span>{@render readout()}
{/snippet}

{#snippet ddtPanel()}{@render programPanel(byId('ddt'))}{/snippet}
{#snippet emacsPanel()}{@render programPanel(byId('emacs'))}{/snippet}
{#snippet tecoPanel()}{@render programPanel(byId('teco'))}{/snippet}
{#snippet animalPanel()}{@render programPanel(byId('animal'))}{/snippet}
{#snippet doctorPanel()}{@render programPanel(byId('doctor'))}{/snippet}
{#snippet macsymaPanel()}{@render programPanel(byId('macsyma'))}{/snippet}
{#snippet lispPanel()}{@render programPanel(byId('lisp'))}{/snippet}
{#snippet logoPanel()}{@render programPanel(byId('logo'))}{/snippet}
{#snippet zorkPanel()}{@render programPanel(byId('zork'))}{/snippet}
{#snippet adventurePanel()}{@render programPanel(byId('adventure'))}{/snippet}
{#snippet hauntPanel()}{@render programPanel(byId('haunt'))}{/snippet}
{#snippet shrdluPanel()}{@render programPanel(byId('shrdlu'))}{/snippet}
{#snippet mudPanel()}{@render programPanel(byId('mud'))}{/snippet}
{#snippet monitorPanel()}{@render programPanel(byId('monitor'))}{/snippet}

{#snippet programsNode()}
	<Outline
		id="pdp10-programs"
		move={moveNode}
		title={system === 'tops10' ? 'TOPS-10 Programs: what to type' : 'ITS Commands and Programs: what to type'}
		hint="{SYSTEM_NAMES[system]}'s programs and lines to type into them; a button types its line on the console"
		opened={!tape}
		bind:open={programsOpen}
	>
		{#if system === 'its'}<div class="row keys"><Pinnable {bar} id="altmode" /><Pinnable {bar} id="ctrl-z" /><Pinnable {bar} id="ctrl-g" /></div>{/if}
		{#each programs as p (p.id)}
			<Outline id="pdp10-prog-{p.id}" title={p.title} hint={p.about} opened={p.id === mine} bind:open={opens[p.id]} pin={{ bar, id: `prog-${p.id}` }}>
				{@render bar.controls.get(`prog-${p.id}`)?.render(false)}
			</Outline>
		{/each}
		{#if wholeEntry}<p class="note">{SYSTEM_NAMES[system]}'s other programs are on its own page: <a href={launchUrl(wholeEntry, {}, { base: CATALOG_BASE })}>{wholeEntry.title}</a></p>{/if}
	</Outline>
{/snippet}

{#snippet gamePanel()}{#if gameAbout}<GameAbout about={gameAbout} />{/if}{/snippet}

{#snippet gameNode()}
	{#if gameAbout}
		<Outline id="pdp10-game" move={moveNode} title={gameAbout.title} hint="Its history, where it came from, and songs about it; each link opens in the viewer" opened pin={{ bar, id: `about-${gameAbout.id}` }}>
			{@render bar.controls.get(`about-${gameAbout.id}`)?.render(false)}
		</Outline>
	{/if}
{/snippet}

{#snippet runNode()}
	<Outline id="pdp10-run" icon="⚙️" menu={runMenu} move={moveNode} title="Run: the KA10" hint="Starting again, how fast it runs, and what it has done" summary={runSummary} pin={{ bar, id: 'pdp10-stats' }}>
		<div class="row"><Pinnable {bar} id="restart" /><Pinnable {bar} id="speed" /><Pinnable {bar} id="copy-paper" /><Pinnable {bar} id="copy-screen" /><Pinnable {bar} id="readout" /></div>
		{@render statsPanel()}
		<Outline id="pdp10-switches-node" title="Data Switches" hint="The console's 36 data switches: a program reads them with .RDSW, and the bus dance's music turns on them" summary={dataSwitchesSeedText(pdp10.switches)} pin={{ bar, id: 'pdp10-switches' }}>
			{@render switchesPanel()}
		</Outline>
		<p class="note">
			The cabinet's KA10 runs many times faster than a real one, and ITS spends most of a boot waiting out its own timeouts, so Zoom runs flat out while the
			console is busy and at the speed set once it has been quiet, so an idle ITS doesn't keep a core busy. In MUD, whose monsters move on the machine's
			clock, Zoom hurries only your typing. Whatever the speed, while the program you're typing to waits for you, the machine's clock keeps to
			yours, so anything it times (ANIMAL reminds you to end with a period after eleven seconds) takes as long as it says.
		</p>

	</Outline>
{/snippet}

{#snippet memNode()}
	<Outline
		id="pdp10-mem"
		move={moveNode}
		title="Memory"
		hint="The KA10's core as the Apple's memory node shows RAM: each word disassembled or as halves, SIXBIT and ASCII, named by ITS's symbols, and the accumulators"
		summary={pdp10.mem ? `PC ${pdp10.mem.pc.toString(8).padStart(6, '0')}${pdp10.mem.pcUser ? ' (job)' : ''}` : pdp10.running ? '' : 'not running'}
		resize
	>
		{#if pdp10.running}
			<Pdp10Memory />
		{:else}
			<p class="note">The KA10 is not running.</p>
		{/if}
	</Outline>
{/snippet}

{#snippet jobsNode()}
	{#if !tape}
		<Outline
			id="pdp10-jobs"
			move={moveNode}
			title="Jobs"
			name={system === 'its' ? PEEK : undefined}
			shortName={system === 'its' ? 'PEEK' : undefined}
			hint={system === 'its'
				? "ITS's jobs, read out of core every half second as PEEK reads them: each user's tree of jobs, the one its terminal is given to, and whether it runs, waits or is stopped"
				: "TOPS-10's jobs, read out of core every half second through the tables GETTAB serves, as SYSTAT reads them: who is logged in, on which terminal, running what, in which state"}
			summary={jobsSummary}
		>
			{#if system === 'its' && pdp10.jobs}
				<table class="packs jobs" {@attach watchWorlds}>
					<thead><tr><th>Job</th><th>User</th><th>Name</th><th>Terminal</th><th>State</th><th>PC</th><th>Inside</th></tr></thead>
					<tbody>
						{#each jobRows as r (r.job.number)}
							{@const world = pdp10.worlds.find((w) => w.job === r.job.number)}
							<tr class:typed={r.typed}>
								<td>{r.job.number.toString(8)}</td>
								<td>{r.depth ? '' : r.job.uname}</td>
								<td style:padding-left="{r.depth}em">{r.job.jname}</td>
								<td>{r.typed ? `${tty(r.tree.tty)}, typed to` : r.depth ? '' : r.tree.disowned ? 'disowned' : r.tree.tty === null ? '' : tty(r.tree.tty)}</td>
								<td>{r.job.state === 'blocked' ? 'waiting' : r.job.state}</td>
								<td>{r.job.pc.toString(8).padStart(6, '0')} {r.job.userMode ? 'job' : 'ITS'}</td>
								<td>{#if world}<JobPie {world} zork={mine === 'zork' && world.jname === 'ZORK'} />{/if}</td>
							</tr>
						{/each}
					</tbody>
				</table>
				<p class="note">Job numbers and PCs are octal, as ITS prints them. T00 is the console. A job waiting is in a system call, most often for a key. One with a Lisp or an MDL inside has a 🥧, or a right press on its row, that opens its data.</p>
			{:else if system === 'tops10' && pdp10.jobs10}
				<table class="packs jobs">
					<thead><tr><th>Job</th><th>Who</th><th>Program</th><th>Terminal</th><th>State</th></tr></thead>
					<tbody>
						{#each pdp10.jobs10 as j (j.number)}
							<tr class:typed={j.running}>
								<td>{j.number}</td>
								<td>{j.loggedIn ? `[${j.ppn[0].toString(8)},${j.ppn[1].toString(8)}]` : 'not logged in'}</td>
								<td>{j.program}</td>
								<td>{j.tty ?? 'detached'}</td>
								<td>{j.state} <span class="why">{WAITS[j.state] ?? ''}</span></td>
							</tr>
						{/each}
					</tbody>
				</table>
				<p class="note">The states are SYSTAT's: TOPS-10's own two-letter names for what each job waits for. [100,100] is MUD's account; the CTY is the console.</p>
			{:else}
				<p class="note">{pdp10.running ? `${SYSTEM_NAMES[system]} has not come up yet.` : 'The KA10 is not running.'}</p>
			{/if}
		</Outline>
	{/if}
{/snippet}

{#snippet consoleNode()}
	<Outline
		id="pdp10-console"
		menu={() => term?.menu() ?? []}
		move={moveNode}
		title="Console"
		hint="The console: paper, a glass screen or a display, how fast it prints, speaking, the bell"
		summary="{VIEWS.find((v) => v.id === pdp10.view)?.label} · {BAUDS.find((b) => b.baud === pdp10.baud)?.label}{pdp10.voice.speak ? ' · speaking' : ''}"
	>
		<div class="row"><Pinnable {bar} id="tty-view" /><Pinnable {bar} id="baud" />{@render speakToggle(false)}<Pinnable {bar} id="tty-hush" /><Pinnable {bar} id="tty-bell" /></div>
		<p class="note">
			<label title="ITS's system job types LOGIN, GUNNER, DRAGON, the time and the like on its console. Off, the page sets SYSCN to -1 once ITS is up, and the system job's log goes to the null device."
				><input type="checkbox" checked={pdp10.systemLog} onchange={(e) => pdp10.setSystemLog(e.currentTarget.checked)} /> System log on the console</label
			>
			<label
				title="GUNNER, ITS's idle killer, warns and then logs out a user idle for 30 minutes of ITS's clock, which at full speed is seconds. Off, the page keeps the console's time of last input (TTITM) current once a second, so GUNNER never finds it idle."
				><input type="checkbox" checked={pdp10.idleLogout} onchange={(e) => pdp10.setIdleLogout(e.currentTarget.checked)} /> GUNNER logs out an idle console</label
			>
		</p>
		{#if pdp10.voice.speak}
			{#if playCast}<CastVoices cast={playCast} />{:else}<div class="row"><VoicePicker /><VoiceTone /></div>{/if}
		{/if}
		{#if system === 'its' && pdp10.running && pdp10.told && pdp10.told !== pdp10.view}
			<p class="note">
				ITS still thinks the console is {VIEWS.find((v) => v.id === pdp10.told)?.label.toLowerCase()}.
				<button title="Type {TCTYP[pdp10.view]} at DDT, to tell ITS" onclick={() => pdp10.tell()}>Tell ITS: {TCTYP[pdp10.view]}</button>
				Type it at DDT's star, not inside a program.
			</p>
		{/if}
		{#if system === 'tops10'}
			<p class="note">
				TOPS-10 is told nothing about the console but <code>TTY NO CRLF</code>, so it leaves MUD's lines where MUD breaks them. The baud rate is the
				console's own, on this page's clock.
			</p>
		{/if}
		<p class="note" hidden={system !== 'its'}>
			ITS knows its console as a printing terminal. On glass the page tells it <code>:tctyp glass</code>, so rubouts erase and a long listing stops at
			--More-- for each screenful of 24 lines: Space for more, Rubout to stop. As a display the page tells it <code>{TCTYP.display}</code>, a software
			terminal: ITS sends its own display codes, to move the cursor, clear, and insert and delete lines and characters, and the page draws them on an 80 by
			24 screen, as a SUPDUP terminal does. Screen editors work there, the screen scrolls a line at a time at the bottom, and a long listing stops at
			--More--. The baud rate is the console's own, on this page's clock: ITS sends at the
			KA10's speed and what it sent ahead waits to print. What prints is announced to screen readers, and with Speak on it is read aloud.
		</p>
	</Outline>
{/snippet}

{#snippet danceNode(away = false)}
	<DancePanel {away} id="pdp10" move={moveNode} dance={pdp10.dance} twist {jiggle} {seed} speech="tty-speak" />
{/snippet}

{#snippet disksNode()}
	<Outline id="pdp10-disks" icon="💾" menu={disksMenu} move={moveNode} title="Disks: the four RP03 packs" hint="The packs {SYSTEM_NAMES[system]} boots from, fetched a chunk at a time as it reads them" summary={disksSummary} pin={{ bar, id: 'pdp10-packs' }}>
		{@render packsPanel()}
		<p class="note">
			{#if system === 'tops10'}
				The packs are DEC's TOPS-10 6.03 for the KA10, DSKB0 to 3, 82 MB each, with MUD built on them under SIMH from its 1986 sources (packages/cabinet/tops10/README.md).
			{:else}
				The packs are the PDP-10/its project's build, 82.5 MB each.
			{/if}
			The page fetches the chunks a boot needs first, then any other chunk when the system reads it. What it writes stays in this tab: starting again or reloading
			goes back to the packs as built, unless a snapshot saved it.
		</p>
	</Outline>
{/snippet}

{#snippet korzNode()}
	<Outline
		id="pdp10-korz"
		move={moveNode}
		title="Korz: the emulator, its rungs and the sea to come"
		hint="Which emulator runs the KA10, the SIMH port it is checked against and hands anything it can't do to, and the Korz sea planned for it, which is not built yet. Read-only."
		summary="the halves switch, in a worker"
	>
		<table class="packs rungs">
			<thead><tr><th>Rung</th><th>What it is</th><th>On this page</th></tr></thead>
			<tbody>
				<tr>
					<td>SIMH port<br /><code>Ka10</code></td>
					<td>SIMH's <code>kx10_cpu.c</code>, its KA10 and ITS paths, ported line for line to TypeScript, with its words as BigInts as SIMH's are 64-bit integers. The reference the rungs above it are checked against.</td>
					<td>{pdp10.stats ? handedOver : "the halves switch's coprocessor, for what it doesn't run itself"}</td>
				</tr>
				<tr class="running">
					<td>Halves switch<br /><code>Ka10Halves</code></td>
					<td>Written by hand: words as numbers below 2<sup>36</sup>, core as two arrays of 18-bit halves, the layout the Korz rungs will use. Its floating point is a plug-in unit, <code>exact</code>, SIMH's algorithm in plain numbers.</td>
					<td>runs the KA10</td>
				</tr>
				<tr>
					<td>Korz sea</td>
					<td>The instruction set as slots on selectors (<code>read</code>, <code>write</code>, <code>ea</code>, <code>exec</code>, <code>skip</code>, <code>jump</code>, <code>io</code>, <code>uuo</code>), each opcode family's choices a dimension: which half goes where, a boolean's truth table, a test's mask and skip. The resolver would write the 512-entry opcode table from them, as it writes the PDP-7's.</td>
					<td>not built</td>
				</tr>
			</tbody>
		</table>
		<p class="note">
			The two switches run in lockstep in the cabinet's tests and scripts, compared after every instruction, and agree for 40 million instructions through ITS's boot and
			logins; that runs in Node, not on this page. The Apple's and the PDP-7's Korz nodes browse their seas; the KA10 has nothing to browse until its sea is built.
			<a href="{PDP10_DOC}#the-halves-switch-runs-in-lockstep" target="_blank" rel="noopener noreferrer" data-view data-name="PDP10.md: the halves switch runs in lockstep"
				>The lockstep</a
			>
			and
			<a href="{PDP10_DOC}#the-ka10-as-a-sea" target="_blank" rel="noopener noreferrer" data-view data-name="PDP10.md: the KA10 as a sea">the sea's plan</a> open in the viewer.
		</p>
		<p><KorzDump machine="ka10" roots={korzDumpRoots} info={() => ({ system: snapOf, running: !!pdp10.stats })} snapshot={pdp10.stats ? () => pdp10.snapshot() : null} /></p>
	</Outline>
{/snippet}

{#snippet tapeNode()}
	<Outline id="pdp10-tape" icon="📼" move={moveNode} title="Record and replay" hint="Record what you do to the machine and this page, and play it back" summary={pdp10.tape.mode === 'recording' ? 'recording' : pdp10.tape.mode === 'playing' ? 'replaying' : ''}>
		<TapePanel tape={pdp10.tape} cartridge="pdp10-{snapOf}" entry={entry.id} name="{entry.title} recording" live={!!pdp10.stats} />
	</Outline>
{/snippet}

{#snippet snapsNode()}
	<Outline
		id="pdp10-snaps"
		move={moveNode}
		title="Snapshots"
		hint="Save the KA10 as it is now, core, devices, what it wrote to the packs and the paper, and come back to it later: load, rename, replace, delete, download, upload"
		summary={snapOf === 'tape' ? 'of the bare KA10' : `of ${SYSTEM_NAMES[snapOf]}`}
	>
		<SnapshotsPanel
			cartridge="pdp10-{snapOf}"
			entry={entry.id}
			label={snapOf === 'tape' ? 'the bare KA10' : SYSTEM_NAMES[snapOf]}
			live={!!pdp10.stats}
			take={() => pdp10.snapshot()}
			put={(files) => pdp10.restore(files)}
			picture={async () => ['PICTURE.svg', new TextEncoder().encode(paperSvg(pdp10.lines))]}
		/>
		<p class="note">
			A snapshot loads into {snapOf === 'tape' ? 'the bare machine' : `${SYSTEM_NAMES[snapOf]} on the same packs`}, once it has started; any {snapOf === 'tape' ? 'tape entry' : `${SYSTEM_NAMES[snapOf]} entry`}
			can load it. The packs aren't in it, only the blocks written to them: a snapshot is core, 8 MB, and those blocks, a KB each, and the zip is a fraction of that. The glass
			screen comes back as the paper's last lines and the display blank; ^L redraws them. ITS says it was revived: the date it reads is the real one, and it has moved on.
		</p>
	</Outline>
{/snippet}

{#snippet prefsNode()}
	<Outline id="pdp10-prefs" icon="🔧" move={moveNode} title="Machine Room Preferences" hint="Back to how this page first came: the toolbar, or everything the page keeps in this browser">
		<PagePrefs {bar} keys={PREF_KEYS} pies="pdp10-pies" />
		<EasterEggs />
	</Outline>
{/snippet}

{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine="pdp10" move={moveNode} />
{/snippet}

<svelte:window onkeydown={onwindowkey} onpointermove={drawing.move} onpointerup={drawing.up} onpointercancel={drawing.up} />

<section class="pdp10" aria-label="The PDP-10">
	<div class="console">
		<!-- The machine's screens, side by side: one target for pointer lock, as on the SPARCstation, if a screen here ever wants it. The console shows one view at a time: paper, glass or display. -->
		<div class="screens">
		{#if pdp10.view === 'glass'}
			<div
				class={['glass', { ringing: pdp10.ringing }]}
				style:height={height === null ? null : `${height}px`}
				bind:this={paper}
				tabindex="0"
				role="textbox"
				aria-multiline="true"
				data-keep-focus
				aria-label="The console as a glass teletype: click here and type"
				{onkeydown}
				{onpaste}
				{onpointerup}
				onfocus={() => (focused = true)}
				onblur={() => (focused = false)}
			>
				{#each pdp10.glass.lines as line, r (r)}
					{@const col = pdp10.glass.col}
					<div class="line">
						{#if r === pdp10.glass.row}{line.slice(0, col).padEnd(col)}<span class="cursor">{line[col] ?? ' '}</span>{line.slice(col + 1)}{:else}{line}{/if}
					</div>
				{/each}
			</div>
		{:else if pdp10.view === 'display'}
			<div
				class={['glass', 'display', { ringing: pdp10.ringing }]}
				style:height={height === null ? null : `${height}px`}
				bind:this={paper}
				tabindex="0"
				role="textbox"
				aria-multiline="true"
				data-keep-focus
				aria-label="The console as a display terminal: click here and type"
				{onkeydown}
				{onpaste}
				{onpointerup}
				onfocus={() => (focused = true)}
				onblur={() => (focused = false)}
			>
				{#each pdp10.display.runs as runs, r (r)}
					<div class="line">{#each runs as run, i (i)}<span class={{ inverse: run.inverse, cursor: run.cursor }}>{run.text}</span>{/each}</div>
				{/each}
			</div>
		{:else}
			<div class="term" bind:this={termBox} onfocusin={() => (focused = true)} onfocusout={() => (focused = false)}>
				<TextConsole
					bind:this={term}
					bind:height
					tty={pdp10.tty}
					label="The console teletype"
					look="paper"
					voice={pdp10.voice}
					rings={false}
					wrap={false}
					rows={24}
					heightKey={HEIGHT_KEY}
					strayKeys
				/>
			</div>
		{/if}
		</div>
		{#if pdp10.view !== 'paper'}<button
			type="button"
			class={['grip', { sizing }]}
			aria-label="The console's height: drag, or the up and down arrow keys"
			title="Drag to make the console taller or shorter, paper or glass alike. Arrow keys: a line at a time, Shift for five. Double-click: back to the usual height."
			onpointerdown={gripdown}
			onpointermove={gripmove}
			onpointerup={gripup}
			onpointercancel={gripup}
			onkeydown={gripkey}
			ondblclick={() => {
				resize(null);
				keepHeight();
			}}
		></button>{/if}
		{#if arrival}
			<MudArrival
				{cast}
				tty={pdp10.voice}
				dance={pdp10.dance}
				message={arrivalMessage}
				onenter={enter}
				onskip={() => {
					skipped = true;
					focusConsole();
				}}
			/>
		{/if}
		{#if zorkStart}
			<ZorkStart cast={zorkCast} tty={pdp10.voice} dance={pdp10.dance} ready={ask?.id === 'command'} onplay={playZork} />
		{/if}
		{#if scene === 'monitor' && !againHidden}
			<div class="again" role="group" aria-label="MUD is over">
				{#if ask?.id === 'died'}<span>You died.</span>{:else if ask?.id === 'over'}<span>Game over.</span>{/if}
				<button class="play" onclick={playAgain}>▶ Play MUD again</button>
				<button
					class="put-away"
					aria-label="Put this away and stay at the monitor"
					onclick={() => {
						againHidden = true;
						focusConsole();
					}}>×</button
				>
			</div>
		{/if}
	</div>
	<p class="sr" aria-live="polite">{pdp10.voice.announce}</p>
	<p class="status">
		{#if pdp10.phase}{pdp10.phase}…{:else if asked}{asked}{:else if focused}Typing to {SYSTEM_NAMES[system]}{:else}Click the {pdp10.view === 'paper' ? 'paper' : 'screen'}, or just type, to type to {SYSTEM_NAMES[system]}{/if}
	</p>
	{#if pdp10.error}<p class="status failed">{pdp10.error}</p>{/if}
	<WebPanel id="pdp10-popup" top />
	<MachineToolbar {bar} label="The PDP-10's toolbar">
		{#snippet lead()}<PlacesPie button={false} handle shelf={shelf} />{/snippet}
	</MachineToolbar>
	<PlacesPie button={false} side={true} {shelf} />
	<div class="outline" aria-label="The PDP-10's outline">
		{#if shelf.has('pdp10-dance') && !shelf.out('pdp10-dance')}{@render danceNode(true)}{/if}
		{#if shelf.has('pdp10-about') && !shelf.out('pdp10-about')}{@render aboutNode(true)}{/if}
		{#each order.filter((k) => shelf.has(k) && shelf.out(k)) as key (key)}
			{#if key === 'pdp10-viewer'}<WebPanel id="pdp10-viewer" move={moveNode} />
			{:else if key === 'pdp10-programs'}{@render programsNode()}
			{:else if key === 'pdp10-game'}{@render gameNode()}
			{:else if key === 'pdp10-console'}{@render consoleNode()}
			{:else if key === 'pdp10-run'}{@render runNode()}
			{:else if key === 'pdp10-mem'}{@render memNode()}
			{:else if key === 'pdp10-jobs'}{@render jobsNode()}
			{:else if key === 'pdp10-zork-map'}<ZorkMap move={moveNode} />
			{:else if key === 'pdp10-zork'}<ZorkDashboard move={moveNode} />
			{:else if key === 'pdp10-lisps'}<LispsPanel move={moveNode} name={mine === 'zork' ? 'MDL Data' : undefined} />
			{:else if key === 'pdp10-duel'}<LispDuel move={moveNode} />
			{:else if key === 'pdp10-dance'}{@render danceNode()}
			{:else if key === 'pdp10-disks'}{@render disksNode()}
			{:else if key === 'pdp10-engelbart'}
				<Outline id="pdp10-engelbart" icon="🖱️" move={moveNode} title="Engelbart Mouse and Keyset" hint="Engelbart's mouse and five-key chord keyset, in 3D and working, plugged into this machine"><EngelbartPanel port={keysetPort} /></Outline>
			{:else if key === 'pdp10-korz'}{@render korzNode()}
			{:else if key === 'pdp10-tape'}{@render tapeNode()}
			{:else if key === 'pdp10-snaps'}{@render snapsNode()}
			{:else if key === 'pdp10-prefs'}{@render prefsNode()}
			{:else if key === 'pdp10-about'}{@render aboutNode()}
			{:else if key === 'pdp10-pies'}<PieGuide machine="pdp10" move={moveNode} />
			{:else if key === 'pdp10-guide-room'}
				<Outline id="pdp10-guide-room" move={moveNode} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work: the outline, Places, the pies, the toolbar">
					<GuideDoc at="packages/cabinet/guides/machine-room.md" />
				</Outline>{/if}
		{/each}
		<ShelfNote {shelf} />
	</div>
</section>

<style>
	.pdp10 {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	/* Touching the paper's bottom edge, the width of it, so it reads as the paper's own. */
	.see {
		display: inline-block;
		margin-right: 1em;
	}
	.speed {
		display: inline-flex;
		align-items: center;
		gap: 0.4em;
		white-space: nowrap;
	}
	/* MUD's arrival card lies over the console. */
	.console {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	.screens {
		grid-area: 1 / 1;
		display: flex;
		gap: 0.4rem;
	}
	.screens > * {
		flex: 1 1 0;
		min-width: 0;
	}
	/* At the monitor after MUD: in the paper's top corner, over old lines, never the newest. */
	.again {
		position: absolute;
		top: 0.5rem;
		right: 1.2rem;
		display: flex;
		align-items: center;
		gap: 0.6em;
		padding: 0.45em 0.6em;
		background: #1a1813;
		color: #f5c66a;
		border: 1px solid #f5c66a;
		border-radius: 6px;
		font: 600 0.95rem system-ui, sans-serif;
		box-shadow: 0 2px 10px rgb(0 0 0 / 0.4);
	}
	/* The call to action, as on the arrival card, a size smaller so the corner stays a corner. */
	.again .play {
		padding: 0.45em 1.4em;
		font: 700 1.2rem/1.2 system-ui, sans-serif;
		background: #f5c66a;
		color: #1a1813;
		border: none;
		border-radius: 6px;
		box-shadow: 0 0 0 3px rgb(245 198 106 / 0.35);
		cursor: pointer;
	}
	.again .play:hover {
		filter: brightness(1.1);
	}
	.again .put-away {
		font: inherit;
		background: none;
		color: inherit;
		border: none;
		cursor: pointer;
		padding: 0 0.2em;
	}
	.grip {
		display: grid;
		width: 100%;
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		place-items: center;
		height: 0.75rem;
		cursor: ns-resize;
		touch-action: none;
		border-radius: 0 0 4px 4px;
	}
	.grip::before {
		content: '';
		width: 3rem;
		height: 3px;
		border-radius: 2px;
		background: currentColor;
		opacity: 0.3;
	}
	.grip:hover::before,
	.grip:focus-visible::before,
	.grip.sizing::before {
		opacity: 0.8;
	}
	.line {
		min-height: 1.25em;
	}
	/* A program's lines: each a button that types it, with what it does beside it. */
	.ends {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.3em 0.6em;
		align-items: baseline;
		margin: 0.4em 0;
	}
	.ends dt {
		font-weight: 600;
	}
	.ends dd {
		margin: 0;
	}
	.lines {
		margin: 0.4em 0;
		padding-left: 2.2em;
	}
	.lines li {
		margin: 0.25em 0;
	}
	.typed {
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		white-space: pre-wrap;
		text-align: left;
		max-width: 100%;
		overflow-wrap: anywhere;
	}
	/* A game's compass, laid out as one: the eight points round LOOK; up and out above, down and in below, beside. */
	.rose {
		display: inline-grid;
		grid-template-columns: repeat(3, 4.2em) 1em repeat(2, 4.6em);
		grid-template-areas:
			'nw n ne . up out'
			'w look e . . .'
			'sw s se . down in';
		gap: 0.25em;
		margin: 0.4em 0;
	}
	.rose .typed {
		text-align: center;
		white-space: nowrap;
	}
	.words {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4em 0.5em;
		margin: 0.6em 0;
	}
	.words b {
		margin-right: 0.2em;
	}
	.words .typed {
		padding: 0.15em 0.55em;
	}
	.what {
		color: #888;
		font-size: 0.9em;
	}
	.cursor {
		display: inline-block;
		width: 0.6em;
		height: 1em;
		vertical-align: text-bottom;
		background: currentColor;
		opacity: 0.25;
	}
	/* One line, so a longer hint never moves the toolbar under it. */
	.status {
		margin: 0;
		font: 0.85rem system-ui, sans-serif;
		opacity: 0.8;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.failed {
		color: #e8a070;
		opacity: 1;
	}
	.outline {
		display: flex;
		flex-direction: column;
		font: 0.8rem ui-monospace, monospace;
		border-bottom: 1px solid color-mix(in srgb, currentColor 18%, transparent);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem;
		margin: 0.2rem 0;
	}
	.note {
		margin: 0.3rem 0;
		opacity: 0.8;
		font-family: system-ui, sans-serif;
	}
	/* A glass teletype: green on black, 24 lines, the type sized to fit 80 columns in the width. */
	.glass {
		container-type: size;
		box-sizing: border-box;
		height: 28em;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 0.6em 0.8em;
		background: #050805;
		color: #9fe8a0;
		border-radius: 6px;
		cursor: text;
		white-space: pre;
		overflow: hidden;
		text-shadow: 0 0 3px rgb(159 232 160 / 0.45);
	}
	.glass .line {
		min-height: 1.2em;
		font: min(100cqw / 49.5, 100cqh / 29.5) / 1.2 ui-monospace, 'SF Mono', Menlo, monospace;
	}
	.glass:focus {
		outline: 2px solid #3a8a3a;
	}
	.glass .cursor {
		display: inline;
		vertical-align: baseline;
		width: auto;
		height: auto;
		background: none;
		opacity: 1;
	}
	.glass:focus .cursor {
		background: #9fe8a0;
		color: #050805;
		text-shadow: none;
	}
	.display .inverse {
		background: #9fe8a0;
		color: #050805;
		text-shadow: none;
	}
	.ringing {
		filter: brightness(1.6);
	}
	.views {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.views .on,
	.on {
		background: #cfc;
		color: #000;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
	/* A KA10's console: the switches in threes, as its octal digits are. */
	.switches {
		display: flex;
		flex-wrap: wrap;
		touch-action: none;
		align-items: center;
		gap: 0.3rem;
	}
	.triad {
		display: inline-flex;
		gap: 1px;
	}
	.switch {
		width: 0.9rem;
		height: 1.3rem;
		padding: 0;
		border: 1px solid #777;
		border-radius: 2px;
		background: linear-gradient(#ddd 50%, #888 50%);
		cursor: pointer;
	}
	.switch.on {
		background: linear-gradient(#c90 50%, #ddd 50%);
	}
	.octal {
		margin-left: 0.4rem;
		font-size: 0.85rem;
	}
	.facts {
		display: grid;
		grid-template-columns: max-content auto;
		gap: 0.1rem 0.8rem;
		margin: 0.3rem 0;
	}
	.facts dt {
		opacity: 0.7;
	}
	.facts dd {
		margin: 0;
	}
	.packs {
		border-collapse: collapse;
	}
	.jobs .typed {
		font-weight: bold;
	}
	.jobs .why {
		font-weight: normal;
		opacity: 0.7;
	}
	.packs th,
	.packs td {
		padding: 0.1rem 0.8rem 0.1rem 0;
		text-align: left;
	}
	.rungs td {
		padding-bottom: 0.4rem;
		vertical-align: top;
	}
	.rungs td:first-child {
		white-space: nowrap;
	}
	.rungs .running td:first-child,
	.rungs .running td:last-child {
		font-weight: bold;
	}
	/* Toolbar controls keep their size whatever they show, so nothing moves under the pointer. */
	.readout {
		display: inline-block;
		min-width: 7.5em;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.verdict {
		font-weight: 600;
	}
	.pass {
		color: #6c6;
	}
	.fail {
		color: #e8a070;
	}
</style>
