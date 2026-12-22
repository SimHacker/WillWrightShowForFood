/**
 * The one way into Alex Warth's Sketchpad from outside: his window's keys and pointer, and the
 * page's own commands. All of it can be recorded and played back (packages/cabinet/src/stream/tape.ts).
 *
 * His program is unmodified. Before it loads, `install` gives its window our animation frames, our
 * clock and our way of adding listeners, so that a recording's time is the count of his frames and
 * each event goes back in between the same two. His solver runs for 20 ms of a frame: a recording
 * keeps how many rounds that was, so a faster or slower computer solves as much.
 *
 * His undo history, his copy and the keys he thinks are down are not in what he saves. So a
 * recording and its replay both begin with his program loaded afresh and the drawings put back.
 */
import { Tape, sumOf } from '@wwsff/cabinet/stream';
import { MachineTape } from '../machine-tape.svelte.js';
import * as commands from './act.js';
import { toolOf } from './tools.js';
import { exportState, importState, keyAt, look, movePoint, renumber } from './read.js';

/** @typedef {import('@wwsff/cabinet/stream').Stream} Stream */
/** @typedef {{ w: number, h: number }} Size */

/** A snapshot of Sketchpad: every drawing as his program saves them, and his window's settings. */
export const STATE = 'sketchpad.json';
const SETTINGS = 'settings.json';
/** What the shelf of snapshots reads to know whose this is (packages/cabinet/src/save/library.ts). */
const NAMES = 'format: snapshot\nversion: 1\nid: sketchpad\nrequires:\n  program: sketchpad\n';
/** Milliseconds of a frame his solver takes. */
const BUDGET = 20;
/** Milliseconds between the marks that say how fast a recording went. */
const MARK = 500;
/** What he listens to that is a person's doing. */
const INPUT = new Set(['keydown', 'keyup', 'blur', 'pointerdown', 'pointermove', 'pointerup', 'wheel', 'gesturestart', 'gesturechange']);
const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta']);
const FLAGS = /** @type {const} */ (['shiftKey', 'ctrlKey', 'altKey', 'metaKey']);
const flagsOf = (/** @type {any} */ e) => FLAGS.reduce((n, k, i) => n | (e[k] ? 1 << i : 0), 0);
const flags = (/** @type {unknown} */ n) => Object.fromEntries(FLAGS.map((k, i) => [k, !!(Number(n) & (1 << i))]));
const KEY = /^(point|line|arc|instance|constraint) \d+$/;
const encode = (/** @type {string} */ s) => new TextEncoder().encode(s);
const decode = (/** @type {Uint8Array | undefined} */ b) => new TextDecoder().decode(b);

/** Every `key` of a thing in some arguments as its place in the drawing, which a replay shares and the key does not, or back. @param {any} v @param {(s: string) => string} to @returns {any} */
const swap = (v, to) => (typeof v === 'string' ? to(v) : Array.isArray(v) ? v.map((x) => swap(x, to)) : v);

/**
 * His program centres a drawing whenever it is left, on the middle of the box round it. An
 * instance of a drawing that has been emptied has no box: its edges are at infinity, and centring
 * on that makes every point in the drawing NaN for good. Here such an instance is left out.
 * @param {any} win
 */
function mendBoxes(win) {
	const drawing = win?.app?.drawings['1'];
	if (!drawing) return;
	const all = Object.getPrototypeOf(drawing);
	const own = all.boundingBox;
	const sound = (/** @type {any} */ b) => [b.topLeft.x, b.topLeft.y, b.bottomRight.x, b.bottomRight.y].every(Number.isFinite);
	all.boundingBox = /** @this {any} @param {any} [stopAt] */ function (stopAt = this) {
		const box = own.call(this, stopAt);
		if (sound(box)) return box;
		/** @type {{ x: number, y: number }[]} */
		const ps = [];
		for (const t of this.things) {
			t.forEachHandle((/** @type {any} */ h) => ps.push(h));
			if (!('master' in t) || t.master === stopAt) continue;
			const b = t.boundingBox(stopAt);
			ps.push(...(sound(b) ? [b.topLeft, b.bottomRight] : [t]));
		}
		const [xs, ys] = [ps.map((p) => p.x).filter(Number.isFinite), ps.map((p) => p.y).filter(Number.isFinite)];
		if (!xs.length || !ys.length) return { topLeft: { x: 0, y: 0 }, bottomRight: { x: 0, y: 0 } };
		return { topLeft: { x: Math.min(...xs), y: Math.max(...ys) }, bottomRight: { x: Math.max(...xs), y: Math.min(...ys) } };
	};
}

