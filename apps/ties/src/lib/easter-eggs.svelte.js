/**
 * The Machine Room's easter eggs: videos that pop up at the top of the page when a game does
 * something. Each is armed until the person unticks it, in Machine Room Preferences under Easter
 * Eggs (EasterEggs.svelte), or on its video, whose box says "Grue Easter Egg". Popping up does not
 * disarm it: the next time, it pops up again. Shift-click on its box in the prefs hatches it now,
 * armed or not, and leaves the box as it was. ⌘-click (Ctrl-click off a Mac) on the box on a video
 * goes to that egg's box in the prefs, opening the nodes on the way. The labels say nothing of what sets them off; that
 * is for the watcher of each (grue.svelte.js for the grue, Pdp10Machine.svelte for the PDP-10's,
 * ITS's and the monkeys). An egg never cuts off a video that is up, its own or another.
 * Kept in this browser as `easter-eggs`: the ids unticked.
 */
import { openWeb, webPanel } from './web-panel.svelte.js';
import { seekHome } from './outline-reveal.svelte.js';
import { SONGS, VIDEOS } from './game-about.js';

/** @typedef {{ id: string, label: string, url: string, title: string }} Egg */

/** @type {Egg[]} */
export const EGGS = [
	{ id: 'grue', label: 'Grue', url: SONGS.pitchDark.url, title: SONGS.pitchDark.label },
	{ id: 'pdp10', label: 'PDP-10', url: VIDEOS.larsPlaylist.url, title: VIDEOS.larsPlaylist.label },
	{ id: 'its', label: 'ITS', url: VIDEOS.pidp10Ddt.url, title: VIDEOS.pidp10Ddt.label },
	{ id: 'cycles', label: 'Billion Cycle Monkey', url: VIDEOS.monkeyOnYourBack.url, title: VIDEOS.monkeyOnYourBack.label },
	{ id: 'code', label: 'Code Monkey', url: VIDEOS.codeMonkey.url, title: VIDEOS.codeMonkey.label }
];

const KEY = 'easter-eggs';

/** What an egg's box does, here and on its video. */
/** How long a language or a program to program with is in use before Code Monkey comes. */
export const CODE_MONKEY_MS = 10 * 60 * 1000;

export const EGG_TIP = 'Ticked, this video pops up by itself whenever its moment comes. Unticked, it stays quiet.';

const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);
/** What the box on a video says it does besides. */
const SEEK_TIP = `${mac ? '⌘-click' : 'Ctrl-click'}: find it among the eggs in Machine Room Preferences.`;

/** An egg's box in the prefs, as `data-home` names it. @param {string} id */
export const eggHome = (id) => `easter-egg-${id}`;

class EasterEggs {
	/** The eggs unticked. @type {string[]} */
	off = $state(kept());
	/** The outline nodes the prefs' Easter Eggs are under on this page, from the top down; null with none. @type {string[] | null} */
	home = $state(null);

	/** @param {string} id */
	armed(id) {
		return !this.off.includes(id);
	}

	/**
	 * Where this page's prefs show the eggs, for a ⌘-click on a video's box: the outline nodes they
	 * are under, from the top down. Called from the page, since a closed node has not drawn them;
	 * returns the undoing, for an effect.
	 * @param {string[]} path
	 */
	placed(path) {
		this.home = path;
		return () => {
			if (this.home === path) this.home = null;
		};
	}

	/** @param {string} id */
	toggle(id) {
		this.off = this.armed(id) ? [...this.off, id] : this.off.filter((x) => x !== id);
		keep(this.off);
	}

	/**
	 * Pop up an egg's video, if it is armed or `now` asks for it (a shift-click in the prefs), and,
	 * unless `now`, no other video is up. True if its video is up now.
	 * @param {string} id @param {boolean} [now]
	 */
	hatch(id, now = false) {
		const egg = EGGS.find((e) => e.id === id);
		if (!egg || webPanel.view?.url === egg.url) return !!egg;
		if (!now && (!this.armed(id) || webPanel.view?.kind === 'youtube')) return false;
		openWeb(egg.url, {
			title: egg.title,
			reveal: true,
			top: true,
			buttons: [
				{
					label: `${egg.label} Easter Egg`,
					title: this.home ? `${EGG_TIP} ${SEEK_TIP}` : EGG_TIP,
					checked: () => this.armed(id),
					action: () => this.toggle(id),
					seek: () => void (this.home && seekHome(this.home, eggHome(id)))
				}
			]
		});
		return true;
	}
}

/** @returns {string[]} */
function kept() {
	try {
		const v = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '[]');
		return Array.isArray(v) ? v.map(String) : [];
	} catch {
		return [];
	}
}

/** @param {string[]} off */
function keep(off) {
	try {
		if (off.length) globalThis.localStorage?.setItem(KEY, JSON.stringify(off));
		else globalThis.localStorage?.removeItem(KEY);
	} catch {
		/* Storage forbidden: it lasts until the page goes. */
	}
}

export const eggs = new EasterEggs();
