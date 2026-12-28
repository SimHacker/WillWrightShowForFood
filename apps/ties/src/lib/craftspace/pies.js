/**
 * CraftSpace's pie menus (@hyperties/pie): one on a thing, one on a magnet, one on the space
 * itself, opened by a right press from any distance. Each item's `action` is what choosing it
 * does. A pull-out (`pull`) acts live while it is pulled: `preview` gets how far, from 0 at the
 * centre to 1 at the label and on by 1 for each `step`, and null to put everything back if the
 * pie is left without choosing it. So a magnet's strength grows as you pull out from it, and you
 * see the things move while you do.
 *
 * Every action is also a command any other controller could send (the keyboard, a phone, Snap!,
 * an agent); this module is one way in.
 */
import { pie } from '@hyperties/pie';
import { MAGNET_DEFAULTS } from '@wwsff/craftspace';

const SMOOTH = (step = 40) => ({ step, smooth: true });
const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * The link pie: what a click on a thing gives, so a click never opens anything by itself. Open
 * it here, in a new tab or a new window, or just land on it; north is the most direct.
 * @param {{ url?: string, title?: string, body?: any, presences: any, me: any, onplace?: ((url: string) => void) | null, wake: () => void }} c
 */
export function linkPie(c) {
	const url = c.url;
	return pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: c.title ?? url ?? '' }, [
		url ? { label: 'Open here', about: 'Open it in this tab', action: () => (location.href = url) } : undefined,
		url ? { label: 'New tab', about: 'Open it in a new tab', action: () => window.open(url, '_blank', 'noopener') } : undefined,
		c.body ? { label: 'Land here', about: 'Your avatar hops over and lands on it; nothing opens', action: () => (c.presences.hopTo(c.me, c.body), c.wake()) } : undefined,
		url ? { label: 'New window', about: 'Open it in a window of its own', action: () => window.open(url, '_blank', 'noopener,popup,width=1200,height=900') } : undefined
	]);
}

/**
 * The places a thing is listed in, as a pie: each slice goes there.
 * @param {any} t @param {(url: string) => void} go
 */
export function placesPie(t, go) {
	const places = t.links.filter((/** @type {any} */ l) => l.rel === 'in');
	return pie({ count: Math.max(4, places.length), center: { radius: 14 }, labels: { radius: 70 }, label: `${t.label ?? t.title}: its places` }, places.map((/** @type {any} */ pl) => ({ label: (pl.title ?? pl.url).split(': ').pop(), about: pl.title, action: () => go(pl.url) })));
}

/**
 * The pie on a thing.
 * @param {{ space: any, presences: any, me: any, body: any, focus: any, opened: Set<string>, onopen?: (t: any) => void, onplace?: ((url: string) => void) | null, wake: () => void, addMagnet: (search: string, at: {x:number,y:number}, facet?: string) => void, extra?: any[], extraLabel?: string }} c
 */
export function thingPie(c) {
	const { body: b, presences, me, wake } = c;
	const t = b.thing;
	const guide = t.links.find((l) => l.rel === 'guide');
	const places = t.links.filter((l) => l.rel === 'in');
	const topic = t.facets.topic?.[0] ?? t.facets.system?.[0];
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 70 }, label: t.label ?? t.title }, [
		{ label: 'Land here', about: 'Your avatar hops over and lands on it', action: () => (presences.hopTo(me, b), wake()) },
		{ label: 'New tab', about: 'Open it in a new tab', action: () => c.onopen?.(t) },
		{ label: b.pinned ? 'Unpin' : 'Pin', about: 'Pinned, it stays where it is', action: () => ((b.pinned = !b.pinned), wake()) },
		places.length > 1 ? { label: `Places (${places.length})`, about: 'Every place it is listed in: go to one', submenu: placesPie(t, c.onplace ?? ((url) => window.open(url, '_blank', 'noopener'))) } : undefined,
		{
			label: 'Kick',
			about: 'Pull out further for a harder kick, away from where you are',
			pull: { ...SMOOTH(30), text: (n) => `Kick ${round(n * 20, 0)}` },
			action: () => wake(),
			preview: (n) => {
				if (n === null) return;
				const from = presences.where(me);
				const dx = b.x - from.x || 1;
				const dy = b.y - from.y;
				const d = Math.hypot(dx, dy) || 1;
				c.space.poke(b, (dx / d) * n * 4, (dy / d) * n * 4);
				wake();
			}
		},
		topic ? { label: `Magnet: ${topic}`, about: `A magnet for its ${t.facets.topic ? 'topic' : 'system'}, ${topic}, beside it`, action: () => c.addMagnet(topic, { x: b.x + b.size * 2, y: b.y }, t.facets.topic ? 'topic' : 'system') } : undefined,
		guide ? { label: 'Guide', about: `Open its guide, ${guide.title}`, action: () => window.open(guide.url, '_blank', 'noopener') } : undefined,
		// The collection's own: what this kind of thing offers, from the page that shows it.
		c.extra?.length
			? { label: c.extraLabel ?? 'More', about: 'What this collection offers for it', submenu: pie({ count: Math.max(4, c.extra.length), center: { radius: 14 }, labels: { radius: 70 }, label: c.extraLabel ?? 'More' }, c.extra) }
			: { label: c.focus.pinned().includes(t.id) ? 'Unfocus' : 'Focus', about: 'Keep it in full focus', action: () => (c.focus.toggle(t.id), wake()) }
	]);
}

