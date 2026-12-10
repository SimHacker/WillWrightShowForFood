import { RspGraph, explainWord, outlineRows, outlineYaml, pathTo } from '@wwsff/pixie';

/** @typedef {import('@wwsff/pixie').OutlineRow} OutlineRow */
/** @typedef {import('@wwsff/pixie').Overlay} Overlay */
/** @typedef {import('@wwsff/pixie').OutlineRoot} OutlineRoot */
/** @typedef {'top' | 'bottom' | 'prev' | 'next' | 'out' | 'in' | 'back' | 'forward'} Move */
/** @typedef {import('@wwsff/pixie').RingsView} RingsView */

/**
 * One ring area's outline, shared by the views that work on it: the tree draws its rows, the
 * controls move through them and save them. The person's views of the area are kept in this
 * browser, per program and ring area: zero or more, each named, each an overlay (the rows they
 * opened and closed, by path) and the row they were on. The tree shows one at a time. With none,
 * the outline is as it starts, all open; the first open or close makes one. The history of where
 * the person has been lasts the page.
 */
export class RingOutline {
	/** @type {any} */
	image = $state.raw(null);
	/** @type {OutlineRoot[]} */
	roots = $state.raw([]);
	/** @type {RingsView[]} */
	views = $state.raw([]);
	/** Which view the tree shows. */
	shown = $state(0);
	/** @type {Overlay} */
	overlay = $derived(this.views[this.shown]?.overlay ?? {});
	sel = $state('');
	/** Paths visited, oldest first, and where in them the person is. */
	/** @type {string[]} */
	trail = $state.raw([]);
	at = $state(-1);

	graph = $derived(this.image ? new RspGraph(this.image) : null);
	/** @type {OutlineRow[]} */
	rows = $derived(this.graph ? outlineRows(this.graph, this.roots, this.overlay) : []);
	selIndex = $derived(Math.max(0, this.rows.findIndex((r) => r.path === this.sel)));
	/** @type {OutlineRow | null} */
	current = $derived(this.rows[this.selIndex] ?? null);
	explain = $derived(this.current && this.graph && !this.current.ghost && this.current.addr >= 0 ? explainWord(this.graph, this.current.addr) : []);

	/**
	 * @param {string} storeKey
	 * @param {(addr: number, how: 'click' | 'key') => void} [onFocus]
	 */
	constructor(storeKey, onFocus) {
		this.storeKey = storeKey;
		this.onFocus = onFocus;
		const kept = this.#load();
		this.views = kept.views;
		this.shown = kept.shown;
		this.sel = kept.views[kept.shown]?.at ?? '';
	}

