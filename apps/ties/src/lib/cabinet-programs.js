/**
 * What the cabinet applet can boot. Each entry loads its own tapes, adds any
 * peripherals it needs, deposits itself and sets the console. Sources are
 * inlined by vite (?raw for text, ?url&inline for binary tape) so the offline
 * bundle carries them too.
 */
import {
	PaperTape,
	bootDuel,
	duelResult,
	DUEL_START,
	DUEL_SWITCHES,
	DUEL_SYMBOLS,
	assembleLp370,
	bootLp370,
	lp370Demo,
	assembleHilo,
	hiloFinished,
	bootHilo,
	hiloDemo,
	assembleLander,
	bootLander,
	landerDemo,
	houseDemo,
	LP370_SWITCHES,
	sourceFromAsm,
	symelecSources,
	Rb09,
	parseRbImage,
	readInAndGo,
	unixKey,
	unixEcho,
	unixDemo,
	UNIXV0_BOOT_ORIGIN,
	compileForth,
	assembleForthKernel,
	bootForth,
	ForthDevice,
	setForthColumns,
	forthDemo,
	ultimateDemo,
	turingDemo,
	TuringDevice,
	UltimateMachine,
	HAND_CHAINS,
	HAND_REG,
	UM_DEFAULT_TIMING,
	spokenNumbers,
	Cabinet,
	Pdp7,
	Type340,
	LightPen,
	Teletype,
	Clock,
	TinyTitan,
	DemoPlayer,
	Telemeter,
	palace,
	watch
} from '@wwsff/cabinet';
import { loadSymelec } from './symelec-boot.js';
import { createHandController } from './hand-controller.js';
import { symelecHint } from './symelec-hints.js';
import page6 from '../../../../packages/cabinet/tapes/lp370/page6.s?raw';
import lp370 from '../../../../packages/cabinet/tapes/lp370/lp370.s?raw';
import outnox from '../../../../packages/cabinet/tapes/lp370/outnox.s?raw';
import hiloSource from '../../../../packages/cabinet/tapes/hilo/hilo.s?raw';
import landerSource from '../../../../packages/cabinet/tapes/lander/lander.s?raw';
import readlnSource from '../../../../packages/cabinet/tapes/lib/readln.s?raw';
import symelecSymbols from '../../../../packages/cabinet/tapes/symelec/symelec-symbols.tsv?raw';
import rimUrl from '../../../../packages/cabinet/tapes/duel/rim.pt?url&inline';
import duelUrl from '../../../../packages/cabinet/tapes/duel/duel.pt?url&inline';

async function bytes(url) {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`${url}: ${r.status}`);
	return new Uint8Array(await r.arrayBuffer());
}

async function gunzip(data) {
	// Servers that send .gz with Content-Encoding: gzip hand it over already unzipped.
	if (data[0] !== 0x1f || data[1] !== 0x8b) return data;
	const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
	return new Uint8Array(await new Response(stream).arrayBuffer());
}

// One platter per page: files written in UNIX survive a reboot, until the page reloads.
let unixPlatter = null;
let unixBootTape = null;
/** The kernel's namelist, as nm printed it after UNIX assembled itself (scripts/unix-nm.mjs). */
let unixSymbols = [];

const octal = (w, n = 4) => (w & 0o777777).toString(8).padStart(n, '0');

const REPO = 'https://github.com/SimHacker/WillWrightShowForFood/blob/main';
const CABINET = `${REPO}/packages/cabinet`;

/**
 * The DATAHAND panel's picture, every animation frame: the camera mirrored with the
 * tracker's 21 points over it, or the demo or slider hand on black. Returns the
 * text beside it: where the hand comes from, the tracker's state, and the
 * device's registers as the PDP-7 last latched them.
 */