export class Port {
	/** His frames since the tape began, or since his program loaded. */
	#frame = 0;
	/** Frames left of a Solve from the menu. */
	#solving = 0;
	/** @type {any} */
	#win = null;
	/** @type {((t: number) => void) | null} */
	#program = null;
	/** An event of ours is on its way to him. */
	#ours = false;
	/** @type {WeakSet<Event>} */
	#seen = new WeakSet();
	#penDown = false;
	/** @type {Size} */
	#size = { w: 0, h: 0 };
	#restore = () => {};

	/** His clock. #real is the browser's; #stamp the time of the event he is being given. */
	#real = () => 0;
	/** @type {number | undefined} */
	#stamp;
	#inFrame = false;
	/** @type {number | undefined} */
	#base;
	#rounds = 0;
	#ranOut = false;
	/** @type {number | undefined} */
	#budget;

	/** How long the recording or replay has gone, in milliseconds, and when it was last told. */
	#elapsed = 0;
	#last = 0;
	#marked = 0;
	/** @type {[number, number][]} frame, milliseconds */
	#marks = [];

	/** His local storage while a tape is on, or null for the browser's own. @type {Map<string, string> | null} */
	#slots = null;
	/** What he saves meanwhile goes to the browser's too: so when recording, not when replaying. */
	#keeps = false;

	/** His program is being loaded again. */
	loading = $state(false);
	/** The size a replay needs his window to be, or null for whatever there is room for. @type {Size | null} */
	sheet = $state.raw(null);
	/** The tool in hand (tools.js), or '' for his own drag. */
	tool = $state('');
	/** Its key is down, as far as he knows, and it has been clicked with since. */
	#held = '';
	#used = false;
	/** The pen went down on something of ours, so its coming up is not his. */
	#kept = false;
	/** What the tool made of an event, which more than one of his listeners may ask. @type {WeakMap<Event, boolean>} */
	#answers = new WeakMap();

	/** What was in his program before the replay. */
	mine = $state('');

	#reload;

	/** @param {() => Promise<unknown>} reload loads his program again, and is done when it runs */
	constructor(reload) {
		this.#reload = reload;
	}

	/** The commands a page can give, by name: act.js, and a few here. @type {Record<string, (win: any, ...args: any[]) => any>} */
	#does = {
		...commands,
		aim: (win, at) => keyAt(win, at),
		movePoint: (_, key, axis, value) => movePoint(key, axis, value),
		exportState,
		importState,
		solve: () => void (this.#solving = 60),
		key: (win, key, code, down) => this.#key(win, key, code, down),
		tap: (win, key, code, at) => {
			if (at) {
				win.app.pen.moveToScreenPos(at);
				win.app.pen.snapPos();
			}
			this.#key(win, key, code, true);
			this.#key(win, key, code, false);
		},
		zoom: (win, deltaY) => this.#send(this.#canvas, new win.WheelEvent('wheel', { deltaY, ctrlKey: true, bubbles: true, cancelable: true }))
	};

