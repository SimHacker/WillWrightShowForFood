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
import { openLinkWindow } from '../page-windows.svelte.js';
import { fromList, pie, withMore } from '@hyperties/pie';
import { facetCounts, MAGNET_DEFAULTS } from '@wwsff/craftspace';

/** Facets not worth a magnet. */
const NOT_MAGNETS = new Set(['runnable']);

/**
 * A word magnet's pie: where the words are looked for. North both, east the title, west the
 * description; each asks for the words (offering what is in the bar's search field).
 * @param {(q: string, field: 'title' | 'text' | 'all') => void} make @param {string} [suggest]
 */
function wordsPie(make, suggest = '') {
	const ask = (field, where) => () => {
		const q = prompt(`A magnet for words in ${where}:`, suggest);
		if (q?.trim()) make(q.trim(), field);
	};
	return pie({ count: 4, center: { radius: 14 }, labels: { radius: 70 }, label: 'Words' }, [
		{ label: 'Title and description', about: 'Words found in the title, the description or the tags', action: ask('all', 'the title, the description or the tags') },
		{ label: 'Title', about: 'Words found in the title only', action: ask('title', 'the title') },
		undefined,
		{ label: 'Description', about: 'Words found in the description only', action: ask('text', 'the description') }
	]);
}

/**
 * The pie for making a magnet: Words north, then Favorites if the space has any (a few good
 * magnets to start with, chosen for this collection), then a slice for each facet the things
 * shown have (system, topic, year, who made it...), most common first, each a pie of its values,
 * most common first, the rest behind More.
 * A favorite is `{ label, search, facet? }`: one value of a facet, or words when `facet` is left out.
 * @typedef {{ label: string, search: string, facet?: string, about?: string }} Favorite
 * @param {any[]} things @param {(q: string, facet?: string, field?: 'title' | 'text' | 'all') => void} make @param {string} [suggest] @param {Favorite[]} [favorites]
 */
export function newMagnetPie(things, make, suggest = '', favorites = []) {
	const counts = facetCounts(things);
	const facets = Object.entries(counts)
		.filter(([f, vs]) => !NOT_MAGNETS.has(f) && Object.keys(vs).length >= 1)
		.sort((a, b) => Object.values(b[1]).reduce((x, y) => x + y, 0) - Object.values(a[1]).reduce((x, y) => x + y, 0))
		.slice(0, favorites.length ? 6 : 7);
	const facetItem = ([f, vs]) => {
		const values = Object.entries(vs).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
		const items = values.map(([v, n]) => ({ label: v, about: `A magnet for ${f}:${v} (${n})`, action: () => make(v, f) }));
		return { label: f, about: `A magnet for one ${f}: ${values.slice(0, 5).map(([v]) => v).join(', ')}${values.length > 5 ? '…' : ''}`, submenu: pie({ count: 8, center: { radius: 14 }, labels: { radius: 80, fit: true }, label: f }, withMore(items, 8)) };
	};
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 80 }, label: 'New magnet' }, [
		{ label: 'Words', about: 'A magnet for words you type, in the title, the description or both', submenu: wordsPie((q, field) => make(q, undefined, field), suggest) },
		...(favorites.length
			? [
					{
						label: 'Favorites',
						about: `Good magnets to start with: ${favorites.map((f) => f.label).join(', ')}`,
						submenu: pie(
							{ count: 8, center: { radius: 14 }, labels: { radius: 80, fit: true }, label: 'Favorites' },
							withMore(
								favorites.map((f) => ({ label: f.label, about: f.about ?? (f.facet ? `A magnet for ${f.facet}:${f.search}` : `A magnet for the words "${f.search}"`), action: () => make(f.search, f.facet, f.facet ? undefined : 'all') })),
								8
							)
						)
					}
				]
			: []),
		...facets.map(facetItem)
	]);
}

const SMOOTH = (step = 40) => ({ step, smooth: true });
const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * Open a page in a new ordinary browser window, with its tabs, address bar and menus. The
 * features of window.open give either a tab or a bare popup window; a Shift-click on a link
 * gives the browser's own new window, so this clicks a link with Shift held.
 * @param {string} url
 */
function openWindow(url) {
	const a = document.createElement('a');
	a.href = url;
	a.target = '_blank';
	a.rel = 'noopener';
	document.body.append(a);
	a.dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true, cancelable: true }));
	a.remove();
}

/**
 * Land here: the avatar hops onto the thing. Disabled while it is already standing on it, and
 * then it says so (Item.whyDisabled), read each time the pie is drawn.
 * @param {any} presences @param {any} me @param {any} b @param {() => void} wake @param {string} about
 */
function landHere(presences, me, b, wake, about) {
	return {
		label: 'Land here',
		about,
		whyDisabled: 'You are already here',
		get disabled() {
			return me?.on === b.thing.id;
		},
		// Straight onto its picture's middle, card open or not, not a flight that comes down wherever it stops.
		action: () => (presences.hopOnto(me, b), wake())
	};
}

/**
 * The link pie: what a click on a thing gives, so a click never opens anything by itself. North
 * opens it in a window over the space (page-windows.svelte.js), overlapping, so the space stays
 * where it was; east the same window full frame, filling the page; its tab switches between
 * them. South lands on it without opening anything. West pulls out to the browser's own places:
 * another tab, another window, or this tab in place of the space.
 * @param {{ url?: string, title?: string, body?: any, presences: any, me: any, onplace?: ((url: string) => void) | null, wake: () => void }} c
 */