function drawHandPanel(canvas, { datahand, handCamera, handMode, instructions }, { box, t340 }) {
	if (!box.devices.includes(datahand)) throw new Error('DATAHAND controls are not connected to this cabinet');
	const ctx = canvas.getContext('2d');
	const W = canvas.width;
	const H = canvas.height;
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.fillStyle = '#000';
	ctx.fillRect(0, 0, W, H);
	const st = handCamera?.stats;
	const video = handCamera?.video;
	// Mirror the picture, as people expect of a webcam; the points are in the unmirrored image.
	ctx.setTransform(-1, 0, 0, 1, W, 0);
	if (video?.readyState >= 2) {
		ctx.globalAlpha = handMode === 'camera' ? 1 : 0.3;
		ctx.drawImage(video, 0, 0, W, H);
		ctx.globalAlpha = 1;
	}
	// Over the camera, only what the tracker sees in this video frame; otherwise the hand the DataHand was fed.
	const pts = handMode === 'camera' ? st?.result?.landmarks?.[0] : null;
	const f = handMode === 'camera' ? (pts ? { points: pts, handedness: datahand?.last?.handedness } : null) : (datahand?.last ?? null);
	if (f) {
		const P = f.points.map((p) => [p.x * W, p.y * H]);
		ctx.lineWidth = 3;
		ctx.strokeStyle = '#3f3';
		for (const chain of HAND_CHAINS) {
			ctx.beginPath();
			chain.forEach((i, k) => (k ? ctx.lineTo(...P[i]) : ctx.moveTo(...P[i])));
			ctx.stroke();
		}
		f.points.forEach((p, i) => {
			// Nearer the camera is bigger: z is negative toward it, relative to the wrist.
			const r = Math.max(2, 5 - p.z * 40);
			ctx.fillStyle = [4, 8, 12, 16, 20].includes(i) ? '#ff4' : i === 0 ? '#f4f' : '#f44';
			ctx.beginPath();
			ctx.arc(P[i][0], P[i][1], r, 0, 2 * Math.PI);
			ctx.fill();
		});
	}
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.font = '20px monospace';
	ctx.fillStyle = handMode === 'camera' ? '#3f3' : '#ff4';
	ctx.fillText(handMode === 'camera' ? `LIVE — ${f?.handedness?.toUpperCase() ?? ''} HAND` : handMode === 'manual' ? 'MANUAL HAND' : 'SYNTHETIC DEMO — NOT YOUR HAND', 10, 26);
	const r = datahand?.registers() ?? [];
	const flex = r.slice(HAND_REG.flex, HAND_REG.flex + 5).map((v) => String(Math.round((v * 100) / 16384)).padStart(3));
	const lines = [
		instructions.title,
		`source   ${handMode}`,
		...(st
			? [
					`camera   ${(st.camera || '?').slice(0, 32)}`,
					`video    ${video?.videoWidth ?? 0}x${video?.videoHeight ?? 0}`,
					`tracker  ${st.delegate || '?'}  ${st.fps.toFixed(1)} fps  ${st.detectMs.toFixed(1)} ms`,
					`frames   ${st.frames}, a hand in ${st.hands}`,
					`seen     ${st.side ? `${st.side} (as if mirrored) ${(st.score * 100).toFixed(0)}%` : 'nothing'}`,
					...(st.error ? [`error    ${st.error}`] : [])
				]
			: []),
		`device   fed ${datahand?.frames ?? 0}, latched ${datahand?.latches ?? 0}`,
		`340      frames ${t340.frame}, status ${t340.status.toString(8)}`,
		`status   ${r[HAND_REG.status] ?? 0}${r[HAND_REG.status] & 1 ? (r[HAND_REG.status] & 2 ? ' right' : ' left') : ' no hand'}`,
		`wrist    ${r.slice(HAND_REG.wrist, HAND_REG.wrist + 3).join(' ')}`,
		`flex %   T${flex[0]} I${flex[1]} M${flex[2]} R${flex[3]} P${flex[4]}`,
		`pinch    ${r[HAND_REG.pinch] ?? 0} px`
	];
	return lines.join('\n');
}

function handControls({ extra = () => [] } = {}) {
	const controller = createHandController();
	return {
		peripherals: (ctx) => [...controller.peripherals(), ...extra(ctx)],
		toggles: controller.toggles,
		sliders: controller.sliders,
		dispose: controller.dispose,
		activate: controller.activate,
		panel: {
			label: 'DataHand',
			title: 'The DataHand: where the hand comes from, and what the tracker sees.',
			canvasLabel: 'The camera, mirrored, with the hand the tracker found drawn over it',
			instructions: () => controller.snapshot().instructions,
			draw: (canvas, cabinet) => drawHandPanel(canvas, controller.snapshot(), cabinet)
		},
		createInstance() {
			return { ...this, ...handControls({ extra }) };
		}
	};
}

const LP = LP370_SWITCHES;
let lp370Program = null;
let hiloProgram = null;
let landerProgram = null;

/** symelec-symbols.tsv: name, octal address, source, flags; # lines are comments. */
function parseSymbolTsv(text) {
	return text
		.split('\n')
		.filter((l) => l && !l.startsWith('#'))
		.map((l) => {
			const [name, addr] = l.split('\t');
			return { name, addr: parseInt(addr, 8) };
		});
}

/** Forth kernels by file (tapes/pdp7forth/VARIANTS.yml): the menu runs the full-names copy; Mitch's kernel.s stays for tests. */
const FORTH_KERNELS = {
	'kernel.s': () => import('../../../../packages/cabinet/tapes/pdp7forth/kernel.s?raw'),
	'kernel-names-full.s': () => import('../../../../packages/cabinet/tapes/pdp7forth/kernel-names-full.s?raw'),
	'kernel-names-full-extended.s': () => import('../../../../packages/cabinet/tapes/pdp7forth/kernel-names-full-extended.s?raw')
};

/**
 * Forth sources a menu entry can add after the rings, compiled in this order.
 * pixie: false leaves PIXIE's rings out (pixie.s, rsppix.s, pixie.fs, the
 * RINGS panel): 8K holds the rings or a big extra like ultimate.fs, not both.
 */
const FORTH_EXTRAS = {
	'code.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/code.fs?raw'),
	'interrupt.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/interrupt.fs?raw'),
	'xmem.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/xmem.fs?raw'),
	'xmem-extended.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/xmem-extended.fs?raw'),
	'files.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/files.fs?raw'),
	'tags.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/tags.fs?raw'),
	'ultimate.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/ultimate.fs?raw'),
	'clip.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/clip.fs?raw'),
	'turtle3d.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/turtle3d.fs?raw'),
	'datahand.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/datahand.fs?raw'),
	'ultimate-hand.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/ultimate-hand.fs?raw'),
	'turing.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/turing.fs?raw'),
	'watch.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/watch.fs?raw'),
	'pcomp-tm.fs': () => import('../../../../packages/cabinet/tapes/pdp7forth/pcomp-tm.fs?raw')
};

