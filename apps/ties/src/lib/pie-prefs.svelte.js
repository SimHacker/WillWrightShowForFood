/**
 * How the page's pie menus behave, for this browser. `lock`: a pie opened by a mouse press
 * takes the pointer (pointer lock) while it is up, tracks pure motion with a cursor of its own,
 * and gives it back where the press was when it closes; on by default, and switched from Places
 * on any page. Touch and pens never lock, and a pie whose lock is refused works as without one.
 */
const KEY = 'pie-pointer-lock';

export const piePrefs = $state({
	lock: (() => {
		try {
			return globalThis.localStorage?.getItem(KEY) !== 'off';
		} catch {
			return true;
		}
	})()
});

/** @param {boolean} on */
export function setPieLock(on) {
	piePrefs.lock = on;
	try {
		globalThis.localStorage?.setItem(KEY, on ? 'on' : 'off');
	} catch {
		/* kept for this visit */
	}
}

/** Whether a pie opened by this event should lock: the preference, and a mouse, not touch or a pen. @param {Event} e */
export const lockFor = (e) => piePrefs.lock && (!('pointerType' in e) || /** @type {PointerEvent} */ (e).pointerType === 'mouse');
