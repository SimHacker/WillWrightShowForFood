// Finding a control or panel's home in the outline, from its copy in the toolbar: the outline
// nodes on the way to it open (each Outline watches `reveal`), then the home is scrolled to
// the middle of the window, flashed, and focused. A home is the element with its
// `data-home`; a node closed until now renders it only after it opens, hence the waits, and the
// looking again every 16 ms for up to a second (timers, not frames: a tab that is not painting
// still finds it).

import { tick } from 'svelte';
import { bringOut } from './shelf.svelte.js';

export const reveal = $state({ ids: /** @type {string[]} */ ([]), n: 0 });

/** @param {string[]} path the outline node ids from the top down @param {string} home */
export async function seekHome(path, home) {
	bringOut(path);
	reveal.ids = path;
	reveal.n++;
	for (let i = 0; i <= path.length; i++) await tick();
	let tries = 60;
	setTimeout(function look() {
		const el = document.querySelector(`[data-home="${CSS.escape(home)}"]`);
		if (!(el instanceof HTMLElement)) {
			if (--tries > 0) setTimeout(look, 16);
			else reveal.ids = [];
			return;
		}
		reveal.ids = [];
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		el.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
		const first = el.querySelector('button, input, select');
		if (first instanceof HTMLElement) first.focus({ preventScroll: true });
		el.animate([{ boxShadow: '0 0 0 3px #48f' }, { boxShadow: '0 0 0 3px transparent' }], { duration: still ? 1 : 1600, easing: 'ease-out' });
	}, 0);
}