function forthProgram({ id, label, kernelFile, extras = [], pixie: withRings = true, ...more }) {
	const built = { kernel: null, image: null };
	const program = {
		id,
		label,
		listing: { user: 'wmb,claude' },
		title: "Mitch Bradley's PDP-7 Forth, with turtle graphics on the 340. Type at the teletype: 4 0 DO 200 FD 90 RT LOOP",
		help: {
			text: 'Type a line and press Return: 2 3 + .  Draw: CS 4 0 DO 200 FD 90 RT LOOP.  Rings: RSAVINS S" SQUARE" NAMED, then RSAVINS .RING, and open RINGS.  WORDS lists every word. DEMO shows more.',
			links: [
				{ label: "Mitch's README", href: 'https://github.com/MitchBradley/pdp7forth#readme' },
				{ label: 'turtle words', href: 'https://github.com/MitchBradley/pdp7forth#the-turtle-words' }
			]
		},
		pen: false,
		tty: true,
		// PIXIE rings panel: RSPPIX's bounds and front door, as for SYMELEC (pixie.s).
		// LOAD puts a ring file in RSPPIX's area: its free list, reserve and permanent names.
		rings: withRings
			? [{ id: 'forth', label: 'Forth PIXIE Rings', beg: 'RBEG', end: 'REND', roots: 'RSAVINS', names: true, implant: { free: 'RFREE', endres: 'RENDRES', bot: 'RBOT', top: 'RTOP' } }]
			: [],
		// 8K is all of core the PDP-7 addresses without the memory extension, which the cabinet lacks.
		coreWords: 8192,
		demo: (h) => forthDemo(h),
		// The bus dance's watches: the turtle, its display list growing, the dictionary and the
		// ring space filling, how deep the words are nested on the return stack, and how full
		// the data stack is.
		listen: 'tx ty th dl> dp rfree rp sp',
		demoTitle: 'Reboot and type: arithmetic, a PIXIE ring grown, taken apart and rebuilt, then a square, a flower, a squiral, a snowflake and a daisy to edit',
		switches: 0,
		switchLabels: null,
		// Forth echoes what it reads, and reads a line at a time; the width goes into WORDS.
		ttyConfig: { duplex: 'full', input: 'line' },
		onTtyResize: ({ cpu, cols }) => built.image && setForthColumns(cpu, built.image, cols),
		symbols: () => [...(built.image?.labels ?? [])].map(([name, addr]) => ({ name, addr })),
		source: async () => (built.kernel ? sourceFromAsm(built.kernel, { id: 'as7', label: kernelFile, kind: 'source', dialect: 'as7' }) : null),
		async load() {
			if (built.image) return;
			const [sop, kernel, end, prelude, does, turtle, glue, rsppix, pixie, ...added] = await Promise.all([
				import('../../../../packages/cabinet/tapes/pdp7unix/sop.s?raw'),
				FORTH_KERNELS[kernelFile](),
				import('../../../../packages/cabinet/tapes/pdp7forth/end.s?raw'),
				import('../../../../packages/cabinet/tapes/pdp7forth/prelude.fs?raw'),
				import('../../../../packages/cabinet/tapes/pdp7forth/does.fs?raw'),
				import('../../../../packages/cabinet/tapes/pdp7forth/turtle.fs?raw'),
				withRings ? import('../../../../packages/cabinet/tapes/pdp7forth/pixie.s?raw') : null,
				withRings ? import('../../../../packages/cabinet/tapes/pdp7forth/rsppix.s?raw') : null,
				withRings ? import('../../../../packages/cabinet/tapes/pdp7forth/pixie.fs?raw') : null,
				...extras.map((f) => FORTH_EXTRAS[f]())
			]);
			// Mitch's build, in the page: as7 sop.s kernel.s end.s, with PIXIE rings (pixie.s, rsppix.s)
			// before end.s, then the prelude, CREATE DOES>, the turtle and the rings compiled on the machine.
			const rings = withRings ? { glue: glue.default, rsppix: rsppix.default } : undefined;
			built.kernel = assembleForthKernel({ sop: sop.default, kernel: kernel.default, end: end.default, kernelName: kernelFile, pixie: rings });
			const ringWords = withRings ? [pixie.default] : [];
			built.image = compileForth({ kernel: built.kernel, sources: [prelude.default, does.default, turtle.default, ...ringWords, ...added.map((m) => m.default)] });
		},
		// The Forth device runs this image's threads itself (FORTH-DEVICE.md): same core, so it needs
		// only the kernel's labels. It plugs into a Korz CPU's sea; the SIMH-style CPU has none.
		forthDevice: true,
		boot({ cpu, forth }) {
			bootForth(cpu, built.image);
			if (forth === 'hardware' && cpu.sea) return { forthDevice: new ForthDevice(built.image.labels).install(cpu) };
		},
		status() {
			return '';
		}
	};
	return Object.assign(program, more);
}