/**
 * One setting's pie, the same for every setting so its directions are learned once (the
 * pie-menu-design skill: eight slices, opposites opposite, distance as a value, live feedback):
 *   N stronger (pull out for more)      S weaker (pull out for less)
 *   E positive (pull out: the amount)    W negative (pull out: the amount), if it can be
 *   NE double     SW half     NW zero     SE its default
 * Every pull-out shows its value as it goes and puts it back if left unchosen.
 * @param {{ label: string, get: () => number, set: (v: number) => void, scale: number, negative?: boolean, max?: number, fallback: number, wake: () => void }} o
 */
export function settingPie(o) {
	const base = o.get();
	const clamp = (v) => (o.max === undefined ? v : Math.min(o.max, v));
	const live = (label, about, at) => {
		let last = base;
		return {
			label,
			about,
			pull: { ...SMOOTH(), text: (n) => `${label} ${round(clamp(at(n)), 3)}` },
			preview: (n) => {
				last = n === null ? base : clamp(at(n));
				o.set(last);
				o.wake();
			},
			action: () => (o.set(last), o.wake())
		};
	};
	const now = (label, about, v) => ({ label, about, action: () => (o.set(clamp(v)), o.wake()) });
	const mag = Math.abs(base) || o.scale;
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 78 }, label: `${o.label}: ${round(base, 3)}` }, [
		live('Stronger', 'Pull out to make it stronger', (n) => (base >= 0 ? 1 : -1) * mag * (1 + n)),
		now('Double', 'Twice as strong', base * 2 || o.scale),
		live('Positive', 'Pull out: further is more', (n) => n * o.scale),
		now('Default', `Back to ${o.fallback}`, o.fallback),
		live('Weaker', 'Pull out to make it weaker', (n) => base / (1 + n)),
		now('Half', 'Half as strong', base / 2),
		o.negative ? live('Negative', 'Pull out: further is more, the other way', (n) => -n * o.scale) : undefined,
		now('Zero', 'Set it to zero', 0)
	]);
}

/**
 * Spin's pie: clockwise and counterclockwise opposite, faster up, slower down.
 * @param {{ get: () => number, set: (v: number) => void, wake: () => void }} o
 */
function spinPie(o) {
	const base = o.get();
	const live = (label, about, at) => {
		let last = base;
		return {
			label,
			about,
			pull: { ...SMOOTH(), text: (n) => `${label} ${round(at(n) * 1000, 1)}` },
			preview: (n) => ((last = n === null ? base : at(n)), o.set(last), o.wake()),
			action: () => (o.set(last), o.wake())
		};
	};
	const now = (label, about, v) => ({ label, about, action: () => (o.set(v), o.wake()) });
	const mag = Math.abs(base) || 0.005;
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 82 }, label: `Spin: ${round(base * 1000, 1)}` }, [
		live('Faster', 'Pull out to turn faster', (n) => (base >= 0 ? 1 : -1) * mag * (1 + n)),
		now('Reverse', 'Turn the other way', -base),
		live('Clockwise', 'Pull out: further is faster', (n) => n * 0.01),
		now('Default', 'No spin', 0),
		live('Slower', 'Pull out to turn slower', (n) => base / (1 + n)),
		undefined,
		live('Counterclockwise', 'Pull out: further is faster', (n) => -n * 0.01),
		now('Stop', 'Hold them still', 0)
	]);
}

/**
 * The pie on a magnet, a tree: each setting a submenu of the same shape (settingPie).
 *   N Strength   NE on/off   E Reach   SE Spin   S Swirl   SW Delete   W Shape   NW Orbitals
 * Delete asks again, its Yes in a different direction from the way in.
 * @param {{ space: any, magnet: any, wake: () => void }} c
 */
