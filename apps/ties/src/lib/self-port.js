/**
 * Self 4.0's own prompt, on a connection to its socket server (port 1275, started in the snapshot by
 * packages/cabinet/sparcstation/news-workstation/room.self). Send it an expression, and it prints
 * the answer and the next prompt, `"Self 3" `. The page adds a room's players to Self's world
 * through it (VIRTUAL-NETWORK.md, "Self with several people").
 */
export const SELF_PORT = 1275;
const PROMPT = /"Self \d+" ?$/;
const MENU = /\[Type the number of your selection\]\s*$/;

/** @typedef {{ write: (text: string) => void, read: (fn: (text: string) => void) => unknown, closed: (fn: (why?: string) => void) => void, close: () => void }} Call */

export class SelfPort {
	/** @type {Call | null} */
	#call = null;
	#heard = '';
	/** @type {((said: string | null) => void) | null} */
	#waiting = null;
	/** One expression at a time: each waits for the one before it. @type {Promise<unknown>} */
	#line = Promise.resolve();
	#changed;

	/** @param {(here: boolean) => void} changed Self is at its prompt, or gone. */
	constructor(changed) {
		this.#changed = changed;
	}

	get here() {
		return !!this.#call;
	}

	/** Takes a connection to the socket server. @param {Call} call */
	take(call) {
		this.#call?.close();
		this.#heard = '';
		let ready = false;
		call.read((text) => {
			this.#heard += text;
			// A display that would not open: Try Again, Try Local Display, or 3, Give Up.
			if (MENU.test(this.#heard)) {
				this.#heard = `${this.#heard.replace(MENU, '').trim()}\n`;
				call.write('3\n');
			}
			if (!PROMPT.test(this.#heard)) return;
			const said = this.#heard.replace(PROMPT, '').trim();
			this.#heard = '';
			if (!ready) {
				ready = true;
				this.#call = call;
				this.#changed(true);
			} else this.#answer(said);
		});
		call.closed(() => {
			if (this.#call && this.#call !== call) return;
			this.#call = null;
			this.#answer(null);
			this.#changed(false);
		});
	}

	/** @param {string | null} said */
	#answer(said) {
		const fn = this.#waiting;
		this.#waiting = null;
		fn?.(said);
	}

	/** What Self prints for one line of Self. @param {string} code @returns {Promise<string>} */
	eval(code) {
		const go = () =>
			new Promise((ok, fail) => {
				if (!this.#call) return fail(new Error('Self is not at its prompt.'));
				this.#waiting = (said) => (said === null ? fail(new Error('Self closed the connection.')) : ok(said));
				this.#call.write(`${code.trim().replace(/\s*\n\s*/g, ' ')}\n`);
			});
		const mine = this.#line.then(go, go);
		this.#line = mine.catch(() => {});
		return mine;
	}
}
