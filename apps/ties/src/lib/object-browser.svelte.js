/**
 * What a person has done in an object browser (ObjectBrowser.svelte), one for each program looked
 * into, so that going from one to another and back finds each as it was left.
 */
export class BrowserState {
	find = $state('');
	type = $state('');
	/** The paths open now, as JSON (packages/cabinet/src/objects.ts). @type {string[]} */
	open = $state([]);
	/** The globals are shown. */
	globals = $state(true);

	/** @param {string} path */
	toggle(path) {
		this.open = this.open.includes(path) ? this.open.filter((p) => p !== path) : [...this.open, path];
	}
}

/** The states of one browser's programs, by whatever name the browser knows each by. */
export class BrowserStates {
	/** @type {Map<string, BrowserState>} */
	#all = new Map();

	/** @param {string} key */
	of(key) {
		let s = this.#all.get(key);
		if (!s) this.#all.set(key, (s = new BrowserState()));
		return s;
	}
}