export function magnetPie(c) {
	const { magnet: m, wake } = c;
	const p = m.params;
	const d = MAGNET_DEFAULTS;
	const setting = (label, key, scale, extra = {}) => ({
		label,
		about: `${label}: stronger, weaker, positive${extra.negative ? ', negative' : ''}, zero, its default`,
		submenu: settingPie({ label, get: () => p[key], set: (v) => (p[key] = v), scale, fallback: d[key], wake, ...extra })
	});
	const shape = pie({ count: 4, center: { radius: 14 }, labels: { radius: 70 }, label: 'Shape' }, [
		setting('Hole', 'holeRadius', 80),
		setting('Softness', 'softness', 1, { max: 1 }),
		undefined,
		setting('Pickiness', 'scoreMin', 1, { max: 1 })
	]);
	const confirm = pie({ count: 4, center: { radius: 14 }, labels: { radius: 60 }, label: `Delete ${m.search}?` }, [
		{ label: 'Yes, delete', about: 'Take this magnet away', action: () => ((c.space.magnets = c.space.magnets.filter((x) => x !== m)), wake()) },
		undefined,
		undefined,
		undefined
	]);
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 84 }, label: `Magnet: ${m.search}` }, [
		setting('Strength', 'strength', 20, { negative: true }),
		{ label: p.enabled ? 'Off' : 'On', about: 'Switch it off or on', action: () => ((p.enabled = !p.enabled), wake()) },
		setting('Reach', 'radius', 3000),
		{ label: 'Spin', about: 'Turn its rings: clockwise, counterclockwise, faster, slower, stop', submenu: spinPie({ get: () => p.spin, set: (v) => ((p.spin = v), (p.orbitals ||= 2)), wake }) },
		{
			label: 'Swirl',
			about: 'Send what it holds circling: stronger, weaker, either way',
			submenu: settingPie({ label: 'Swirl', get: () => p.orbitForce, set: (v) => ((p.orbitForce = v), (p.holeRadius = Math.max(p.holeRadius, 60)), (p.orbitWidth = Math.max(p.orbitWidth, 120))), scale: 4, negative: true, fallback: d.orbitForce, wake })
		},
		{ label: 'Delete', about: 'Take this magnet away (asks again)', submenu: confirm },
		{ label: 'Shape', about: 'Its hole, softness and pickiness', submenu: shape },
		{ label: p.orbitals ? 'No orbitals' : 'Orbitals', about: 'What it pulls takes slots on rings around it, the inner ring filling first', action: () => ((p.orbitals = p.orbitals ? 0 : 2), wake()) }
	]);
}

/** Explode: pull out for a bigger explosion where the pie was opened, done when chosen. */
function explode(c) {
	let last = 0;
	return {
		label: 'Explode',
		about: 'Pull out for a bigger explosion here',
		pull: { ...SMOOTH(), text: (n) => `Explode ${round(n * 40, 0)}` },
		preview: (n) => {
			if (n !== null) last = n;
		},
		action: () => (c.space.explode(c.at, Math.max(10, last * 40), 2500), c.wake())
	};
}

/**
 * The pie on the space itself, where it was pressed.
 * @param {{ space: any, at: {x:number,y:number}, wake: () => void, toggles: { gravity: () => void, crystal: () => void, fizz: () => void }, addMagnet: (search: string, at: {x:number,y:number}) => void }} c
 */
export function spacePie(c) {
	const { space: s, at, wake } = c;
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 76 }, label: 'The space' }, [
		{ label: 'Gravity', about: 'Everything falls, inside walls', action: () => c.toggles.gravity() },
		{
			label: 'Whirlpool',
			about: 'Pull out for a stronger whirlpool here',
			pull: { ...SMOOTH(), text: (n) => `Whirlpool ${round(n * 1.5, 1)}` },
			preview: (n) => (s.setWorld({ swirl: { x: at.x, y: at.y, strength: n === null ? 0 : n * 1.5, radius: 900 } }), wake()),
			action: () => wake()
		},
		explode(c),
		{ label: 'Grid', about: 'Line everything up', action: () => (s.grid(), wake()) },
		{
			label: 'Shake',
			about: 'Pull out to shake harder',
			pull: { ...SMOOTH(30), text: (n) => `Shake ${round(n * 15, 0)}` },
			preview: (n) => {
				if (n !== null) s.shake(n * 4);
				wake();
			},
			action: () => wake()
		},
		{ label: 'Magnet here', about: 'A new magnet here, for words you type', action: () => {
			const q = prompt('A magnet for what? (words, or facet:value)');
			if (q) c.addMagnet(q, at);
		} },
		{ label: 'Crystal', about: 'Things wander and stick, growing crystals', action: () => c.toggles.crystal() },
		{ label: 'Fizz', about: 'A random jiggle on everything', action: () => c.toggles.fizz() }
	]);
}
