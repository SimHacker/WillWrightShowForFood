/**
 * Sound bites (packages/craftspace/SOUNDBOARD.md): a thing that plays a short clip when pressed.
 * Each press starts another copy, overlapping the ones still playing, at a speed chosen at random
 * around the bite's own, so the copies pile up at different pitches. With Web Audio the speed and
 * the pitch move together, like a record's; pitch on its own needs time-stretching, a later step.
 *
 * A bite's settings (its speed, how far each press may stray from it, and backwards) are kept in
 * this browser per thing, over the defaults its collection gives it.
 */

/** @typedef {{ url: string, rate?: number, spread?: number }} Bite */
/** @typedef {{ rate: number, spread: number, reverse: boolean }} BiteSettings */

/** @type {AudioContext | null} */
let ac = null;
/** The decoded clips by URL, and their reversed copies. @type {Map<string, Promise<AudioBuffer>>} */
const buffers = new Map();
/** @type {Map<string, Promise<AudioBuffer>>} */
const reversed = new Map();

function audio() {
	ac ??= new AudioContext();
	if (ac.state === 'suspended') ac.resume();
	return ac;
}

/** @param {string} url */
function load(url) {
	let p = buffers.get(url);
	if (!p) {
		p = fetch(url)
			.then((r) => {
				if (!r.ok) throw new Error(`${r.status} for ${url}`);
				return r.arrayBuffer();
			})
			.then((a) => audio().decodeAudioData(a));
		buffers.set(url, p);
	}
	return p;
}

/** @param {string} url */
function loadReversed(url) {
	let p = reversed.get(url);
	if (!p) {
		p = load(url).then((b) => {
			const r = audio().createBuffer(b.numberOfChannels, b.length, b.sampleRate);
			for (let c = 0; c < b.numberOfChannels; c++) r.getChannelData(c).set(Float32Array.from(b.getChannelData(c)).reverse());
			return r;
		});
		reversed.set(url, p);
	}
	return p;
}

const KEY = (/** @type {string} */ space, /** @type {string} */ id) => `craftspace:${space}:bite:${id}`;

/** A bite's settings: what this browser keeps for it, over its collection's defaults. @param {string} space @param {string} id @param {Bite} bite @returns {BiteSettings} */
export function biteSettings(space, id, bite) {
	const d = { rate: bite.rate ?? 1, spread: bite.spread ?? 0.5, reverse: false };
	try {
		return { ...d, ...JSON.parse(globalThis.localStorage?.getItem(KEY(space, id)) ?? '{}') };
	} catch {
		return d;
	}
}

/** Keep a bite's settings, or forget them ('reset'). @param {string} space @param {string} id @param {Partial<BiteSettings> | 'reset'} s @param {Bite} bite */
export function setBiteSettings(space, id, s, bite) {
	const next = s === 'reset' ? null : { ...biteSettings(space, id, bite), ...s };
	try {
		if (next) globalThis.localStorage?.setItem(KEY(space, id), JSON.stringify(next));
		else globalThis.localStorage?.removeItem(KEY(space, id));
	} catch {}
	return next ?? biteSettings(space, id, bite);
}

/**
 * Play one copy of a bite, overlapping any still playing: at its speed, strayed at random by up to
 * `spread` octaves either way (0 plays it exactly at its speed), backwards if it says so.
 * @param {Bite} bite @param {BiteSettings} s @param {{ exact?: boolean, rate?: number }} [o]
 */
export async function playBite(bite, s, o = {}) {
	const a = audio();
	const buf = await (s.reverse ? loadReversed(bite.url) : load(bite.url));
	const src = a.createBufferSource();
	src.buffer = buf;
	const stray = o.exact ? 0 : (Math.random() * 2 - 1) * s.spread;
	src.playbackRate.value = Math.max(0.1, Math.min(8, (o.rate ?? s.rate) * 2 ** stray));
	src.connect(a.destination);
	src.start();
	return src;
}

/**
 * Play a bite again and again, every `every` milliseconds, until stopped; `every` can change as
 * it goes. @param {Bite} bite @param {() => BiteSettings} settings
 */
export function repeatBite(bite, settings) {
	let every = 800;
	/** @type {ReturnType<typeof setTimeout> | null} */
	let timer = null;
	const tick = () => {
		playBite(bite, settings());
		timer = setTimeout(tick, every);
	};
	return {
		/** @param {number} ms */
		set(ms) {
			every = Math.max(40, ms);
			if (!timer) tick();
		},
		stop() {
			if (timer) clearTimeout(timer);
			timer = null;
		}
	};
}