export function linkPie(c) {
	const url = c.url;
	const title = c.title ?? url ?? '';
	return pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: title }, [
		url ? { label: 'In a window', about: 'Open it in a window over the space: move it by its tab, size it by its corner', action: () => openLinkWindow(url, title, 'overlap') } : undefined,
		url ? { label: 'Full frame', about: 'Open it in a window filling the page; its tab makes it overlapping again', action: () => openLinkWindow(url, title, 'full') } : undefined,
		c.body ? landHere(c.presences, c.me, c.body, c.wake, 'Your avatar hops over and lands on it; nothing opens') : undefined,
		url
			? {
					label: 'Elsewhere',
					about: 'Another tab, another window, or this tab',
					submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: `${title}: elsewhere` }, [
						{ label: 'Other tab', about: 'Open it in a new browser tab', action: () => window.open(url, '_blank', 'noopener') },
						{ label: 'This tab', about: 'Open it here, in place of the space', action: () => (location.href = url) },
						undefined,
						{ label: 'Other window', about: 'Open it in a browser window of its own', action: () => openWindow(url) }
					])
				}
			: undefined
	]);
}

/**
 * The places a thing is listed in, as a pie: each slice goes there.
 * @param {any} t @param {(url: string) => void} go
 */
export function placesPie(t, go) {
	const places = (t.links ?? []).filter((/** @type {any} */ l) => l.rel === 'in');
	return pie({ count: Math.max(4, places.length), center: { radius: 14 }, labels: { radius: 70 }, label: `${t.label ?? t.title}: its places` }, places.map((/** @type {any} */ pl) => ({ label: (pl.title ?? pl.url).split(': ').pop(), about: pl.title, action: () => go(pl.url) })));
}

/**
 * A thing's size and pin: north bigger, south smaller (pull out for more), west its own size
 * again (as the magnets make it: the better it matches them, the bigger), east pin or unpin.
 * @param {any} b @param {() => void} wake
 */
function sizePie(b, wake) {
	const base = b.scale;
	const sized = (label, about, at) => {
		let last = base;
		return {
			label,
			about,
			pull: { ...SMOOTH(), text: (n) => `${label} ×${round(at(n), 2)}` },
			preview: (n) => ((b.scale = n === null ? base : (last = at(n))), wake()),
			action: () => ((b.scale = last), wake())
		};
	};
	return pie({ count: 4, center: { radius: 14 }, labels: { radius: 70 }, label: `Size ×${round(base, 2)}` }, [
		sized('Bigger', 'Pull out to make it bigger', (n) => Math.min(6, base * (1.25 + n * 0.5))),
		{ label: b.pinned ? 'Unpin' : 'Pin', about: 'Pinned, it stays where it is', action: () => ((b.pinned = !b.pinned), wake()) },
		sized('Smaller', 'Pull out to make it smaller', (n) => Math.max(0.25, base / (1.25 + n * 0.5))),
		{ label: 'Own size', about: 'As the magnets make it: the better it matches them, the bigger', action: () => ((b.scale = 1), wake()) }
	]);
}

/**
 * The pie on a thing.
 * @param {{ space: any, presences: any, me: any, body: any, focus: any, opened: Set<string>, onopen?: (t: any) => void, onplace?: ((url: string) => void) | null, wake: () => void, addMagnet: (search: string, at: {x:number,y:number}, facet?: string, field?: 'title' | 'text' | 'all') => void, extra?: any[], extraLabel?: string }} c
 */
/**
 * A sound bite's cockpit (bite.js): Play, and pull-outs for its speed, how far each press strays
 * from it, and a repeat that plays copies faster the further you pull; backwards, exactly once, its
 * defaults, and its page. Every change is heard as you make it. @param {any} c @param {any} t
 */
function bitePie(c, t) {
	const bite = t.bite;
	const get = () => c.biteSettings(t.id, bite);
	const set = (/** @type {any} */ v) => c.setBiteSettings(t.id, v, bite);
	const s0 = get();
	// Speed: from a quarter to four times, an octave each two steps past the label, heard each step.
	const rateOf = (/** @type {number} */ n) => round(Math.min(4, Math.max(0.25, 0.25 * 2 ** (n * 0.5))), 2);
	let lastRate = s0.rate;
	let heardAt = -1;
	/** @type {any} */
	let rep = null;
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 76 }, label: `${t.label ?? t.title}: ×${round(s0.rate, 2)}` }, [
		{ label: 'Play', about: 'Play it once more, overlapping, at a speed strayed at random', action: () => c.playBite(bite, get()) },
		{
			label: 'Speed',
			about: 'Pull out for faster, and higher; heard as you go',
			pull: { ...SMOOTH(36), text: (n) => `Speed ×${rateOf(n)}` },
			preview: (n) => {
				if (n === null) return set({ rate: s0.rate });
				lastRate = rateOf(n);
				set({ rate: lastRate });
				const step = Math.round(n * 2);
				if (step !== heardAt) (heardAt = step), c.playBite(bite, get(), { exact: true });
			},
			action: () => set({ rate: lastRate })
		},
		{
			label: 'Repeat',
			about: 'Pull out and hold: it plays again and again, faster the further you pull',
			pull: { ...SMOOTH(36), text: (n) => `Repeat every ${Math.round(1400 / (1 + Math.max(0, n - 1) * 1.5))} ms` },
			preview: (n) => {
				if (n === null) return rep?.stop(), (rep = null);
				rep ??= c.repeatBite(bite, get);
				rep.set(1400 / (1 + Math.max(0, n - 1) * 1.5));
			},
			action: () => (rep?.stop(), (rep = null))
		},
		{ label: s0.reverse ? 'Forwards' : 'Backwards', about: s0.reverse ? 'Play it forwards again' : 'Play it backwards from now on', action: () => (set({ reverse: !s0.reverse }), c.playBite(bite, get())) },
		{ label: 'Page', about: 'Open its page: where it comes from, and its moment in the video', action: () => c.onopen?.(t) },
		{ label: 'Defaults', about: `Back to its own speed, ×${round(bite.rate ?? 1, 2)}, and spread`, action: () => (set('reset'), c.playBite(bite, get())) },
		{
			label: 'Spread',
			about: 'How far each press strays from its speed: pull out for wilder, zero at first for exact',
			pull: { ...SMOOTH(36), text: (n) => `Spread ${round(Math.max(0, n - 1) * 0.25, 2)} octaves` },
			preview: (n) => {
				if (n === null) return set({ spread: s0.spread });
				set({ spread: round(Math.max(0, n - 1) * 0.25, 2) });
				const step = Math.round(n * 2);
				if (step !== heardAt) (heardAt = step), c.playBite(bite, get());
			},
			action: () => {}
		},
		{ label: 'Exactly', about: 'Play it once at exactly its speed, without straying', action: () => c.playBite(bite, get(), { exact: true }) }
	]);
}