/**
 * boot({ cpu, box, extra, patches }) runs after the cabinet is built;
 * peripherals() are added to it. status(cpu) is the caption readout.
 * switchLabels names the console switches the program reads, bit 0 first.
 * keys maps KeyboardEvent.code to a switch the key holds while pressed.
 * tty: true opens the teletype panel when the program is chosen; display:
 * false boots without waiting for a picture on the tube.
 * demo(host) returns a scripted demo, run from a fresh boot; null if none.
 * typeAhead is typed at the teletype as each boot starts, as if from the
 * keyboard ("\n" is Return); the scripted demo boots without it.
 * symbols() lists { name, addr } for the Memory drawer, after boot.
 * rings lists the ring areas the PIXIE rings panel shows, each { id, label,
 * beg, end, roots } naming (by symbol or octal) the cells holding its bounds
 * and its root names; implant { free, endres, bot, top } lets LOAD put a ring
 * file there, and listen tunes how the bus dance hears it change. names: true
 * adds every permanent name RSPPIX keeps (the cells INIT put on its name list,
 * BOT up to TOP+1, the garbage collector's roots) after the named roots. CONFIG
 * edits, adds and removes them for the session.
 * listen names the words the bus dance watches, space separated; finish(cpu)
 * is { score, pan? } while a game or round is over, score 0 to 1, else null,
 * and the dance plays a hooray as it comes (AM-RADIO.md).
 * source() resolves to a SourceMap (source.ts) for the code and source views;
 * sources() instead resolves to several, each with meta { id, label, kind,
 * dialect }, and the memory panel offers a choice between them.
 * hint(hover, segments) names what the pointer rests on, { title, text } or
 * null; the applet shows the machine's own view of the stroke either way.
 * A stroke the program tagged with DTG (TAGS-AND-PIES.md) is captioned with
 * its tag's title first, with no hint needed.
 * halt says what a HLT means without touching the program: restart is where
 * play-again starts, explain(cpu) reads core into { title, text, score },
 * score a key of scores, the tally kept per program. Any other program gets
 * a plain "Halted at" with Continue.
 * Any program can be recorded and replayed by the applet (session.ts).
 */
