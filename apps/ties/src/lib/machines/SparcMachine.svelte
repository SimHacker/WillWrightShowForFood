<script>
	/**
	 * The SPARCstation 1 running a SPARCstation entry of the catalog (packages/cabinet/machine-room/): SunOS
	 * 4.1.3, the SunOS 4.1.4 NeWS workstation (with its source disk), Solaris 2.1, the OpenBoot monitor, or a saved
	 * desktop, on the cabinet's sun4c in a
	 * worker (sparc-worker.js). The screen is the frame buffer. Under it, the toolbar and the
	 * outline the other machine pages have.
	 *
	 * The pointer works two ways (sparc-pointer.js). Unlocked, the page sends where the browser's
	 * cursor is over the screen and the worker moves the Sun cursor there, and once the Sun cursor
	 * is seen following, the browser's own is hidden over the screen. When a program sets the
	 * cursor position, as Open Look does, that is a warp: the pointer-lock button lights up, and the
	 * next move brings the cursor back under the browser's. A click on a screen locks the pointer
	 * there, and Escape lets it go. Locked, motion is relative, so a warp and the cursor are the
	 * same thing. Keys go to the Type 5 keyboard while the screen is
	 * focused, the pointer is locked, or nothing else on the page is taking them.
	 *
	 * A machine can have more than one screen (`runs.screens`, a frame buffer a slot, the first the
	 * console), each shown above the toolbar, in its own outline node, or in a tab of its own
	 * (node-window.js), which can be dragged to another monitor and go full screen there, and come
	 * back. `runs.show` says which start above the toolbar; the rest start in their nodes, closed,
	 * and a screen not shown anywhere costs nothing to draw. Each place makes a new canvas and hands
	 * it to the worker as that screen's view. Pointer lock, full screen, the focus and the keys
	 * belong to the document a screen is in, so everything here asks the view's document, not the
	 * page's; a window has its own bar for them, since each needs a click in that window. The Sun
	 * mouse is on one screen (`runs.desktop`, or the one pointer lock was last on); a click on
	 * another only gives it the keys.
	 */
	import { getAllContexts, setContext, tick, untrack } from 'svelte';
	import { reveal } from '../outline-reveal.svelte.js';
	import { version } from '$app/environment';
	import { MemoryStore, packZip, unpackZip } from '@wwsff/cabinet';
	import { TYPE5_CODES } from '@wwsff/cabinet/sparc';
	import { hushWhenHidden } from '../hidden-hush.js';
	import ScreenCopy from '../ScreenCopy.svelte';
	import { pngBlob } from '../screen-copy.js';
	import { openNodeWindow } from '../node-window.js';
	import MachineToolbar from '../MachineToolbar.svelte';
	import Outline from '../Outline.svelte';
	import EngelbartPanel from '../EngelbartPanel.svelte';
	import { strikes } from '@wwsff/cabinet/engelbart';
	import { OutlineOrder } from '../outline-order.svelte.js';
	import PagePrefs from '../PagePrefs.svelte';
	import { keepsForReset } from '../page-reset.svelte.js';
	import { overlayName } from '../sparc-overlay.js';
	import PieGuide from '../PieGuide.svelte';
	import RateSlider from '../RateSlider.svelte';
	import SparcMap from '../SparcMap.svelte';
	import SparcMemory from '../SparcMemory.svelte';
	import SparcSunos from '../SparcSunos.svelte';
	import { SparcInspect } from '../sparc-inspect.svelte.js';
	import AboutPanel from '../AboutPanel.svelte';
	import SnapshotsPanel from '../SnapshotsPanel.svelte';
	import TapePanel from '../TapePanel.svelte';
	import { MachineTape } from '../machine-tape.svelte.js';
	import { pageArrangement } from '../page-state.svelte.js';
	import { cartridgeOf, openAsked, snapshotAsked } from '../snapshot-shelf.js';
	import Pinnable from '../Pinnable.svelte';
	import SunKeys, { STICKY } from './SunKeys.svelte';
	import VirtualMouse from './VirtualMouse.svelte';
	import PlacesPie from '../PlacesPie.svelte';
	import ShelfNote from '../ShelfNote.svelte';
	import { Shelf } from '../shelf.svelte.js';
	import { stackFor, mapperFor, deviceLayers, myDevices, setMyDevices, host } from '../input-stack.js';
	import GuideDoc from '../GuideDoc.svelte';
	import { guidePage } from '../repo-docs.js';
	import { toolbar } from '../toolbar.svelte.js';
	import { playerName, roomName, startUplink } from '../room-uplink.js';
	import NetworkPanel from '../NetworkPanel.svelte';
	import TextConsole from '../TextConsole.svelte';
	import { consolePorts } from '../console-ports.js';
	import { endOf, Monitor, NewsConsoleTty, SimCityConsoleTty, SunSerialTty } from '@wwsff/cabinet/lines';
	// The NeWS psh executive's prelude: the NeWS package, the debugger, HyperLook where it runs, an executive (its header says how).
	import NEWS_PRELUDE from '../../../../../packages/cabinet/sparcstation/news-workstation/hyperlook-funtime/machine-room/console.ps?raw';
	import { SimCityCity, SimCityPort } from '@wwsff/simcitynet';
	import { SelfPort } from '../self-port.js';

	/** @type {{ entry: import('@wwsff/catalog').Entry, values: Record<string, unknown> }} */
	let { entry } = $props();

	/**
	 * Where each system's files are under /packs/sparc/, the pack directory, and the machine it runs
	 * on. src is a second disk, on SCSI target 1. A rebuilt disk is a new system, since a snapshot
	 * checks a disk's size and not its blocks. An entry's `runs.model` and `runs.ram` override the
	 * machine.
	 */
	const SYSTEMS = {
		sunos413: { disk: 'disks/sunos413.hd', src: '', model: 'ss1', ram: 16 },
		newsws: { disk: 'disks/news-workstation.hd', src: 'disks/news-workstation-src.hd', model: 'ss2', ram: 64 },
		solaris21: { disk: 'solaris21/disks/solaris21.hd', src: '', model: 'ss2', ram: 64 }
	};
	/** Each model's boot PROM and the NVRAM it starts with. */
	const MODELS = {
		ss1: { name: 'SS1', prom: 'roms/sun4_300/ss1v29.rom', nvram: 'nvram/sun4_60/timekpr' },
		ss2: { name: 'SS2', prom: 'roms/sun4_300/ss2-29.rom', nvram: 'nvram/sun4_75/timekpr' }
	};
	const FCODE = { cgthree: 'roms/sbus/sunw,501-1415.bin', bwtwo: 'roms/sbus/bw2_525-1081-01.bin' };
	/** The real sun4c machines' speeds (SPARCSTATION.md's table), the speed slider's notches. */
	const REAL = [
		{ label: 'SS1', mips: 12.5, what: 'SPARCstation 1 or SLC, 20 MHz' },
		{ label: 'SS1+', mips: 15.8, what: 'SPARCstation 1+ or IPC, 25 MHz' },
		{ label: 'SS2', mips: 28.5, what: 'SPARCstation 2 or IPX, 40 MHz' }
	];
	/**
	 * The speed slider's paces, slowest first, each a multiple of the model's own pace: slower
	 * ones, the real machines by their MIPS, faster ones, then MAX, flat out with idle time
	 * skipped. Each runs the machine's clock, and so its sleeps and timed demos, at that pace.
	 * AUTO, the default, is off the slider (`AUTO_PACE`), since it is fastest at busy code and 1×
	 * at idle time.
	 * @param {keyof typeof MODELS} modelId
	 */
	function ratesFor(modelId) {
		const own = modelId === 'ss1' ? 12.5 : 28.5;
		const name = MODELS[modelId].name;
		const real = REAL.map((r) => ({ rate: r.mips / own, skip: false, label: r.label, title: `A real ${r.what}, ${r.mips} MIPS: the machine's time kept to wall time at that pace` }));
		const lo = real[0].rate;
		const hi = real[real.length - 1].rate;
		const times = (/** @type {number} */ r) => ({ rate: r, skip: false, label: `${String(r).replace(/^0/, '')}×`, title: `${r}× a real ${name}${r * own > 3 * 28.5 ? ', if this computer keeps up' : ''}` });
		return [
			...[0.01, 0.02, 0.05, 0.1, 0.2, 0.5].filter((r) => r < lo * 0.9).map(times),
			...real,
			...[2, 3, 5, 10].filter((r) => r > hi * 1.1).map(times),
			{ rate: Infinity, skip: true, label: 'MAX', title: 'As fast as this computer can go, idle time skipped: the machine jumps to its next timer, so its clock, its sleeps, animations and timed demos race too, and it keeps a core of this computer busy with nothing to do. A second after a key or a button, idle time keeps the wall clock, for double clicks' }
		];
	}
	const AUTO_PACE = { rate: Infinity, skip: false };
	const AUTO_TITLE =
		"Busy code as fast as this computer can go, idle time at the wall clock's pace: the machine's clock, its sleeps, animations and timed demos run at 1×, and a machine with nothing to do costs this computer almost nothing. The default. Picking a speed on the slider turns it off";
	const system = $derived(/** @type {keyof typeof SYSTEMS} */ (String(entry.runs?.system ?? 'sunos413')));
	/** @type {keyof typeof MODELS} */
	const modelId = $derived(entry.runs?.model === 'ss1' || entry.runs?.model === 'ss2' ? entry.runs.model : (SYSTEMS[system] ?? SYSTEMS.sunos413).model === 'ss1' ? 'ss1' : 'ss2');
	const rates = $derived(ratesFor(modelId));
	/** @typedef {'bwtwo' | 'cgthree'} Kind */
	/** @param {unknown} k @returns {Kind} */
	const kindOf = (k) => (k === 'bwtwo' ? 'bwtwo' : 'cgthree');
	/** The frame buffers, by slot from SBus slot 1: `runs.screens`, or the one `runs.fb`. The first is the console. @param {typeof entry} e */
	const cardsOf = (e) => (Array.isArray(e.runs?.screens) ? e.runs.screens.map(kindOf) : [kindOf(e.runs?.fb)]);
	const cards = $derived(cardsOf(entry));
	const multi = $derived(cards.length > 1);
	/**
	 * A screen named in `runs.show` or `runs.desktop`: its number, from 1, or its kind, the first of
	 * that kind. The slot from 0, or -1. @param {typeof entry} e @param {unknown} name
	 */
	const slotOf = (e, name) => {
		const kinds = cardsOf(e);
		if (typeof name === 'number') return name >= 1 && name <= kinds.length ? name - 1 : -1;
		return kinds.indexOf(kindOf(name));
	};
	/**
	 * The screens one window system spans side by side, left to right (`runs.desktop` as a list,
	 * OpenWindows on both cgthrees): the mouse is on all of them, x running on from one into the next.
	 * @param {typeof entry} e
	 */
	const desktopOf = (e) => (Array.isArray(e.runs?.desktop) ? e.runs.desktop.map((n) => slotOf(e, n)).filter((s) => s >= 0) : []);
	const desktop = $derived(desktopOf(entry));
	/** Where each screen starts: above the toolbar if `runs.show` names it (the console if there is no list), else in its outline node, closed. @param {typeof entry} e */
	const startWhere = (e) => {
		const kinds = cardsOf(e);
		const show = Array.isArray(e.runs?.show) ? e.runs.show.map((n) => slotOf(e, n)) : [0];
		return kinds.map((_, slot) => /** @type {'stage' | 'node'} */ (show.includes(slot) ? 'stage' : 'node'));
	};
	/** Each screen's place on the page: above the toolbar, or in its outline node. In a tab of its own, the place it goes back to. */
	let where = $derived(startWhere(entry));
	/** The screen the Sun mouse is on: `runs.desktop` (the first of a list), else the first shown. Clicks on another screen only give it the keys. */
	let mouseSlot = $derived.by(() => {
		const list = desktopOf(entry);
		const d = list.length ? list[0] : entry.runs?.desktop ? slotOf(entry, entry.runs.desktop) : -1;
		return d >= 0 ? d : Math.max(0, startWhere(entry).indexOf('stage'));
	});
	/** Whether the Sun mouse moves on screen `slot`: the mouse's, or another of its desktop. @param {number} slot */
	const mouseOn = (slot) => slot === mouseSlot || (desktop.includes(slot) && desktop.includes(mouseSlot));
	const SCREEN_TAB = 'The screen in a tab of its own, in front, live. Drag the tab out of the window for a window of its own, or onto another monitor; Full screen there fills that screen. Back to the page, or closing the tab, brings it back. (A ⌘-click or ⇧-click opens the same tab: the browser cuts off a tab opened that way from this page.)';
	const SCREEN_NAMES = { bwtwo: 'monochrome', cgthree: '8-bit color' };
	/** Which of its kind screen `slot` is, from 1: SunOS's unit number plus one. @param {number} slot */
	const unitOf = (slot) => cards.slice(0, slot + 1).filter((k) => k === cards[slot]).length;
	/** Screen `slot`'s outline node: sparc-screen-<kind>, and -2 for the second of a kind. @param {number} slot */
	const screenNode = (slot) => `sparc-screen-${cards[slot]}${unitOf(slot) > 1 ? `-${unitOf(slot)}` : ''}`;
	/** @param {number} slot */
	const screenTitle = (slot) => `Screen ${slot + 1}: ${cards[slot] ?? 'cgthree'}${unitOf(slot) - 1}, ${SCREEN_NAMES[cards[slot] ?? 'cgthree']}${slot === 0 && multi ? ', the console' : ''}`;

	/** @typedef {{ canvas: HTMLCanvasElement, doc: Document, win: Window, id: number }} View */
	/** Where each screen is shown now, by slot: its canvas, that canvas's document and window, and the view's id in the worker. @type {(View | null)[]} */
	const views = [];
	let viewSeq = 0;
	/** The screen last clicked or focused, which the toolbar's buttons act on. */
	let active = 0;
	/** Each screen's own tab, while it is in one. @type {(import('../node-window.js').NodeWindow | null)[]} */
	let wins = $state([]);
	/** Each screen's outline node open, so its screen shows there. @type {(boolean | undefined)[]} */
	let nodeOpen = $state([]);
	const contexts = getAllContexts();
	/** @type {Worker | null} */
	let worker = null;
	/** Messages for a worker not started yet: a view can come before it. @type {[any, Transferable[]][]} */
	let pending = [];
	let phase = $state('Starting');
	let error = $state('');
	let tty = $state('');
	/**
	 * The serial ports as lines (LINES.md): what the machine sends on each comes from the worker,
	 * and what is written to them goes to it. A terminal, or an adaptor, plugs into a line.
	 */
	const portA = endOf((text) => send({ type: 'ttya', text }));
	const portB = endOf((text) => send({ type: 'ttyb', text }));
	/** ttyb's characters without the parity bit, for a glass tty. @param {string} text */
	const sevenBits = (text) => text.replace(/[\x80-\xff]/g, (c) => String.fromCharCode(c.charCodeAt(0) & 0x7f));
	const ttyA = new SunSerialTty();
	ttyA.plug(portA.line);
	/** The memory and virtual memory nodes' questions to the worker, and its answers. */
	const inspect = new SparcInspect((msg) => send(msg));
	const sunosSummary = $derived.by(() => {
		const st = inspect.sunos?.stats;
		if (!st) return '';
		return `${st.hostname}, ${inspect.sunos?.procs?.length ?? 0} processes, load ${st.load[0].toFixed(2)}`;
	});
	/** The pace picked on the speed slider, or AUTO. */
	let pace = $state({ ...AUTO_PACE });
	const auto = $derived(pace.rate === AUTO_PACE.rate && pace.skip === AUTO_PACE.skip);
	/** The slider's notch, -1 at AUTO. */
	const paceAt = $derived(rates.findIndex((r) => r.rate === pace.rate && r.skip === pace.skip));
	const KEY_PACE = 'sparc-key-pace';
	const KEY_PACE_TITLE =
		"While a key is held down, the machine runs no faster than a real one. The boot PROM, SunOS's console and X repeat a held key after a delay timed by the machine's own clock, so at MAX a quick tap would last long enough there to repeat: wwwwoooorrrdddd. Lit while it is slowing the machine. Off, the machine keeps its speed and a tap can repeat";
	/** Keys at real speed: the worker keeps to the wall clock while a key is down. Kept in this browser. */
	let keyPace = $state(globalThis.localStorage?.getItem(KEY_PACE) !== 'off');
	/** A held key is keeping the machine to the wall clock now. */
	let keyHeld = $state(false);
	const ESC_THROUGH = 'sparc-escape-through';
	const ESC_TITLE =
		"Off full screen, the browser keeps Escape for ending pointer lock. With this on, the Escape that ends it goes to the Sun too, so vi and Emacs get theirs, and the next click on the screen locks the pointer again. Full screen, Keyboard Lock gives Escape to the Sun and holding it down lets go. Ctrl-[ is Escape to vi and Emacs too, always";
	/** Escape goes to the Sun too: the Escape that ends pointer lock is pressed on the Sun's keyboard. Kept in this browser. */
	let escThrough = $state(globalThis.localStorage?.getItem(ESC_THROUGH) !== 'off');
	/** The page let the pointer go itself (the lock button), so no Escape ended the lock. */
	let letting = false;
	const LOCK_CLICK = 'sparc-click-locks';
	const LOCK_CLICK_TITLE =
		'Off, the Sun cursor follows yours over the screen, and Escape is only a key, for vi and Emacs; the Pointer lock button locks it. On, a click on the screen locks the pointer, which a program can then move and keep, and Escape lets it go. Without the lock the Sun cursor lands where yours is once OpenWindows moves a pixel for a pixel (xset m 1 1); on the cgthree the page also finds the cursor and keeps to it';
	/** A click on the screen locks the pointer. Kept in this browser; on unless unchecked. */
	let lockOnClick = $state(globalThis.localStorage?.getItem(LOCK_CLICK) !== 'off');
	const OPT_META = 'sparc-option-meta';
	const OPT_META_TITLE =
		"Option on a Mac, Alt elsewhere, is the Sun's Meta key, the diamond beside the space bar, so Emacs's M-x is Option-x. Off, Option and Alt chords stay the browser's, and the Sun's Meta is the ◆ among the Sun keys. Command stays the browser's either way";
	/** Option and Alt are the Sun's ◆ Meta. Kept in this browser. */
	let optMeta = $state(globalThis.localStorage?.getItem(OPT_META) !== 'off');
	/**
	 * The person's settings as the top of the input stack (INPUT-PROFILES.md): with Option not the
	 * Sun's Meta, Option and Alt go back to the browser.
	 * @type {import('@wwsff/cabinet/input').Layer[]}
	 */
	const userLayers = $derived(optMeta ? [] : [{ id: 'user', kind: 'user', options: { 'host-keys': { map: { AltLeft: 'browser', AltRight: 'browser' } } } }]);
	/** The pointing device the person says they have, a devices layer of host.yml, or none said. Kept in this browser. */
	let myDevice = $state(myDevices()[0] ?? '');
	const DEVICES = deviceLayers().filter((d) => d.id !== 'touch');
	/** @param {string} id */
	function setMyDevice(id) {
		myDevice = id;
		setMyDevices(id ? [id] : []);
	}
	/** The input stack: the Sun workstation, the layers the entry names in runs.input, the person's devices and settings. */
	const inputStack = $derived(stackFor('sun-workstation', entry.runs?.input, userLayers, myDevice ? [myDevice] : []));
	/** Host keys and buttons into the Type 5 and the Sun mouse, by the stack. */
	const mapper = $derived(mapperFor(inputStack));
	// A new stack makes a new mapper: what the old one still held down is let go first.
	$effect(() => {
		const m = mapper;
		return () => sendOut(m.reset());
	});
	/** The key bar's keys, by id, or none when it is off. */
	const keyBar = $derived(inputStack.options['key-bar']?.on ? /** @type {string[]} */ (inputStack.options['key-bar'].params.keys ?? []) : []);
	/**
	 * Keys that stay down when pressed on the page until pressed again (hold-keys), for gestures
	 * that hold a key the host lacks while the mouse works on the screen. By Type 5 code.
	 */
	const holdKeys = $derived(
		inputStack.options['hold-keys']?.on ? /** @type {string[]} */ (inputStack.options['hold-keys'].params.keys ?? []).map((id) => mapper.keyboard.keys[id]?.code).filter((c) => c !== undefined) : []
	);
	/** The machine mouse's buttons, for the mouse on the page, in their order. */
	const mouseButtons = $derived(Object.values(mapper.mouse?.buttons ?? {}).sort((a, b) => a.n - b.n));
	/** Keys pressed on the page go where the Sun pointer was before the pointer left the screen. */
	const keysAtAnchor = $derived(!!inputStack.options['keys-at-anchor']?.on);
	const restMs = $derived(Number(inputStack.options['keys-at-anchor']?.params['rest-ms'] ?? 400));
	/** Where keys from the page go, on the desktop, as the worker last set it. @type {{ x: number, y: number } | null} */
	let anchor = $state(null);
	/** The browser's pointer is over one of the screens. */
	let overScreen = $state(false);
	let restTimer = 0;
	/** The screen the anchor is on: by its place across the desktop, or the mouse's screen. @param {{ x: number, y: number }} a */
	const anchorSlot = (a) => (desktop.length ? (desktop[Math.floor(a.x / 1152)] ?? -1) : mouseSlot);
	/** The Sun pointer's place, kept as the anchor once it has rested. */
	function restSoon() {
		if (!keysAtAnchor) return;
		clearTimeout(restTimer);
		restTimer = window.setTimeout(() => send({ type: 'anchor', op: 'set' }), restMs);
	}
	/** Sun keys pressed on the page that stay down until the next key: Stop, Meta, Shift and the like. @type {number[]} */
	let latched = $state([]);
	/** The keyboard's lights as the host last set them: Num Lock 1, Compose 2, Scroll Lock 4, Caps Lock 8. */
	let leds = $state(0);
	/** What the last Escape did to pointer lock, shown under the screen for a while. */
	let escNote = $state('');
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let escNoteTimer;
	/** When an Escape last went to the Sun from the browser's keys. */
	let escAt = -Infinity;
	/** The screen has the keyboard focus. */
	let screenOn = $state(false);
	/** The browser has locked the pointer to a screen. */
	let locked = $state(false);
	/** The screen it is locked to, or -1. */
	let lockedSlot = $state(-1);
	/** Open Look set the cursor somewhere else, and pointer lock is off; lit for a few seconds. */
	let wantLock = $state(false);
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let wantTimer;
	/** A screen's stage is the fullscreen element, so that screen and its bar fill its window: which, or -1. */
	let fullSlot = $state(-1);
	/** Full screen, the bar is out of sight until the unlocked pointer touches the top edge. */
	let peek = $state(false);
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let peekTimer;
	/** The pointer is over the bar itself. */
	let onBar = false;
	/** The Sun cursor has been seen following the pointer, so the browser's is hidden over the screen. */
	let tracking = $state(false);
	/** @type {{ model: string, seconds: number, speed: number, bytes: number, written: number, kept: boolean, rate: number } | null} */
	let stats = $state(null);
	/** This machine's address on the switch, as `a.b.c.d`, once it has joined. */
	let netAddress = $state('');
	/** Every machine on the switch, this one too. @type {string[]} */
	let netMembers = $state([]);
	/** A fleet address's name in the guests' /etc/hosts: 192.168.60.11 is m1. @param {string} ip */
	const fleetName = (ip) => (ip.startsWith('192.168.60.') ? `m${Number(ip.split('.')[3]) - 10}` : ip);
	const netName = $derived(netAddress ? fleetName(netAddress) : '');
	const netOthers = $derived(netMembers.filter((ip) => ip !== netAddress));
	/** The address's settings, in the query or the fragment (`#room=…`, which stays out of the server's logs). */
	const params =
		typeof location === 'undefined'
			? new URLSearchParams()
			: new URLSearchParams([...new URLSearchParams(location.hash.slice(1)), ...new URLSearchParams(location.search)]);
	/** The room this tab joins, from `room=` in the address or Start a room. */
	const roomInLink = params.get('room') ?? '';
	let roomAsked = $state(roomInLink);
	/**
	 * Whether this tab came from a room's link, not the tab that started the room (which keeps that in
	 * its session, over a reload). An invitation names the player it's for (`you=`), so a link with a
	 * name in it always joins: a tab opened from the host's page starts with a copy of the host's
	 * session, `room-host` mark and all, and would otherwise take itself for the host.
	 */
	const joined = typeof sessionStorage !== 'undefined' && !!roomInLink && (params.has('you') || !sessionStorage.getItem(`room-host:${roomInLink}`));
	/**
	 * The fleet: one switch for each in a browser, so `fleet=b` in the address is a second player in
	 * the same browser. A tab from a room's link has one of its own, kept over a reload, so every
	 * tab in a room is a player: player0 the tab that started it, player1 the next, and so on.
	 */
	const fleet =
		params.get('fleet') ??
		(joined ? (sessionStorage.getItem('sparc-fleet') ?? (sessionStorage.setItem('sparc-fleet', Math.random().toString(36).slice(2, 8)), sessionStorage.getItem('sparc-fleet') ?? '')) : '');
	/** `u` with `room` in its fragment and out of its query. @param {URL} u @param {string} room */
	const withRoom = (u, room) => {
		u.searchParams.delete('room');
		const h = new URLSearchParams(u.hash.slice(1));
		h.set('room', room);
		u.hash = h.toString();
		return u;
	};
	/** The room the fleet is in, its player number in it, and the players its channels reach, from the switch. */
	let netRoom = $state('');
	let netPlayer = $state(0);
	/** @type {number[]} */
	let netPlayers = $state([]);
	/** Each player's chosen name, this fleet's own included, from the switch. @type {Record<number, string>} */
	let netNames = $state({});
	/** What this tab's uplink sees, if it is the fleet's uplink. @type {import('../room-uplink.js').RoomState | null} */
	let roomState = $state(null);
	/** This machine's name to the other players: player1 for player 1's m0, m2.player1 for their m2. */
	const roomHost = $derived(netName === 'm0' ? `player${netPlayer}` : `${netName}.player${netPlayer}`);
	/** The link that joins this room, on this page. */
	const roomLink = $derived.by(() => {
		if (!netRoom || typeof location === 'undefined') return '';
		const u = new URL(location.href);
		u.search = '';
		u.hash = '';
		if (entry.runs?.joiner) u.pathname = `/machine/${entry.runs.joiner}/`;
		withRoom(u, netRoom);
		const h = new URLSearchParams(u.hash.slice(1));
		if (playerName(myName)) h.set('from', playerName(myName));
		if (playerName(theirName)) h.set('you', playerName(theirName));
		u.hash = h.toString();
		return u.href;
	});
	/** Another port on the fleet's switch. Each build names its script anew, so a tab of an older build has a switch of its own. */
	const switchPort = () => new SharedWorker(new URL('../sparc-switch.js', import.meta.url), { type: 'module', name: fleet ? `fleet-${fleet}` : '' }).port;
	$effect(() => {
		const follow = () => {
			const room = new URLSearchParams(location.hash.slice(1)).get('room');
			if (room) roomAsked = room;
		};
		addEventListener('hashchange', follow);
		return () => removeEventListener('hashchange', follow);
	});
	/**
	 * The name this player goes by, chosen above the screen; empty, they are `player<n>`. The player who starts
	 * rooms keeps theirs in the browser, Foo at first. A tab from an invitation keeps its own, in the tab: at
	 * first the name the invitation suggested (`you=`), which its player may change.
	 */
	let myName = $state(
		typeof localStorage === 'undefined'
			? ''
			: joined
				? (sessionStorage.getItem(`room-name:${roomInLink}`) ?? playerName(params.get('you') ?? ''))
				: localStorage.getItem('room-name') || 'Foo'
	);
	/** The name of whoever sent the invitation (`from=`), until the room says it. */
	const fromInLink = playerName(params.get('from') ?? '');
	/** The name the next invitation suggests, Bar0, then Bar1 once that one is handed out (copied or opened), and so on; kept in the tab. */
	let theirName = $state(typeof sessionStorage === 'undefined' ? 'Bar0' : (sessionStorage.getItem('room-their') ?? 'Bar0'));
	let invitesOut = Number(typeof sessionStorage === 'undefined' ? 0 : (sessionStorage.getItem('room-invites') ?? 0));
	/** An invitation went out with `theirName`: the next suggests the next name, Bar3 after Bar2, or Bar<n> after one typed in. */
	function invited() {
		invitesOut++;
		const m = /^(.*?)(\d+)$/.exec(theirName);
		theirName = m ? `${m[1]}${Number(m[2]) + 1}` : `Bar${invitesOut}`;
		sessionStorage.setItem('room-invites', String(invitesOut));
		sessionStorage.setItem('room-their', theirName);
	}
	/** @type {ReturnType<typeof startUplink> | null} */
	let uplink = null;
	$effect(() => {
		if (!roomAsked) return;
		const u = startUplink({
			room: roomAsked,
			port: switchPort(),
			fleet: `${fleet} ${version}`,
			name: untrack(() => myName),
			host: sessionStorage.getItem(`room-host:${roomAsked}`) === '1',
			relay: params.get('relay') === '1',
			page: entry.id,
			build: version,
			onstate: (s) => (roomState = s)
		});
		uplink = u;
		return () => {
			u();
			uplink = null;
		};
	});
	$effect(() => {
		if (joined) sessionStorage.setItem(`room-name:${roomInLink}`, myName);
		else localStorage.setItem('room-name', myName);
		uplink?.rename(myName);
	});
	/** A player's name: what they chose, or `player<n>`. @param {number} p */
	const nameOf = (p) => (p === netPlayer ? playerName(myName) : (netNames[p] ?? '')) || (p === 0 && joined ? fromInLink : '') || `player${p}`;
	/** A game for several players over the network, run here: it starts a room and hands out its link. */
	const multiplayer = $derived(!!entry.tags?.multiplayer?.includes('network'));
	/** The page for a player invited to someone else's game (`multiplayer: joiner`): no game of its own, no links to hand out. */
	const guest = $derived(!!entry.tags?.multiplayer?.includes('joiner'));
	/** The game's page, for a player who opens the joiner's page with no link. */
	const hostPage = $derived(entry.runs?.host ? `/machine/${entry.runs.host}/` : '');
	// A link to someone else's room on the game's page goes to the joiner's page (`runs.joiner`).
	if (joined)
		untrack(() => {
			if (entry.tags?.multiplayer?.includes('network') && entry.runs?.joiner) location.replace(`/machine/${entry.runs.joiner}/${location.hash}`);
		});
	/** The machine whose game adds the room's players, by its address: the first in this fleet whose game called in, from the switch. */
	let netGame = $state('');
	/** This machine's port on the switch. @type {MessagePort | null} */
	let fleetPort = null;
	/** Tells the switch whether this machine's game is there to add players to. */
	const sayGame = () => {
		if (multiplayer) fleetPort?.postMessage({ net: 'game', on: gameHere() });
	};
	$effect(() => {
		void gameCalls;
		if (netAddress) sayGame();
	});
	/** Whether the room server's log has it that the game is up here. */
	let gameNoted = false;
	$effect(() => {
		void gameCalls;
		if (!multiplayer || !netRoom || !netAddress || gameHere() === gameNoted) return;
		gameNoted = gameHere();
		fleetPort?.postMessage({ net: 'note', what: 'game', on: gameNoted, machine: fleetName(netAddress) });
	});
	/**
	 * The game's own machine asks its SimCity to add each player who comes into the room:
	 * `join player1:0` on SimCity's line to Titan, which simcitynet.tcl reads (SCNJoins). Once each, again if they
	 * leave and come back, and all again each time SimCity calls in. Before that, each player's name for its display, `name player1:0
	 * Alice` (`:0` is this machine's own), sent again when it changes, for the Talk log and the
	 * player list. With several machines in this browser, the switch says which one asks (`netGame`).
	 */
	const namesSent = new Map();
	/** The players SimCity was asked to add, when, and whether it said it did. @type {Record<number, { at: number, in: boolean }>} */
	let joins = $state({});
	/** A player not in the game this long after SimCity was asked goes in the room server's log. */
	const JOIN_SLOW = 90_000;
	/** @param {string} what @param {number} player @param {number} [at] */
	const noteJoin = (what, player, at) => fleetPort?.postMessage({ net: 'note', what, player, ...(at ? { after: (Date.now() - at) / 1000 } : {}) });
	$effect(() => {
		void gameCalls;
		if (!multiplayer || !netRoom || !netAddress || netGame !== netAddress || !simcityHere()) return;
		const here = netPlayers;
		for (const [display, p] of [[':0', netPlayer], ...here.map((p) => [`player${p}:0`, p])]) {
			const name = nameOf(/** @type {number} */ (p));
			if (namesSent.get(display) === name) continue;
			namesSent.set(display, name);
			simcity.tell(`name ${display} ${name}`);
		}
		untrack(() => {
			for (const p of Object.keys(joins).map(Number)) if (!here.includes(p)) delete joins[p];
			for (const p of here) {
				if (joins[p]) continue;
				const at = Date.now();
				joins[p] = { at, in: false };
				simcity.tell(`join player${p}:0`);
				noteJoin('asked', p);
				setTimeout(() => {
					if (joins[p]?.at === at && !joins[p].in) noteJoin('waiting', p, at);
				}, JOIN_SLOW);
			}
		});
	});
	/**
	 * Self's page does the same for its world, through Self's mailbox. SimCity waits for a player's X
	 * server by itself; Self would stop for everyone while it tried, so the guest first pings the
	 * machine and looks for olwm on its display. (An X server resets when its only client leaves, so
	 * one that answers before olwm is there can drop Self's connection.) A player who leaves takes
	 * their window with them: `dropDisplay:` is room.self's. Until Self has done it, the adapter
	 * acknowledges what it still draws there (`quiet`), since a connection reset under Self can hang
	 * its whole world.
	 */
	/** @param {number} p */
	const displayOf = (p) => `player${p}:0`;
	/** How many connections the guest has to a player's X server. @param {number} p */
	const linesTo = async (p) => Number((await onGuest(`netstat | grep -c 'player${p}\\.6000 .*ESTABLISHED'`)).output.trim()) || 0;
	/** @param {number} p @param {number} at */
	async function addToSelf(p, at) {
		const still = () => joins[p]?.at === at && selfPort.here;
		for (let i = 0; i < 60 && still(); i++) {
			if (i) await new Promise((ok) => setTimeout(ok, 5000));
			const up = await onGuest(`/usr/etc/ping player${p} 2 && /usr/openwin/bin/xprop -display ${displayOf(p)} -root | grep _SUN_WM_PROTOCOLS`);
			if (up.status !== 0 || !still()) continue;
			await selfPort.run(`desktop w dropDisplay: '${displayOf(p)}'`);
			const before = await linesTo(p);
			const ran = await selfPort.run(`desktop w alsoOpenOnDisplay: '${displayOf(p)}'`);
			if (!still()) return;
			if (ran && (await linesTo(p)) > before) {
				joins[p].in = true;
				noteJoin('added', p, at);
				return;
			}
			console.warn(`Self did not open its world on ${displayOf(p)}: ${ran ? 'no connection to it' : 'no answer from Self'}`);
		}
	}
	$effect(() => {
		void gameCalls;
		if (!selfPage || !netRoom || !netAddress || netGame !== netAddress || !selfPort.here) return;
		const here = netPlayers;
		untrack(() => {
			for (const p of Object.keys(joins).map(Number)) {
				if (here.includes(p)) continue;
				delete joins[p];
				selfPort.run(`desktop w dropDisplay: '${displayOf(p)}'`);
			}
			for (const p of here) {
				if (joins[p]) continue;
				const at = Date.now();
				joins[p] = { at, in: false };
				noteJoin('asked', p);
				addToSelf(p, at).catch((e) => console.warn(`Adding player${p} to Self:`, e));
				setTimeout(() => {
					if (joins[p]?.at === at && !joins[p].in) noteJoin('waiting', p, at);
				}, JOIN_SLOW);
			}
		});
	});
	/** SimCity's message once it has a player's windows up: `Added a player on X11 Display "player1:0.0".` @param {string} text */
	function heardAdded(text) {
		const p = Number(/^Added a player on .*"player(\d+):0/.exec(text)?.[1] ?? -1);
		if (!joins[p] || joins[p].in) return;
		joins[p].in = true;
		noteJoin('added', p, joins[p].at);
	}
	let copied = $state(false);
	function copyRoomLink() {
		navigator.clipboard?.writeText(roomLink).then(() => {
			copied = true;
			setTimeout(() => (copied = false), 2000);
			invited();
		});
	}
	/** Opens the page's guide in the outline, below the screen, and scrolls to it. */
	async function showGuide() {
		const id = guides.find((g) => g.at === entry.guide)?.id;
		if (!id) return;
		reveal.ids = [id];
		reveal.n++;
		await tick();
		await tick();
		reveal.ids = [];
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		document.querySelector(`[data-outline="${id}"]`)?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
	}
	/** Opens the invitation in a new tab, then readies the next. @param {MouseEvent} e */
	function openRoomLink(e) {
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		// noopener: the new tab gets a session of its own, not a copy of the host's.
		open(roomLink, '_blank', 'noopener');
		invited();
	}
	function startRoom() {
		roomAsked = roomName();
		sessionStorage.setItem(`room-host:${roomAsked}`, '1');
		history.replaceState(history.state, '', withRoom(new URL(location.href), roomAsked));
	}

	/** The guides in packages/cabinet/guides, each a node of the outline on the pages of the systems it is about. */
	const GUIDES = [
		{ id: 'sparc-guide-openboot', title: 'Guide: OpenBoot', at: 'packages/cabinet/guides/sparc-openboot.md', hint: 'The boot PROM and its Forth, where Stop-A goes', systems: ['sunos413', 'newsws', 'solaris21'] },
		{ id: 'sparc-guide-workbench', title: 'Guide: NeWS Workstation', at: 'packages/cabinet/guides/sparc-workbench.md', hint: 'SunOS 4.1.4: what is on its two disks, and how to run it', systems: ['newsws'] },
		{ id: 'sparc-guide-pizzatool', title: 'Guide: man pizzatool', at: 'packages/cabinet/guides/sparc-pizzatool.md', hint: 'PizzaTool\'s manual page, and where it came from', systems: [] },
		{ id: 'sparc-guide-pizzatool-story', title: 'The story of PizzaTool', at: 'characters/don-hopkins/code/pizzatool/the-story-of-pizzatool.md', hint: 'How Don accidentally ordered his first pizza over the internet', systems: [], beside: 'packages/cabinet/guides/sparc-pizzatool.md' },
		{ id: 'sparc-guide-pizzatool-mail', title: 'PizzaTool mail, 1990 and 1991', at: 'characters/don-hopkins/code/pizzatool/pizzatool-mail.md', hint: 'The first order, everybody who wanted a copy, and how it shipped', systems: [], beside: 'packages/cabinet/guides/sparc-pizzatool.md' },
		{ id: 'sparc-guide-pizzatool-demo', title: 'PizzaTool: the demo, and Hacker News', at: 'characters/don-hopkins/code/pizzatool/pizzatool-hacker-news-2019.md', hint: 'Don\'s demo at the Exploratorium word for word, and the 2019 thread', systems: [], beside: 'packages/cabinet/guides/sparc-pizzatool.md' },
		{ id: 'sparc-guide-self', title: 'Guide: Self', at: 'packages/cabinet/guides/sparc-self.md', hint: 'Self 4.0, and compilers all the way down', systems: ['newsws'] },
		{ id: 'sparc-guide-simcity-x11', title: 'Guide: SimCity', at: 'packages/cabinet/guides/multi-player-simcity.md', hint: 'Mouse, keys, and playing alone, at one computer, or across the network', systems: [] },
		{ id: 'sparc-guide-sunos', title: 'Guide: SunOS 4.1.3', at: 'packages/cabinet/guides/sparc-sunos.md', hint: 'Booting, logging in, and starting OpenWindows', systems: ['sunos413'] },
		{ id: 'sparc-guide-openwindows', title: 'Guide: OpenWindows 3', at: 'packages/cabinet/guides/sparc-openwindows.md', hint: 'The desktop, its tools, and the speaker', systems: ['sunos413'] },
		{ id: 'sparc-guide-news', title: 'Guide: NeWS', at: 'packages/cabinet/guides/sparc-news.md', hint: 'The PostScript window system under OpenWindows', systems: ['sunos413'] },
		{ id: 'sparc-guide-hyperlook', title: 'Guide: HyperLook and SimCity', at: 'packages/cabinet/guides/sparc-hyperlook.md', hint: 'HyperLook, and SimCity built on it', systems: ['sunos413'], parts: [
			{ id: 'sparc-guide-hyperlook-mac', os: 'mac', title: 'On a Mac', at: 'packages/cabinet/guides/sparc-hyperlook/mac.md', hint: 'Option is Meta, Command-/ is Help, Command-click the middle button' },
			{ id: 'sparc-guide-hyperlook-windows', os: 'windows', title: 'On Windows', at: 'packages/cabinet/guides/sparc-hyperlook/windows.md', hint: 'Alt is Meta, the Sun keys row for Help and Props' },
			{ id: 'sparc-guide-hyperlook-linux', os: 'linux', title: 'On Linux', at: 'packages/cabinet/guides/sparc-hyperlook/linux.md', hint: 'As Windows, and the keys desktops keep' }
		] },
		{ id: 'sparc-guide-room', title: 'Guide: the Machine Room', at: 'packages/cabinet/guides/machine-room.md', hint: 'How these pages work: the outline, Places, the pies, the toolbar', systems: ['sunos413', 'newsws', 'solaris21'] },
		{ id: 'sparc-guide-solaris', title: 'Guide: Solaris 2.1', at: 'packages/cabinet/guides/sparc-solaris.md', hint: 'Booting, logging in, and starting OpenWindows 3.1', systems: ['solaris21'] }
	];
	const guides = $derived(GUIDES.filter((g) => g.at === entry.guide || g.beside === entry.guide || g.systems.includes(system)));
	const ORDER = ['sparc-screen', 'sparc-screen-bwtwo', 'sparc-screen-cgthree', 'sparc-screen-cgthree-2', 'sparc-keys', 'sparc-engelbart', 'sparc-simcity', 'sparc-news', ...GUIDES.map((g) => g.id), 'sparc-pies', 'sparc-run', 'sparc-sunos', 'sparc-memory', 'sparc-map', 'sparc-disk', 'sparc-net', 'sparc-tape', 'sparc-snaps', 'sparc-serial', 'sparc-serial-b', 'sparc-prefs', 'sparc-about'];

	/**
	 * SimCity for X11's page: its Tcl on the connection it dials to Titan's 7777 (simcitynet.tcl's
	 * SCNDial; VIRTUAL-NETWORK.md, "SimCity without serial lines"), which the worker passes here
	 * as a call, through the adaptor that gives a console to type on, the interface's line to
	 * watch, and eval for the guide. ttyb is a serial line with a glass tty on it.
	 */
	const simcityPage = $derived(entry.guide === 'packages/cabinet/guides/multi-player-simcity.md' && !guest);
	const simcities = new SimCityPort();
	/** Counts SimCitys calling in and going, for what depends on one being there. */
	let gameCalls = $state(0);
	const talkLine = $derived(playing.app === 'SimCity' ? '. SimCity puts it before what you say on its Talk line' : '');
	const simcityHere = () => simcities.list.some((c) => c.kind === 'x11');
	simcities.onChange(() => {
		joins = {};
		namesSent.clear();
		gameCalls++;
	});
	/** Self's page: its world is the game, and its mailbox, over a shell on the guest, the way in. */
	const selfPage = $derived(!!entry.tags?.language?.includes('self') && multiplayer);
	const selfPort = new SelfPort((command) => onGuest(command));
	const gameHere = () => (selfPage ? selfPort.here : simcityHere());
	/** What the page calls the program and what its players share. */
	const playing = $derived(entry.tags?.language?.includes('self') ? { app: 'Self', it: 'world', window: 'opens its window' } : { app: 'SimCity', it: 'game', window: 'opens its windows' });
	/** Asks Self for a sign of life once the machine runs, until it gives one. */
	const running = $derived(!!stats);
	$effect(() => {
		if (!selfPage || !running) return;
		let on = true;
		(async () => {
			while (on && !selfPort.here) {
				selfPort.here = await selfPort.run('nil');
				if (selfPort.here) gameCalls++;
				else await new Promise((ok) => setTimeout(ok, 3000));
			}
		})();
		return () => (on = false);
	});
	/** Commands run on the guest as root, by id. @type {Map<number, (r: { status: number, output: string }) => void>} */
	const shells = new Map();
	let lastShell = 0;
	/** @param {string} command @returns {Promise<{ status: number, output: string }>} */
	const onGuest = (command) =>
		new Promise((ok) => {
			const id = ++lastShell;
			shells.set(id, ok);
			send({ type: 'rsh', id, command });
		});
	/** The worker's calls to the page, by id: each one's ends. @type {Map<number, { hear: (text: string) => void, end: (why?: string) => void }>} */
	const calls = new Map();
	/** A call from the worker as SimCityPort takes it. @param {number} id @param {string} remote @returns {import('@wwsff/simcitynet').Call} */
	function callOf(id, remote) {
		/** @type {Set<(text: string) => void>} */
		const heard = new Set();
		/** @type {Set<(why?: string) => void>} */
		const ended = new Set();
		let done = false;
		calls.set(id, {
			hear: (text) => heard.forEach((fn) => fn(text)),
			end: (why) => {
				if (done) return;
				done = true;
				calls.delete(id);
				ended.forEach((fn) => fn(why));
			}
		});
		return {
			remote,
			write: (text) => {
				if (!done) send({ type: 'callWrite', id, text });
			},
			read: (fn) => {
				heard.add(fn);
				return () => heard.delete(fn);
			},
			closed: (fn) => {
				ended.add(fn);
			},
			close: () => {
				if (!done) send({ type: 'callClose', id });
			}
		};
	}
	/**
	 * The NeWS psh executive, on a page whose window system is NeWS: Titan connects to the NeWS server's
	 * 2000 when asked (the worker's dial), and every connection there is a PostScript process of
	 * its own, as psh's are. console.ps goes first: it begins HyperLook and starts an executive, so
	 * HyperLook's words work and PostSend reaches HyperLook SimCity's stacks.
	 */
	const newsPage = $derived(!guest && [entry.tags?.['window-system'] ?? []].flat().includes('news'));
	const newsConsole = new NewsConsoleTty(untrack(() => [entry.tags?.game ?? []].flat().includes('simcity')));
	/** @type {import('@wwsff/simcitynet').Call | null} */
	let newsCall = $state(null);
	let newsDialing = $state(false);
	let newsNote = $state('');
	function connectNews() {
		if (newsCall || newsDialing) return;
		newsDialing = true;
		newsNote = 'Connecting to the NeWS server…';
		send({ type: 'dial', port: 2000 });
	}
	/** Titan's connection to 2000 has come: the console on it, and the prelude down it. @param {number} id @param {string} remote */
	function takeNews(id, remote) {
		const c = callOf(id, remote);
		newsDialing = false;
		newsNote = '';
		newsCall = c;
		newsConsole.plug(c);
		c.closed((why) => {
			newsConsole.plug(null);
			newsCall = null;
			newsNote = `The connection closed${why ? `: ${why}` : ''}. Connect again for a new process.`;
		});
		c.write(NEWS_PRELUDE.endsWith('\n') ? NEWS_PRELUDE : `${NEWS_PRELUDE}\n`);
	}
	function disconnectNews() {
		newsCall?.close();
	}
	const simcity = simcities.tcl('x11');
	const simConsole = new SimCityConsoleTty();
	simConsole.plug(simcity.console);
	const simTraffic = new Monitor();
	simTraffic.plug(simcity.traffic);
	const ttyB = new SunSerialTty();
	ttyB.plug(portB.line);
	// The consoles as the link's ports (console-ports.js).
	$effect(() => {
		const offs = [consolePorts.add('sparc', 'ttya', ttyA), consolePorts.add('sparc', 'ttyb', ttyB), consolePorts.add('sparc', 'simcity', simConsole), consolePorts.add('sparc', 'news', newsConsole)];
		return () => offs.forEach((off) => off());
	});
	/** SimCity as a service (@wwsff/simcitynet): the city read and set through its Tcl, for the readout, the guides, and anyone in devtools as `simcity`. */
	const city = new SimCityCity(simcity);
	/** @type {import('@wwsff/simcitynet').TclCityState | null} */
	let cityNow = $state(null);
	let cityMessage = $state('');
	$effect(() => {
		if (!simcityPage || !simcityVersion) return;
		const w = /** @type {any} */ (window);
		w.simcity = city;
		const off = city.events((kind, text) => {
			if (kind !== 'message') return;
			cityMessage = text;
			heardAdded(text);
		});
		let asking = false;
		const read = () => {
			if (asking || document.hidden) return;
			asking = true;
			city
				.state()
				.then((s) => (cityNow = s))
				.catch(() => {})
				.finally(() => (asking = false));
		};
		read();
		const id = setInterval(read, 5000);
		return () => {
			clearInterval(id);
			off();
			if (w.simcity === city) delete w.simcity;
		};
	});
	/** @param {number | null} n */
	const money = (n) => (n == null ? '?' : `$${n.toLocaleString('en-US')}`);
	let simcityVersion = $state('');
	/** Asks SimCity its version each time it calls in, then greets on its console. */
	$effect(() => {
		void gameCalls;
		if (!simcityPage || !simcityHere()) {
			simcityVersion = '';
			return;
		}
		simcity
			.eval('sim Version', 8000)
			.then((v) => {
				simcityVersion = v || '?';
				simConsole.receive(`SimCity ${v}: its Tcl, on its connection to Titan. Type a command, or Try one.\n% `);
			})
			.catch(() => {});
	});
	/** Runs a guide's ```simcity block on the interface's line, so it never mixes with what is typed on the console, and a ```news block on the NeWS psh executive. @param {string} lang @param {string} code */
	const runInGuide = (lang, code) => {
		if (lang === 'simcity') return simcity.eval(code);
		// A ```news block is PostScript for the NeWS psh executive, whose answer shows on its console.
		if (lang === 'news' && newsPage) {
			if (!newsCall) return Promise.reject(new Error('Connect the NeWS psh executive first (Places, NeWS psh executive).'));
			newsCall.write(code.endsWith('\n') ? code : `${code}\n`);
			return Promise.resolve('Sent to the NeWS psh executive.');
		}
		return Promise.reject(new Error(`Nothing here runs ${lang}.`));
	};
	const outline = new OutlineOrder('sparc-outline-order', ORDER);
	const order = $derived(outline.order);
	const moveNode = outline.move;

	/**
	 * The shelf (shelf.svelte.js): the outline starts with the few places this machine and
	 * program need, and the rest wait in Places to be brought out. Kept per entry in this browser.
	 */
	const shelf = new Shelf(`shelf:sparc:${untrack(() => entry.id)}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	/** Every place this page has, each in its group. A node with a screen in it stays out. */
	const shelfPlaces = $derived([
		// This page's own guide starts out; with none (FrameMaker, Virtuoso, the browsers), the
		// guide to the Machine Room itself does, so a new visitor's outline is never empty.
		...guides.map((g) => ({ id: g.id, title: g.title, hint: g.hint, group: 'guides', essential: g.at === entry.guide || (!!entry.guide && g.beside === entry.guide) || (!guides.some((o) => o.at === entry.guide) && g.id === 'sparc-guide-room') })),
		...(simcityPage ? [{ id: 'sparc-simcity', title: "SimCity's console", hint: "SimCity's Tcl, on the connection it dials to Titan", group: 'program' }] : []),
		...(newsPage ? [{ id: 'sparc-news', title: 'NeWS psh executive', hint: 'PostScript on the NeWS server, in a process of its own, with the debugger, and HyperLook where it runs', group: 'program' }] : []),
		{ id: 'sparc-keys', title: 'The Sun keyboard', hint: 'The keys a host keyboard lacks, and the whole keyboard', group: 'input' },
		{ id: 'sparc-engelbart', title: 'Engelbart Mouse and Keyset', hint: "Engelbart's mouse and five-key chord keyset, in 3D and working, plugged into this machine", group: 'input' },
		{ id: 'sparc-screen', title: 'The screen', hint: 'The pointer, the keyboard, and the screen filling the window', group: 'screens' },
		...(multi ? cards.map((_, slot) => ({ id: screenNode(slot), title: screenTitle(slot), hint: 'Where this screen is shown', group: 'screens', held: where[slot] === 'node' && !wins[slot] && !!nodeOpen[slot] })) : []),
		{ id: 'sparc-run', title: 'Run', hint: 'How fast it runs, and Stop-A back to the PROM', group: 'machine' },
		{ id: 'sparc-disk', title: 'The disk', hint: 'What has been read from the disk image, and the writes this browser keeps', group: 'machine' },
		{ id: 'sparc-tape', title: 'Record and replay', hint: 'Record what you do to the machine and this page, and play it back', group: 'machine' },
		{ id: 'sparc-snaps', title: 'Snapshots', hint: 'Save the machine as it is, and load one back into it', group: 'machine' },
		{ id: 'sparc-net', title: 'The network', hint: 'Everything on the network, live', group: 'network' },
		{ id: 'sparc-serial', title: 'Serial port A', hint: 'A glass tty on ttya', group: 'network' },
		{ id: 'sparc-serial-b', title: 'Serial port B', hint: 'A glass tty on ttyb', group: 'network' },
		{ id: 'sparc-sunos', title: 'SunOS', hint: "Its processes, load and counters, read from the kernel's memory", group: 'inside' },
		{ id: 'sparc-memory', title: 'Memory', hint: 'Code and words through the MMU, and the registers', group: 'inside' },
		{ id: 'sparc-map', title: 'Virtual memory', hint: 'What each MMU context maps', group: 'inside' },
		{ id: 'sparc-prefs', title: 'Preferences', hint: 'The toolbar and the outline, as this browser keeps them', group: 'page' },
{ id: 'sparc-pies', title: 'Pie menus: how to use them, and menus to try', hint: 'How pie menus work, menus to try, and the code, notes, papers and videos behind them', group: 'guides' },
		{ id: 'sparc-about', title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
	]);
	$effect(() => {
		shelf.places = shelfPlaces;
		shelf.plan = inputStack.options.places?.on ? /** @type {import('../shelf.svelte.js').ShelfPlan} */ (inputStack.options.places.params) : {};
	});
	const PREF_KEYS = [/^input-devices$/, /^shelf:sparc:/, /^toolbar-sparc$/, /^outline:sparc-/, /^sparc-outline-order$/, /^sparc-key-pace$/, /^sparc-escape-through$/, /^sparc-click-locks$/, /^sparc-option-meta$/];
	/**
	 * For a reset: stop the machine and drop what it wrote to this page's disks in this browser
	 * (sparc-worker.js keeps each disk's writes in the origin's private files, one per disk image,
	 * named by overlayName). Other SPARCstation pages' disks are left alone.
	 */
	async function forgetDisks() {
		worker?.terminate();
		worker = null;
		const files = SYSTEMS[system] ?? SYSTEMS.sunos413;
		const paths = [files.disk, files.src, ...slotDisks().map((d) => d.path)].filter(Boolean);
		const heads = paths.map((p) => overlayName(`/packs/sparc/${p}`, '').replace(/__boot$/, ''));
		const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('cabinet-sparc-disks', { create: true });
		/** @type {string[]} */
		const names = [];
		for await (const name of /** @type {any} */ (dir).keys()) if (heads.some((h) => name.startsWith(`${h}_`))) names.push(name);
		for (const name of names)
			// The stopped worker's open files close soon after; until then they can't be removed.
			for (let tries = 0; tries < 20; tries++) {
				try {
					await dir.removeEntry(name);
					break;
				} catch {
					await new Promise((r) => setTimeout(r, 100));
				}
			}
	}
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS, forget: forgetDisks }));
	const bar = toolbar('sparc');
	pageArrangement('sparc', bar, shelf, outline);

	/** @param {any} msg @param {Transferable[]} [transfer] */
	const send = (msg, transfer = []) => (worker ? worker.postMessage(msg, transfer) : pending.push([msg, transfer]));

	let snapSeq = 0;
	/** @type {((msg: any) => void) | null} */
	let snapWait = null;

	let pngSeq = 0;
	/** Copy screen's requests waiting for the worker's picture, by id. @type {Map<number, (png: Uint8Array | null) => void>} */
	const pngWaits = new Map();
	/** Screen `slot` at the frame buffer's own 1152 by 900, from the worker. @param {number} slot @returns {Promise<Blob>} */
	const slotPng = (slot) =>
		new Promise((resolve, reject) => {
			const id = ++pngSeq;
			pngWaits.set(id, (png) => (png ? resolve(pngBlob(png)) : reject(new Error('that screen is not showing'))));
			send({ type: 'screenPng', slot, id });
		});
	/** The screens shown on this page, the active one first, for Copy screen and Copy clip. */
	const copyScreens = () =>
		views
			.map((v, slot) => ({ v, slot }))
			.filter(({ v }) => v && v.doc === document)
			.sort((a, b) => (b.slot === active ? 1 : 0) - (a.slot === active ? 1 : 0))
			.map(({ v, slot }) => ({ el: /** @type {View} */ (v).canvas, width: 1152, height: 900, png: () => slotPng(slot) }));

	/**
	 * The machine as it is, for the snapshots shelf: the files of the worker's zip, SNAPSHOT.yml
	 * and all, so a shelf's zip is a snapshot the catalog and sparc-prom.mjs --load take as it is,
	 * and PICTURE.png, the screen shown, as sparc-snap.mjs puts it in a recipe's snapshot.
	 * @param {string} [recording] the name of a recording that starts from it
	 * @returns {Promise<{ cycles: number, files: [string, Uint8Array][] }>}
	 */
	function takeSnap(recording) {
		const id = ++snapSeq;
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				if (snapWait) {
					snapWait = null;
					reject(new Error('The snapshot did not come back.'));
				}
			}, 30000);
			snapWait = (msg) => {
				clearTimeout(timer);
				unpackZip(msg.bytes).then((store) => {
					if (msg.picture) store.put('PICTURE.png', msg.picture);
					resolve({ cycles: msg.cycles, files: [...store.files] });
				}, reject);
			};
			send({ type: 'snapshot', id, recording });
		});
	}

	/** Recording and playing back (machine-tape.svelte.js). @type {((stream: any) => void) | null} */
	let tapeWait = null;
	const tape = new MachineTape({
		begin: (name) => takeSnap(name),
		finish: () => new Promise((resolve) => ((tapeWait = resolve), send({ type: 'tape', op: 'finish' }))),
		play: (files, recording) => putSnap(new Map(files), recording),
		stop: () => send({ type: 'tape', op: 'stop' }),
		note: (id, json) => send({ type: 'tape', op: 'note', id, json })
	});

	/** @param {Map<string, Uint8Array>} files @param {import('@wwsff/cabinet/stream').Stream} [recording] one to play from there */
	async function putSnap(files, recording) {
		if (!files.has('cpus/sparc/state.yml')) throw new Error('That snapshot has no SPARCstation in it.');
		const store = new MemoryStore();
		for (const [path, data] of files) store.put(path, data);
		const bytes = await packZip(store);
		tracking = false;
		wantLock = false;
		if (!recording) {
			tape.dropped();
			tape.found(files);
		}
		send({ type: 'restore', bytes, recording });
	}

	/** The screen a button acts on: `slot`, or with none the last one used that is shown, or the mouse's. @param {number} [slot] */
	const pick = (slot = -1) => {
		if (slot >= 0) return slot;
		if (views[active]) return active;
		const shown = views.findIndex((v) => !!v);
		return shown >= 0 ? shown : mouseSlot;
	};
	/** The row of screens above the toolbar, all of them one target for pointer lock. @type {HTMLDivElement | undefined} */
	let row = $state();
	/**
	 * The screens left to right, as the Sun's desktop has them: `runs.arrange` (numbers or kinds,
	 * as `runs.show`), else slot order, the console first.
	 */
	const arrange = $derived(Array.isArray(entry.runs?.arrange) ? entry.runs.arrange.map((/** @type {unknown} */ n) => slotOf(entry, n)).filter((/** @type {number} */ s) => s >= 0) : cards.map((_, slot) => slot));
	/**
	 * One screen at a time (the default with more than one): the row shows only `current`, and the
	 * pointer going off its left or right edge brings in the screen on that side, arriving at the
	 * edge it came from, as the Sun's own pointer crosses its desktop. Or the screens shown above the
	 * toolbar are all there, side by side, or stacked one above the other at full size. Stacked, the
	 * Sun's desktop still runs left to right: off a side edge the pointer goes on at the other side
	 * of the next screen, and the page scrolls to it. `runs.layout` is what an entry starts with.
	 */
	const LAYOUTS = /** @type {const} */ ({ one: 'One at a time', beside: 'Side by side', stacked: 'One above the other' });
	/** @typedef {keyof typeof LAYOUTS} Layout */
	const LAYOUT_KEY = 'sparc-screens';
	/** What was chosen here, kept in the browser; until then, the entry's own. @type {Layout | null} */
	let layoutPicked = $state(/** @type {Layout | null} */ (globalThis.localStorage?.getItem(LAYOUT_KEY) ?? null));
	const layout = $derived(/** @type {Layout} */ ([layoutPicked, entry.runs?.layout].find((l) => l && l in LAYOUTS) ?? 'one'));
	const one = $derived(multi && layout === 'one');
	const stacked = $derived(multi && layout === 'stacked');
	/** The screen shown, one at a time: the Sun mouse's to begin with. */
	let current = $state(-1);
	const shownSlot = $derived(current >= 0 ? current : mouseSlot);
	/** @param {Layout} to */
	function setLayout(to) {
		layoutPicked = to;
		try {
			globalThis.localStorage?.setItem(LAYOUT_KEY, to);
		} catch {
			/* kept for this visit */
		}
	}
	/** Show screen `slot`: one at a time, the one there is; stacked, scrolled to. @param {number} slot */
	function showScreen(slot) {
		current = slot;
		active = slot;
		if (stacked) follow(slot, 450, true);
	}
	/**
	 * Stacked, scroll the page so the pointer, at height `y` of screen `slot`, is in view: all of the
	 * screen if it fits in the window, else the part around the pointer. `whole` brings all of it in
	 * though the pointer's part shows already, as on arriving at a screen. Every call moves one goal,
	 * which the page glides to, so a new one bends the glide and never cuts it off.
	 * @param {number} slot @param {number} y @param {boolean} [whole]
	 */
	function follow(slot, y, whole = false) {
		const box = views[slot]?.canvas.getBoundingClientRect();
		if (!box?.height || views[slot].doc !== document) return;
		const margin = 12;
		const high = innerHeight;
		const from = glide ? glide.to : scrollY;
		// Where the screen will be when the page is there.
		const top = box.top + scrollY - from;
		const bottom = top + box.height;
		const at = top + (y / 900) * box.height;
		const near = Math.min(80, high / 4);
		let by = 0;
		if (whole && (top < 0 || bottom > high)) by = box.height + margin * 2 <= high ? (top < 0 ? top - margin : bottom - high + margin) : Math.max(top - margin, Math.min(bottom - high + margin, at - high / 2));
		else if (at < near) by = Math.min(0, Math.max(at - near, top - margin));
		else if (at > high - near) by = Math.max(0, Math.min(at - high + near, bottom - high + margin));
		if (Math.abs(by) < 1) return;
		const to = Math.max(0, Math.min(document.documentElement.scrollHeight - high, from + by));
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return scrollTo({ top: to, behavior: 'instant' });
		if (glide) glide.to = to;
		else {
			glide = { to, y: scrollY, at: performance.now() };
			requestAnimationFrame(gliding);
		}
	}
	/** The page on its way to where `follow` wants it: `y` is where it is, to a fraction of a pixel. @type {{ to: number, y: number, at: number } | null} */
	let glide = null;
	function gliding() {
		if (!glide) return;
		// Scrolled by hand, or by something else: theirs.
		if (Math.abs(scrollY - glide.y) > 3) return void (glide = null);
		const now = performance.now();
		glide.y += (glide.to - glide.y) * (1 - Math.exp(-(now - glide.at) / 90));
		glide.at = now;
		const done = Math.abs(glide.to - glide.y) < 0.6;
		scrollTo({ top: done ? glide.to : glide.y, behavior: 'instant' });
		if (done) glide = null;
		else requestAnimationFrame(gliding);
	}
	/** The screens in the row, left to right: one at a time, every screen not in a window of its own (only the current one is drawn); else those placed above the toolbar. */
	const rowSlots = $derived(one ? arrange.filter((slot) => !wins[slot]) : cards.map((_, slot) => slot).filter((slot) => where[slot] === 'stage' && !wins[slot]));
	/**
	 * Locked to the row, where the pointer is: a screen and a point in its frame buffer. On the Sun
	 * mouse's screens it follows the Sun's cursor; past their outer edges it goes on to the next
	 * screen in the row, where the page draws it. @type {{ slot: number, x: number, y: number } | null}
	 */
	let rowAt = $state(null);
	/**
	 * Pushing against an edge with the pointer locked to the row. One screen at a time, pushing past
	 * the left or right edge far enough shows the next screen; past the top or bottom, far enough
	 * lets go of the pointer. `amount` runs from 0 to 1; the screen shows the push growing along
	 * that edge and says what more pushing will do. Moving back in, or a pause, springs it back.
	 * @type {{ slot: number, edge: 'left' | 'right' | 'top' | 'bottom', amount: number, to: number | null } | null}
	 */
	let push = $state(null);
	let pushTimer = 0;
	/** Frame-buffer pixels of push past a side edge that switch screens, and past the top or bottom that let go. */
	const PUSH_SWITCH = 240;
	const PUSH_LEAVE = 320;
	/** Where the pointer was pressed last, in the page: where it comes back when the lock ends. */
	let pressedAt = { x: 0, y: 0 };
	/** Where the lock began, while a ring there shows where the pointer has come back to. @type {{ x: number, y: number } | null} */
	let backAt = $state(null);
	/**
	 * Where the Sun's cursor was last seen, by the worker's cursor watch, the motion sent since
	 * (`dx`, `dy`), and whether it has gone from there (`lost`), as when an edge cuts it off.
	 * @type {{ slot: number, x: number, y: number, dx: number, dy: number, lost: boolean } | null}
	 */
	let sunCursor = null;
	/** The screen just crossed to: until the cursor is seen there, or then, sightings on any other are old news. A busy Sun can take seconds. @type {{ slot: number, until: number } | null} */
	let crossing = null;
	/**
	 * The edge just come in over, and how hard the pointer has pushed back at it. Going straight back
	 * takes BACK_OVER pixels of push, until the pointer has gone CLEAR_OF from the edge, so a wobble
	 * there doesn't swing the page to and fro. @type {{ slot: number, to: number, x: number, push: number } | null}
	 */
	let cameOver = null;
	const BACK_OVER = 90;
	const CLEAR_OF = 40;
	/** Sightings in a row on a screen the pointer isn't on, since `at`: one alone is a mistake. @type {{ slot: number, at: number } | null} */
	let stray = null;
	/** When the pointer came to rest against the edge it is at, or 0 away from the edges. */
	let edgeSince = 0;
	/** How long the Sun's cursor has to draw itself at the edge before a push there counts, in ms. */
	const EDGE_SETTLE = 80;
	const rowLocked = () => !!row && document.pointerLockElement === row;
	const lockedIn = () => rowLocked() || views.some((v) => !!v && v.doc.pointerLockElement === v.canvas);

	function syncLock() {
		const was = lockedSlot;
		if (!rowLocked()) {
			rowAt = null;
			push = null;
		}
		lockedSlot = rowLocked() ? (rowAt?.slot ?? -1) : views.findIndex((v) => !!v && v.doc.pointerLockElement === v.canvas);
		locked = lockedIn();
		if (locked) {
			wantLock = false;
			if (!rowLocked()) mouseSlot = lockedSlot;
			peek = false;
		} else if (was >= 0) {
			if (keysAtAnchor) send({ type: 'anchor', op: 'set' });
			const v = views[was];
			const asked = letting;
			letting = false;
			// The browser ends the lock on Escape and keeps the press to itself, or hands it on after.
			if (!asked && v && v.doc.hasFocus() && v.doc.visibilityState === 'visible') {
				if (escThrough)
					setTimeout(() => {
						if (performance.now() - escAt > 400) tapEscape();
					}, 150);
				const again = lockOnClick ? 'a click on the screen locks it again' : 'Pointer lock locks it again';
				showEscNote(escThrough ? `Escape went to the Sun, and the browser let the pointer go: ${again}.` : `Escape let the pointer go, and the Sun did not get it: ${again}.`);
			}
		}
	}

	/** The full-screen bar shown, for `ms` or until the pointer goes down the screen. @param {number} [ms] */
	function showBar(ms) {
		peek = true;
		clearTimeout(peekTimer);
		if (ms) peekTimer = setTimeout(() => !onBar && (peek = false), ms);
	}

	/** @param {string} text */
	function showEscNote(text) {
		escNote = text;
		clearTimeout(escNoteTimer);
		escNoteTimer = setTimeout(() => (escNote = ''), 6000);
	}

	/** A press of the Sun's Escape key. */
	function tapEscape() {
		const code = TYPE5_CODES.Escape;
		if (code === undefined) return;
		send({ type: 'key', code, down: true });
		send({ type: 'key', code, down: false });
	}

	function syncFull() {
		const was = fullSlot;
		fullSlot = views.findIndex((v) => !!v && !!v.doc.fullscreenElement && v.doc.fullscreenElement === v.canvas.closest('.stage'));
		if (fullSlot >= 0 && fullSlot !== was) showBar(3000);
		// Full screen, Keyboard Lock gives the page Escape: a press is the Sun's, holding it lets go.
		for (const v of views) {
			const keyboard = /** @type {any} */ (v?.win.navigator)?.keyboard;
			if (!v || !keyboard?.lock) continue;
			if (v.doc.fullscreenElement) keyboard.lock(['Escape']).catch(() => {});
			else keyboard.unlock();
		}
	}

	/**
	 * Disks the address puts in the empty SCSI slots: `sd2=` for target 2 and `sd3=` for target 0
	 * (SunOS's names for them), each a path under /packs/sparc/, in the hash (which never reaches
	 * the server) or the query. A disk only those who have the link know about, such as a source
	 * disk kept off the public one (server/MEDIA.md, sparcstation/NEWS-WORKBENCH.md). In a machine
	 * resumed from a snapshot, root mounts it: `sh /etc/rc.disks`, or `mount -r /dev/sd2h /hidden`.
	 * @returns {{ id: number, path: string }[]}
	 */
	function slotDisks() {
		const q = new URLSearchParams([...new URLSearchParams(location.hash.slice(1)), ...new URLSearchParams(location.search)]);
		/** @type {{ id: number, path: string }[]} */
		const out = [];
		for (const [name, id] of /** @type {[string, number][]} */ ([['sd2', 2], ['sd3', 0]])) {
			const path = q.get(name);
			if (path && /^[A-Za-z0-9][A-Za-z0-9_./-]*\.hd$/.test(path) && !path.includes('..')) out.push({ id, path });
		}
		// `private=<code>`: a private disk, kept on the server at private/<code>/disk.hd, the code
		// its secret. It goes in slot 2 unless sd2= has taken it, and mounts on /private.
		const code = q.get('private') ?? privateCode();
		if (code && PRIVATE_CODE.test(code) && !out.some((d) => d.id === 2)) out.push({ id: 2, path: `private/${code}/disk.hd` });
		return out;
	}

	/** A private disk's code: letters and digits, long enough not to guess. */
	const PRIVATE_CODE = /^[a-z0-9]{16,64}$/;
	const PRIVATE_KEY = 'sparc-private-disk';
	/** The private disk code kept in this browser, from the disk panel's field. */
	function privateCode() {
		try {
			return globalThis.localStorage?.getItem(PRIVATE_KEY) ?? '';
		} catch {
			return '';
		}
	}
	let privateField = $state('');
	let privateHad = $state(false);
	$effect(() => {
		privateHad = !!privateCode();
	});
	/** Keep a private disk code in this browser and start the machine again with the disk in it. */
	function usePrivate() {
		const code = privateField.trim().toLowerCase();
		if (code && !PRIVATE_CODE.test(code)) return;
		try {
			if (code) localStorage.setItem(PRIVATE_KEY, code);
			else localStorage.removeItem(PRIVATE_KEY);
		} catch {}
		location.reload();
	}

	/** The machine: the worker, started on the entry's system. Its screens come and go with `screenView`. */
	function machine() {
		const files = SYSTEMS[system] ?? SYSTEMS.sunos413;
		const model = MODELS[modelId];
		const url = (/** @type {string} */ path) => new URL(`/packs/sparc/${path}`, location.href).href;
		const w = new Worker(new URL('../sparc-worker.js', import.meta.url), { type: 'module' });
		worker = w;
		// The snapshot named in the address loads once the worker has a machine.
		let asked = snapshotAsked();
		// The fleet's switch (VIRTUAL-NETWORK.md): a SharedWorker, shared with the fleet's machines in
		// other tabs. The dedicated worker's `net` messages are bridged to it, frames as transferred
		// ArrayBuffers, so two SPARCstations reach each other without the page copying their traffic.
		const swPort = switchPort();
		fleetPort = swPort;
		swPort.onmessage = (e) => {
			const d = e.data;
			if (d.net === 'joined') netAddress = d.address.join('.');
			if (d.net === 'joined' || d.net === 'members') {
				netMembers = d.members.map((/** @type {number[]} */ ip) => ip.join('.'));
				netRoom = d.room ?? '';
				netPlayer = d.player ?? 0;
				netPlayers = (d.players ?? []).filter((/** @type {number} */ p) => p !== netPlayer);
				netNames = d.names ?? {};
				netGame = d.game ?? '';
			}
			if (d.net === 'joined') sayGame();
			if (d.net === 'joined' && !d.room && multiplayer && !roomAsked) startRoom();
			w.postMessage(d, d.net === 'frame' ? [d.packet] : []);
		};
		swPort.start();
		w.onmessage = (e) => {
			const msg = e.data;
			if (msg.net) {
				if (msg.net === 'join') Object.assign(msg, { title: entry.title, id: entry.id, page: location.pathname });
				swPort.postMessage(msg, msg.net === 'frame' ? [msg.packet] : []);
				return;
			}
			if (inspect.hear(msg)) return;
			if (msg.type === 'phase') phase = msg.text;
			else if (msg.type === 'stats') {
				stats = msg;
				leds = msg.leds ?? 0;
				if (asked) {
					asked = '';
					openAsked(cartridgeOf(entry), (files) => putSnap(files));
				}
			}
			else if (msg.type === 'tty') {
				tty = (tty + msg.text).slice(-8000);
				portA.hear(msg.text);
			} else if (msg.type === 'ttyb') portB.hear(sevenBits(msg.text));
			else if (msg.type === 'call') {
				if (msg.port === 7777) simcities.take(callOf(msg.id, msg.remote));
				else if (msg.port === 2000 && newsDialing) takeNews(msg.id, msg.remote);
			} else if (msg.type === 'dialFailed') {
				if (msg.port === 2000) {
					newsDialing = false;
					newsNote = `The NeWS server did not answer: ${msg.why}. It listens once OpenWindows is running.`;
				}
			} else if (msg.type === 'rshDone') {
				shells.get(msg.id)?.(msg);
				shells.delete(msg.id);
			} else if (msg.type === 'callData') calls.get(msg.id)?.hear(msg.text);
			else if (msg.type === 'callClosed') calls.get(msg.id)?.end(msg.why);
			else if (msg.type === 'audio') play(msg.samples);
			else if (msg.type === 'tape') tape.heard(msg);
			else if (msg.type === 'taped') {
				tapeWait?.(msg.stream);
				tapeWait = null;
			}
			else if (msg.type === 'error') error = msg.message;
			else if (msg.type === 'cursor') {
				if (msg.lost) {
					if (sunCursor?.slot === msg.slot) sunCursor.lost = true;
					return;
				}
				tracking = true;
				// Just after crossing, a last sighting from the screen left behind is old news.
				if (crossing && msg.slot !== crossing.slot && performance.now() < crossing.until) return;
				if (rowLocked() && rowAt && mouseOn(rowAt.slot) && msg.slot !== rowAt.slot) {
					if (stray?.slot !== msg.slot) stray = { slot: msg.slot, at: performance.now() };
					if (performance.now() - stray.at < 200) return;
				}
				stray = null;
				crossing = null;
				// The Sun's pointer crossed to another of its screens: show that one.
				if (one && sunCursor && msg.slot !== sunCursor.slot && msg.slot !== shownSlot) showScreen(msg.slot);
				else if (stacked && rowAt && rowAt.slot !== msg.slot && mouseOn(msg.slot)) follow(msg.slot, msg.y, true);
				sunCursor = { slot: msg.slot, x: msg.x, y: msg.y, dx: 0, dy: 0, lost: false };
				if (rowAt && mouseOn(rowAt.slot) && mouseOn(msg.slot)) {
					sighted(msg);
					lockedSlot = msg.slot;
				}
			}
			else if (msg.type === 'held') keyHeld = msg.on;
			else if (msg.type === 'anchor') anchor = { x: msg.x, y: msg.y };
			else if (msg.type === 'warp') {
				if (lockedIn()) return;
				wantLock = true;
				clearTimeout(wantTimer);
				wantTimer = setTimeout(() => (wantLock = false), 8000);
			} else if (msg.type === 'screenPng') {
				pngWaits.get(msg.id)?.(msg.png);
				pngWaits.delete(msg.id);
			} else if (msg.type === 'snapshot' && snapWait && msg.id === snapSeq) {
				const done = snapWait;
				snapWait = null;
				done(msg);
			}
		};
		w.postMessage({
			type: 'start',
			system,
			model: modelId,
			cards: cards.map((kind) => ({ kind, fcode: url(FCODE[kind]) })),
			desktop,
			ram: Number(entry.runs?.ram ?? files.ram),
			disks: [{ id: 3, url: url(files.disk) }, ...(files.src ? [{ id: 1, url: url(files.src) }] : []), ...slotDisks().map((d) => ({ id: d.id, url: url(d.path) }))],
			prom: url(model.prom),
			nvram: url(model.nvram),
			snapshot: entry.runs?.snapshot && !asked ? url(String(entry.runs.snapshot)) : ''
		});
		const p = untrack(() => pace);
		w.postMessage({ type: 'speed', rate: p.rate, skip: p.skip });
		w.postMessage({ type: 'keyPace', on: untrack(() => keyPace) });
		// The keyboard the input stack names, by its layout byte; a snapshot's own keyboard wins.
		const kbLayout = untrack(() => mapper.keyboard['layout-code']);
		if (typeof kbLayout === 'number') w.postMessage({ type: 'keyboard', layout: kbLayout });
		w.postMessage({ type: 'listen', port: 7777 });
		if (untrack(() => selfPage)) w.postMessage({ type: 'quiet', on: true });
		for (const [msg, transfer] of pending) w.postMessage(msg, transfer);
		pending = [];
		const onHide = () => {
			if (document.visibilityState === 'hidden') send({ type: 'flush' });
		};
		document.addEventListener('visibilitychange', onHide);
		return () => {
			clearTimeout(wantTimer);
			document.removeEventListener('visibilitychange', onHide);
			for (const w of wins) w?.close();
			send({ type: 'flush' });
			swPort.postMessage({ net: 'bye' });
			swPort.close();
			w.terminate();
			worker = null;
			for (const c of [...calls.values()]) c.end('the machine stopped');
		};
	}

	/**
	 * Screen `slot` shown on this canvas, on the page, in its outline node or in its window: handed
	 * to the worker, and that document's pointer lock, full screen and visibility followed, and in
	 * a window of its own its keys.
	 * @param {number} slot
	 */
	const screenView = (slot) => (/** @type {HTMLCanvasElement} */ el) =>
		untrack(() => {
			const doc = el.ownerDocument;
			const win = /** @type {Window} */ (doc.defaultView);
			const own = doc !== document;
			const id = ++viewSeq;
			const off = el.transferControlToOffscreen();
			views[slot] = { canvas: el, doc, win, id };
			send({ type: 'view', slot, id, canvas: off }, [off]);
			syncLock();
			syncFull();
			const keyDown = (/** @type {KeyboardEvent} */ e) => ownKey(e, true);
			const keyUp = (/** @type {KeyboardEvent} */ e) => ownKey(e, false);
			const seen = () => speaker?.sync();
			doc.addEventListener('pointerlockchange', syncLock);
			doc.addEventListener('fullscreenchange', syncFull);
			doc.addEventListener('visibilitychange', seen);
			if (own) {
				win.addEventListener('keydown', keyDown);
				win.addEventListener('keyup', keyUp);
				win.addEventListener('blur', letGo);
				active = slot;
				el.focus();
			}
			seen();
			return () => {
				send({ type: 'unview', slot, id });
				doc.removeEventListener('pointerlockchange', syncLock);
				doc.removeEventListener('fullscreenchange', syncFull);
				doc.removeEventListener('visibilitychange', seen);
				win.removeEventListener('keydown', keyDown);
				win.removeEventListener('keyup', keyUp);
				win.removeEventListener('blur', letGo);
				if (views[slot]?.id !== id) return;
				letGo();
				views[slot] = null;
				screenOn = false;
				syncLock();
				syncFull();
				seen();
			};
		});

	/** Buttons and keys up: a screen lost the focus, or went somewhere else. */
	function letGo() {
		releasePointer();
		mapper.reset();
		send({ type: 'allUp' });
		latched = [];
	}

	/** Screen `slot` into a tab of its own, which can be dragged to a window of its own or another monitor and go full screen there; or to it, if it is there. @param {number} [slot] */
	function screenOut(slot = -1) {
		const s = pick(slot);
		const there = wins[s];
		if (there) {
			there.focus();
			return;
		}
		wins[s] = openNodeWindow({
			name: `sparc-screen-${entry.id}-${s + 1}`,
			title: multi ? `${entry.title || 'The SPARCstation'}: ${screenTitle(s)}` : `${entry.title || 'The SPARCstation'}: the screen`,
			content: screenOwn,
			arg: s,
			context: contexts,
			onclose: (why) => {
				if (why === 'closed') wins[s] = null;
			}
		});
	}

	/** @param {number} [slot] */
	function screenBack(slot = -1) {
		const s = pick(slot);
		wins[s]?.close();
		wins[s] = null;
	}

	/** Screen `slot` above the toolbar, or into its outline node, opened. @param {number} slot @param {'stage' | 'node'} to */
	function placeScreen(slot, to) {
		where = where.map((w, i) => (i === slot ? to : w));
		if (to === 'node') nodeOpen[slot] = true;
	}

	const focused = () => screenOn || locked || views.some((v) => !!v && v.doc.activeElement === v.canvas);

	/** The speaker. Browsers allow it only after a click or a key, so the first of those opens it. */
	let speaker = /** @type {{ ctx: AudioContext, out: AudioNode, next: number, sync: () => void } | null} */ (null);

	function openSpeaker() {
		if (speaker) {
			if (speaker.ctx.state === 'suspended') speaker.ctx.resume();
			return;
		}
		if (typeof AudioContext === 'undefined') return;
		const ctx = new AudioContext();
		const gain = ctx.createGain();
		gain.gain.value = 0.6;
		gain.connect(ctx.destination);
		const sync = hushWhenHidden(ctx, () => !document.hidden || views.some((v) => !!v && !v.doc.hidden));
		if (ctx.state === 'suspended') ctx.resume();
		speaker = { ctx, out: gain, next: 0, sync };
	}

	/** Queue one burst of μ-law samples the codec produced. Drop it if playback is already ahead. */
	function play(/** @type {Float32Array} */ samples) {
		const audio = speaker;
		if (!audio || !samples.length || audio.ctx.state !== 'running') return;
		const now = audio.ctx.currentTime;
		if (audio.next < now + 0.02) audio.next = now + 0.05;
		if (audio.next > now + 0.4) return;
		const buffer = audio.ctx.createBuffer(1, samples.length, 8000);
		buffer.copyToChannel(samples, 0);
		const src = audio.ctx.createBufferSource();
		src.buffer = buffer;
		src.connect(audio.out);
		src.start(audio.next);
		audio.next += samples.length / 8000;
	}

	/** Sun buttons held down, bits 0, 1 and 2, so the pointer leaving the screen releases them. */
	let held = 0;

	/** A browser button event as the mapper reads it. @param {MouseEvent} e @param {boolean} down */
	const hostButton = (e, down) => ({ button: e.button, down, shift: e.shiftKey, ctrl: e.ctrlKey, alt: e.altKey, meta: e.metaKey });

	/** What the mapper made of a host event, sent to the Sun. @param {import('@wwsff/cabinet/input').DeviceEvent[]} out */
	function sendOut(out) {
		for (const o of out) {
			if (o.type === 'button') press(o.n, o.down);
			else send({ type: 'key', code: o.code, down: o.down });
		}
	}

	/** @param {number} n @param {boolean} isDown */
	function press(n, isDown) {
		const bit = 1 << n;
		held = isDown ? held | bit : held & ~bit;
		send({ type: 'button', n, down: isDown });
	}

	/** Engelbart's keyset strikes the Sun keyboard's keys, and his mouse is the Sun's. @type {import('@wwsff/cabinet/engelbart').Port} */
	const keysetPort = {
		name: 'the Sun keyboard and mouse',
		type: (text) => {
			for (const k of strikes(mapper.keyboard, text)) send({ type: 'key', ...k });
		},
		span: { x: 1152, y: 900 },
		move: (dx, dy) => send({ type: 'mouse', dx, dy }),
		button: (n, down) => press(n, down)
	};

	/** Buttons up, when the pointer leaves the screen or the screen loses the focus. */
	function releasePointer() {
		sendOut(mapper.releaseButtons());
		for (let n = 0; n < 3; n++) if (held & (1 << n)) send({ type: 'button', n, down: false });
		held = 0;
	}

	/**
	 * Frame-buffer pixels of a client point over screen `slot`'s canvas. The picture keeps its shape
	 * inside the canvas's box (object-fit: contain), so in a window of another shape it has bars beside it.
	 * @param {MouseEvent} e @param {number} slot
	 */
	function fbPoint(e, slot) {
		const v = views[slot];
		if (!v) return null;
		const { canvas } = v;
		const rect = canvas.getBoundingClientRect();
		if (!rect.width || !rect.height) return null;
		const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
		const left = rect.left + (rect.width - canvas.width * scale) / 2;
		const top = rect.top + (rect.height - canvas.height * scale) / 2;
		return { x: (e.clientX - left) / scale, y: (e.clientY - top) / scale, s: 1 / scale };
	}

	/** Locked, the browser's motion scaled to the frame buffer; unlocked, where its cursor is, across the desktop. Only on the mouse's screens. @param {MouseEvent} e @param {number} slot */
	function place(e, slot) {
		if (fullSlot === slot && !lockedIn()) {
			if (e.clientY < 4) showBar();
			else if (peek && !onBar && e.clientY > 64) peek = false;
		}
		if (!mouseOn(slot)) return;
		const p = fbPoint(e, slot);
		if (!p) return;
		if (lockedIn()) {
			const dx = Math.round(e.movementX * p.s);
			const dy = Math.round(e.movementY * p.s);
			if (dx || dy) send({ type: 'mouse', dx, dy });
		} else {
			mouseSlot = slot;
			const left = Math.max(0, desktop.indexOf(slot)) * 1152;
			send({ type: 'moveTo', x: left + Math.round(p.x), y: Math.round(p.y) });
		}
		restSoon();
	}

	/**
	 * A click locks the pointer to the screen when lockOnClick is on, and the button goes after the
	 * motion to where it was pressed, so the click lands there. On another screen the click takes
	 * the keys, and the lock takes the mouse there. @param {MouseEvent} e @param {number} slot
	 */
	function down(e, slot) {
		e.preventDefault();
		openSpeaker();
		active = slot;
		const v = views[slot];
		v?.canvas.focus();
		if (lockOnClick && v && !lockedIn()) lockTo(v, fbPoint(e, slot) ?? undefined);
		if (!mouseOn(slot)) return;
		place(e, slot);
		sendOut(mapper.button(hostButton(e, true)).out);
		if (keysAtAnchor) send({ type: 'anchor', op: 'set' });
	}

	/** Frame-buffer pixels per client pixel on screen `slot`'s canvas. @param {number} slot */
	const fbScale = (slot) => {
		const c = views[slot]?.canvas;
		const w = c?.getBoundingClientRect().width;
		return c && w ? c.width / w : 1;
	};

	/**
	 * The Sun's cursor seen while locked to the row: the pointer is there. A sighting among other
	 * drawing counts only near where the pointer should be. At an edge the cursor is cut off and
	 * its place is rough, so a sighting that close leaves the pointer against the edge.
	 * @param {{ slot: number, x: number, y: number, clean?: boolean }} at
	 */
	function sighted(at) {
		if (!rowAt) return;
		const same = rowAt.slot === at.slot;
		if (same && !at.clean && Math.hypot(at.x - rowAt.x, at.y - rowAt.y) > 64) return;
		const ROUGH = 12;
		const keep = (/** @type {number} */ was, /** @type {number} */ now, /** @type {number} */ hi) =>
			same && ((was <= 0 && now <= ROUGH) || (was >= hi && now >= hi - ROUGH)) ? was : Math.max(0, Math.min(hi, now));
		rowAt = { slot: at.slot, x: keep(rowAt.x, at.x, 1151), y: keep(rowAt.y, at.y, 899) };
	}

	/**
	 * The Sun's own cursor is against this side of screen `slot`: seen there, or gone from where it
	 * was last seen with motion enough since to have reached it, as when the edge cuts it off. The
	 * motion sent is not enough by itself, since the Sun drops it while it is busy.
	 * @param {number} slot @param {'left' | 'right' | 'top' | 'bottom'} side
	 */
	function sunAt(slot, side) {
		const s = sunCursor;
		if (!s || s.slot !== slot) return false;
		const [gap, out] = side === 'left' ? [s.x, -s.dx] : side === 'right' ? [1151 - s.x, s.dx] : side === 'top' ? [s.y, -s.dy] : [899 - s.y, s.dy];
		return gap <= 12 || (s.lost && out >= gap);
	}

	/**
	 * Motion with the pointer locked to the row. On the Sun mouse's screens it goes to the Sun, and
	 * the Sun's cursor says where it went; past their outer edge, and across screens the Sun has no
	 * mouse on, the page moves the pointer itself. Onto a mouse screen again, the Sun's cursor is
	 * put where the pointer comes in. @param {MouseEvent} e
	 */
	function rowMove(e) {
		if (!rowLocked() || !rowAt) return;
		restSoon();
		// Where the pointer is: the Sun's cursor where it was last seen (`sighted`), and the motion since.
		const { slot, x, y } = rowAt;
		const clamp = (/** @type {number} */ v, /** @type {number} */ hi) => Math.max(0, Math.min(hi, v));
		const k = fbScale(slot);
		const dx = e.movementX * k;
		const dy = e.movementY * k;
		const cx = clamp(x + dx, 1151);
		const cy = clamp(y + dy, 899);
		if (mouseOn(slot)) {
			// All of it goes to the Sun, whose cursor stops at the desktop's edges by itself, so it is
			// surely there before a push begins. Only toward another screen of its desktop is it held
			// at the edge, since there the cursor would go straight on.
			const d = desktop.indexOf(slot);
			const held = d >= 0 && ((x + dx < 0 && d > 0) || (x + dx > 1151 && d < desktop.length - 1));
			const sx = Math.round(held ? cx : x + dx) - Math.round(x);
			const sy = Math.round(y + dy) - Math.round(y);
			if (sx || sy) send({ type: 'mouse', dx: sx, dy: sy });
			if (sunCursor?.slot === slot) {
				sunCursor.dx += sx;
				sunCursor.dy += sy;
			}
		}
		rowAt = { slot, x: cx, y: cy };
		if (stacked && dy) follow(slot, cy);
		if (cameOver && (cameOver.slot !== slot || Math.abs(cx - cameOver.x) > CLEAR_OF)) cameOver = null;
		// A push counts only once the pointer is against an edge, its last pixel, and moving out past
		// it; moving back in takes the push back, and leaving the edge ends it.
		const now = performance.now();
		if (cx > 0 && cx < 1151 && cy > 0 && cy < 899) edgeSince = 0;
		else edgeSince ||= now;
		const side = cx <= 0 && dx < 0 ? 'left' : cx >= 1151 && dx > 0 ? 'right' : cy <= 0 ? 'top' : 'bottom';
		const there = !mouseOn(slot) || (now - edgeSince >= EDGE_SETTLE && sunAt(slot, side));
		const i = rowSlots.indexOf(slot);
		/** @type {{ edge: 'left' | 'right' | 'top' | 'bottom', out: number, to: number | null } | null} */
		let at = null;
		if (!there) at = null;
		else if (x <= 0 && dx < 0) at = { edge: 'left', out: -dx, to: rowSlots[i - 1] ?? null };
		else if (x >= 1151 && dx > 0) at = { edge: 'right', out: dx, to: rowSlots[i + 1] ?? null };
		else if (y <= 0 && dy < 0) at = { edge: 'top', out: -dy, to: null };
		else if (y >= 899 && dy > 0) at = { edge: 'bottom', out: dy, to: null };
		if (at && (at.edge === 'left' || at.edge === 'right') && at.to === null) at = null; // no screen that way: the edge just stops it
		if (at && at.to !== null && !one) {
			// Side by side or stacked, the next screen is there already: go straight on.
			if (cameOver?.slot === slot && cameOver.to === at.to && (cameOver.push += at.out) < BACK_OVER) return;
			crossTo(at.to, at.edge === 'right' ? 0 : 1151, cy);
			return;
		}
		const going = push && push.slot === slot ? push : null;
		const inward = going && ((going.edge === 'left' && dx > 0) || (going.edge === 'right' && dx < 0) || (going.edge === 'top' && dy > 0) || (going.edge === 'bottom' && dy < 0));
		const need = (/** @type {string} */ edge) => (edge === 'top' || edge === 'bottom' ? PUSH_LEAVE : PUSH_SWITCH);
		let pushed = 0;
		let edge = /** @type {'left' | 'right' | 'top' | 'bottom' | null} */ (null);
		let to = /** @type {number | null} */ (null);
		if (at) {
			edge = at.edge;
			to = at.to;
			pushed = (going && going.edge === at.edge ? going.amount * need(at.edge) : 0) + at.out;
		} else if (going && inward) {
			edge = going.edge;
			to = going.to;
			const back = Math.abs(going.edge === 'left' || going.edge === 'right' ? dx : dy);
			pushed = going.amount * need(going.edge) - back;
		}
		clearTimeout(pushTimer);
		if (!edge || pushed <= 0) {
			push = null;
			return;
		}
		if (pushed >= need(edge)) {
			if (edge === 'top' || edge === 'bottom') leaveRow();
			else if (to !== null) crossTo(to, edge === 'right' ? 0 : 1151, cy);
			return;
		}
		push = { slot, edge, amount: pushed / need(edge), to };
		// A pause springs the push back.
		pushTimer = setTimeout(() => (push = null), 700);
	}

	/**
	 * Go on to screen `next` in the row, at `x`, one side of it. If the Sun has the mouse there its
	 * cursor goes to that side: from the next screen of its desktop, a step over the edge between
	 * them; from a screen it has no mouse on, pushed against its desktop's outer edge.
	 * @param {number} next @param {number} x @param {number} y
	 */
	function crossTo(next, x, y) {
		y = Math.max(0, Math.min(899, y));
		if (mouseOn(next)) {
			const leftOf = (/** @type {number} */ slot) => Math.max(0, desktop.indexOf(slot)) * 1152;
			const to = { type: 'moveTo', x: leftOf(next) + Math.round(x), y: Math.round(y) };
			if (rowAt && mouseOn(rowAt.slot)) send({ ...to, from: { x: leftOf(rowAt.slot) + Math.round(rowAt.x), y: Math.round(rowAt.y) } });
			else send({ ...to, over: x > 576 ? 60 : -60 });
			sunCursor = null;
			crossing = { slot: next, until: performance.now() + 5000 };
		}
		cameOver = rowAt ? { slot: next, to: rowAt.slot, x, push: 0 } : null;
		stray = null;
		clearTimeout(pushTimer);
		push = null;
		edgeSince = 0;
		active = next;
		lockedSlot = next;
		if (one) current = next;
		rowAt = { slot: next, x, y };
		if (stacked) follow(next, y, true);
	}

	/** Pushed out past the top or bottom: let go of the pointer, and ring where it comes back. */
	function leaveRow() {
		clearTimeout(pushTimer);
		push = null;
		letting = true;
		document.exitPointerLock();
		backAt = { ...pressedAt };
		setTimeout(() => (backAt = null), 1400);
	}

	/** What more pushing will do, said on the screen. @param {NonNullable<typeof push>} p */
	const pushSays = (p) => (p.to === null ? (p.amount > 0.85 ? 'Let go of the mouse' : 'Keep pushing to let go of the mouse') : p.amount > 0.85 ? screenTitle(p.to) : `Keep pushing for ${screenTitle(p.to)}`);

	/** A button with the pointer locked to the row: the Sun's, on its mouse's screens. @param {MouseEvent} e */
	function rowDown(e) {
		if (!rowLocked() || !rowAt) return;
		e.preventDefault();
		openSpeaker();
		if (mouseOn(rowAt.slot)) sendOut(mapper.button(hostButton(e, true)).out);
	}

	/** A button pressed on the screen is let go however the focus went meanwhile. @param {MouseEvent} e */
	function up(e) {
		sendOut(mapper.button(hostButton(e, false)).out);
	}

	/** @param {KeyboardEvent} e @param {boolean} isDown */
	function key(e, isDown) {
		openSpeaker();
		const r = mapper.key({ code: e.code, down: isDown, repeat: e.repeat, shift: e.shiftKey, ctrl: e.ctrlKey, alt: e.altKey, meta: e.metaKey });
		if (r.browser) return;
		e.preventDefault();
		if (isDown && e.code === 'Escape') escAt = performance.now();
		sendOut(r.out);
		if (!isDown && latched.length && r.out.some((o) => o.type === 'key' && !LATCHING.has(o.code))) unlatch();
	}

	/** The Sun keys that stay down until the next key when pressed on the page: Stop, the ◆ Metas, Shifts, Control, Alt and Alt Graph (the keys marked sticky in keyboards.yml). */
	const LATCHING = $derived(new Set([...STICKY, ...holdKeys]));

	/** A Sun key pressed on the page: one that latches goes down, or up if it is down; any other is pressed and let go, and lets the latched ones go after it. @param {number} code */
	function sunKey(code) {
		openSpeaker();
		views[pick()]?.canvas.focus();
		if (LATCHING.has(code)) {
			const was = latched.includes(code);
			send({ type: 'key', code, down: !was });
			latched = was ? latched.filter((c) => c !== code) : [...latched, code];
			return;
		}
		// Away from the screen, the key goes where the Sun pointer was before it left: the worker
		// moves it back there and presses the key once the motion has gone out.
		const after = keysAtAnchor && !locked && !overScreen && !!anchor;
		if (after) send({ type: 'anchor', op: 'go' });
		send({ type: 'key', code, down: true, after });
		send({ type: 'key', code, down: false, after });
		unlatch(after);
	}

	function unlatch(after = false) {
		for (const code of latched) send({ type: 'key', code, down: false, after });
		latched = [];
	}

	/** A key with nothing else taking it goes to the Type 5 keyboard, while a screen is on the page. @param {KeyboardEvent} e @param {boolean} isDown */
	function onwindowkey(e, isDown) {
		if (!views.some((v) => v?.doc === document)) return;
		const t = e.target;
		if (t instanceof HTMLElement) {
			const tag = t.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return;
		}
		const mine = focused() || t === document.body || t === document.documentElement;
		if (!mine) return;
		key(e, isDown);
	}

	/**
	 * In a screen's own window every key is the Sun's, but Command ones, and Option ones unless
	 * Option is the Sun's Meta, which stay the browser's. Not instanceof: the window's elements and
	 * events are its own realm's.
	 * @param {KeyboardEvent} e @param {boolean} isDown
	 */
	function ownKey(e, isDown) {
		const t = /** @type {HTMLElement | null} */ (e.target);
		const tag = t?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return;
		key(e, isDown);
	}

	/** L1-A: Stop held with A, the abort to the PROM's monitor. */
	function stopA() {
		views[pick()]?.canvas.focus();
		for (const [code, isDown] of [
			[0x01, true],
			[0x4d, true],
			[0x4d, false],
			[0x01, false]
		])
			send({ type: 'key', code, down: isDown });
	}

	/** @param {{ rate: number, skip: boolean }} p */
	function setPace(p) {
		pace = { rate: p.rate, skip: p.skip };
		send({ type: 'speed', rate: p.rate, skip: p.skip });
	}

	/** @param {number} i */
	function pickPace(i) {
		const r = rates[i];
		if (r) setPace(r);
	}

	/** @param {boolean} on */
	function setEscThrough(on) {
		escThrough = on;
		localStorage.setItem(ESC_THROUGH, on ? 'on' : 'off');
	}

	/** @param {boolean} on */
	function setLockOnClick(on) {
		lockOnClick = on;
		localStorage.setItem(LOCK_CLICK, on ? 'on' : 'off');
	}

	/** @param {boolean} on */
	function setOptMeta(on) {
		optMeta = on;
		localStorage.setItem(OPT_META, on ? 'on' : 'off');
	}

	/** @param {boolean} on */
	function setKeyPace(on) {
		keyPace = on;
		localStorage.setItem(KEY_PACE, on ? 'on' : 'off');
		send({ type: 'keyPace', on });
	}

	/** The screen is in its own window and this click was not: that window has to be clicked, so it comes forward. @param {View} v */
	function elsewhere(v) {
		if (v.doc === document || v.doc.hasFocus()) return false;
		v.win.focus();
		return true;
	}

	/** Pointer lock on screen `slot`, which takes the mouse there; or off. @param {number} [slot] */
	async function toggleLock(slot = -1) {
		const v = views[pick(slot)];
		if (!v || elsewhere(v)) return;
		const { canvas, doc } = v;
		if (doc.pointerLockElement === canvas || (doc === document && rowLocked())) {
			letting = true;
			doc.exitPointerLock();
			return;
		}
		canvas.focus();
		await lockTo(v);
	}

	/**
	 * The lock for screen `v`: the row it is in, so the pointer goes on from one screen to the next,
	 * or its canvas alone, full screen or in a window of its own. `at` is where in its frame buffer
	 * the pointer starts; with none, where the Sun's cursor was last seen on it, or its middle.
	 * @param {View} v @param {{ x: number, y: number }} [at]
	 */
	async function lockTo(v, at) {
		const slot = views.indexOf(v);
		const inRow = !!row && v.doc === document && fullSlot < 0 && rowSlots.includes(slot);
		if (inRow) {
			const seen = sunCursor?.slot === slot ? sunCursor : null;
			// The Sun's cursor where it is seen; on its way to the click, it is seen again as it goes.
			rowAt = { slot, x: seen?.x ?? at?.x ?? 576, y: seen?.y ?? at?.y ?? 450 };
			edgeSince = 0;
		}
		try {
			await (inRow ? /** @type {HTMLDivElement} */ (row) : v.canvas).requestPointerLock();
		} catch {
			/* The browser declined. The button stays off. */
		}
	}

	/** @param {number} [slot] */
	async function toggleFull(slot = -1) {
		const v = views[pick(slot)];
		if (!v || elsewhere(v)) return;
		const { canvas, doc } = v;
		if (doc.fullscreenElement) {
			await doc.exitFullscreen();
			return;
		}
		try {
			await canvas.closest('.stage')?.requestFullscreen();
		} catch {
			/* The browser declined. */
		}
	}

	const lockTitle = $derived(
		wantLock && !locked
			? 'A program moved the Sun cursor, and the next move brings it back under yours. With pointer lock on, it stays where the program put it.'
			: locked
				? fullSlot >= 0
					? 'Pointer lock is on: the pointer stays in the screen and moves the Sun mouse. Full screen, Escape is the Sun’s; hold it down to let go.'
					: `Pointer lock is on: the pointer stays in the screen and moves the Sun mouse. Escape lets it go${escThrough ? ', and goes to the Sun too' : ''}; ${lockOnClick ? 'a click locks it again' : 'this button locks it again'}.`
				: `Pointer lock is off: the Sun cursor goes where yours is over the screen, and Escape is the Sun's. ${lockOnClick ? 'A click on the screen turns it on.' : 'This button turns it on.'}`
	);
	const runSummary = $derived(
		stats ? `${stats.seconds.toFixed(0)} s, ${stats.speed.toFixed(1)}×` : phase || 'Starting'
	);
	const diskSummary = $derived(
		stats ? `${(stats.bytes / 1048576).toFixed(0)} MB read${stats.written ? `, ${stats.written} written` : ''}` : ''
	);

	// What each frame publishes on its view menu (Outline's `menu`): its commands, and readouts of
	// its state, so a pie is a way to peek at a panel without opening it.
	/** @typedef {import('../Outline.svelte').FrameItem} FrameItem */
	/** The serial ports' consoles, whose menus their rows show. @type {TextConsole | undefined} */
	let termA = $state();
	/** @type {TextConsole | undefined} */
	let termB = $state();
	const layouts = /** @type {Layout[]} */ (Object.keys(LAYOUTS));
	const LAYOUT_SAYS = 'One screen at a time, the next brought in at a side edge; or all of them, side by side or one above the other';
	const screenMenu = () =>
		/** @type {FrameItem[]} */ ([
			{ label: locked ? 'Let the pointer go' : 'Lock the pointer', about: lockTitle, run: () => toggleLock() },
			{ label: 'Full screen', about: 'The screen fills this monitor', run: () => toggleFull() },
			{ label: 'Its own tab', about: SCREEN_TAB, run: () => screenOut() },
			...(multi
				? [
						{
							label: 'Screens',
							about: LAYOUTS[layout],
							items: [
								...arrange.map((slot) => ({ label: `${slot + 1} ${cards[slot]}${one && slot === shownSlot ? ' ✓' : ''}`, about: screenTitle(slot), disabled: layout === 'beside', whyDisabled: 'Every screen is shown, side by side: choose a layout that shows one at a time', run: () => showScreen(slot) })),
								...layouts.map((l) => ({ label: `${LAYOUTS[l]}${l === layout ? ' ✓' : ''}`, about: LAYOUT_SAYS, run: () => setLayout(l) }))
							]
						}
					]
				: []),
			{ label: `Pointer lock ${locked ? 'on' : 'off'}`, readout: true, about: 'Whether the page has the pointer' }
		]);
	const runMenu = () =>
		/** @type {FrameItem[]} */ ([
			{ label: runSummary, readout: true, about: stats ? `${stats.seconds.toFixed(0)} seconds on the machine, at ${stats.speed.toFixed(1)} times a real ${stats.model}` : 'Starting' },
			{
				label: 'Speed',
				about: 'How fast it runs: as a real machine of the time, or faster',
				ordered: true,
				items: [...rates.map((r, i) => ({ label: `${r.label}${i === paceAt ? ' ✓' : ''}`, about: r.title, run: () => pickPace(i) })), { label: `AUTO${auto ? ' ✓' : ''}`, about: AUTO_TITLE, run: () => setPace(AUTO_PACE) }]
			},
			{ label: 'L1-A', about: 'Stop-A: back to the boot PROM', run: stopA },
			{ label: `Keys at real speed${keyPace ? ' ✓' : ''}`, about: 'Typed keys reach the machine at a typist’s pace', run: () => setKeyPace(!keyPace) }
		]);
	const diskMenu = () =>
		/** @type {FrameItem[]} */ ([
			{ label: stats ? `${(stats.bytes / 1048576).toFixed(0)} MB read` : 'Nothing read yet', readout: true, about: 'Read from the disk image so far, a chunk at a time as the machine asks' },
			{ label: `${stats?.written ?? 0} blocks written`, readout: true, about: stats?.kept ? 'Kept in this browser for the next boot' : 'Gone when the page goes: a saved machine starts from itself each time' },
			{
				label: `The disk is fetched as the machine reads it, 64 KB at a time, and kept in this browser for next time.${stats?.kept ? ' Its writes are kept here too, for the next boot.' : ' A saved machine starts from itself each visit, so its writes go with the page.'}`,
				readout: true,
				wrap: true
			}
		]);
	const netMenu = () =>
		/** @type {FrameItem[]} */ ([
			{ label: netName || 'Joining', readout: true, about: netAddress ? `${netAddress} on this browser's network; 192.168.60.2 inside` : "Joining this browser's network" },
			{ label: `${netOthers.length} other machine${netOthers.length === 1 ? '' : 's'}`, readout: true, about: netOthers.length ? netOthers.map((ip) => fleetName(ip)).join(', ') : 'Open this page in another tab, and that one joins' }
		]);

	$effect(() => {
		const off = [
			bar.offer('pointer-lock', 'Pointer lock', barLock, 'control', ['sparc-screen']),
			bar.offer('fullscreen', 'Full screen', barFull, 'control', ['sparc-screen']),
			...(multi ? [bar.offer('screens', 'The screens', screensControl, 'control', ['sparc-screen'])] : []),
			bar.offer('lock-on-click', 'A click locks the pointer', lockClickBox, 'control', ['sparc-screen']),
			bar.offer('escape-through', 'Escape goes to the Sun too', escBox, 'control', ['sparc-screen']),
			bar.offer('sun-keys', 'the Sun keys', barSunKeys, 'control', ['sparc-keys']),
			bar.offer('option-meta', 'Option is the Sun’s Meta', optMetaBox, 'control', ['sparc-keys']),
			bar.offer('sun-keyboard', 'The Sun keyboard', sunBoard, 'panel', ['sparc-keys']),
			bar.offer('screen-window', 'The screen in its own tab', barWindow, 'control', ['sparc-screen']),
			bar.offer('copy-screen', 'Copy screen and Copy clip', copyButtons, 'control', ['sparc-screen']),
			bar.offer('stop-a', 'L1-A', stopButton, 'control', ['sparc-run']),
			bar.offer('speed', 'Speed', speedMenu, 'control', ['sparc-run']),
			bar.offer('key-pace', 'Keys at real speed', keyPaceBox, 'control', ['sparc-run']),
			bar.offer('readout', 'the speed readout', readout, 'control', ['sparc-run']),
			bar.offer('sparc-stats', 'Running', statsPanel, 'panel', ['sparc-run'], statsBrief),
			bar.offer('sparc-disk', 'The disk', diskPanel, 'panel', ['sparc-disk'], diskBrief),
			bar.offer('sparc-net', 'The network', netPanel, 'panel', ['sparc-net'], netBrief)
		];
		return () => off.forEach((stop) => stop());
	});
</script>

<svelte:window onkeydown={(e) => onwindowkey(e, true)} onkeyup={(e) => onwindowkey(e, false)} onpointerdowncapture={(e) => !lockedIn() && (pressedAt = { x: e.clientX, y: e.clientY })} />

<!-- A screen's buttons take its slot; the toolbar's, with none, act on the screen last used. The
     toolbar renders what it is offered with an argument of its own, so it gets these. -->
{#snippet screensControl()}
	<span class="screens-pick" role="group" aria-label="The screens">
		{#each arrange as slot (slot)}
			<button
				type="button"
				class={{ on: one ? slot === shownSlot : where[slot] === 'stage' }}
				aria-pressed={one ? slot === shownSlot : where[slot] === 'stage'}
				title={`${screenTitle(slot)}${layout === 'beside' ? '' : ': show it'}`}
				disabled={layout === 'beside' || (stacked && where[slot] !== 'stage')}
				onmousedown={(e) => e.preventDefault()}
				onclick={() => showScreen(slot)}>{slot + 1} {cards[slot] === 'bwtwo' ? '◐' : '🎨'}</button
			>
		{/each}
		<select aria-label="How the screens are laid out" title={LAYOUT_SAYS} value={layout} onchange={(e) => setLayout(/** @type {Layout} */ (e.currentTarget.value))}>
			{#each layouts as l (l)}<option value={l}>{LAYOUTS[l]}</option>{/each}
		</select>
	</span>
{/snippet}

{#snippet barLock()}{@render lockButton()}{/snippet}
{#snippet barFull()}{@render fullButton()}{/snippet}
{#snippet barWindow()}{@render windowButton()}{/snippet}

{#snippet lockButton(/** @type {number} */ slot = -1)}
	{@const on = slot < 0 ? locked : lockedSlot === slot}
	<button
		type="button"
		class={['lock', { on, want: wantLock && !locked }]}
		title={lockTitle}
		aria-pressed={on}
		onmousedown={(e) => e.preventDefault()}
		onclick={() => toggleLock(slot)}
	>
		<span class="labels"><span class={{ shown: on }}>Pointer lock on</span><span class={{ shown: !on }}>Pointer lock off</span></span>
	</button>
{/snippet}

{#snippet fullButton(/** @type {number} */ slot = -1)}
	{@const on = slot < 0 ? fullSlot >= 0 : fullSlot === slot}
	<button type="button" title="The screen fills the window or the monitor, and nothing else: with the pointer unlocked, the top edge brings the bar down" onmousedown={(e) => e.preventDefault()} onclick={() => toggleFull(slot)}>
		<span class="labels"><span class={{ shown: on }}>Leave full screen</span><span class={{ shown: !on }}>Full screen</span></span>
	</button>
{/snippet}

{#snippet stopButton()}
	<button type="button" title="Stop and A together: the abort to the boot PROM's monitor" onmousedown={(e) => e.preventDefault()} onclick={stopA}>L1-A</button>
{/snippet}

{#snippet speedMenu()}
	<span class="speed">
		<RateSlider label="The SPARCstation's speed, slowest to fastest" {rates} index={paceAt} onpick={pickPace} />
		<button type="button" class={['auto', { on: auto }]} aria-pressed={auto} title={AUTO_TITLE} onmousedown={(e) => e.preventDefault()} onclick={() => setPace(AUTO_PACE)}>AUTO</button>
	</span>
{/snippet}

{#snippet escBox()}
	<label class="keypace" title={ESC_TITLE}>
		<input type="checkbox" checked={escThrough} onchange={(e) => setEscThrough(e.currentTarget.checked)} />
		Escape goes to the Sun too
	</label>
{/snippet}

{#snippet lockClickBox()}
	<label class="keypace" title={LOCK_CLICK_TITLE}>
		<input type="checkbox" checked={lockOnClick} onchange={(e) => setLockOnClick(e.currentTarget.checked)} />
		A click locks the pointer
	</label>
{/snippet}

{#snippet optMetaBox()}
	<label class="keypace" title={OPT_META_TITLE}>
		<input type="checkbox" checked={optMeta} onchange={(e) => setOptMeta(e.currentTarget.checked)} />
		Option is the Sun’s ◆ Meta
	</label>
{/snippet}

{#snippet copyButtons(/** @type {boolean} */ compact)}
	<ScreenCopy screens={copyScreens} {compact} />
{/snippet}

<!-- L1-A pinned by itself is not in this row as well. -->
{#snippet barSunKeys(/** @type {boolean} */ compact)}{@render sunKeysRow(compact, !bar.pinned.includes('stop-a'))}{/snippet}

{#snippet sunKeysRow(/** @type {boolean} */ compact, stop = true)}
	<span class="sunkeys">
		<VirtualMouse
			buttons={mouseButtons}
			onmove={(dx, dy) => send({ type: 'mouse', dx, dy })}
			onbutton={(n, down) => send({ type: 'button', n, down })}
			onrest={() => keysAtAnchor && send({ type: 'anchor', op: 'set' })}
		/>
		<SunKeys {compact} {latched} {leds} bar={keyBar} keyboard={mapper.keyboard.id} onkey={sunKey} />
		{#if stop}{@render stopButton()}{/if}
	</span>
{/snippet}

{#snippet sunBoard()}
	<SunKeys full {latched} {leds} keyboard={mapper.keyboard.id} onkey={sunKey} />
{/snippet}

{#snippet keyPaceBox()}
	<label class={['keypace', { held: keyHeld && keyPace }]} title={KEY_PACE_TITLE}>
		<input type="checkbox" checked={keyPace} onchange={(e) => setKeyPace(e.currentTarget.checked)} />
		Keys at real speed
	</label>
{/snippet}

{#snippet readout()}
	<span class="readout" title="How fast the SPARCstation is running, against the real one at its own clock (an SS1's 20 MHz, an SS2's 40). At AUTO an idle machine reads about 1×, since its idle time passes at the wall clock's pace">
		{stats ? `${stats.speed.toFixed(1)}×` : ''}
	</span>
{/snippet}

{#snippet statsBrief()}
	<span>{runSummary}</span>
{/snippet}

{#snippet statsPanel()}
	<p class="note">
		{#if stats}
			{stats.seconds.toFixed(0)} seconds on the machine, running at {stats.speed.toFixed(1)} times a real {stats.model}.
		{:else}
			{phase || 'Starting'}
		{/if}
	</p>
{/snippet}

{#snippet diskBrief()}
	<span>{diskSummary}</span>
{/snippet}

{#snippet diskPanel()}
	<p class="note">
		{#if stats}
			{(stats.bytes / 1048576).toFixed(0)} MB of the disk have been read{stats.written ? `, and ${stats.written} blocks written` : ''}{stats.kept
				? '. The writes are kept in this browser for the next boot.'
				: '. A page that opens a saved machine starts from it each time, so these writes go when the page does.'}
		{:else}
			The disk is fetched as the machine reads it.
		{/if}
	</p>
	<p class="note">
		A private disk: type its code and the machine starts again with it in SCSI slot 2. In a shell,
		<code>su</code>, then <code>mount -r /dev/sd2h /private</code>.
	</p>
	<p class="private-disk">
		<input type="password" autocomplete="off" spellcheck="false" placeholder={privateHad ? 'a code is kept in this browser' : 'private disk code'} bind:value={privateField} aria-label="Private disk code" />
		<button onclick={usePrivate}>{privateField.trim() ? 'Use it' : privateHad ? 'Forget it' : 'Use it'}</button>
	</p>
{/snippet}

{#snippet netBrief()}
	<span>{netRoom ? roomHost : netName}</span>
{/snippet}

{#snippet netPanel()}
	<p class="note">
		{#if netAddress}
			This SPARCstation is <code>{netName}</code> on this browser's network, {netAddress} on the wire. Inside, it is
			192.168.60.2, as every snapshot of it is.
			{#if !netOthers.length}
				No other machine of yours is on it yet. Open this page in another tab, and that one joins it.
			{/if}
		{:else}
			Joining this browser's network.
		{/if}
	</p>
	{#if netRoom}
		<p class="note">
			In the room <code>{netRoom}</code> as player {netPlayer}, so to the others this machine is
			<code>{roomHost}</code>.
			{#if netPlayers.length}
				Reached: {#each netPlayers as p, i (p)}{i ? ', ' : ''}<code>player{p}</code>{/each}.
			{:else}
				Nobody else is in it yet.
			{/if}
			{#if roomState?.players.some((p) => p.state !== 'open')}
				Connecting: {#each roomState.players.filter((p) => p.state !== 'open') as p, i (p.player)}{i ? ', ' : ''}<code>player{p.player}</code> ({p.state}){/each}.
			{/if}
		</p>
		{#if !guest}<p class="note row">{@render invite()}</p>{/if}
	{:else if roomAsked}
		<p class="note">Joining the room <code>{roomAsked}</code>…</p>
	{:else if netAddress && !guest}
		<p class="note">
			<button type="button" onclick={startRoom}>Start a room</button> to play with machines in other browsers, over WebRTC;
			it gives you a link to send them.
		</p>
	{/if}
	{#if roomState?.error}
		<p class="note">{roomState.error}</p>
	{/if}
	{#if system === 'newsws' && netAddress}
		<p class="note">
			SimCity for X11 with another player: run <code>simcity-sound</code> on this machine, so you hear your
			sounds, then Add Player... <code>{netRoom ? roomHost : netName}:0</code> in the SimCity on theirs.
		</p>
	{/if}
	<NetworkPanel connect={switchPort} self={netAddress} guest={system === 'newsws' ? 'tumtum' : ''} />
{/snippet}

{#snippet windowButton(/** @type {number} */ slot = -1)}
	{@const out = slot < 0 ? wins.some((w) => !!w) : !!wins[slot]}
	<button
		type="button"
		title={out ? 'Bring the screen back into the page, and close its tab' : SCREEN_TAB}
		onmousedown={(e) => e.preventDefault()}
		onclick={() => (out ? screenBack(slot < 0 ? wins.findIndex((w) => !!w) : slot) : screenOut(slot))}
	>
		<span class="labels"><span class={{ shown: out }}>Screen back to the page</span><span class={{ shown: !out }}>Screen in its own tab</span></span>
	</button>
{/snippet}

{#snippet invite()}
	<span class="invite">
		<button type="button" title="Copy the invitation link, to send it. The next one suggests the next name" onclick={copyRoomLink}>{copied ? 'Copied' : 'Copy invite'}</button>
		<a href={roomLink} target="_blank" title="Open the invitation in a new tab, another player in this browser" onclick={openRoomLink}>open it here</a>
	</span>
{/snippet}

{#snippet guideButton()}
	{#if entry.guide}<button type="button" title="The guide, below the screen: mouse, keys, and playing together" onclick={showGuide}>{playing.app === 'Self' ? 'Guide' : 'How to play'}</button>{/if}
{/snippet}

{#snippet roomLine()}
	{#if !netRoom}
		Joining…
	{:else}
		{#each [...new Set([netPlayer, ...netPlayers])] as p, i (p)}{i ? ', ' : ''}{p === netPlayer ? 'you' : nameOf(p)} <span class="who">player{p}</span>{#if joins[p] && netGame === netAddress}{joins[p].in ? `, in the ${playing.it}` : `, being added to the ${playing.it}`}{/if}{/each}{#if !netPlayers.length}; nobody else yet{/if}.
		{#if guest && !netPlayers.includes(0)}{nameOf(0)}, who runs the {playing.it}, is away.{/if}
		{#if !guest && netGame && netGame !== netAddress}The {playing.app} in your other tab, <code>{fleetName(netGame)}</code>, has the others.{:else if !guest && !netGame && netPlayers.length}They join once {playing.app} is up here.{/if}
	{/if}
{/snippet}

<!-- Above the screen: playing with others over the network, for the entries made for it. -->
{#snippet together()}
	<div class="together">
		{#if guest && !roomAsked}
			<p class="note row">
				<b>Joining a {playing.it}:</b> open the invite link you were sent.
				{#if hostPage}<a href={hostPage}>Start one yourself</a>{/if}
				{@render guideButton()}
			</p>
		{:else if guest}
			<p class="note row">
				<b>{nameOf(0)}'s {playing.it}:</b> {@render names()}
				{@render guideButton()}
			</p>
			<p class="note small">Their {playing.app} {playing.window} here {playing.app === 'Self' ? 'soon' : 'a minute or two'} after both machines are up. {playing.app === 'Self' ? 'In it' : 'Playing'}: {@render roomLine()}</p>
		{:else}
			<p class="note row">
				<b>{playing.app === 'Self' ? 'One world, several people' : 'Multi player'}:</b> {@render names()}
				{#if netRoom}{@render invite()}{/if}
				{@render guideButton()}
			</p>
			<p class="note small">
				{#if netRoom}{playing.app === 'Self' ? 'In it' : 'Playing'}: {@render roomLine()}{:else}The invite comes once the machine is up.{/if}
			</p>
		{/if}
	</div>
{/snippet}

{#snippet nameInput(/** @type {string} */ name, /** @type {string} */ placeholder, /** @type {string} */ title, /** @type {boolean} */ theirs)}
	<label {title}>
		{theirs ? 'Their name' : 'Your name'}
		{#if theirs}
			<input bind:value={theirName} {name} type="text" maxlength="24" size="12" {placeholder} autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" />
		{:else}
			<input bind:value={myName} {name} type="text" maxlength="24" size="12" {placeholder} autocomplete="off" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" />
		{/if}
	</label>
{/snippet}

<!-- The names: an invited player sees who invited them and the name suggested for them; the player who starts the room names themselves and the next player invited. -->
{#snippet names()}
	{#if guest || joined}
		{@render nameInput('player-name', `player${netPlayer}`, 'The name they suggested for you; change it if you like. The other players see it' + talkLine, false)}
	{:else}
		{@render nameInput('player-name', `player${netPlayer}`, 'What the other players see; kept in this browser' + talkLine, false)}
		{#if netRoom}
			{@render nameInput('their-name', 'Bar0', 'The name the invite suggests for the player you send it to; they can change it. Copying or opening the invite moves on to the next', true)}
		{/if}
	{/if}
{/snippet}

{#snippet status()}
	<p class="status">
		{#if error}
			The SPARCstation did not start: above.
		{:else if escNote}
			{escNote}
		{:else if phase}
			{phase}…
		{:else if wins.some((w) => !!w) && !where.some((w, i) => w === 'stage' && !wins[i])}
			The screen is in its own tab.
		{:else if !focused()}
			Click the screen, or just type. That opens the speaker.
		{:else if stats}
			{stats.seconds.toFixed(0)} s on the machine, {stats.speed.toFixed(1)}× a real {stats.model}
		{/if}
	</p>
{/snippet}

<!-- Screen `slot`, on the page (own false) or filling its own window (own true). -->
{#snippet screen(/** @type {number} */ slot, /** @type {boolean} */ own)}
	<div class={['stage', { own, peek: peek && fullSlot === slot }]}>
		{#if own}
			<div class="fsbar" role="toolbar" tabindex="-1" onmouseenter={() => (onBar = true)} onmouseleave={() => ((onBar = false), (peek = false))}>
				{@render lockButton(slot)}
				{@render lockClickBox()}
				{@render fullButton(slot)}
				{@render sunKeysRow(true)}
				<button type="button" title="Put the screen back in the page, and close this window" onmousedown={(e) => e.preventDefault()} onclick={() => screenBack(slot)}>Back to the page</button>
			</div>
		{/if}
		{#if push && push.slot === slot}
			<div class="push push-{push.edge}" style:--p={Math.min(1, push.amount)} aria-live="polite"><span>{pushSays(push)}</span></div>
		{/if}
		<canvas
			{@attach screenView(slot)}
			class={{ hide: lockedSlot === slot || (tracking && mouseOn(slot)) }}
			width="1152"
			height="900"
			tabindex="0"
			aria-label={multi ? `The SPARCstation's ${screenTitle(slot)}: click it, then type` : "The SPARCstation's screen: click it, then type"}
			onmousedown={(e) => down(e, slot)}
			onmouseup={up}
			onmousemove={(e) => place(e, slot)}
			onmouseenter={() => (overScreen = true)}
			onmouseleave={() => {
				overScreen = false;
				// Motion on the way out is not a rest: the anchor stays where the pointer last stopped.
				clearTimeout(restTimer);
				if (!locked) releasePointer();
			}}
			oncontextmenu={(e) => e.preventDefault()}
			onfocus={() => {
				screenOn = true;
				active = slot;
			}}
			onblur={() => {
				screenOn = false;
				if (lockedIn()) return;
				letGo();
			}}
		></canvas>
		{#if keysAtAnchor && anchor && !locked && !overScreen && anchorSlot(anchor) === slot}
			<svg class="anchor" viewBox="0 0 20 20" aria-hidden="true" style:left="{((anchor.x % 1152) / 1152) * 100}%" style:top="{(anchor.y / 900) * 100}%">
				<title>Keys pressed on the page go here</title>
				<circle cx="10" cy="10" r="7" />
				<circle cx="10" cy="10" r="1.5" />
			</svg>
		{/if}
		{#if !own && rowAt?.slot === slot && !mouseOn(slot)}
			<svg class="arrow" viewBox="0 0 12 19" aria-hidden="true" style:left="{(rowAt.x / 1152) * 100}%" style:top="{(rowAt.y / 900) * 100}%">
				<path d="M0.5 0.5v15l4-4 3 7 2.5-1-3-7h5.5z" />
			</svg>
		{/if}
		{#if !own && fullSlot === slot}
			<div class="fsbar" role="toolbar" tabindex="-1" onmouseenter={() => (onBar = true)} onmouseleave={() => ((onBar = false), (peek = false))}>
				{@render lockButton(slot)}
				{@render lockClickBox()}
				{@render fullButton(slot)}
				{@render sunKeysRow(true)}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet screenOwn(/** @type {number} */ slot)}
	{@render screen(slot, true)}
{/snippet}

<!-- Where screen `slot` is when it is not here: in its window, above the toolbar, or in its node. -->
{#snippet screenElsewhere(/** @type {number} */ slot)}
	<p class="row">
		{#if wins[slot]}
			In its own tab.
			<button type="button" onclick={() => screenOut(slot)}>Show the tab</button>
			<button type="button" onclick={() => screenBack(slot)}>Bring it back here</button>
		{/if}
	</p>
{/snippet}

<PlacesPie button={false} side={true} {shelf} />
<div class="sparc" {@attach machine}>
	{#if error}<p class="failed" role="alert">{error}</p>{/if}
	{#if multiplayer || guest}
		{@render together()}
	{:else if entry.intro}
		<div class="together"><p class="note">{entry.intro}</p></div>
	{/if}
	<!-- The screens above the toolbar, side by side like the Sun's desktop, or stacked: one target for pointer lock, so the pointer goes from screen to screen. -->
	<div class="screens" class:stacked role="presentation" bind:this={row} onmousedown={rowDown} onmouseup={(e) => rowLocked() && up(e)} onmousemove={rowMove} oncontextmenu={(e) => e.preventDefault()}>
		{#each cards as _kind, slot (slot)}
			{#if one ? slot === shownSlot : where[slot] === 'stage'}
				{#if wins[slot]}
					<div class="stage away">{@render screenElsewhere(slot)}</div>
				{:else}
					{@render screen(slot, false)}
				{/if}
			{/if}
		{/each}
	</div>
	{#if backAt}
		<div class="back-at" style:left="{backAt.x}px" style:top="{backAt.y}px" aria-hidden="true"></div>
	{/if}
	{@render status()}
	<MachineToolbar {bar} label="The SPARCstation's toolbar">
		{#snippet lead()}<PlacesPie button={false} handle shelf={shelf} />{/snippet}
	</MachineToolbar>
	<div class="outline" aria-label="The SPARCstation's outline">
		{#if shelf.has('sparc-about') && !shelf.out('sparc-about')}<AboutPanel away {bar} machine="sparc" />{/if}
		{#each order.filter((k) => shelf.out(k)) as key (key)}
			{#if key === 'sparc-screen'}
				<Outline id="sparc-screen" icon="🖥️" menu={screenMenu} move={moveNode} title="The screen" hint="The pointer, the keyboard, and the screen filling the window" summary={locked ? 'Pointer lock on' : wantLock ? 'Open Look moved the pointer' : 'Pointer lock off'}>
					<p class="row"><Pinnable {bar} id="pointer-lock" /><Pinnable {bar} id="fullscreen" /><Pinnable {bar} id="screen-window" /></p>
					<p class="row"><Pinnable {bar} id="copy-screen" /></p>
					<p class="row"><Pinnable {bar} id="lock-on-click" /><Pinnable {bar} id="escape-through" /></p>
					<p class="note">{lockTitle}</p>
					<p class="note">
						Keys go to the Type 5 keyboard while the screen is focused, the pointer is locked, or nothing else is taking them. Delete is the Sun Delete key. The speaker opens on the first click or key.
					</p>
					{#if multi}
						<p class="note">
							This machine has {cards.length} screens, each in a node of its own below: shown above the toolbar, in its node, or in a tab of its own. A screen shown nowhere costs nothing. {#if desktop.length > 1}The Sun mouse is on {desktop.map((d) => `screen ${d + 1}`).join(' and ')}, one window system side by side, left to right: the cursor goes off one's right edge onto the next. A click on another screen gives it the keys.{:else}The Sun mouse is on {screenTitle(mouseSlot)}; a click on another screen gives it the keys.{/if}
						</p>
					{/if}
				</Outline>
			{:else if key === 'sparc-engelbart'}
				<Outline id="sparc-engelbart" icon="🖱️" move={moveNode} title="Engelbart Mouse and Keyset" hint="Engelbart's mouse and five-key chord keyset, in 3D and working, plugged into this machine"><EngelbartPanel port={keysetPort} /></Outline>
			{:else if key === 'sparc-keys'}
				<Outline id="sparc-keys" icon="⌨️" move={moveNode} title="The Sun keyboard" hint="Stop, Again, Props, Copy, Paste, Help and the other keys a host keyboard lacks, and the whole Type 5" summary={latched.length ? 'keys held' : ''} pin={{ bar, id: 'sun-keyboard' }}>
					<p class="row"><Pinnable {bar} id="sun-keys" /></p>
					<p class="row"><Pinnable {bar} id="option-meta" /></p>
					{@render sunBoard()}
					<p class="note">
						A click on a key presses it and lets it go. Stop, the ◆ Metas, Shift, Control, Alt and Alt Graph stay down until the next key, from here or from your keyboard: Stop, then A, is L1-A. The lights are the ones SunOS sets: Caps Lock, Num Lock, Scroll Lock and Compose. Escape is here too, for when the browser keeps it.
					</p>
				</Outline>
			{:else if key.startsWith('sparc-screen-')}
				{@const slot = cards.findIndex((_, s) => screenNode(s) === key)}
				{#if multi && slot >= 0}
					<Outline
						id={key}
						move={moveNode}
						title={screenTitle(slot)}
						hint={slot === 0 ? 'The console: what the boot PROM and the kernel print, and a login' : 'A screen for a window system: openwin -dev /dev/' + cards[slot] + (unitOf(slot) - 1)}
						summary={wins[slot] ? 'in its own tab' : where[slot] === 'stage' ? 'above the toolbar' : nodeOpen[slot] ? 'here' : 'hidden'}
						bind:open={nodeOpen[slot]}
					>
						<p class="row">
							{#if where[slot] === 'stage'}
								<button type="button" onclick={() => placeScreen(slot, 'node')}>Into this node</button>
							{:else}
								<button type="button" onclick={() => placeScreen(slot, 'stage')}>Above the toolbar</button>
							{/if}
							{@render windowButton(slot)}
							{#if mouseSlot === slot}
								<span class="note">The mouse is here.</span>
							{:else}
								<button type="button" title="The Sun mouse moves on this screen; clicks on the others only give them the keys" onclick={() => (mouseSlot = slot)}>The mouse here</button>
							{/if}
						</p>
						{#if where[slot] === 'node' && !wins[slot]}
							{@render screen(slot, false)}
						{/if}
					</Outline>
				{/if}
			{:else if key === 'sparc-run'}
				<Outline id="sparc-run" icon="⚙️" menu={runMenu} move={moveNode} title="Run" hint="How fast it runs, and Stop-A back to the PROM" summary={runSummary} pin={{ bar, id: 'sparc-stats' }}>
					<p class="row"><Pinnable {bar} id="speed" /><Pinnable {bar} id="stop-a" /><Pinnable {bar} id="readout" /></p>
					<p class="row"><Pinnable {bar} id="key-pace" /></p>
					{@render statsPanel()}
				</Outline>
			{:else if key === 'sparc-sunos'}
				<Outline id="sparc-sunos" move={moveNode} detach title="SunOS" hint="Its processes, load and counters, read from the kernel's memory, as ps and vmstat would show them" summary={sunosSummary}>
					<SparcSunos {inspect} />
				</Outline>
			{:else if key === 'sparc-memory'}
				<Outline id="sparc-memory" move={moveNode} detach title="Memory" hint="Code and words through the MMU, in any context, and the registers" summary={inspect.mem ? `PC ${(inspect.mem.cpu.pc >>> 0).toString(16).padStart(8, '0')} ${inspect.name(inspect.mem.cpu.pc)}` : ''}>
					<SparcMemory {inspect} />
				</Outline>
			{:else if key === 'sparc-map'}
				<Outline id="sparc-map" move={moveNode} detach title="Virtual memory" hint="What each MMU context maps: the pages, where they are, and their bits" summary={inspect.map ? `context ${inspect.map.ctx}` : ''}>
					<SparcMap {inspect} />
				</Outline>
			{:else if key === 'sparc-disk'}
				<Outline id="sparc-disk" icon="💾" menu={diskMenu} move={moveNode} title="The disk" hint="What has been read from the disk image, and the writes this browser keeps" summary={diskSummary} pin={{ bar, id: 'sparc-disk' }}>
					{@render diskPanel()}
					<p class="note">Host ID {modelId === 'ss1' ? '51000001' : '55000001'}. Ethernet address 8:0:20:0:0:1. The clock is this computer's time.</p>
				</Outline>
			{:else if key === 'sparc-net'}
				<Outline id="sparc-net" icon="🌐" menu={netMenu} move={moveNode} title="The network" hint="Everything on the network, live: this fleet's machines and switch, the other players and how WebRTC reaches them, every connection, the streams, and the configuration" summary={netRoom ? roomHost : netName} pin={{ bar, id: 'sparc-net' }}>
					{@render netPanel()}
				</Outline>
			{:else if key === 'sparc-tape'}
				<Outline id="sparc-tape" icon="📼" move={moveNode} detach title="Record and replay" hint="Record what you do to the machine and this page, and play it back" summary={tape.mode === 'recording' ? 'recording' : tape.mode === 'playing' ? 'replaying' : ''}>
					<TapePanel {tape} cartridge={cartridgeOf(entry)} entry={entry.id} name="{entry.title || 'SPARCstation'} recording" live={!!stats} />
					<p class="note">The keyboard, the mouse and both serial ports are recorded. What arrives over the network is not, so a replay of a game with other players will drift from what happened.</p>
				</Outline>
			{:else if key === 'sparc-snaps'}
				<Outline id="sparc-snaps" icon="📸" move={moveNode} detach title="Snapshots" hint="Save the machine as it is, and load one back into it" summary="">
					<SnapshotsPanel cartridge={cartridgeOf(entry)} label={entry.title || 'the SPARCstation'} suggest={entry.id} entry={entry.id} live={!!stats} take={() => takeSnap()} put={(files) => putSnap(files)} unit="cycles" />
					<p class="note">A snapshot is this SPARCstation, on the same disk.</p>
				</Outline>
			{:else if key === 'sparc-serial'}
				<Outline id="sparc-serial" menu={() => termA?.menu() ?? []} move={moveNode} detach title="Serial port A" hint="A glass tty on ttya: what the machine prints there, and a line to type to it" summary={tty ? 'text' : 'quiet'}>
					<TextConsole bind:this={termA} tty={ttyA} label="ttya" voiceKey="sparc-ttya" />
				</Outline>
			{:else if key === 'sparc-serial-b'}
				<Outline id="sparc-serial-b" menu={() => termB?.menu() ?? []} move={moveNode} detach title="Serial port B" hint="A glass tty on ttyb: what the machine prints there, and a line to type to it" summary="glass tty">
					<TextConsole bind:this={termB} tty={ttyB} label="ttyb" voiceKey="sparc-ttyb" />
				</Outline>
			{:else if key === 'sparc-simcity'}
				{#if simcityPage}
					<Outline id="sparc-simcity" move={moveNode} detach title="SimCity's console" hint="SimCity's Tcl, on the connection it dials to Titan, as the PDP-10's console types to ITS" summary={simcityVersion ? `SimCity ${simcityVersion} answers` : 'waiting for SimCity'}>
							{#if !simcityVersion}
								<p class="note">Waiting for SimCity to call Titan. It calls once simcitynet.tcl is on its disk and the game has started.</p>
							{/if}
							{#if cityNow}
								{@const ev = cityNow.evaluation}
								<p class="city" aria-live="polite">
									<b>{cityNow.name || 'A city with no name'}</b>
									{cityNow.date ?? cityNow.year}
									· {money(cityNow.funds)}
									{#if ev}· {ev.population?.toLocaleString('en-US') ?? '?'} people, {ev.cityClass.toLowerCase()}, score {ev.score ?? '?'}{/if}
									· tax {cityNow.tax ?? '?'}%
									· {cityNow.speed === 0 ? 'paused' : `speed ${cityNow.speed ?? '?'}`}
									{#if cityMessage}<br /><span class="said">{cityMessage}</span>{/if}
								</p>
							{/if}
							<TextConsole tty={simConsole} label="SimCity's console" voiceKey="simcity-console" />
							<details>
								<summary>The interface's line</summary>
								<p class="note">What the page itself asks SimCity (&gt; sent, &lt; answered), the guide's Run buttons included.</p>
								<TextConsole tty={simTraffic} label="SimCity's interface line" monitor rows={8} />
							</details>
					</Outline>
				{/if}
			{:else if key === 'sparc-news'}
				{#if newsPage}
					<Outline id="sparc-news" move={moveNode} detach title="NeWS psh executive" hint="PostScript on the NeWS server's port 2000, through Titan: a process of its own, as psh's, with the NeWS package, the debugger, and HyperLook where it runs" summary={newsCall ? 'connected' : 'not connected'}>
						<p class="row">
							{#if newsCall}
								<button onclick={disconnectNews} title="Close the connection; its process ends">Disconnect</button>
							{:else}
								<button onclick={connectNews} disabled={newsDialing} title="Titan connects to the NeWS server's 2000 and starts an executive there, with the NeWS package, the debugger, and HyperLook where it runs">Connect to NeWS</button>
							{/if}
						</p>
						{#if newsNote}<p class="note">{newsNote}</p>{/if}
						<TextConsole tty={newsConsole} label="NeWS psh executive" voiceKey="news-console" />
					</Outline>
				{/if}
			{:else if key === 'sparc-prefs'}
				<Outline id="sparc-prefs" icon="🔧" move={moveNode} title="Preferences" hint="The toolbar and the outline, as this browser keeps them" summary="">
					<p class="row">
						<label title="What you point with, so the page can give you what it lacks: with a trackpad or a two-button mouse on a Mac, Command-click is the Sun's middle button">
							Your pointing device:
							<select value={myDevice} onchange={(e) => setMyDevice(e.currentTarget.value)}>
								<option value="">not said</option>
								{#each DEVICES as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
							</select>
						</label>
					</p>
					{#if myDevice}<p class="note">{DEVICES.find((d) => d.id === myDevice)?.about}</p>{/if}
					<PagePrefs {bar} keys={PREF_KEYS} pies="sparc-pies" />
				</Outline>
			{:else if key === 'sparc-pies'}
				<PieGuide machine="sparc" move={moveNode} />
			{:else if key === 'sparc-about'}
				<AboutPanel {bar} machine="sparc" move={moveNode} />
			{:else}
				{@const guide = guides.find((g) => g.id === key)}
				{#if guide}
					<Outline id={guide.id} move={moveNode} href={guidePage(guide.at)} title={guide.title} hint={guide.hint} opened={guide.at === entry.guide}>
						<GuideDoc at={guide.at} run={simcityPage || newsPage ? runInGuide : undefined} />
						<!-- A guide's parts for each kind of computer, the person's own open first. -->
						{#each guide.parts ?? [] as part (part.id)}
							<Outline id={part.id} move={moveNode} title={part.title} hint={part.hint} opened={part.os === host.os}>
								<GuideDoc at={part.at} />
							</Outline>
						{/each}
					</Outline>
				{/if}
			{/if}
		{/each}
		<ShelfNote {shelf} />
	</div>
</div>

<style>
	.sparc {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 1152px;
	}
	.screens {
		display: flex;
		gap: 0.4rem;
		align-items: flex-start;
	}
	.screens > .stage {
		flex: 1 1 0;
		min-width: 0;
	}
	.screens.stacked {
		flex-direction: column;
		align-items: stretch;
	}
	.screens.stacked > .stage {
		flex: none;
	}
	/* Pushing against an edge: a glow along it that grows with the push, and what more will do. */
	.push {
		position: absolute;
		inset: 0;
		pointer-events: none;
		display: flex;
		color: #1b1405;
		font: 600 0.95rem/1.2 system-ui, sans-serif;
		--glow: rgb(245 198 106 / calc(0.25 + 0.6 * var(--p)));
	}
	.push span {
		margin: 0.6rem;
		padding: 0.3rem 0.6rem;
		border-radius: 0.4rem;
		background: rgb(245 198 106 / calc(0.55 + 0.45 * var(--p)));
	}
	.push-left { background: linear-gradient(to right, var(--glow), transparent calc(4% + 22% * var(--p))); align-items: center; justify-content: flex-start; }
	.push-right { background: linear-gradient(to left, var(--glow), transparent calc(4% + 22% * var(--p))); align-items: center; justify-content: flex-end; }
	.push-top { background: linear-gradient(to bottom, var(--glow), transparent calc(4% + 22% * var(--p))); align-items: flex-start; justify-content: center; }
	.push-bottom { background: linear-gradient(to top, var(--glow), transparent calc(4% + 22% * var(--p))); align-items: flex-end; justify-content: center; }
	/* Where the pointer comes back when pushing out lets it go: a ring that closes on it. */
	.back-at {
		position: fixed;
		width: 3rem;
		height: 3rem;
		margin: -1.5rem 0 0 -1.5rem;
		border: 3px solid #f5c66a;
		border-radius: 50%;
		pointer-events: none;
		z-index: 50;
		animation: back-at 1.4s ease-out forwards;
	}
	@keyframes back-at {
		from { transform: scale(3); opacity: 0; }
		30% { opacity: 1; }
		to { transform: scale(0.4); opacity: 0; }
	}
	.stage {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.anchor {
		position: absolute;
		width: 1.4rem;
		height: 1.4rem;
		transform: translate(-50%, -50%);
		pointer-events: none;
		fill: none;
		stroke: #f5c66a;
		stroke-width: 2;
		filter: drop-shadow(0 0 1px #000);
	}
	.arrow {
		position: absolute;
		width: 18px;
		pointer-events: none;
		fill: #000;
		stroke: #fff;
		stroke-width: 1;
	}
	/* Full screen, nothing but the Sun's screen: the bar slides down over it from the top edge. */
	.stage:fullscreen {
		position: relative;
		box-sizing: border-box;
		padding: 0;
		background: #000;
	}
	.stage:fullscreen canvas {
		flex: 1;
		min-height: 0;
		width: 100%;
		height: 100%;
		aspect-ratio: auto;
		object-fit: contain;
	}
	.stage:fullscreen canvas:focus {
		outline: none;
	}
	.stage:fullscreen .fsbar {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		z-index: 1;
		margin: 0;
		padding: 0.3rem 0.5rem;
		background: rgb(17 17 17 / 0.92);
		color: #ddd;
		transform: translateY(-100%);
		transition: transform 0.15s;
	}
	.stage:fullscreen.peek .fsbar {
		transform: none;
	}
	/* Its own window: the bar, and the screen as big as the window lets it be, in its shape. */
	.stage.own {
		box-sizing: border-box;
		height: 100vh;
		padding: 0.3rem;
		background: #111;
		color: #ddd;
	}
	.stage.own canvas {
		flex: 1;
		min-height: 0;
		height: 100%;
		aspect-ratio: auto;
		object-fit: contain;
	}
	.stage.away {
		padding: 0.5rem 0;
	}
	canvas {
		width: 100%;
		aspect-ratio: 1152 / 900;
		background: #000;
		outline: none;
		cursor: default;
	}
	canvas.hide {
		cursor: none;
	}
	canvas:focus {
		outline: 2px solid #4a7ab0;
		outline-offset: -2px;
	}
	.failed {
		margin: 0 0 0.5rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid #c8a040;
		color: #e8d89f;
		background: #2a2410;
	}
	.status {
		margin: 0;
		min-height: 1.4em;
		line-height: 1.4em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		font-variant-numeric: tabular-nums;
	}
	.labels {
		display: inline-grid;
	}
	.labels > span {
		grid-area: 1 / 1;
		visibility: hidden;
	}
	.labels > span.shown {
		visibility: visible;
	}
	.fsbar,
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 0.2rem 0;
	}
	.lock.want:not(.on) {
		background: #f5c66a;
		color: #1a1813;
		outline: 2px solid #c90;
	}
	.lock.on {
		background: #1a1813;
		color: #f5c66a;
	}
	.readout {
		font-variant-numeric: tabular-nums;
	}
	.keypace {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0 0.3rem;
		border-radius: 3px;
		white-space: nowrap;
		cursor: pointer;
	}
	.speed {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}
	.auto {
		font: 0.62rem ui-monospace, monospace;
		padding: 0 0.3rem;
		height: 1.4rem;
	}
	.auto.on {
		background: #9fe8a0;
		color: #000;
	}
	/* The mouse floats: the keys start at its top, beside it, and run on in full lines under it. */
	.sunkeys {
		display: flow-root;
		min-width: 0;
		line-height: 1;
	}
	.sunkeys > button {
		margin: 0 0.3rem 0.3rem 0;
		padding: 0.1rem 0.35rem;
		font: inherit;
		font-size: 0.75rem;
		line-height: 1.2;
		vertical-align: top;
	}
	.keypace.held {
		background: #f5c66a;
		color: #000;
	}
	.city {
		margin: 0 0 0.4rem;
		font: 0.8rem ui-monospace, monospace;
	}
	.city .said {
		opacity: 0.8;
		font-style: italic;
	}
	.outline {
		display: flex;
		flex-direction: column;
		font: 0.8rem ui-monospace, monospace;
		border-bottom: 1px solid color-mix(in srgb, currentColor 18%, transparent);
	}
	.together {
		margin: 0 0 0.4rem;
	}
	.together .row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3em 1em;
		align-items: baseline;
	}
	.together .small {
		font-size: 0.85em;
		margin-top: 0;
	}
	.who {
		opacity: 0.6;
		font-family: ui-monospace, monospace;
		font-size: 0.9em;
	}
	.invite {
		display: inline-flex;
		gap: 0.6em;
		align-items: baseline;
		white-space: nowrap;
	}
	.note {
		margin: 0.3rem 0;
		opacity: 0.85;
		font-family: system-ui, sans-serif;
	}
	.screens-pick {
		display: inline-flex;
		gap: 0.2rem;
		align-items: center;
	}
	.screens-pick button.on {
		outline: 2px solid currentColor;
	}
</style>