/**
 * A thing's marks, yours alone (marks.js), six slices: to read north, read south-east... see the list:
 * To read, Rate, Read, Hide, Clear. Nothing is marked for you: read means you said so.
 * @param {any} c @param {any} t
 */
function markPie(c, t) {
	const m = c.markOf(t.id) ?? {};
	let rating = m.rating ?? 0;
	const stars = (/** @type {number} */ n) => (n ? '★'.repeat(n) + '☆'.repeat(5 - n) : 'no stars');
	const starsAt = (/** @type {number} */ n) => Math.max(1, Math.min(5, 1 + Math.floor(Math.max(0, n - 1))));
	return pie({ count: 6, center: { radius: 14 }, labels: { radius: 72 }, label: `${t.label ?? t.title}${m.hidden ? ' (hidden)' : ''}${m.state ? `: ${m.state === 'read' ? 'read' : 'to read'}` : ''}${m.rating ? ` ${stars(m.rating)}` : ''}` }, [
		{ label: m.state === 'toread' ? 'Not to read' : 'To read', about: m.state === 'toread' ? 'Take it off your reading list' : 'Mark it to read, with a blue frame', action: () => c.setMark(t.id, { state: m.state === 'toread' ? null : 'toread' }) },
		{
			label: 'Rate',
			about: 'Pull out for more stars, one to five',
			pull: { ...SMOOTH(32), text: (n) => `Rate ${stars(starsAt(n))}` },
			preview: (n) => {
				if (n !== null) rating = starsAt(n);
			},
			action: () => c.setMark(t.id, { rating: rating || 3 })
		},
		{ label: m.state === 'read' ? 'Not read' : 'Read', about: m.state === 'read' ? 'Mark it not read' : 'Mark it read: dimmed, with a green corner', action: () => c.setMark(t.id, { state: m.state === 'read' ? null : 'read' }) },
		undefined,
		{ label: m.hidden ? 'Unhide' : 'Hide', about: m.hidden ? 'Bring it back into the space' : "Hide it: you're not interested; Hidden on the toolbar brings it back", action: () => c.setMark(t.id, { hidden: !m.hidden }) },
		{ label: 'Clear', about: 'Forget its marks, its rating, and whether it was hidden', disabled: !m.state && !m.rating && !m.hidden, whyDisabled: 'It has no marks', action: () => c.setMark(t.id, 'clear') }
	]);
}

export function thingPie(c) {
	const { body: b, presences, me, wake } = c;
	const t = b.thing;
	// Its guides: its own first, then those it shares; each a link pie.
	const guides = (t.links ?? []).filter((/** @type {any} */ l) => l.rel === 'guide' || l.rel === 'guide-shared');
	const places = (t.links ?? []).filter((l) => l.rel === 'in');
	return pie({ count: 9, center: { radius: 14 }, labels: { radius: 74 }, label: t.label ?? t.title }, [
		centerItem(() => ({ x: b.x, y: b.y }), c, me ? () => presences.hopOnto(me, b) : null, 'it'),
		landHere(presences, me, b, wake, 'Your avatar hops over and lands on it'),
		t.bite && c.playBite ? { label: 'Sound', about: 'Its speed, spread, repeat, backwards: a cockpit you hear as you pull', submenu: bitePie(c, t) } : { label: 'New tab', about: 'Open it in a new tab', action: () => c.onopen?.(t) },
		{ label: `Size · ${b.pinned ? 'pinned' : 'pin'}`, about: 'Make it bigger or smaller (pull out for more), its own size again, or pin it where it is', submenu: sizePie(b, wake) },
		c.setMark
			? { label: 'Mark', about: 'Your own marks on it: to read, read, and a rating', submenu: markPie(c, t) }
			: places.length > 1
				? { label: `Places (${places.length})`, about: 'Every place it is listed in: go to one', submenu: placesPie(t, c.onplace ?? ((url) => window.open(url, '_blank', 'noopener'))) }
				: undefined,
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
		{
			label: 'Magnet for…',
			about: 'A magnet beside it for any of its tags, or for words',
			submenu: newMagnetPie([t], (q, facet, field) => c.addMagnet(q, { x: b.x + b.size * 2, y: b.y }, facet, field), t.label ?? t.title)
		},
		guides.length ? { label: guides.length > 1 ? `Guides (${guides.length})` : 'Guide', about: guides.map((g) => g.title).join(', '), submenu: guides.length > 1 ? pie({ count: Math.max(4, guides.length), center: { radius: 14 }, labels: { radius: 70 }, label: 'Guides' }, guides.map((g) => ({ label: g.title, about: g.rel === 'guide' ? 'Its own guide' : 'A guide it shares', submenu: linkPie({ url: g.url, title: g.title, presences, me, wake }) }))) : linkPie({ url: guides[0].url, title: guides[0].title, presences, me, wake }) } : undefined,
		// The collection's own: what this kind of thing offers, from the page that shows it.
		// With Mark in its slot, the places go in More.
		(c.extra?.length || (c.setMark && places.length > 1))
			? (() => {
					const more = [...(c.extra ?? []), ...(c.setMark && places.length > 1 ? [{ label: `Places (${places.length})`, about: 'Every place it is listed in: go to one', submenu: placesPie(t, c.onplace ?? ((url) => window.open(url, '_blank', 'noopener'))) }] : [])];
					return { label: c.extraLabel ?? 'More', about: 'What this collection offers for it', submenu: pie({ count: Math.max(4, more.length), center: { radius: 14 }, labels: { radius: 70 }, label: c.extraLabel ?? 'More' }, more) };
				})()
			: { label: c.focus.pinned().includes(t.id) ? 'Unfocus' : 'Focus', about: 'Keep it in full focus', action: () => (c.focus.toggle(t.id), wake()) }
	]);
}

