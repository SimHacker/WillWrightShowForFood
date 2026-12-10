import { DEFAULT_CAMERA, RspGraph, VIEW_KINDS, explainWord, outlineRows, outlineYaml, pathTo, viewKind } from '@wwsff/pixie';

/** @typedef {import('@wwsff/pixie').OutlineRow} OutlineRow */
/** @typedef {import('@wwsff/pixie').Overlay} Overlay */
/** @typedef {import('@wwsff/pixie').OutlineRoot} OutlineRoot */
/** @typedef {'top' | 'bottom' | 'prev' | 'next' | 'out' | 'in' | 'back' | 'forward'} Move */
/** @typedef {import('@wwsff/pixie').RingsView} RingsView */
/** @typedef {import('@wwsff/pixie').TreeView} TreeView */
/** @typedef {import('@wwsff/pixie').SceneView} SceneView */
/** @typedef {import('@wwsff/pixie').SceneCamera} SceneCamera */
/** @typedef {import('@wwsff/pixie').ViewKind} ViewKind */

/** Where a new 3D view's camera starts, as the panel does. */
const SCENE_START = { yaw: DEFAULT_CAMERA.yaw, pitch: DEFAULT_CAMERA.pitch, distance: DEFAULT_CAMERA.distance };

/**
 * One ring area's outline, shared by the views that work on it: the tree draws its rows, the
 * controls move through them and save them. The person's views of the area are kept in this
 * browser, per program and ring area: zero or more, each named and tagged with its kind. A tree
 * view is an overlay (the rows opened and closed, by path) and the row picked; a 3D view is its
 * camera, whether it spins and the word picked. The tree and the 3D view each show one view of
 * their kind. With none, each is as it starts; the first change makes one. The selection is kept
 * as it moves. The history of where the person has been lasts the page.
 */