	#tape = new Tape({
		now: () => this.#frame,
		hz: () => 60,
		devices: {
			pen: {
				dialect: 'web-pointer',
				kinds: {
					down: (x, y, mods, type) => this.#pointer('pointerdown', x, y, mods, type),
					move: (x, y, mods, type) => this.#pointer('pointermove', x, y, mods, type),
					up: (x, y, mods, type) => this.#pointer('pointerup', x, y, mods, type),
					wheel: (deltaX, deltaY, mods, ms) => {
						this.#stamp = Number(ms);
						this.#send(this.#canvas, new this.#win.WheelEvent('wheel', { deltaX: Number(deltaX), deltaY: Number(deltaY), ...flags(mods), bubbles: true, cancelable: true }));
					},
					pinch: (scale, first, mods) => this.#send(this.#canvas, Object.assign(new this.#win.Event(first ? 'gesturestart' : 'gesturechange', { bubbles: true, cancelable: true }), { scale: Number(scale), ...flags(mods) })),
					size: (w, h) => this.#resize({ w: Number(w), h: Number(h) })
				}
			},
			keys: {
				dialect: 'web-keys',
				kinds: {
					down: (key, code, mods) => this.#send(this.#win, new this.#win.KeyboardEvent('keydown', { key: String(key), code: String(code), ...flags(mods), bubbles: true, cancelable: true })),
					up: (key, code, mods) => this.#send(this.#win, new this.#win.KeyboardEvent('keyup', { key: String(key), code: String(code), ...flags(mods), bubbles: true, cancelable: true })),
					blur: () => this.#send(this.#win, new this.#win.Event('blur'))
				}
			},
			program: {
				dialect: 'sketchpad',
				kinds: {
					do: (name, json) => {
						const nodes = look(this.#win)?.nodes ?? [];
						this.#does[String(name)]?.(this.#win, ...swap(JSON.parse(String(json)), (s) => (/^#\d+$/.test(s) ? (nodes[Number(s.slice(1))]?.key ?? '') : s)));
					},
					budget: (rounds) => void (this.#budget = Number(rounds)),
					at: () => {}
				}
			}
		},
		page: (id, json) => this.reel.heard({ op: 'page', id, json }),
		ended: (stream) => {
			this.#over();
			this.reel.heard({ op: 'ended', same: stream.sum ? stream.sum === this.#sum() : null });
		}
	});

	/** Recording and playing back (machine-tape.svelte.js). */
	reel = new MachineTape({
		begin: async (name) => {
			const files = this.snapshot();
			await this.#load(new Map(files), true);
			this.#start();
			this.#tape.record(name, 'sketchpad');
			this.#tape.log('pen', 'size', this.#size.w, this.#size.h);
			return { files };
		},
		finish: async () => {
			this.#tape.log('program', 'at', Math.round(this.#elapsed));
			const stream = this.#tape.finish();
			if (stream) {
				stream.timebase = Math.max(1, Math.round((this.#frame * 1000) / Math.max(1, this.#elapsed)));
				stream.sum = this.#sum();
			}
			this.#over();
			return stream;
		},
		play: async (files, recording) => {
			const mine = exportState(this.#win);
			const drawn = !!look(this.#win)?.drawings.some((d) => d.count);
			await this.#load(new Map(files), false);
			this.mine = drawn ? mine : '';
			this.#start();
			this.#marks = [[0, 0], ...recording.events.filter(([, d, kind]) => d === 'program' && kind === 'at').map(([t, , , ms]) => /** @type {[number, number]} */ ([t, Number(ms)]))];
			this.#tape.play(recording);
		},
		stop: () => {
			this.#tape.stop();
			this.#letGo();
		},
		note: (id, json) => this.#tape.note(id, json)
	});

	/** What is in his program now, as a snapshot's files. @returns {[string, Uint8Array][]} */
	snapshot() {
		const win = this.#win;
		const saved = win.localStorage.getItem('sketchpad-state');
		const settings = { config: JSON.stringify(win.config()), ...(saved ? { 'sketchpad-state': saved } : {}) };
		return [
			['SNAPSHOT.yml', encode(NAMES)],
			[STATE, encode(this.command('exportState'))],
			[SETTINGS, encode(JSON.stringify(settings))]
		];
	}

	/** Put a snapshot in his program, and any recording it has in hand. @param {Map<string, Uint8Array>} files */
	async restore(files) {
		if (!files.has(STATE)) throw new Error('This snapshot is not of Sketchpad.');
		this.reel.dropped();
		await this.#load(files, false);
		this.#over();
		this.reel.found(files);
	}

	/** The drawings there were before a replay. */
	putBack() {
		if (this.mine) this.command('importState', this.mine);
		this.mine = '';
	}

	/** Something the page does to his program: recorded, or, in a replay, taking over from it. @param {string} name @param {...any} args */
	command(name, ...args) {
		this.#take();
		/** @type {string | null} */
		let json = null;
		if (this.#tape.mode === 'recording') {
			const order = new Map(look(this.#win)?.nodes.map((n, i) => [n.key, `#${i}`]));
			json = JSON.stringify(swap(args, (s) => (KEY.test(s) ? (order.get(s) ?? s) : s)));
		}
		const said = this.#does[name](this.#win, ...args);
		if (json !== null) this.#tape.log('program', 'do', name, json);
		return said;
	}

	/** His window, before anything of his has run in it. @param {any} win */
	install(win) {
		this.#win = win;
		this.#frame = this.#solving = 0;
		this.#program = null;
		this.#penDown = this.#used = this.#kept = false;
		this.#held = '';
		this.#stamp = this.#budget = undefined;
		this.#size = this.#room();
		renumber();

		const frame = win.requestAnimationFrame.bind(win);
		this.#real = win.performance.now.bind(win.performance);
		const beat = (/** @type {number} */ t) => {
			try {
				this.#beat(t);
			} finally {
				frame(beat);
			}
		};
		win.requestAnimationFrame = (/** @type {(t: number) => void} */ program) => {
			if (!this.#program) frame(beat);
			this.#program = program;
			return 0;
		};
		win.performance.now = () => this.#now();
		const today = win.Date.now.bind(win.Date);
		// Only how his messages fade goes by this.
		win.Date.now = () => (this.#slots ? 1e12 + (this.#tape.mode === 'idle' ? 0 : (this.#frame * 1000) / 60) : today());
		for (const [name, side] of /** @type {const} */ ([['innerWidth', 'w'], ['innerHeight', 'h']])) Object.defineProperty(win, name, { configurable: true, get: () => this.#size[side] });

		const kept = win.localStorage;
		Object.defineProperty(win, 'localStorage', {
			configurable: true,
			value: {
				getItem: (/** @type {string} */ k) => (this.#slots ? (this.#slots.get(k) ?? null) : kept.getItem(k)),
				setItem: (/** @type {string} */ k, /** @type {string} */ v) => {
					this.#slots?.set(k, v);
					if (!this.#slots || this.#keeps) kept.setItem(k, v);
				},
				removeItem: (/** @type {string} */ k) => {
					this.#slots?.delete(k);
					if (!this.#slots || this.#keeps) kept.removeItem(k);
				}
			}
		});

		// The pointer an event of ours names is not one the browser has to give.
		const element = win.Element.prototype;
		for (const name of ['setPointerCapture', 'releasePointerCapture']) {
			const own = element[name];
			element[name] = /** @this {Element} @param {number} id */ function (id) {
				if (!port.#ours) own.call(this, id);
			};
		}
		const port = this;
		const target = win.EventTarget.prototype;
		const add = target.addEventListener;
		target.addEventListener = /** @this {EventTarget} @param {string} type @param {any} fn @param {any} opts */ function (type, fn, opts) {
			add.call(this, type, INPUT.has(type) || type === 'resize' ? (/** @type {Event} */ e) => port.#gate(e) && fn.call(this, e) : fn, opts);
		};
		this.#restore = () => (target.addEventListener = add);
	}

	/** His program has loaded and has its listeners: any more are the page's own. */
	loaded() {
		this.#restore();
		mendBoxes(this.#win);
	}

	/** Whether he should be given an event. @param {Event} e */
	#gate(e) {
		if (this.#ours) return true;
		if (e.type === 'resize') return false; // #beat tells him, between frames
		if (this.#tape.mode === 'playing') {
			if (e.type === 'wheel') e.preventDefault();
			if (e.type !== 'pointerdown' && (e.type !== 'keydown' || MODIFIERS.has(/** @type {KeyboardEvent} */ (e).key))) return false;
			this.#take();
		}
		let his = this.#answers.get(e);
		if (his === undefined) this.#answers.set(e, (his = this.#handle(/** @type {any} */ (e))));
		if (!his) return false;
		if (this.#tape.mode === 'recording' && !this.#seen.has(e)) {
			this.#seen.add(e);
			this.#log(/** @type {any} */ (e));
		}
		return true;
	}

	/** Take up a tool, or put it down with ''. @param {string} id */
	take(id) {
		this.#release();
		this.tool = id;
	}
	#release() {
		const t = toolOf(this.#held);
		this.#held = '';
		this.#used = false;
		if (t) this.command('key', t.key, t.code, false);
	}
	/** Use the tool in hand. Whether the event is still for him. @param {any} e */
	#handle(e) {
		if (e.type === 'pointerup' && this.#kept) return (this.#kept = false);
		const t = toolOf(this.tool);
		if (!t) return true;
		if (e.type === 'blur' || (e.type === 'keyup' && e.key === t.key)) {
			this.#held = '';
			this.#used = false;
			return true;
		}
		if (e.type === 'keydown' && e.key === 'Escape') {
			if (this.#used) this.#release();
			else this.take('');
			return false;
		}
		if (e.type !== 'pointermove' && e.type !== 'pointerdown') return true;
		const down = e.type === 'pointerdown';
		if (t.how === 'tap') {
			if (!down) return true;
			e.preventDefault();
			this.#kept = true;
			this.command('tap', t.key, t.code, { x: e.clientX, y: e.clientY });
			if (t.once) this.tool = '';
			return false;
		}
		if (down && t.once) {
			e.preventDefault();
			this.#kept = true;
			this.take('');
			return false;
		}
		if (!this.#held) {
			this.command('key', t.key, t.code, true);
			this.#held = t.id;
		}
		if (down) this.#used = true;
		// He takes Meta to be up when a move says so.
		if (t.key === 'Meta') Object.defineProperty(e, 'metaKey', { value: true });
		return true;
	}
	/** @param {any} win @param {string} key @param {string} code @param {boolean} down */
	#key(win, key, code, down) {
		this.#send(win, new win.KeyboardEvent(down ? 'keydown' : 'keyup', { key, code, bubbles: true, cancelable: true }));
	}

	/** @param {any} e */
	#log(e) {
		const tape = this.#tape;
		this.#stamp = this.#real();
		if (e.type === 'keydown' || e.type === 'keyup') tape.log('keys', e.type.slice(3), String(e.key), String(e.code), flagsOf(e));
		else if (e.type === 'blur') tape.log('keys', 'blur');
		else if (e.type === 'wheel') tape.log('pen', 'wheel', e.deltaX, e.deltaY, flagsOf(e), this.#stamp);
		else if (e.type.startsWith('gesture')) tape.log('pen', 'pinch', e.scale, e.type === 'gesturestart' ? 1 : 0, flagsOf(e));
		else tape.log('pen', e.type.slice(7), e.clientX, e.clientY, flagsOf(e), e.pointerType);
	}

	get #canvas() {
		return this.#win.document.getElementById('canvas');
	}
	/** @param {EventTarget} to @param {Event} e */
	#send(to, e) {
		this.#ours = true;
		try {
			to.dispatchEvent(e);
		} finally {
			this.#ours = false;
		}
	}
	/** @param {string} type @param {unknown} x @param {unknown} y @param {unknown} mods @param {unknown} pointerType */
	#pointer(type, x, y, mods, pointerType) {
		if (type !== 'pointermove') this.#penDown = type === 'pointerdown';
		const e = new this.#win.PointerEvent(type, { pointerType: String(pointerType), ...flags(mods), bubbles: true, cancelable: true });
		// Said outright, since some browsers round what the constructor is given.
		for (const [k, v] of [['x', x], ['clientX', x], ['y', y], ['clientY', y]]) Object.defineProperty(e, String(k), { value: Number(v) });
		this.#send(this.#canvas, e);
	}

	/** @returns {Size} */
	#room() {
		const el = this.#win.frameElement;
		return { w: el?.clientWidth ?? 0, h: el?.clientHeight ?? 0 };
	}
	/** @param {Size} size */
	#resize(size) {
		this.#size = size;
		if (this.#tape.mode === 'playing') this.sheet = size;
		this.#send(this.#win, new this.#win.Event('resize'));
	}

	/** His clock: in a frame, only his solver asks, once to start and once a round. */
	#now() {
		if (this.#tape.mode === 'playing') {
			if (!this.#inFrame) return this.#stamp ?? 0;
			if (this.#base === undefined) return (this.#base = 0);
			return this.#budget === undefined || this.#rounds++ < this.#budget ? 0 : BUDGET;
		}
		const t = this.#inFrame ? this.#real() : (this.#stamp ?? this.#real());
		if (!this.#inFrame) return t;
		if (this.#base === undefined) this.#base = t;
		else if (t - this.#base < BUDGET) this.#rounds++;
		else this.#ranOut = true;
		return t;
	}

	/** One of the browser's frames: one of his, or as many as the recording had by now. @param {number} t */
	#beat(t) {
		// A tab out of sight has no frames, and that time is not in the recording.
		if (this.#tape.mode !== 'idle') this.#elapsed += Math.min(100, Math.max(0, t - (this.#last || t)));
		this.#last = t;
		if (this.#tape.mode !== 'playing') return this.#run(t);
		const until = this.#real() + 30;
		const due = this.#due();
		while (this.#tape.mode === 'playing' && this.#frame < due && this.#real() < until) this.#run(t);
	}

	/** The frame the recording was at, this long into it. */
	#due() {
		const marks = this.#marks;
		const i = marks.findIndex(([, ms]) => ms > this.#elapsed);
		if (i < 1) return Infinity;
		const [[f0, t0], [f1, t1]] = [marks[i - 1], marks[i]];
		return f0 + ((f1 - f0) * (this.#elapsed - t0)) / (t1 - t0);
	}

	/** @param {number} t */
	#run(t) {
		if (this.#tape.mode === 'playing') this.#tape.poll();
		else {
			const room = this.#room();
			if (room.w && room.h && (room.w !== this.#size.w || room.h !== this.#size.h)) {
				this.#resize(room);
				this.#tape.log('pen', 'size', room.w, room.h);
			}
		}
		if (this.#solving > 0) {
			this.#solving -= 1;
			this.#win.app?.solve();
		}
		this.#base = undefined;
		this.#rounds = 0;
		this.#ranOut = false;
		this.#inFrame = true;
		try {
			this.#program?.(t);
		} finally {
			this.#inFrame = false;
			this.#budget = undefined;
			if (this.#tape.mode === 'recording') {
				if (this.#ranOut) this.#tape.log('program', 'budget', this.#rounds);
			} else if (this.#tape.mode === 'idle') this.#stamp = undefined;
			this.#frame += 1;
			if (this.#tape.mode === 'recording' && this.#elapsed - this.#marked >= MARK) {
				this.#marked = this.#elapsed;
				this.#tape.log('program', 'at', Math.round(this.#elapsed));
			}
		}
	}

	/** His program afresh, with a snapshot's drawings and settings. @param {Map<string, Uint8Array>} files @param {boolean} keeps */
	async #load(files, keeps) {
		this.loading = true;
		try {
			this.#slots = new Map(Object.entries(JSON.parse(files.has(SETTINGS) ? decode(files.get(SETTINGS)) : '{}')));
			this.#keeps = keeps;
			await this.#reload();
			importState(this.#win, decode(files.get(STATE)));
		} catch (e) {
			this.#over();
			throw e;
		} finally {
			this.loading = false;
		}
	}
	/** Count from here. */
	#start() {
		this.#frame = this.#elapsed = this.#last = this.#marked = 0;
	}
	#sum() {
		return sumOf([[STATE, encode(exportState(this.#win))]]);
	}
	/** The tape is off: his window, storage and clock are the browser's again. */
	#over() {
		this.#slots = null;
		this.#stamp = undefined;
		this.sheet = null;
	}
	/** Let go of the keys and the pen a stopped replay was holding. */
	#letGo() {
		if (this.#penDown) this.#pointer('pointerup', 0, 0, 0, 'mouse');
		this.#send(this.#win, new this.#win.Event('blur'));
		this.#over();
	}
	/** The person did something: a replay stops there. */
	#take() {
		if (this.#tape.mode !== 'playing') return;
		this.#tape.stop();
		this.#letGo();
		this.reel.heard({ op: 'taken' });
	}
}
