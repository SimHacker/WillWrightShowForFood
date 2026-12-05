// Silence while the page's tab is out of sight. Frames stop in a hidden tab, but an audio
// context does not: a drone keeps droning. Suspended there, it picks up again on return.
// `seen` says whether anything of the machine is in sight, for a page whose screen can be in a
// window of its own (node-window.js); the returned function checks again, for when that changes.

/** @param {AudioContext} ctx @param {() => boolean} [seen] @returns {() => void} */
export function hushWhenHidden(ctx, seen = () => !document.hidden) {
	if (typeof document === 'undefined') return () => {};
	const sync = () => {
		if (ctx.state === 'closed') document.removeEventListener('visibilitychange', sync);
		else if (!seen()) ctx.suspend();
		else if (ctx.state === 'suspended') ctx.resume();
	};
	document.addEventListener('visibilitychange', sync);
	if (!seen()) ctx.suspend();
	return sync;
}