/**
 * One setting's pie, the same for every setting so its directions are learned once (the
 * pie-menu-design skill: eight slices, opposites opposite, distance as a value, live feedback):
 *   N stronger (pull out for more)      S weaker (pull out for less)
 *   E positive (pull out: the amount)    W negative (pull out: the amount), if it can be
 *   NE double     SW half     NW zero     SE its default
 * A setting that also switches the thing on and off, a magnet's Strength, has the switch in place
 * of double, half and zero, there being no use for them there:
 *   NE toggle     SW off      NW on       SE its default
 * Every pull-out shows its value as it goes and puts it back if left unchosen.
 * @param {{ label: string, get: () => number, set: (v: number) => void, scale: number, negative?: boolean, max?: number, fallback: number, wake: () => void, onOff?: { get: () => boolean, set: (on: boolean) => void } }} o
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
	const sw = o.onOff;
	const on = sw?.get();
	const flip = (/** @type {string} */ label, /** @type {string} */ about, /** @type {(was: boolean) => boolean} */ to) => ({ label, about, action: () => (sw?.set(to(!!sw.get())), o.wake()) });
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 78 }, label: `${o.label}: ${round(base, 3)}${sw && !on ? ' (off)' : ''}` }, [
		live('Stronger', 'Pull out to make it stronger', (n) => (base >= 0 ? 1 : -1) * mag * (1 + n)),
		sw ? flip(on ? 'Toggle: off' : 'Toggle: on', 'Switch it the other way; its strength and settings are kept', (was) => !was) : now('Double', 'Twice as strong', base * 2 || o.scale),
		// Positive and negative start with a dead zone: out to the label and a step past it is zero.
		live('Positive', 'Pull out: zero at first, then further is more', (n) => Math.max(0, n - 1) * o.scale),
		now('Default', `Back to ${o.fallback}`, o.fallback),
		live('Weaker', 'Pull out to make it weaker', (n) => base / (1 + n)),
		sw ? { ...flip('Off', 'Switch it off; its strength and settings are kept', () => false), disabled: !on, whyDisabled: 'It is already off' } : now('Half', 'Half as strong', base / 2),
		o.negative ? live('Negative', 'Pull out: zero at first, then further is more, the other way', (n) => -Math.max(0, n - 1) * o.scale) : undefined,
		sw ? { ...flip('On', 'Switch it on', () => true), disabled: !!on, whyDisabled: 'It is already on' } : now('Zero', 'Set it to zero', 0)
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
 * Center is a ninth slice, north, as on every pie (centerItem).
 * @param {{ space: any, magnet: any, wake: () => void, camera?: any, goToMagnet?: (i: number) => void }} c
 */
export function magnetPie(c) {
	const { magnet: m, wake } = c;
	const p = m.params;
	const d = MAGNET_DEFAULTS;
	// Each setting's label says its value now: the pie is made when it opens.
	const setting = (label, key, scale, extra = {}) => ({
		label: `${label} ${round(p[key], 2)}`,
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
	const mi = c.space.magnets.indexOf(m);
	// Eight slices: on and off are in Strength's pie (NW on, SW off, NE toggle).
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 88 }, label: `Magnet: ${m.search}${p.enabled ? '' : ' (off)'}` }, [
		centerItem(() => m.position, c, c.goToMagnet && mi >= 0 ? () => c.goToMagnet?.(mi) : null, 'this magnet'),
		{ ...setting('Strength', 'strength', 20, { negative: true, onOff: { get: () => p.enabled, set: (v) => (p.enabled = v) } }), label: `Strength ${round(p.strength, 2)}${p.enabled ? '' : ' (off)'}`, about: 'Strength: stronger, weaker, positive, negative, on, off, toggle, its default' },
		setting('Reach', 'radius', 3000),
		{ label: `Spin ${round(p.spin * 1000, 1)}`, about: 'Turn its rings: clockwise, counterclockwise, faster, slower, stop', submenu: spinPie({ get: () => p.spin, set: (v) => ((p.spin = v), (p.orbitals ||= 2)), wake }) },
		{
			label: `Swirl ${round(p.orbitForce, 2)}`,
			about: 'Send what it holds circling: stronger, weaker, either way',
			submenu: settingPie({ label: 'Swirl', get: () => p.orbitForce, set: (v) => ((p.orbitForce = v), (p.holeRadius = Math.max(p.holeRadius, 60)), (p.orbitWidth = Math.max(p.orbitWidth, 120))), scale: 4, negative: true, fallback: d.orbitForce, wake })
		},
		{ label: 'Delete', about: 'Take this magnet away (asks again)', submenu: confirm },
		{ label: 'Shape', about: 'Its hole, softness and pickiness', submenu: shape },
		{ label: p.orbitals ? `Orbitals ${round(p.orbitals, 1)}` : 'Orbitals', about: 'What it pulls rolls in troughs around it: their radius, snap, on or off', submenu: orbitalsPie(p, wake) }
	]);
}