export const PROGRAMS = [
	{
		id: 'symelec',
		label: 'PIXIE / SYMELEC (1972)',
		// As the 1972 listing heads every page: ASSEMBLED 12 2 72 AT 12,44,57 BY HL1470.
		listing: { user: 'HL1470', title: 'SYMELEC' },
		title: 'PIXIE / SYMELEC, 1972: Heinz Lemke’s circuit editor, from the listing',
		pen: true,
		demo: (h) => houseDemo(h),
		demoTitle: 'Reboot and let a scripted pen draw a picture, the 1972 way',
		switches: 0,
		switchLabels: null,
		symbols: () => parseSymbolTsv(symelecSymbols),
		// PIXIE rings panel: the cells holding the structure's bounds, and the cells holding its roots:
		// SAVINS, the front door, then every name SETUP1 and the rest INIT (EL, EL1, NM, SAVSUB, POINT,
		// LINE, SBPI), each where the program last had its finger in the picture. SYMELEC has one ring area. Its neighbours in core are display files (DFB to DFE, the
		// permanent one; TEMPDF, the one the pen draws into) and RSPPIX's stacks (BOT to TOP,
		// LPBEG, LKBEG to LKEND), not rings. FREE, ENDRES, BOT and TOP are the same cells Forth's
		// RSPPIX keeps, so a ring file saved from either machine LOADs into the other.
		rings: [{ id: 'picture', label: 'SYMELEC picture structure', beg: 'BEG', end: 'END', roots: 'SAVINS', names: true, implant: { free: 'FREE', endres: 'ENDRES', bot: 'BOT', top: 'TOP' } }],
		hint: symelecHint,
		// The listing, its Cambridge source, the as7 translation and the scan map (each line's rectangles
		// on the scanned pages), ~1 MB together; fetched only when a view needs them.
		async sources() {
			const [listing, cambridge, as7, scan] = await Promise.all([
				import('../../../../packages/cabinet/tapes/symelec/symelec-listing.txt?raw'),
				import('../../../../packages/cabinet/tapes/symelec/symelec.asm?raw'),
				import('../../../../packages/cabinet/tapes/symelec/symelec.s?raw'),
				import('../../../../characters/heinz-lemke/sources/pixie-assembler-listing-1972/scanmap/symelec-lines.json')
			]);
			return symelecSources({ listing: listing.default, cambridge: cambridge.default, as7: as7.default, scan: scan.default });
		},
		boot({ cpu, patches }) {
			loadSymelec(cpu, patches);
			cpu.pc = 0o22;
		},
		status(cpu) {
			return `${cpu.read(0o5641) & 0o1777},${cpu.read(0o5640) & 0o1777}`;
		},
		statusTitle: 'Light pen crosshair, X then Y, from SYMELEC’s own XCROSS and YCROSS. Each number is the low 10 bits of that word.'
	},
	{
		id: 'lp370',
		label: 'Light Pen Test (1964)',
		// No user ID survives; a 1964 PDP-4 had no logins. Named for the author, C. Stein.
		listing: { user: 'CSTEIN' },
		title: 'Type 370 light pen test, DEC-4-45-M, C. Stein, 1964: sensitivity, follow and field of view. Page 6 is reconstructed.',
		pen: true,
		demo: (h) => lp370Demo(h, lp370Program),
		demoTitle: 'Reboot and walk through the three tests: switches set, pen placed',
		switches: LP.sensitivity | LP.intensity(7),
		switchLabels: ['readout', 'sensitivity', '', 'follow', '', 'field of view', '', 'box x 4', 'box x 2', 'box x 1', '', 'box y 4', 'box y 2', 'box y 1', '', 'intensity 4', 'intensity 2', 'intensity 1'],
		symbols: () =>
			[...(lp370Program?.symbols ?? [])]
				.filter(([, addr]) => addr < 0o20000)
				.map(([name, addr]) => ({ name, addr })),
		source: async () => (lp370Program ? sourceFromAsm(lp370Program) : null),
		boot({ cpu }) {
			lp370Program ??= assembleLp370({ 'page6.s': page6, 'lp370.s': lp370, 'outnox.s': outnox });
			bootLp370(cpu, lp370Program, this.switches);
		},
		status(cpu) {
			const v = (n) => cpu.read(lp370Program.symbols.get(n));
			return `${octal(v('xpt'))},${octal(v('ypt'))} seen ${v('lpct')}`;
		},
		statusTitle: 'Light pen position, X then Y in octal, then how many times the pen has been seen.'
	},
	{
		id: 'duel',
		label: 'DUEL (1968)',
		// Both authors; their first names aren't known here.
		listing: { user: 'PETERSON,VINER' },
		title: 'DUEL, spacewar for two on a PDP-7, DECUS 7-40. From paper tape via the RIM loader. A control is active with its switch down.',
		pen: false,
		demo: null,
		switches: 0o777777,
		// Two players, one keyboard. A held key holds its switch down (0).
		keys: {
			KeyA: { bit: DUEL_SWITCHES.left.turnLeft, label: 'A' },
			KeyD: { bit: DUEL_SWITCHES.left.turnRight, label: 'D' },
			KeyS: { bit: DUEL_SWITCHES.left.back, label: 'S' },
			KeyW: { bit: DUEL_SWITCHES.left.forward, label: 'W' },
			KeyQ: { bit: DUEL_SWITCHES.left.fire, label: 'Q' },
			ArrowLeft: { bit: DUEL_SWITCHES.right.turnLeft, label: '←' },
			ArrowRight: { bit: DUEL_SWITCHES.right.turnRight, label: '→' },
			ArrowDown: { bit: DUEL_SWITCHES.right.back, label: '↓' },
			ArrowUp: { bit: DUEL_SWITCHES.right.forward, label: '↑' },
			Slash: { bit: DUEL_SWITCHES.right.fire, label: '/' },
			Enter: { bit: DUEL_SWITCHES.right.fire, label: 'Enter' }
		},
		keysActiveLow: true,
		keyHelp: 'Left ship: A D turn, W thrust, S back, Q fire. Right ship: ← → turn, ↑ thrust, ↓ back, / or Enter fire.',
		switchLabels: [
			'left turn left', 'left turn right', 'left back', 'left forward', 'left fire',
			'', '', '', '', '', '', '', '',
			'right turn left', 'right turn right', 'right back', 'right forward', 'right fire'
		],
		tapes: null,
		async load() {
			this.tapes ??= { rim: await bytes(rimUrl), duel: await bytes(duelUrl) };
		},
		peripherals() {
			return [new PaperTape()];
		},
		boot({ cpu, box, extra }) {
			if (!bootDuel(box, cpu, extra[0], this.tapes.rim, this.tapes.duel)) throw new Error('DUEL did not load to 646');
			cpu.switches = this.switches;
		},
		// Found by experiment (DUEL_SYMBOLS): a duet, each ship's words panned to its side.
		symbols: () => DUEL_SYMBOLS.map(([name, addr]) => ({ name, addr })),
		listen: 'left-x left-y left-heading left-vx left-vy right-x right-y right-heading right-vx right-vy left-torpedo right-torpedo',
		finish(cpu) {
			const r = cpu.halted ? duelResult(cpu) : null;
			return r === null ? null : { score: r === 'draw' ? 0.4 : 1, pan: r === 'left' ? -0.6 : r === 'right' ? 0.6 : 0 };
		},
		// DUEL halts at 721 when a round ends and leaves the outcome in 1157 (tapes/duel/README.md).
		halt: {
			restart: DUEL_START,
			scores: { left: 'Left', right: 'Right', draw: 'Draws' },
			explain(cpu) {
				const r = duelResult(cpu);
				if (r === 'left') return { title: 'Left wins', text: 'A torpedo hit the right ship.', score: r };
				if (r === 'right') return { title: 'Right wins', text: 'A torpedo hit the left ship.', score: r };
				if (r === 'draw') return { title: 'Draw', text: 'The ships collided.', score: r };
				return null;
			}
		},
		status() {
			return '';
		}
	},
	{
		id: 'hilo',
		label: 'HILO (2026)',
		listing: { user: 'A2DEH,CLAUDE' },
		title: 'HILO, a number guessing game on the teletype. Written for this cabinet in 2026, not a period program.',
		help: {
			text: 'Press Return, then guess a number from 0 to 99. Type it and press Return, or just say it: it goes in by itself. Say “return” for Return; other talk is ignored.',
			links: [{ label: 'hilo.s', href: `${CABINET}/tapes/hilo/hilo.s` }]
		},
		pen: false,
		tty: true,
		display: false,
		// READLN echoes and erases, so full duplex and raw keys; spoken and pasted numbers go in after a pause.
		ttyConfig: { duplex: 'full', input: 'raw', wrap: true, autoEnter: 900 },
		spoken: spokenNumbers,
		demo: (h) => hiloDemo(h, hiloProgram),
		// Yes, the dance gives the number away: your last guess sung as a pitch, the secret whistled
		// now and then on the same scale, so a right guess is a unison.
		listen: 'guess!0-99 secret~0-99',
		// Play again? The fewer guesses it took, the bigger the hooray.
		finish: (cpu) => (hiloProgram ? hiloFinished(cpu, hiloProgram) : null),
		challenge: {
			id: 'hilo-mind-reader',
			label: 'Mind Reader',
			goal: 'Guess the number on your first try, four games in a row. Looking in memory is allowed.',
			where: { path: 'games/hilo', machine: 'PDP-7', program: 'HILO' },
			how: [
				{ text: 'Press Return in the Teletype: HILO picks its number.' },
				{ text: 'Open Memory and pick SECRET from the symbol list.', show: { node: 'pdp7-mem', symbol: 'secret' } },
				{ text: 'The word is in octal: 000041 is 4 eights and 1, so 33 (EXPLAIN says it in decimal). Type that and Return.' },
				{ text: 'Return to play again, and look again: the number is new each game.' }
			],
			row: 4,
			win: (done) => done.tries === 1,
			// HILO catches the streak itself and prints the four secrets as a continuation: the clue
			// this goal leaves for the next, different for every player.
			clue: {
				label: 'continuation',
				read: (cpu) => ['k1', 'k2', 'k3', 'k4'].map((k) => String(cpu.read(hiloProgram?.symbols.get(k) ?? 0) & 0o777777).padStart(2, '0')).join('')
			}
		},
		demoTitle: 'Reboot and let a scripted operator play one game by halving',
		switches: 0,
		switchLabels: null,
		symbols: () => [...(hiloProgram?.symbols ?? [])].map(([name, addr]) => ({ name, addr })),
		source: async () => (hiloProgram ? sourceFromAsm(hiloProgram) : null),
		boot({ cpu }) {
			hiloProgram ??= assembleHilo(hiloSource, readlnSource);
			bootHilo(cpu, hiloProgram);
		},
		status(cpu) {
			return `guesses ${cpu.read(hiloProgram.symbols.get('tries'))}`;
		},
		statusTitle: 'Guesses so far, the program’s own tries counter.'
	},
	{
		id: 'lander',
		label: 'LANDER (2026)',
		listing: { user: 'A2DEH,CLAUDE' },
		title: 'LANDER, a lunar landing game on the teletype: type the fuel to burn each second. Written for this cabinet in 2026, not a period program.',
		help: {
			text: 'Each second, give the fuel to burn: type it and press Return, or just say it. Say “return” for Return; other talk is ignored. Land at low speed.',
			links: [{ label: 'lander.s', href: `${CABINET}/tapes/lander/lander.s` }]
		},
		pen: false,
		tty: true,
		display: false,
		ttyConfig: { duplex: 'full', input: 'raw', wrap: true, autoEnter: 900 },
		spoken: spokenNumbers,
		demo: (h) => landerDemo(h, landerProgram),
		listen: 'h2 v fuel secs',
		demoTitle: 'Reboot and let a scripted pilot fly one descent',
		switches: 0,
		switchLabels: null,
		symbols: () => [...(landerProgram?.symbols ?? [])].map(([name, addr]) => ({ name, addr })),
		source: async () => (landerProgram ? sourceFromAsm(landerProgram) : null),
		boot({ cpu }) {
			landerProgram ??= assembleLander(landerSource, readlnSource);
			bootLander(cpu, landerProgram);
		},
		status(cpu) {
			const v = (n) => {
				const w = cpu.read(landerProgram.symbols.get(n)) & 0o777777;
				return w & 0o400000 ? w - 0o1000000 : w;
			};
			return `alt ${v('h2') / 2} vel ${v('v')} fuel ${v('fuel')}`;
		},
		statusTitle: 'Altitude, velocity, and fuel left, read from the program’s own variables.'
	},
	forthProgram({ id: 'forth', label: 'Forth + Turtle (2026)', kernelFile: 'kernel-names-full.s' }),
	forthProgram({
		id: 'turing',
		label: 'Turing Machine (2026)',
		kernelFile: 'kernel-names-full.s',
		extras: ['code.fs', 'interrupt.fs', 'tags.fs', 'turing.fs', 'pcomp-tm.fs'],
		pixie: false,
		title: 'Turing machines on device 54, the tape drawn by the 342 character generator: busy beavers, a binary counter, and Minsky\'s universal machine, compiled from TM-Forth.',
		help: {
			text: 'DEMO is already running: the cabinet types it for you at boot, and any key stops it. Then load a machine by name (MACHINES lists them: BUSY2, UTM, BCOUNT...) and type RUN, or STEP for one transition. 5 SPEED RUN makes five a frame; 0 SPEED RUN lets the engine run free. DEMO starts the parade again.',
			links: [
				{ label: 'turing.fs', href: `${CABINET}/tapes/pdp7forth/turing.fs` },
				{ label: 'the machines', href: `${CABINET}/tapes/turing/pcomp.tmf` },
				{ label: 'the engine', href: `${CABINET}/TURING-ENGINE.md#running-it-turing-machine-on-the-menu` }
			]
		},
		typeAhead: 'DEMO\n',
		demo: (h) => turingDemo(h),
		listen: 'dp rfree rp sp',
		demoTitle: 'Reboot, list the machines, step and run BUSY2, run the UTM, let BCOUNT run free',
		// A transition every three cycles when it runs free; Forth draws a frame every 100,000 or so.
		peripherals: ({ cpu }) => [new TuringDevice({ fetch: (a) => cpu.read(a), store: (a, w) => cpu.write(a, w), rate: 1 / 3 })]
	}),
	forthProgram({
		id: 'watch',
		label: 'Watching PIXIE (2026)',
		kernelFile: 'kernel-names-full.s',
		extras: ['code.fs', 'watch.fs'],
		pixie: false,
		title: "One PDP-7 watching another: a second PDP-7 runs PIXIE's house demo out of sight, and Forth on this one draws a map of its core and a point wherever it executes, so the code that runs most glows brightest.",
		help: {
			text: 'WATCH is already running: the cabinet types it for you at boot. Each box is a stretch of the watched machine\'s core, named for its first label; each point is an instruction it has just run. Try the Phosphor screen and slow the speed to watch the beam draw. Any key stops it; then 4 RATE WATCH runs the watched machine at 1/16 speed, 64 RATE in step, 0 RATE holds it, n EVERY tells of one instruction in n, WRITES adds writes to core, and 1000 HITS . says how often address 1000 has run.',
			links: [
				{ label: 'watch.fs', href: `${CABINET}/tapes/pdp7forth/watch.fs` },
				{ label: 'the telemeter', href: `${CABINET}/src/plugins/telemeter.ts` },
				{ label: 'the plan', href: `${CABINET}/LISTING-WALK.md#the-light-and-the-heat` }
			]
		},
		typeAhead: 'WATCH\n',
		listen: 'dp rp sp',
		demoTitle: 'Reboot and type WATCH',
		// The watched machine: SYMELEC with the house demo playing, a cabinet of its own, run by the
		// telemeter at a rate the watcher sets. When the demo ends the program runs on idle.
		peripherals: () => {
			const cpu = new Pdp7({ coreWords: 8192 });
			loadSymelec(cpu, ['core8k', 'bigpic']);
			const pen = new LightPen({ aperture: 12, name: 'demo', enabled: false });
			const t340 = new Type340({ fetch: (a) => cpu.read(a), store: (a, w) => cpu.write(a, w), pens: [pen] });
			const box = new Cabinet({ cpu, devices: [t340, new Teletype({ printCycles: 200 }), new Clock({ cpu }), new TinyTitan()] });
			t340.clock = () => box.cycles;
			cpu.pc = 0o22;
			let player = null;
			const advance = (n) => {
				if (!player && box.cycles > 3_000_000) player = new DemoPlayer(houseDemo({ cpu, pen }));
				if (player && !player.done) player.advance((k) => box.run(k), n);
				else box.run(n);
			};
			const tele = new Telemeter({ rooms: palace(parseSymbolTsv(symelecSymbols), { words: 8192 }), words: 8192, advance });
			watch(cpu, tele);
			return [tele];
		}
	}),
	forthProgram({
		id: 'ultimate',
		label: 'Ultimate Machine (2026)',
		kernelFile: 'kernel-names-full.s',
		extras: ['code.fs', 'interrupt.fs', 'tags.fs', 'ultimate.fs'],
		pixie: false,
		title: "Minsky's Ultimate Machine, the box whose only function is to switch itself off: device 56, drawn on the 340 by Forth. Click the switch with the light pen.",
		help: {
			text: 'ULTIMATE is already running: the cabinet types it for you at boot. Click the switch: the lid opens and the hand switches it off. Press any key at the teletype to stop it and play with Forth: 8000 PH-REACH UM-TIME! slows the reach (units of 64 cycles), UM-PRESSES . counts its wins. Type ULTIMATE and press Return to run it again.',
			links: [
				{ label: 'ultimate.fs', href: `${CABINET}/tapes/pdp7forth/ultimate.fs` },
				{ label: 'the device', href: `${CABINET}/TURING-ENGINE.md#running-it-ultimate-machine-on-the-menu` }
			]
		},
		pen: true,
		typeAhead: 'ULTIMATE\n',
		demo: (h) => ultimateDemo(h),
		listen: 'dp rfree rp sp',
		demoTitle: 'Reboot, type ULTIMATE, and touch the switch with the light pen',
		// Four times the device's own timing: about 7 seconds a round at 1x. The Forth loop draws
		// flat out, a frame per 100,000 cycles or so, so that is about 40 frames a round.
		peripherals: () => [new UltimateMachine(Object.fromEntries(Object.entries(UM_DEFAULT_TIMING).map(([k, v]) => [k, v * 4])))]
	}),
	forthProgram({
		id: 'hand',
		label: 'DataHand (2026)',
		kernelFile: 'kernel-names-full.s',
		extras: ['code.fs', 'tags.fs', 'clip.fs', 'turtle3d.fs', 'datahand.fs'],
		pixie: false,
		title: 'A hand tracker as PDP-7 device 57: each bone a 3D turtle move (yaw, pitch, length), drawn by Forth on the 340. Allow the camera and hold up your hand.',
		help: {
			text: 'Allow the camera and hold up your hand: it takes over the PDP-7 at once. Until it sees you, a labelled synthetic hand waves and gestures, inviting you to copy it (MediaPipe, about 20 MB the first time; video stays in your browser). 👋 DEMO turns the camera off; the finger sliders (T I M R P, ↻ to turn) work the hand by hand. The DATAHAND panel shows the camera mirrored, the points the tracker found, and the registers the PDP-7 latched. Press any key at the teletype to stop it and play with Forth: 60 VIEW DATAHAND turns the picture 60 degrees about the hand; 3 SPINNING ! DATAHAND turns it 3 degrees a frame; 0 SPINNING ! 0 VIEW DATAHAND faces it again. 4 SPOT . . prints where the thumb tip was drawn, y then x. BIRD? . tells you whether you are being given the bird. 0 FITTING ! DATAHAND draws the hand where the camera has it, clipped at the edge of the glass, so it can walk on from the side; -1 FITTING ! scales it to fit again.',
			links: [
				{ label: 'HAND-TRACKING.md', href: `${CABINET}/HAND-TRACKING.md` },
				{ label: 'datahand.fs', href: `${CABINET}/tapes/pdp7forth/datahand.fs` },
				{ label: 'clip.fs', href: `${CABINET}/tapes/pdp7forth/clip.fs` },
				{ label: 'turtle3d.fs', href: `${CABINET}/tapes/pdp7forth/turtle3d.fs` }
			]
		},
		pen: false,
		typeAhead: 'DATAHAND\n',
		// DATAHAND takes about 600,000 cycles a frame: a second each at 1x, ten a second at 10x.
		speed: 10,
		// The waving hand is the demo; the Forth README demo would only stop it.
		demo: null,
		...handControls()
	}),
	forthProgram({
		id: 'ultimate-hand',
		label: 'Ultimate Hand (2026)',
		kernelFile: 'kernel-names-full.s',
		extras: ['code.fs', 'tags.fs', 'clip.fs', 'turtle3d.fs', 'datahand.fs', 'ultimate-hand.fs'],
		pixie: false,
		title: "Minsky's Ultimate Machine, and you are its hand. Show the camera your hand, then touch the switch.",
		help: {
			text: 'Allow the camera, then hold up your hand, palm away, fingers up. The box switches itself on, opens, and its arm carries your hand out under the switch. Touch the switch with any fingertip, whenever you like: the hand goes home. Take your hand away until the box has rested, then show it again for another round. The arm places the hand; only its shape is yours.',
			links: [
				{ label: 'ultimate-hand.fs', href: `${CABINET}/tapes/pdp7forth/ultimate-hand.fs` },
				{ label: 'HAND-TRACKING.md', href: `${CABINET}/HAND-TRACKING.md` }
			]
		},
		pen: false,
		typeAhead: 'ULTIMATE-HAND\n',
		speed: 10,
		demo: null,
		...handControls({
			// At 10x (5.7M cycles a second), 50 times the device's timing: about 1.5 s to open, 2.5 s to
			// reach, 2 s back, and a second's rest before your hand can start the next round.
			extra: () => [new UltimateMachine(Object.fromEntries(Object.entries(UM_DEFAULT_TIMING).map(([k, v]) => [k, v * 50])))]
		})
	}),
	{
		id: 'unix',
		label: 'PDP-7 UNIX (1969)',
		listing: { user: 'ken' },
		title: 'PDP-7 UNIX, Thompson and Ritchie, from the pdp7-unix restoration: booted off an emulated RB09 disk. Log in as ken or dmr, the password the same.',
		help: {
			text: 'Log in as ken, password ken, in lower case. Then try ls, ls system, date, cat sys.rc. Or log in as dmr, password dmr: his files are B. cat hello.b, then cat b_readme, which compiles it. ^C interrupts.',
			links: [
				{ label: 'more', href: `${CABINET}/UNIX-V0.md` },
				{ label: 'pdp7-unix', href: 'https://github.com/DoctorWkt/pdp7-unix#readme' }
			]
		},
		pen: false,
		tty: true,
		display: false,
		lowerCase: true,
		demo: (h) => unixDemo(h),
		demoTitle: 'Reboot, log in as ken, and look around',
		switches: 0,
		switchLabels: null,
		ttyKey: (c) => ({ send: unixKey(c), echo: unixEcho(c) }),
		symbols: () => unixSymbols,
		// The bus dance's watches: processes made so far, which one runs, whether it is in a
		// system call, its directory, its time slice, and the disk's free blocks.
		listen: 'uniqpid u.pid .insys u.cdir uquant s.nfblks',
		// ALT MODE is UNIX v0's interrupt; ^C is where a hand expects it.
		ttyConfig: { duplex: 'half', bindings: { 'Ctrl-C': { send: 0o33, label: 'ALT MODE, interrupt' } } },
		async load() {
			if (unixPlatter) return;
			const [{ default: imageUrl }, { default: rimUrl }, { default: nm }] = await Promise.all([
				import('../../../../packages/cabinet/tapes/unixv0/image.fs.gz?url'),
				import('../../../../packages/cabinet/tapes/unixv0/boot.rim?url&inline'),
				import('../../../../packages/cabinet/tapes/unixv0/kernel.nm?raw')
			]);
			unixSymbols = nm
				.split('\n')
				.map((l) => l.trim().split(/\s+/))
				.filter(([name, addr]) => name && /^[0-7]+$/.test(addr ?? ''))
				.map(([name, addr]) => ({ name, addr: parseInt(addr, 8) }));
			unixPlatter = parseRbImage(await gunzip(await bytes(imageUrl)));
			unixBootTape = await bytes(rimUrl);
		},
		peripherals({ cpu }) {
			return [new PaperTape(), new Rb09({ cpu, image: unixPlatter })];
		},
		boot({ cpu }) {
			const start = readInAndGo(cpu, unixBootTape, UNIXV0_BOOT_ORIGIN);
			if (start === null) throw new Error('boot.rim ended in HLT');
			cpu.pc = start;
		},
		status() {
			return '';
		}
	}
];

export const DEFAULT_PROGRAM = 'symelec';

export function programById(id) {
	return PROGRAMS.find((p) => p.id === id) ?? null;
}