export class RingOutline {
	/** @type {any} */
	image = $state.raw(null);
	/** @type {OutlineRoot[]} */
	roots = $state.raw([]);
	/** Every view, tree and 3D, in order. @type {RingsView[]} */
	views = $state.raw([]);
	/** The name of the view each kind shows, '' for none. @type {Record<ViewKind, string>} */
	shown = $state.raw({ tree: '', '3d': '' });
	/** @type {TreeView | null} */
	treeView = $derived(/** @type {TreeView | null} */ (this.views.find((v) => viewKind(v) === 'tree' && v.name === this.shown.tree) ?? null));
	/** @type {SceneView | null} */
	sceneView = $derived(/** @type {SceneView | null} */ (this.views.find((v) => viewKind(v) === '3d' && v.name === this.shown['3d']) ?? null));
	/** Counts each time the 3D view should take up a view anew: shown, made, loaded. */
	sceneRev = $state(0);
	/** @type {Overlay} */
	overlay = $derived(this.treeView?.overlay ?? {});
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
		this.sel = this.treeView?.at ?? '';
	}

	get #key() {
		return `pixie-outline:${this.storeKey}`;
	}
	/**
	 * Kept as { views, shown }. Older pages kept shown as the index of a tree view, or kept one
	 * overlay, which becomes the view "Tree". @returns {{ views: RingsView[], shown: Record<ViewKind, string> }}
	 */
	#load() {
		try {
			const kept = JSON.parse(globalThis.localStorage?.getItem(this.#key) ?? 'null');
			if (kept && Array.isArray(kept.views)) {
				/** @type {RingsView[]} */
				const views = kept.views;
				const first = (/** @type {ViewKind} */ k) => views.find((v) => viewKind(v) === k)?.name ?? '';
				const was = typeof kept.shown === 'number' ? { tree: views[kept.shown]?.name ?? '' } : (kept.shown ?? {});
				const pick = (/** @type {ViewKind} */ k) => (views.some((v) => viewKind(v) === k && v.name === was[k]) ? was[k] : first(k));
				return { views, shown: { tree: pick('tree'), '3d': pick('3d') } };
			}
			if (kept && typeof kept === 'object' && Object.keys(kept).length) return { views: [{ name: 'Tree', overlay: kept }], shown: { tree: 'Tree', '3d': '' } };
		} catch {
			/* Unreadable: start as the outline starts. */
		}
		return { views: [], shown: { tree: '', '3d': '' } };
	}
	/** The views with the tree's selection written into the tree view shown. */
	#current() {
		return this.views.map((v) => (viewKind(v) === 'tree' && v.name === this.shown.tree ? { ...v, at: this.sel || /** @type {TreeView} */ (v).at } : v));
	}
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	#soon;
	#save() {
		clearTimeout(this.#soon);
		try {
			globalThis.localStorage?.setItem(this.#key, JSON.stringify({ views: this.#current(), shown: this.shown }));
		} catch {
			/* Storage full or forbidden: the views last this page. */
		}
	}
	/** The selection moved: keep it a moment later, not at every key. */
	#saveSoon() {
		clearTimeout(this.#soon);
		this.#soon = setTimeout(() => this.#save(), 400);
	}
	/** The tree's selection moved: kept with the tree view shown, the first made if there is none. */
	#keepSel() {
		if (!this.treeView) {
			const name = this.#unique('Tree');
			this.views = [...this.views, { name, overlay: {}, at: this.sel }];
			this.shown = { ...this.shown, tree: name };
		}
		this.#saveSoon();
	}
	/** @param {ViewKind} kind @returns {RingsView[]} */
	ofKind(kind) {
		return this.views.filter((v) => viewKind(v) === kind);
	}
	/** The tree view shown takes the overlay `next`; with none yet, this makes the first. @param {Overlay} next */
	keep(next) {
		const views = this.#current();
		let i = views.findIndex((v) => viewKind(v) === 'tree' && v.name === this.shown.tree);
		if (i < 0) {
			views.push({ name: this.#unique('Tree'), overlay: {}, at: this.sel });
			i = views.length - 1;
		}
		views[i] = { .../** @type {TreeView} */ (views[i]), overlay: next };
		this.views = views;
		this.shown = { ...this.shown, tree: views[i].name };
		this.#save();
	}
	/**
	 * The 3D view shown takes where its camera is, whether it spins and the word picked; with
	 * none yet, this makes the first. @param {{ camera: SceneCamera, spin: boolean, at?: number }} state
	 */
	keepScene(state) {
		const views = this.#current();
		let i = views.findIndex((v) => viewKind(v) === '3d' && v.name === this.shown['3d']);
		if (i < 0) {
			views.push({ kind: '3d', name: this.#unique('3D'), camera: state.camera, spin: state.spin });
			i = views.length - 1;
		}
		/** @type {SceneView} */
		const v = { .../** @type {SceneView} */ (views[i]), camera: { ...state.camera, pan: [state.camera.pan[0], state.camera.pan[1]] }, spin: state.spin };
		if (state.at !== undefined && state.at >= 0) v.at = state.at;
		else delete v.at;
		views[i] = v;
		this.views = views;
		this.shown = { ...this.shown, '3d': v.name };
		this.#save();
	}
	/** A word picked anywhere: the 3D view shown keeps it as its pick. @param {number} at */
	keepPick(at) {
		const v = this.sceneView;
		if (!v || v.at === at) return;
		this.views = this.views.map((x) => (x === v ? { ...v, at } : x));
		this.#saveSoon();
	}
	/** Shows a view in the pane of its kind, with what was picked in it. @param {string} name */
	show(name) {
		const v = this.views.find((x) => x.name === name);
		if (!v) return;
		const kind = viewKind(v);
		if (this.shown[kind] === name) return;
		this.views = this.#current();
		this.shown = { ...this.shown, [kind]: name };
		this.#take(kind);
		this.#save();
	}
	/** The view of a kind is new on show: the tree goes to its row, the 3D view to its camera and pick. @param {ViewKind} kind */
	#take(kind) {
		if (kind === 'tree') {
			this.sel = this.treeView?.at ?? '';
			if (this.current && this.current.addr >= 0 && !this.current.ghost && this.sel) this.onFocus?.(this.current.addr, 'click');
			return;
		}
		this.sceneRev += 1;
		const at = this.sceneView?.at;
		if (at !== undefined && at >= 0) this.onFocus?.(at, 'click');
	}
	/**
	 * A new view of a kind: a tree as the outline starts, a 3D view as the panel starts, or a copy
	 * of the one of that kind shown. @param {ViewKind} kind @param {string} name @param {boolean} [copy]
	 */
	addView(kind, name, copy = false) {
		const views = this.#current();
		const n = this.#unique(name);
		if (kind === 'tree') views.push({ name: n, overlay: copy ? { ...this.overlay } : {}, at: copy ? this.sel : '' });
		else {
			const from = copy ? this.sceneView : null;
			/** @type {SceneView} */
			const v = { kind: '3d', name: n, camera: from ? { ...from.camera } : { ...SCENE_START, pan: [0, 0] }, spin: from ? from.spin : true };
			if (from?.at !== undefined) v.at = from.at;
			views.push(v);
		}
		this.views = views;
		this.shown = { ...this.shown, [kind]: n };
		this.#take(kind);
		this.#save();
	}
	/** @param {string} name @param {string} to */
	renameView(name, to) {
		const n = to.trim();
		const v = this.views.find((x) => x.name === name);
		if (!n || !v || n === name) return;
		const unique = this.#unique(n);
		this.views = this.#current().map((x) => (x.name === name ? { ...x, name: unique } : x));
		const kind = viewKind(v);
		if (this.shown[kind] === name) this.shown = { ...this.shown, [kind]: unique };
		this.#save();
	}
	/** A view gone for good; the one of its kind before it is shown. @param {string} name */
	removeView(name) {
		const v = this.views.find((x) => x.name === name);
		if (!v) return;
		const kind = viewKind(v);
		const same = this.ofKind(kind);
		const k = same.indexOf(v);
		this.views = this.#current().filter((x) => x.name !== name);
		if (this.shown[kind] === name) {
			this.shown = { ...this.shown, [kind]: (same[k - 1] ?? same[k + 1])?.name ?? '' };
			this.#take(kind);
		}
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
		this.#keepSel();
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
			this.#keepSel();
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
			this.#keepSel();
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
		const views = this.#current().map((v) => ({ ...v, shown: this.shown[viewKind(v)] === v.name }));
		return outlineYaml(this.graph, this.rows, { label: opts.label, roots: this.roots, views, from });
	}
	/**
	 * Takes in the views kept in a YAML file. One with the name of a view here replaces it, the
	 * rest are added; the one of each kind the file showed is shown. @param {RingsView[]} incoming
	 */
	adoptViews(incoming) {
		if (!incoming.length) return;
		const views = this.#current();
		/** @type {Partial<Record<ViewKind, string>>} */
		const show = {};
		for (const v of incoming) {
			const { shown, ...view } = v;
			const k = views.findIndex((x) => x.name === view.name);
			views[k >= 0 ? k : views.length] = view;
			const kind = viewKind(view);
			if (shown || !show[kind]) show[kind] = view.name;
		}
		this.views = views;
		this.shown = { ...this.shown, ...show };
		for (const kind of VIEW_KINDS) if (show[kind]) this.#take(kind);
		this.#save();
	}
}