/**
 * The orbitals pie: north pulls the troughs out, every one an equal step further, so they all
 * spread as you pull; east turns the dips on or off (off, the things roll like marbles and can
 * be pushed around); south switches the orbitals off or on; west back to the default radius.
 * How hard the troughs hold is the magnet's Strength.
 * @param {any} p @param {() => void} wake
 */
function orbitalsPie(p, wake) {
	const base = p.orbitals;
	let last = base || 2;
	const radius = (n) => round(1.15 + n * 0.85, 2);
	return pie({ count: 4, center: { radius: 14 }, labels: { radius: 70 }, label: `Orbitals ${round(base, 1)}` }, [
		{
			label: 'Radius',
			about: 'Pull out to spread the troughs, each an equal step further',
			pull: { ...SMOOTH(), text: (n) => `Radius ${radius(n)}` },
			preview: (n) => ((p.orbitals = n === null ? base : (last = radius(n))), wake()),
			action: () => ((p.orbitals = last), wake())
		},
		{ label: p.snap ? 'Smooth' : 'Snap', about: p.snap ? 'No dips: they roll freely, bounce, and can be pushed' : 'Dips in the troughs: they settle at even turns', action: () => ((p.snap = !p.snap), (p.orbitals ||= 2), wake()) },
		{ label: base ? 'Off' : 'On', about: 'Switch the orbitals off or on', action: () => ((p.orbitals = base ? 0 : 2), wake()) },
		{ label: 'Default', about: 'Troughs two sizes apart', action: () => ((p.orbitals = 2), wake()) }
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
		action: () => { const k = c.space.spread(); c.space.explode(c.at, Math.max(10, last * 40) * k, 2500 * k); c.wake(); }
	};
}

/**
 * The pie on the space itself, where it was pressed.
 * @param {{ space: any, at: {x:number,y:number}, wake: () => void, toggles: { gravity: () => void, crystal: () => void, fizz: () => void }, addMagnet: (search: string, at: {x:number,y:number}, facet?: string, field?: 'title' | 'text' | 'all') => void, suggest?: string, favorites?: Favorite[], center?: (x: number, y: number) => void, camera?: any, goToMagnet?: (i: number) => void }} c
 */
/**
 * Your marks on every thing at once (marks.js clearMarks): each says how many it would change, and
 * asks nothing, since each is one kind of mark; Clear all marks asks yes or no.
 * Hide by rating pulls out: at the center none; then the unrated; then one star or fewer, up to five
 * or fewer, everything. It's the space's setting, not a mark, over each thing's own Hide.
 * @param {{ counts: { hidden: number, rating: number, read: number, toread: number, all: number }, clear: (what: string) => void, hideRated: number, setHideRated: (k: number, keep?: boolean) => void }} c
 */
export function bulkMarksPie(c) {
	const n = c.counts;
	const item = (/** @type {string} */ label, /** @type {string} */ what, /** @type {number} */ k, /** @type {string} */ about, /** @type {string} */ none) =>
		({ label: `${label} (${k})`, about, disabled: !k, whyDisabled: none, action: () => c.clear(what) });
	return pie({ count: 6, center: { radius: 14 }, labels: { radius: 76 }, label: 'Your marks, everywhere' }, [
		item('Unhide all', 'hidden', n.hidden, 'Bring back every thing you hid', 'Nothing is hidden'),
		item('Clear ratings', 'rating', n.rating, 'Forget every rating you gave', 'Nothing is rated'),
		item('Clear read', 'read', n.read, 'Mark every thing not read', 'Nothing is marked read'),
		(() => {
			const was = c.hideRated;
			let k = was;
			// The dead zone at the center is off; each step out, one more: the unrated, then one star or
			// fewer, up to five or fewer, which is everything.
			const levelOf = (/** @type {number} */ x) => (x < 1 ? -1 : Math.min(5, Math.floor(x) - 1));
			const say = (/** @type {number} */ l) => (l < 0 ? 'Hide none by rating' : l === 0 ? 'Hide the unrated' : l >= 5 ? 'Hide everything' : `Hide the unrated and ${'★'.repeat(l)} or less`);
			return {
				label: 'Hide by rating',
				about: `Pull out: each step hides more, the unrated first, then by stars; at the center, none. Now: ${say(was).toLowerCase()}`,
				pull: { ...SMOOTH(32), text: (x) => say(levelOf(x)) },
				preview: (x) => (x === null ? c.setHideRated(was, false) : ((k = levelOf(x)), c.setHideRated(k, false))),
				action: () => c.setHideRated(k)
			};
		})(),
		item('Clear to read', 'toread', n.toread, 'Empty your reading list', 'Nothing is marked to read'),
		{
			label: `Clear all marks (${n.all})`,
			about: 'Forget every mark here: ratings, read, to read, hidden (asks yes or no)',
			disabled: !n.all,
			whyDisabled: 'There are no marks here',
			submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: 'Clear every mark?' }, [
				{ label: 'No', about: 'Keep them' },
				undefined,
				{ label: 'Yes, clear', about: 'Forget every mark on every thing here', action: () => c.clear('all') },
				undefined
			])
		}
	]);
}