	get #key() {
		return `pixie-outline:${this.storeKey}`;
	}
	/** Kept as { views, shown }; an older page kept one overlay, which becomes the view "Tree". @returns {{ views: RingsView[], shown: number }} */
	#load() {
		try {
			const kept = JSON.parse(globalThis.localStorage?.getItem(this.#key) ?? 'null');
			if (kept && Array.isArray(kept.views)) return { views: kept.views, shown: Math.max(0, Math.min(kept.views.length - 1, kept.shown | 0)) };
			if (kept && typeof kept === 'object' && Object.keys(kept).length) return { views: [{ name: 'Tree', overlay: kept }], shown: 0 };
		} catch {
			/* Unreadable: start as the outline starts. */
		}
		return { views: [], shown: 0 };
	}
	#save() {
		try {
			const views = this.views.map((v, i) => (i === this.shown ? { ...v, at: this.sel || v.at } : v));
			globalThis.localStorage?.setItem(this.#key, JSON.stringify({ views, shown: this.shown }));
		} catch {
			/* Storage full or forbidden: the views last this page. */
		}
	}
	/** The shown view's overlay is now `next`; with no view yet, this makes the first. @param {Overlay} next */
	keep(next) {
		const views = this.views.length ? [...this.views] : [{ name: 'Tree', overlay: {} }];
		const i = Math.min(this.shown, views.length - 1);
		views[i] = { ...views[i], overlay: next };
		this.views = views;
		this.shown = i;
		this.#save();
	}
	/** Shows another view, at the row it was left on. @param {number} i */
	show(i) {
		if (i === this.shown || !this.views[i]) return;
		this.views = this.views.map((v, k) => (k === this.shown ? { ...v, at: this.sel } : v));
		this.shown = i;
		this.sel = this.views[i].at ?? '';
		this.#save();
	}
	/** A new view: as the outline starts, or a copy of the one shown. @param {string} name @param {boolean} [copy] */
	addView(name, copy = false) {
		const views = this.views.map((v, k) => (k === this.shown ? { ...v, at: this.sel } : v));
		views.push({ name: this.#unique(name), overlay: copy ? { ...this.overlay } : {}, at: copy ? this.sel : '' });
		this.views = views;
		this.shown = views.length - 1;
		if (!copy) this.sel = '';
		this.#save();
	}
	/** @param {number} i @param {string} name */
	renameView(i, name) {
		const n = name.trim();
		if (!n || !this.views[i]) return;
		this.views = this.views.map((v, k) => (k === i ? { ...v, name: n } : v));
		this.#save();
	}
	/** A view gone for good; the one before it is shown. @param {number} i */
	removeView(i) {
		if (!this.views[i]) return;
		this.views = this.views.filter((_, k) => k !== i);
		this.shown = Math.max(0, Math.min(this.views.length - 1, i <= this.shown ? this.shown - 1 : this.shown));
		this.sel = this.views[this.shown]?.at ?? '';
		this.#save();
	}
	/** @param {string} name */
	#unique(name) {
		const base = name.trim() || 'View';
		let n = base;
		for (let k = 2; this.views.some((v) => v.name === n); k += 1) n = `${base} ${k}`;
		return n;
	}

	/** @param {OutlineRow} row @param {boolean} open */
	setOpen(row, open) {
		if (!row.expandable || row.open === open) return;
		const was = this.overlay[row.path];
		const entry = row.ghost ? { open, label: was?.label ?? row.title, addr: was?.addr ?? row.addr, at: was?.at ?? Date.now() } : { open, label: row.title, addr: row.addr, at: Date.now() };
		this.keep({ ...this.overlay, [row.path]: entry });
	}
	/**
	 * Opens or closes a row and everything under it. Opening leaves closed what was met above or
	 * goes round, as the outline starts, so it ends.
	 * @param {OutlineRow} row @param {boolean} open
	 */
	setAll(row, open) {
		for (let pass = 0; pass < 64; pass += 1) {
			const i = this.rows.findIndex((r) => r.path === row.path);
			if (i < 0) return;
			const next = { ...this.overlay };
			let n = 0;
			for (let k = i; k < this.rows.length && (k === i || this.rows[k].depth > row.depth); k += 1) {
				const r = this.rows[k];
				if (!r.expandable || r.ghost || r.open === open || (open && k > i && (r.repeat || r.cycle))) continue;
				next[r.path] = { open, label: r.title, addr: r.addr, at: Date.now() };
				n += 1;
			}
			if (!n) return;
			this.keep(next);
			if (!open) return;
		}
	}
	/** A ghost and everything kept under it, gone for good. @param {OutlineRow} row */
	forget(row) {
		const next = { ...this.overlay };
		for (const p of Object.keys(next)) if (p === row.path || p.startsWith(`${row.path}/`)) delete next[p];
		this.keep(next);
	}

	/** @param {string} path @param {string} [from] where the move started, the first time */
	#visit(path, from) {
		if (this.trail[this.at] === path) return;
		const kept = this.trail.slice(0, this.at + 1);
		if (!kept.length && from && from !== path) kept.push(from);
		const trail = [...kept, path].slice(-200);
		this.trail = trail;
		this.at = trail.length - 1;
	}
	/** Selects a row and tells the other views. @param {number} i @param {'click' | 'key'} [how] */
	go(i, how = 'key') {
		const row = this.rows[Math.max(0, Math.min(this.rows.length - 1, i))];
		if (!row) return;
		const from = this.current?.path;
		this.sel = row.path;
		this.#visit(row.path, from);
		if (row.addr >= 0 && !row.ghost) this.onFocus?.(row.addr, how);
	}

	/** Where a move goes from the selected row, or -1 where it can't. @param {Move} move @returns {number} */
	target(move) {
		const rows = this.rows;
		const i = this.selIndex;
		const row = rows[i];
		if (!row) return -1;
		switch (move) {
			case 'top':
				return i > 0 ? 0 : -1;
			case 'bottom':
				return i < rows.length - 1 ? rows.length - 1 : -1;
			case 'out':
				return rows.findLastIndex((r, k) => k < i && r.depth < row.depth);
			case 'in':
				return row.expandable ? (row.open ? (rows[i + 1]?.depth === row.depth + 1 ? i + 1 : -1) : i) : -1;
			case 'prev':
				for (let k = i - 1; k >= 0 && rows[k].depth >= row.depth; k -= 1) if (rows[k].depth === row.depth) return k;
				return -1;
			case 'next':
				for (let k = i + 1; k < rows.length && rows[k].depth >= row.depth; k += 1) if (rows[k].depth === row.depth) return k;
				return -1;
			case 'back':
			case 'forward': {
				const k = this.at + (move === 'back' ? -1 : 1);
				const path = this.trail[k];
				if (path === undefined) return -1;
				const j = rows.findIndex((r) => r.path === path);
				return j;
			}
		}
		return -1;
	}
	/** The row a move lands on, to name it on its button. @param {Move} move */
	targetRow(move) {
		const k = this.target(move);
		return k < 0 ? null : (this.rows[k] ?? null);
	}
	/** @param {Move} move @param {'click' | 'key'} [how] */
	move(move, how = 'key') {
		const k = this.target(move);
		if (k < 0) return false;
		const row = this.rows[this.selIndex];
		if (move === 'in' && row && !row.open) {
			this.setOpen(row, true);
			const j = this.rows.findIndex((r) => r.path === row.path);
			if (this.rows[j + 1]?.depth === row.depth + 1) this.go(j + 1, how);
			return true;
		}
		if (move === 'back' || move === 'forward') {
			this.at += move === 'back' ? -1 : 1;
			const r = this.rows[k];
			this.sel = r.path;
			if (r.addr >= 0 && !r.ghost) this.onFocus?.(r.addr, how);
			return true;
		}
		this.go(k, how);
		return true;
	}

	/** Picked in another view: select its row, opening the way to it if it is closed off. @param {number} addr */
	reveal(addr) {
		const g = this.graph;
		if (addr < 0 || !g || this.current?.addr === addr) return;
		const from = this.current?.path;
		const row = this.rows.find((r) => r.addr === addr && !r.ghost);
		if (row) {
			this.sel = row.path;
			this.#visit(row.path, from);
			return;
		}
		const path = pathTo(g, this.roots, addr);
		if (!path) return;
		const next = { ...this.overlay };
		for (const p of path.slice(0, -1)) {
			const r = this.rows.find((x) => x.path === p);
			if (!r?.open) next[p] = { open: true, label: r?.title ?? p, addr: r?.addr ?? -1, at: Date.now() };
		}
		this.keep(next);
		this.sel = path.at(-1) ?? '';
		this.#visit(this.sel, from);
	}

	/** The whole outline as YAML, or the selected row and what's under it. @param {{ label?: string, selected?: boolean }} [opts] */
	yaml(opts = {}) {
		if (!this.graph) throw new Error('No structure yet.');
		const from = opts.selected ? this.current?.path : undefined;
		const views = this.views.map((v, i) => (i === this.shown ? { ...v, at: this.sel || v.at, shown: true } : { ...v, shown: false }));
		return outlineYaml(this.graph, this.rows, { label: opts.label, roots: this.roots, views, from });
	}
	/**
	 * Takes in the views kept in a YAML file. One with the name of a view here replaces it, the
	 * rest are added; the one the file showed is shown. @param {RingsView[]} incoming
	 */
	adoptViews(incoming) {
		if (!incoming.length) return;
		const views = this.views.map((v, k) => (k === this.shown ? { ...v, at: this.sel } : v));
		let show = -1;
		for (const v of incoming) {
			const { shown, ...view } = v;
			const k = views.findIndex((x) => x.name === view.name);
			const at = k >= 0 ? k : views.length;
			views[at] = view;
			if (shown || show < 0) show = at;
		}
		this.views = views;
		this.shown = show;
		this.sel = views[show].at ?? '';
		this.#save();
	}
}
