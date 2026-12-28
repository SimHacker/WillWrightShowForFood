/**
 * A magnet's knobs: small dials drawn around a magnet when the pointer is near it, one for each
 * setting worth turning, as VitaMoo's sliders are. Drag a knob to turn it. Its own pie (a right
 * press on it) offers bounce, which swings the setting back and forth by itself as Dave
 * Tristram's Electropaint sliders did, stop, reset, the lowest and the highest.
 *
 * Each knob is a setting of the magnet's params (packages/craftspace/src/magnet.ts), with the
 * range it turns over.
 */
import { pie } from '@hyperties/pie';
import { MAGNET_DEFAULTS } from '@wwsff/craftspace';

/** @typedef {{ key: string, label: string, min: number, max: number, then?: (p: any) => void }} Knob */

/** @type {Knob[]} */
export const KNOBS = [
	{ key: 'strength', label: 'Strength', min: 0, max: 30 },
	{ key: 'radius', label: 'Reach', min: 50, max: 6000 },
	{ key: 'orbitForce', label: 'Swirl', min: -6, max: 6, then: (p) => ((p.holeRadius = Math.max(p.holeRadius, 60)), (p.orbitWidth = Math.max(p.orbitWidth, 120))) },
	{ key: 'spin', label: 'Spin', min: -0.03, max: 0.03, then: (p) => (p.orbitals ||= 2) },
	{ key: 'softness', label: 'Softness', min: 0, max: 1 },
	{ key: 'scoreMin', label: 'Pickiness', min: 0, max: 1 }
];

/** A knob's setting as a fraction of its range. @param {any} m @param {Knob} k */
export const fraction = (m, k) => Math.min(1, Math.max(0, (m.params[k.key] - k.min) / (k.max - k.min)));

/** Set a knob by a fraction of its range. @param {any} m @param {Knob} k @param {number} f */
export function setFraction(m, k, f) {
	m.params[k.key] = k.min + Math.min(1, Math.max(0, f)) * (k.max - k.min);
	k.then?.(m.params);
}

/** The knobs bouncing, by magnet and knob: their phase and speed. @type {WeakMap<any, Map<string, { phase: number, speed: number, from: number }>>} */
const bouncing = new WeakMap();

/** Is any knob of these magnets bouncing? @param {any[]} magnets */
export const anyBouncing = (magnets) => magnets.some((m) => (bouncing.get(m)?.size ?? 0) > 0);

/** One step of every bouncing knob: each swings between its range's ends. @param {any[]} magnets */
export function bounceStep(magnets) {
	for (const m of magnets) {
		const b = bouncing.get(m);
		if (!b) continue;
		for (const [key, s] of b) {
			const k = KNOBS.find((x) => x.key === key);
			if (!k) continue;
			s.phase += s.speed;
			setFraction(m, k, 0.5 - 0.5 * Math.cos(s.phase));
		}
	}
}

/** Is this knob bouncing? @param {any} m @param {string} key */
export const isBouncing = (m, key) => !!bouncing.get(m)?.has(key);

/**
 * A knob's own pie.
 * @param {any} m @param {Knob} k @param {() => void} wake
 */
export function knobPie(m, k, wake) {
	const start = m.params[k.key];
	const b = bouncing.get(m) ?? new Map();
	bouncing.set(m, b);
	const on = b.has(k.key);
	let last = 1;
	return pie({ count: 6, center: { radius: 14 }, labels: { radius: 64 }, label: `${k.label}: ${Math.round(start * 1000) / 1000}` }, [
		{
			label: on ? 'Stop' : 'Bounce',
			about: 'Swing it back and forth by itself; pull out further to swing faster',
			pull: { step: 40, smooth: true, text: (n) => `Bounce ${Math.round(n * 10) / 10}` },
			preview: (n) => {
				if (n !== null) last = n;
			},
			action: () => {
				if (on) b.delete(k.key);
				else b.set(k.key, { phase: Math.acos(1 - 2 * fraction(m, k)), speed: 0.01 + 0.03 * last, from: start });
				wake();
			}
		},
		{ label: 'Highest', about: `Turn it all the way up, to ${k.max}`, action: () => (b.delete(k.key), setFraction(m, k, 1), wake()) },
		{ label: 'Reset', about: 'Back to the magnet’s default', action: () => (b.delete(k.key), (m.params[k.key] = /** @type {any} */ (MAGNET_DEFAULTS)[k.key] ?? start), wake()) },
		{ label: 'Lowest', about: `Turn it all the way down, to ${k.min}`, action: () => (b.delete(k.key), setFraction(m, k, 0), wake()) },
		{ label: 'Middle', about: 'Halfway', action: () => (b.delete(k.key), setFraction(m, k, 0.5), wake()) },
		undefined
	]);
}