export function spacePie(c) {
	const { space: s, at, wake } = c;
	return pie({ count: 9, center: { radius: 14 }, labels: { radius: 80 }, label: 'The space' }, [
		centerItem(() => at, c, null, 'here'),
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
		{ label: 'Magnet here', about: 'A new magnet here: for words, or for any tag', submenu: newMagnetPie(s.shown().map((/** @type {any} */ b) => b.thing), (q, facet, field) => c.addMagnet(q, at, facet, field), c.suggest ?? '', c.favorites ?? []) },
		{
			label: 'More',
			about: 'Crystal growth, a fizz that jiggles everything, your marks on every thing at once, and the things you hid',
			submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: 'More' }, [
				{ label: 'Crystal', about: 'Things wander and stick, growing crystals', action: () => c.toggles.crystal() },
				c.marksPie ? { label: 'Marks', about: 'Your marks on every thing at once: unhide all, clear ratings, read, to read', submenu: c.marksPie() } : undefined,
				{ label: 'Fizz', about: 'A random jiggle on everything', action: () => c.toggles.fizz() },
				c.toggleHidden ? { label: c.showingHidden ? 'Hide hidden' : 'Show hidden', about: c.showingHidden ? 'Hide again the things you hid' : 'Show the things you hid, faintly, to unhide them from their pie', disabled: !c.hiddenCount, whyDisabled: 'You have not hidden anything here', action: () => c.toggleHidden() } : undefined
			])
		},
		magnetsListItem(c)
	]);
}

/** A magnet's letter: A to Z, then AA to ZZ, in the order the magnets were made. @param {number} i */
export function magnetLetter(i) {
	return i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + Math.floor((i - 26) / 26) % 26) + String.fromCharCode(65 + ((i - 26) % 26));
}

/** What a magnet is and how it is set, for the pie's description while it is pointed at. @param {any} m @param {number} i */
function magnetAbout(m, i) {
	const p = m.params;
	const parts = [`${magnetLetter(i)}: ${m.facet ? `${m.facet}:` : ''}${m.search}`, p.enabled ? 'on' : 'off', `strength ${round(p.strength, 1)}`];
	if (p.spin) parts.push(`spin ${round(p.spin * 1000, 1)}`);
	if (p.orbitals) parts.push(`orbitals ${round(p.orbitals, 1)}`);
	if (p.orbitForce) parts.push(`swirl ${round(p.orbitForce, 1)}`);
	if (p.holeRadius) parts.push(`hole ${round(p.holeRadius, 0)}`);
	return parts.join(', ');
}

/**
 * How Center's pull-out zooms: it starts close in, at `near` times, and pulls out to `far` as the
 * pointer goes out `reach` steps past the label; between them the zoom goes geometrically, so each
 * step feels the same, along a curve: `curve` 1 is even, above 1 stays close longer and then opens
 * out, below 1 opens out quickly and then slows. Change them with setCenterZoom; kept in this
 * browser. @typedef {{ near: number, far: number, reach: number, curve: number }} CenterZoom
 */
/** @type {CenterZoom} */
export const CENTER_ZOOM_DEFAULTS = { near: 6, far: 0.2, reach: 6, curve: 1.4 };
const CENTER_ZOOM_KEY = 'craftspace:center-zoom';
/** @type {CenterZoom} */
export const centerZoom = (() => {
	try {
		return { ...CENTER_ZOOM_DEFAULTS, ...JSON.parse(globalThis.localStorage?.getItem(CENTER_ZOOM_KEY) ?? '{}') };
	} catch {
		return { ...CENTER_ZOOM_DEFAULTS };
	}
})();
/** @param {Partial<CenterZoom> | 'reset'} z */
export function setCenterZoom(z) {
	Object.assign(centerZoom, z === 'reset' ? CENTER_ZOOM_DEFAULTS : z);
	try {
		globalThis.localStorage?.setItem(CENTER_ZOOM_KEY, JSON.stringify(centerZoom));
	} catch {
		/* Storage forbidden: the setting lasts until the page goes. */
	}
}
/** The zoom for a pull of n (0 at the center, 1 at the label, one more each step past it). @param {number} n */
export function centerScale(n) {
	const { near, far, reach, curve } = centerZoom;
	const t = Math.min(1, Math.max(0, n / Math.max(0.1, reach)));
	return near * (far / near) ** (t ** curve);
}

/**
 * Center, the same on every pie, a ninth slice always north: a peek. The moment it is current the
 * view eases to the place, close up, and pulling out draws back to show the neighborhood. Choosing
 * it keeps the view there and `go`es (your avatar flies over); leaving it, or Escape, eases the view
 * back to where it was.
 * @param {() => { x: number, y: number }} where @param {any} c @param {(() => void) | null} go @param {string} what
 */
