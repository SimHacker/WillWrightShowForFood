/**
 * How the page's pie menus behave, for this browser, on every page: the settings a person is
 * likely to want to change, shown under Machine Room Preferences (PiePrefs.svelte). Lower-level
 * tracking settings (smoothing, click radius, selecting by angle or by motion) are left at the
 * library's defaults.
 *
 * `lock`: a pie opened by a mouse press takes the pointer (pointer lock) while it is up, tracks
 * pure motion with a cursor of its own, and gives it back where the press was when it closes; on
 * by default, and also switched from Places on any page. Touch and pens never lock, and a pie
 * whose lock is refused works as without one.
 */
import { COLOR_PROFILES } from '@micropolis/pie';

const LOCK_KEY = 'pie-pointer-lock';
const KEY = 'pie-prefs';

/** The defaults, which is also how the page first came. */
export const PIE_DEFAULTS = Object.freeze({
	/** The menu's name, large, above it. */
	title: true,
	/** The current item's description below the menu, or the menu's own while nothing is current. */
	describe: true,
	/** Near the window's edge, slide the menu in, carrying the cursor, instead of drawing it moved in. */
	slide: false,
	/** In a submenu, a slice opposite the way in that goes back (the centre always goes back). */
	backSlice: false,
	/** Milliseconds the pointer must be still before the menu is drawn; moving at once chooses without it. */
	delay: 150,
	/** How dark the shadow behind the labels is, 0 to 1. */
	shadow: 0.78,
	/** Which marks end a label that opens a submenu: a set from PIE_MARKS. */
	marks: 'emoji',
	/** Each slice's label and list justified by its direction so they grow away from the centre, rather than hanging from the label's line. */
	away: false,
	/** The colour profile: a name in @micropolis/pie's COLOR_PROFILES. */
	colors: 'noir'
});

/** The sets of marks after labels that open a submenu (a pie, a linear menu) or run a command. */
export const PIE_MARKS = Object.freeze({
	emoji: { name: 'Emoji', pie: '🥧', menu: '☰', command: '' },
	arrows: { name: 'Arrows', pie: '▸', menu: '▾', command: '' },
	none: { name: 'None' }
});

/** @returns {Partial<typeof PIE_DEFAULTS>} */
function kept() {
	try {
		return JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') ?? {};
	} catch {
		return {};
	}
}

export const piePrefs = $state({
	lock: (() => {
		try {
			return globalThis.localStorage?.getItem(LOCK_KEY) !== 'off';
		} catch {
			return true;
		}
	})(),
	...PIE_DEFAULTS,
	...kept()
});

function save() {
	try {
		const { lock: _, ...rest } = piePrefs;
		globalThis.localStorage?.setItem(KEY, JSON.stringify(rest));
	} catch {
		/* kept for this visit */
	}
}

/** @param {boolean} on */
export function setPieLock(on) {
	piePrefs.lock = on;
	try {
		globalThis.localStorage?.setItem(LOCK_KEY, on ? 'on' : 'off');
	} catch {
		/* kept for this visit */
	}
}

/**
 * Change one setting and keep it.
 * @template {keyof typeof PIE_DEFAULTS} K
 * @param {K} key @param {(typeof PIE_DEFAULTS)[K]} value
 */
export function setPiePref(key, value) {
	/** @type {any} */ (piePrefs)[key] = value;
	save();
}

/** Put every pie setting back as it first came, the pointer lock included. */
export function resetPiePrefs() {
	Object.assign(piePrefs, PIE_DEFAULTS);
	save();
	setPieLock(true);
}

/** Whether a pie opened by this event should lock: the preference, and a mouse, not touch or a pen. @param {Event} e */
export const lockFor = (e) => piePrefs.lock && (!('pointerType' in e) || /** @type {PointerEvent} */ (e).pointerType === 'mouse');

/** The PieMenu properties the settings give, to spread into every pie: `<PieMenu {...pieProps()} …>`. */
export const pieProps = () => ({
	title: piePrefs.title,
	describe: piePrefs.describe,
	edgeSlide: piePrefs.slide,
	backSlice: piePrefs.backSlice,
	shadow: { opacity: piePrefs.shadow },
	colors: COLOR_PROFILES[piePrefs.colors] ?? COLOR_PROFILES.noir,
	layout: piePrefs.away ? { justify: /** @type {const} */ ('away') } : {},
	marks: piePrefs.marks === 'none' ? false : (PIE_MARKS[/** @type {keyof typeof PIE_MARKS} */ (piePrefs.marks)] ?? PIE_MARKS.emoji)
});