export function centerItem(where, c, go, what) {
	/** @type {{ x: number, y: number, scale: number } | null} */
	let was = null;
	const scale = centerScale;
	return {
		label: 'Center',
		about: `Peek at ${what}: close up, then pull out to see around it; choose to ${go ? 'go there' : 'stay'}, leave or Escape to come back`,
		pull: { ...SMOOTH(), text: (n) => `Center ×${round(scale(n), 1)}` },
		preview: (n) => {
			if (n === null) {
				if (was) c.camera?.set(was.x, was.y, was.scale);
				was = null;
			} else {
				was ??= c.camera?.get() ?? null;
				const p = where();
				c.camera?.set(p.x, p.y, scale(n));
			}
			c.wake();
		},
		action: () => ((was = null), go?.(), c.wake())
	};
}

/**
 * Every magnet in the space, from the space's own pie, so any one is a stroke away without finding
 * it. All is pinned at the top, then each magnet by its letter clockwise, A, B, C, and Make magnet
 * last, so the slices are as many as there are magnets, not eight. Pointing at a letter shows the
 * magnet's settings in the description and draws a line from the pointer to it.
 * @param {{ space: any, wake: () => void, camera?: any, goToMagnet?: (i: number) => void, at?: any, addMagnet?: any, suggest?: string, favorites?: any[] }} c
 */
function magnetsListItem(c) {
	const ms = c.space.magnets;
	const items = ms.map((/** @type {any} */ m, /** @type {number} */ i) => ({
		label: magnetLetter(i),
		about: magnetAbout(m, i),
		magnet: m,
		submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 66 }, label: `${magnetLetter(i)}: ${m.search}` }, [
			centerItem(() => m.position, c, () => c.goToMagnet?.(i), 'this magnet'),
			{ label: m.params.enabled ? 'Off' : 'On', about: 'Switch it off or on; its strength and settings are kept', action: () => ((m.params.enabled = !m.params.enabled), c.wake()) },
			{ label: 'Its pie', about: 'Strength, reach, spin, shape, orbitals, delete', submenu: magnetPie({ space: c.space, magnet: m, wake: c.wake, camera: c.camera, goToMagnet: c.goToMagnet }) },
			{ label: 'Go', about: 'Fly your avatar to it', action: () => (c.goToMagnet?.(i), c.wake()) }
		])
	}));
	const all = ms.length
		? { label: 'All', about: 'Every magnet at once: on, off, spin, orbit, hole, strength, and Steer, all live', submenu: allMagnetsPie(ms, c.wake) }
		: { label: 'All', about: 'There are no magnets yet: choose Make magnet to make them', disabled: true, whyDisabled: 'There are no magnets yet: choose Make magnet to make them' };
	const make = { label: 'Make magnet', about: 'A new magnet here: for words, or for any tag', submenu: newMagnetPie(c.space.shown().map((/** @type {any} */ b) => b.thing), (q, facet, field) => c.addMagnet?.(q, c.at, facet, field), c.suggest ?? '', c.favorites ?? []) };
	const slices = [all, ...items, make];
	return {
		label: `Magnets (${ms.length})`,
		about: 'All of them at once, or one by its letter: peek at it, switch it, its pie, or go there; or make one',
		submenu: slices.length <= 28 ? pie({ count: slices.length, center: { radius: 14 }, labels: { radius: 60 + slices.length * 4, fit: true }, label: 'Magnets' }, slices) : pie({ count: 8, center: { radius: 14 }, labels: { radius: 84, fit: true }, label: 'Magnets' }, withMore(slices, 8))
	};
}

/**
 * Every magnet at once. The pull-outs are live: while you pull, every magnet follows, and the
 * flocks move with the pie, so you steer them as you wave it; back out and they return to where
 * they were when the pie opened. Each magnet keeps its own settings: strength scales from its own.
 *   N On   NE Orbit   E Spin clockwise   SE Hole   S Off   SW Steer   W Spin counterclockwise   NW Strength
 * Each pull-out is zero from the centre to the end of its label, so a short flick either way stops a spin.
 * Steer is a cockpit of nothing but live pull-outs, the same controls turned another way.
 * @param {any[]} ms @param {() => void} wake
 */
function allMagnetsPie(ms, wake) {
	const base = ms.map((m) => ({ m, p: { ...m.params } }));
	const restore = () => base.forEach(({ m, p }) => Object.assign(m.params, p));
	// Zero from the centre out to the end of the label, a big easy target, so stopping a spin is a
	// short flick either way; the amount ramps up only past the label.
	const zero = (n) => Math.max(0, n - 1);
	/** A live pull-out applied to every magnet from its own starting settings, given z, the amount past the label. */
	const live = (label, about, text, apply) => {
		/** @type {number | null} */
		let last = null;
		return {
			label,
			about,
			pull: { ...SMOOTH(), text: (n) => text(zero(n)) },
			preview: (n) => {
				restore();
				last = n === null ? null : zero(n);
				if (last !== null) base.forEach(({ m, p }) => apply(m.params, p, /** @type {number} */ (last)));
				wake();
			},
			action: () => {
				restore();
				if (last !== null) base.forEach(({ m, p }) => apply(m.params, p, /** @type {number} */ (last)));
				wake();
			}
		};
	};
	const now = (label, about, f) => ({ label, about, action: () => (ms.forEach((m) => f(m.params)), wake()) });
	const orbit = (q, b, z) => (q.orbitals = z ? round(1.15 + z * 0.85, 2) : 0);
	const spin = (dir) => (q, b, z) => ((q.spin = dir * z * 0.01), z && (q.orbitals ||= 2));
	const swirl = (dir) => (q, b, z) => ((q.orbitForce = dir * z), z && ((q.holeRadius = Math.max(b.holeRadius, 60)), (q.orbitWidth = Math.max(b.orbitWidth, 120))));
	const strength = (q, b, z) => (q.strength = b.strength * (1 + z));
	const hole = (q, b, z) => (q.holeRadius = z * 40);
	const picky = (q, b, z) => (q.scoreMin = Math.min(1, z * 0.2));
	const spinText = (arrow) => (z) => (z ? `Spin ${arrow} ${round(z * 10, 1)}` : 'Stopped');
	const swirlText = (arrow) => (z) => (z ? `Swirl ${arrow} ${round(z, 1)}` : 'No swirl');
	const steer = pie({ count: 8, center: { radius: 14 }, labels: { radius: 84 }, label: 'Steer' }, [
		live('Strength', 'Pull out: every magnet pulls harder, each from its own; on the label, as it was', (z) => `Strength ×${round(1 + z, 1)}`, strength),
		live('Orbit', 'Pull out: wider troughs around every magnet; on the label, none', (z) => (z ? `Orbit ${round(1.15 + z * 0.85, 1)}` : 'No orbits'), orbit),
		live('Spin ↻', 'Pull out: clockwise, faster as you pull; on the label, stopped', spinText('↻'), spin(1)),
		live('Swirl ↻', 'Pull out: what they hold circles clockwise; on the label, none', swirlText('↻'), swirl(1)),
		live('Hole', 'Pull out: a bigger empty middle; on the label, none', (z) => `Hole ${round(z * 40, 0)}`, hole),
		live('Swirl ↺', 'Pull out: what they hold circles counterclockwise; on the label, none', swirlText('↺'), swirl(-1)),
		live('Spin ↺', 'Pull out: counterclockwise, faster as you pull; on the label, stopped', spinText('↺'), spin(-1)),
		live('Pickiness', 'Pull out: each takes only its best matches; on the label, all', (z) => `Pickiness ${round(Math.min(1, z * 0.2), 2)}`, picky)
	]);
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 84 }, label: `All ${ms.length} magnets` }, [
		now('On', 'Switch every magnet on, its settings kept', (q) => (q.enabled = true)),
		live('Orbit', 'Pull out: what every magnet holds rolls in troughs, wider as you pull; on the label, none', (z) => (z ? `Orbit ${round(1.15 + z * 0.85, 1)}` : 'No orbits'), orbit),
		live('Spin ↻', 'Pull out: clockwise, faster as you pull; on the label, stopped', spinText('↻'), spin(1)),
		live('Hole', 'Pull out: a bigger empty middle in every magnet; on the label, none', (z) => `Hole ${round(z * 40, 0)}`, hole),
		now('Off', 'Switch every magnet off, its settings kept', (q) => (q.enabled = false)),
		{ label: 'Steer', about: 'A cockpit of live pull-outs for every magnet at once', submenu: steer },
		live('Spin ↺', 'Pull out: counterclockwise, faster as you pull; on the label, stopped', spinText('↺'), spin(-1)),
		live('Strength', 'Pull out: every magnet pulls harder, each from its own; on the label, as it was', (z) => `Strength ×${round(1 + z, 1)}`, strength)
	]);
}

/** Where each compass way goes in an eight-slice pie: north at the top, clockwise. */
const COMPASS_SLOT = /** @type {Record<string, number>} */ ({ north: 0, n: 0, northeast: 1, ne: 1, east: 2, e: 2, southeast: 3, se: 3, south: 4, s: 4, southwest: 5, sw: 5, west: 6, w: 6, northwest: 7, nw: 7 });

/**
 * A room's pie on a map (MAPS.md): each exit in its own direction, north at the top, and the ways
 * that are not compass points (up, down, in, out) in the slots left over, with the room's own pie
 * and "Where you are" after them. Choosing an exit sends your avatar along it; the game is not
 * moved. More than eight in all go behind More.
 * @param {{ name: string, exits: { way: string, to: string, name: string, kind?: string }[], go: (to: string) => void, thing: any, home?: (() => void) | null, here?: boolean }} c
 */
export function roomPie(c) {
	/** @type {any[]} */
	const slots = Array(8).fill(undefined);
	/** @type {any[]} */
	const rest = [];
	for (const e of c.exits) {
		const item = { label: `${e.way}\n${e.name}`, about: `Go ${e.way} to ${e.name}${e.kind ? `, ${e.kind}` : ''}`, action: () => c.go(e.to) };
		const k = COMPASS_SLOT[e.way.toLowerCase()];
		if (k !== undefined && !slots[k]) slots[k] = item;
		else rest.push(item);
	}
	rest.push({ label: 'This room', about: `${c.name}: its own pie`, submenu: c.thing });
	if (c.home && !c.here) rest.push({ label: 'Where you are', about: 'Back to the room the game says you are in', action: c.home });
	const free = slots.flatMap((s, i) => (s ? [] : [i]));
	const fits = rest.length <= free.length ? rest : rest.slice(0, free.length - 1);
	fits.forEach((it, j) => (slots[free[j]] = it));
	if (fits.length < rest.length) slots[free[free.length - 1]] = { label: 'More', about: 'The other ways', submenu: fromList(rest.slice(fits.length), { label: 'More', labels: { radius: 70 } }) };
	return pie({ count: 8, center: { radius: 14 }, labels: { radius: 76, fit: true }, label: c.name }, slots);
}
