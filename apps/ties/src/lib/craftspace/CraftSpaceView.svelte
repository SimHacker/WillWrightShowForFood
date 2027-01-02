<script module>
	// Spaces by id, kept for the page's life, so every view with the same id is the same space:
	// going from one catalog folder to another changes what shows, not where everything is.
	/** @type {Map<string, { space: import('@wwsff/craftspace').Space, cam: { x: number, y: number, scale: number }, facet: string, presences: import('@wwsff/craftspace').Presences }>} */
	const kept = new Map();
</script>

<script>
	// CraftSpace in a page (packages/craftspace): a collection of things as pictures on a plane,
	// arranged by magnets and the world's physics, and moved by hand.
	//
	// - Drag a thing to move it; let go with a flick and it flies. Click it to open it;
	//   shift-click to select it (or deselect it).
	// - Focus (packages/craftspace/src/focus.ts): things near the pointer come into focus, the
	//   nearest most, and fade when it moves on; selected things stay in focus. A label shows as
	//   much as its thing's focus: none or a faint short one, up to the whole title, large and
	//   opaque.
	// - Drag a magnet (a labeled ring) to move what it pulls. Drag the background to pan, and
	//   use the wheel or a pinch to zoom. Double click the background to fit everything in view.
	// - The bar: magnets for a facet's values, a search that adds a magnet, and the world's
	//   actions and forces.
	//
	// The arrangement is kept in this browser under `id`, so the space opens as it was left;
	// `initial` is the arrangement to start from when there is none. `visible`, a test on a thing,
	// says what this view shows: the rest shrink to dots, and the camera eases over to what shows
	// (until a hand takes over). Near enough, a thing shows its card: title, description, tags.
	//
	// A thing listed in several places (its links with rel "in") is a stack: one thing, with the
	// others behind it. Its pie's Places is a pie of them; choose one to go there (`onplace`). Lines also run
	// from a thing in focus to every magnet that pulls it, so you see what draws it where.
	//
	// Far away a thing is a square of its picture's average color; nearer, its picture; near
	// enough, its title too.
	import { onMount, untrack } from 'svelte';
	import { bestFacet, Focus, getPath, labelFor, Presences, setPath, Space, WORLD_SHEET } from '@wwsff/craftspace';
	import { matcher } from '@wwsff/catalog';
	import PieMenu from '@hyperties/pie/PieMenu.svelte';
	import { lockFor, pieProps, piePrefs } from '$lib/pie-prefs.svelte.js';
	import { linkPie, magnetPie, roomPie, spacePie, thingPie, bulkMarksPie, magnetLetter, centerZoom, setCenterZoom, CENTER_ZOOM_DEFAULTS } from './pies.js';
	import { loadAlbum, saveAlbum, snapPicture, newPage, albumFile, readAlbumFile } from './album.js';
	import { biteSettings, setBiteSettings, playBite, repeatBite } from './bite.js';
	import { loadMarks, setMark, clearMarks, markCounts, MARK_COLORS } from './marks.js';
	import { magnetSpec, urlForView, viewFromUrl } from './view-url.js';

	/** @typedef {import('@wwsff/craftspace').Thing} Thing */
	/** @typedef {import('@wwsff/craftspace').Arrangement} Arrangement */

	/**
	 * `url`: the page's URL can set the view (view-url.js: ?show=, &magnet=, &center=, &facet=),
	 * taking the place of the arrangement kept in this browser, and the bar's Link copies the
	 * view as such a URL.
	 * `thingItems` gives the collection's own pie items for a thing, put in a slice of their own
	 * named `thingItemsLabel`; `ctx.addMagnet(search, facet?)` puts a magnet beside the thing.
	 * @type {{ things: Thing[], id: string, facet?: string, facets?: string[], initial?: Arrangement | null, onopen?: (t: Thing) => void, onplace?: ((url: string) => void) | null, height?: string, visible?: ((t: Thing) => boolean) | null, thingItems?: ((t: Thing, ctx: { addMagnet: (search: string, facet?: string) => void }) => any[]) | null, thingItemsLabel?: string, url?: boolean, favorites?: import('./pies.js').Favorite[], map?: MapOptions | null }}
	 */
	let { things, id, facet = 'machine', facets = ['machine', 'system', 'topic', 'year', 'by', 'folder'], initial = null, atlas = null, onopen, onplace = null, height = '480px', visible = null, thingItems = null, thingItemsLabel = 'More', url = false, favorites = [], map = null, facetOrder = {} } = $props();

	/** The magnets a URL asked for, around a circle, kept through new views until a facet is picked from the bar. @type {{ magnets: string[], center: string } | null} */
	let pinned = null;
	let linkNote = $state('');

	/** Stacks opened to show their places, by thing id. */
	const opened = new Set();
	/** Where the guides' links were drawn, in screen pixels, for clicking; a click gives the link pie. @type {{ kind: 'chip', x: number, y: number, w: number, h: number, id: string, url?: string, title?: string, open?: boolean }[]} */
	let hits = [];
	/** @param {import('@wwsff/craftspace').Thing} t */
	const placesOf = (t) => (t.links ?? []).filter((l) => l.rel === 'in');

	const KEY = `craftspace:${id}`;
	/** @type {HTMLCanvasElement} */
	let canvas;
	/** @type {HTMLDivElement} */
	let box;
	let chosen = $state(facet);
	/** A tag expression typed in the bar, which takes the place of the page's own view while it has text. */
	let show = $state('');
	/** What this view shows: the typed expression, or else the page's `visible`. */
	// Your marks on things (marks.js): to read, read, a rating, hidden; drawn as color on each thing.
	/** @type {Record<string, import('./marks.js').Mark>} */
	let marks = $state({});
	/** Whether the things you've hidden show, faintly, so you can unhide them. */
	let showHidden = $state(false);
	/**
	 * Hide by rating, the space's own setting, on top of each thing's own Hide: -1 is off; 0 hides the
	 * unrated; 1 to 5 hide those rated that many stars or fewer, and the unrated, so 5 hides all. Not a
	 * mark: rate a thing at or under it and it goes at once; lower it and things come back.
	 */
	let hideRated = $state(-1);
	$effect(() => {
		marks = loadMarks(id);
		try {
			const v = localStorage.getItem(`${KEY}:hide-rated`);
			hideRated = v === null ? -1 : Math.max(-1, Math.min(5, Number(v)));
		} catch {
			hideRated = -1;
		}
	});
	/** @param {number} k @param {boolean} [keep] */
	function setHideRated(k, keep = true) {
		hideRated = k;
		if (keep)
			try {
				localStorage.setItem(`${KEY}:hide-rated`, String(k));
			} catch {}
		reshow();
	}
	const hiddenCount = $derived(Object.values(marks).filter((m) => m.hidden).length);
	const shownBy = $derived.by(() => {
		const e = show.trim();
		/** @type {((t: import('@wwsff/craftspace').Thing) => boolean) | null} */
		let base = visible;
		if (e) {
			const m = matcher(e);
			base = (t) => m({ tags: t.facets, text: [t.title, t.label ?? '', ...t.text].join(' ') });
		}
		const h = hideRated;
		if ((showHidden || !hiddenCount) && h < 0) return base;
		const b0 = base;
		const hideHidden = !showHidden && hiddenCount > 0;
		return (/** @type {import('@wwsff/craftspace').Thing} */ t) => {
			const m = marks[t.id];
			if (hideHidden && m?.hidden) return false;
			if (h >= 0 && (m?.rating ?? 0) <= h) return false;
			return !b0 || b0(t);
		};
	});
	/** Show or hide again what the marks now say. */
	function reshow() {
		queueMicrotask(() => {
			if (!space) return;
			space.setVisible(shownBy);
			count = space.shown().length;
			wake();
		});
	}
	/** Change a thing's mark, and show or hide what that changes. @param {string} tid @param {any} ch */
	function markThing(tid, ch) {
		marks = setMark(id, marks, tid, ch);
		reshow();
	}
	/** Clear one kind of mark from every thing. @param {any} what */
	function clearAllMarks(what) {
		marks = clearMarks(id, marks, what);
		if (!Object.values(marks).some((m) => m.hidden)) showHidden = false;
		reshow();
	}
	function toggleHidden() {
		showHidden = !showHidden;
		reshow();
	}
	let search = $state('');
	let gravity = $state(false);
	let swirl = $state(false);
	let fizz = $state(false);
	let crystal = $state(false);
	let count = $state(0);
	let settledNote = $state('');

	/** @type {Space} */
	let space;
	/**
	 * Who is where (packages/craftspace/src/presence.ts): your avatar, standing on a thing or
	 * flying between them. There is no global selection; the thing you stand on is the one you
	 * drive. @type {Presences}
	 */
	let presences;
	/** @type {import('@wwsff/craftspace').Avatar} */
	let me;
	/** The camera follows your avatar once you move it, until you pan the view yourself; F follows again. */
	let follow = $state(false);
	/**
	 * A map (packages/craftspace/MAPS.md): things are rooms, their exits links between them.
	 * `exits` lists a room's (by default its links with rel "exit": url the room, title the way);
	 * `here` is where the game says you are, marked by an avatar of its own (`hereName`, gold);
	 * `compass` gives a room's exits as its pie, each in its direction; with `follow` your avatar
	 * goes with the game's while they stand on the same room.
	 * @typedef {{ exits?: (t: Thing) => { way: string, to: string, kind?: string }[], here?: string | null, hereName?: string, compass?: boolean, follow?: boolean }} MapOptions
	 */
	/** The game's avatar, on a map. @type {any} */
	let game = null;
	/** @param {Thing} t */
	const exitsOf = (t) => (map?.exits ? map.exits(t) : (t.links ?? []).filter((l) => l.rel === 'exit').map((l) => ({ way: l.title ?? '', to: l.url, kind: /** @type {any} */ (l).kind })));
	const bodyOf = (/** @type {string} */ tid) => space?.bodies.find((b) => b.thing.id === tid) ?? null;
	/** On a map, send your avatar to a room and follow it there. @param {string} tid */
	function goTo(tid) {
		const b = bodyOf(tid);
		if (!b || !presences || !me) return;
		presences.hopOnto(me, b);
		follow = true;
		wake();
	}
	/** Move the view to a point of the space, as the space pie's Magnets list does. @param {number} x @param {number} y */
	function centerOn(x, y) {
		follow = false;
		cam.x = x;
		cam.y = y;
		wake();
	}
	/** Put the view at a point and a zoom, as the magnets' Center peeks. @param {number} x @param {number} y @param {number} scale */
	function setCamera(x, y, scale) {
		follow = false;
		// Eased there, smoothly but quickly, the pan and the zoom together.
		camTo = { x, y, scale };
		camRate = 0.3;
		wake();
	}
	/** How fast the camera eases to camTo, per frame: quicker for a peek than for following. */
	let camRate = 0.12;
	/** The magnet a pie is pointing at, drawn joined to the pointer. @type {any} */
	let pieMagnet = $state(null);
	let pointerX = 0;
	let pointerY = 0;
	/** Back to where the game says you are. */
	function home() {
		if (game?.on) goTo(game.on);
	}
	/** The game's avatar on a map: made with the space, and moved when the game moves. */
	function placeGame() {
		// A map with no game (no `here` given at all) has no game avatar.
		if (!map || !presences || !('here' in map)) return;
		game = presences.get('game') ?? presences.add({ id: 'game', name: map.hereName ?? 'you, in the game', color: '#ffd84a' });
		if (map.here && bodyOf(map.here)) {
			presences.land(game, map.here);
			presences.land(me, map.here);
		}
	}
	$effect(() => {
		const h = map?.here;
		if (!h) return;
		untrack(() => {
			if (!space || !presences || !game || game.on === h || !bodyOf(h)) return;
			const along = map?.follow !== false && me?.on === game.on;
			presences.land(game, h);
			if (along) goTo(h);
			wake();
		});
	});
	/** Puck or turtle, for the arrow keys. */
	let steering = $state(/** @type {'puck' | 'turtle'} */ ('puck'));
	/** The keys held down, and when Space went down, for a jump's power. */
	const held = new Set();
	let spaceDown = 0;
	// Magnets by letter: ' or / then a letter, A to Z in the order the magnets were made (either
	// case), sends your avatar to that magnet; twice, then two letters, AA to ZZ past the 26th.
	// Letters typed while it is still flying wait their turn.
	let magnetKey = 0;
	let magnetFirst = -1;
	/** @type {number[]} */
	const magnetQueue = [];
	/** The magnet last chosen by its letter, drawn ringed. @type {any} */
	let chosenMagnet = $state(null);
	let standingOn = $state('');
	/**
	 * The physics panels below the space, one per effect, from the world's sheet (WORLD_SHEET):
	 * open when their button turns the effect on, or by hand. `tick` redraws their values.
	 */
	const PANELS = ['Album', 'Light', 'Sizes', 'Cards', 'Gravity', 'Walls', 'Swirl', 'Fizz', 'Wind', 'Home', 'Crystal', 'Center', 'World'];
	/** Center's pull-out zoom, its settings as sliders (pies.js, centerZoom). */
	const CENTER_ROWS = /** @type {const} */ ([
		['near', 'How close Center starts', 1, 20, 0.1],
		['far', 'How far it pulls out', 0.02, 2, 0.01],
		['reach', 'Steps past the label to pull all the way out', 1, 12, 0.5],
		['curve', 'Its curve: 1 even, more stays close longer', 0.3, 4, 0.05]
	]);
	/** @type {Record<string, boolean>} */
	let panels = $state({});
	let tick = $state(0);
	/** The sheet's settings of one panel. @param {string} cat */
	const settingsOf = (cat) => Object.entries(WORLD_SHEET).filter(([, d]) => d.category === cat);
	/** The pie up, where it was opened, what it is on, and whether a held press opened it. @type {{ x: number, y: number, pie: any, lock: boolean, pressed?: boolean } | null} */
	let pieAt = $state(null);

	/**
	 * A magnet for words, or for one value of a facet ("system:its"), at a place; a word magnet
	 * looks in the title, the description, or both and the tags (`field`).
	 * @param {string} q @param {{x:number,y:number}} at @param {string} [facet] @param {'title' | 'text' | 'all'} [field]
	 */
	function addMagnet(q, at, facet, field) {
		const m = /^([a-z][\w-]*):(.+)$/i.exec(q.trim());
		const mg = space.addMagnet(m ? m[2] : q.trim(), at);
		if (m) mg.facet = m[1];
		else if (facet) mg.facet = facet;
		if (field && !mg.facet) mg.field = field;
		wake();
	}

	// A magnet link in a thing's page, open in a window on this page (media-pack.mjs pages): the
	// page posts { craftspace: 'magnet', search, thing } and the magnet goes in beside that thing.
	// Its mark controls too (packages/craftspace/page-marks.js): the page asks for its thing's mark
	// and sends changes; the answer goes back to the page that asked.
	$effect(() => {
		/** @param {MessageEvent} e */
		const heard = (e) => {
			if (e.origin !== location.origin || typeof e.data?.thing !== 'string' || !space?.bodies.some((x) => x.thing.id === e.data.thing)) return;
			if (e.data.craftspace === 'mark-set') markThing(e.data.thing, e.data.change);
			if (e.data.craftspace === 'mark-set' || e.data.craftspace === 'marks?') /** @type {Window} */ (e.source)?.postMessage({ craftspace: 'mark', thing: e.data.thing, mark: $state.snapshot(marks[e.data.thing] ?? {}) }, location.origin);
		};
		window.addEventListener('message', heard);
		return () => window.removeEventListener('message', heard);
	});
	$effect(() => {
		/** @param {MessageEvent} e */
		const heard = (e) => {
			if (e.origin !== location.origin || e.data?.craftspace !== 'magnet' || typeof e.data.search !== 'string') return;
			const b = space.bodies.find((x) => x.thing.id === e.data.thing);
			const at = b ? { x: b.x + b.size * 2, y: b.y } : toWorld(W / 2, H / 2);
			addMagnet(e.data.search, at);
		};
		window.addEventListener('message', heard);
		return () => window.removeEventListener('message', heard);
	});

	/** A right press: the pie for what is under it, from any distance. @param {PointerEvent} e */
	function openPie(e) {
		const p = local(e);
		const w = toWorld(p.x, p.y);
		const magnet = space.magnetAt(w, Math.max(22 / cam.scale, space.o.baseSize * space.o.magnetBody));
		const body = magnet ? undefined : space.bodyAt(w);
		const camera = { get: () => ({ x: cam.x, y: cam.y, scale: cam.scale }), set: setCamera };
		const ctx = { space, presences, me, focus, opened, onopen, onplace, wake, addMagnet, camera, playBite, repeatBite, markOf: (/** @type {string} */ tid) => marks[tid], setMark: markThing, biteSettings: (/** @type {string} */ tid, /** @type {any} */ b) => biteSettings(id, tid, b), setBiteSettings: (/** @type {string} */ tid, /** @type {any} */ v, /** @type {any} */ b) => setBiteSettings(id, tid, v, b) };
		const made = magnet
			? magnetPie({ space, magnet, wake, camera, goToMagnet: toMagnet })
			: body
				? map?.compass
					? roomPie({
							name: body.thing.title,
							exits: exitsOf(body.thing).map((x) => ({ ...x, name: bodyOf(x.to)?.thing.title ?? x.to })),
							go: goTo,
							home: game ? home : null,
							here: game?.on === body.thing.id,
							thing: thingPie({ ...ctx, body, extra: thingItems?.(body.thing, { addMagnet: (q, f) => addMagnet(q, { x: body.x + body.size * 2, y: body.y }, f) }) ?? [], extraLabel: thingItemsLabel })
						})
					: thingPie({ ...ctx, body, extra: thingItems?.(body.thing, { addMagnet: (q, f) => addMagnet(q, { x: body.x + body.size * 2, y: body.y }, f) }) ?? [], extraLabel: thingItemsLabel })
				: spacePie({ space, at: w, wake, addMagnet, suggest: search, favorites, center: centerOn, camera, goToMagnet: toMagnet, marksPie: () => bulkMarksPie({ counts: markCounts(marks), clear: clearAllMarks, hideRated, setHideRated }), toggleHidden, showingHidden: showHidden, hiddenCount, toggles: { gravity: toggleGravity, crystal: toggleCrystal, fizz: toggleFizz } });
		pieAt = { x: e.clientX, y: e.clientY, pie: made, lock: lockFor(e) };
	}

	/**
	 * The link pie for a thing, at a place on the page: opened by a held press (`pressed`, and the
	 * pointer locked by `lock`, so the pie tracks the press even when it is drawn in from an edge),
	 * or by a click, when it waits for the next click.
	 * @param {any} body @param {number} x @param {number} y @param {boolean} [lock] @param {boolean} [pressed]
	 */
	function showLinkPie(body, x, y, lock = false, pressed = false) {
		pieAt = { x, y, pie: linkPie({ body, url: body.thing.opens, title: body.thing.label ?? body.thing.title, presences, me, onplace, wake }), lock, pressed };
		wake();
	}

	/** @param {string} _id @param {import('@hyperties/pie').Item | undefined} item */
	function pieChose(_id, item) {
		pieAt = null;
		refocus();
		const a = /** @type {any} */ (item)?.action;
		if (typeof a === 'function') a();
	}
	/** A pie's slices are page elements, so clicking one leaves the keyboard on the page: give it back to the space. */
	function refocus() {
		requestAnimationFrame(() => canvas?.isConnected && canvas.focus({ preventScroll: true }));
	}
	const focus = new Focus();
	let cam = { x: 0, y: 0, scale: 1 };
	/** Where the camera is easing to, until a hand takes over. @type {{ x: number, y: number, scale: number } | null} */
	let camTo = null;
	let W = 0;
	let H = 0;
	let dpr = 1;
	let running = false;
	let idleFrames = 0;

	/** Pictures by URL: the image when it has loaded, and its average color. */
	/** @type {Map<string, { img: HTMLImageElement, ok: boolean, color: string }>} */
	const pictures = new Map();
	/** @param {string} url */
	function picture(url) {
		let p = pictures.get(url);
		if (p) return p;
		const img = new Image();
		const entry = { img, ok: false, color: '#556' };
		pictures.set(url, entry);
		img.decoding = 'async';
		img.onload = () => {
			entry.ok = true;
			try {
				const c = document.createElement('canvas');
				c.width = c.height = 1;
				const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
				g.drawImage(img, 0, 0, 1, 1);
				const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
				entry.color = `rgb(${r},${gg},${b})`;
			} catch {}
			wake();
		};
		img.src = url;
		return entry;
	}

	// The pack's thumbnail atlas (packages/craftspace/scripts/atlas.mjs), if it has one: every
	// picture on a few sheets at 32, 64, 128 and 256 pixels. Level 0, all of them on one sheet,
	// loads first; a sheet of a finer level loads when something on it is on screen and drawn big
	// enough to want it; past the largest level the thing's own picture loads.
	/** @type {{ cells: number[], sheets: string[][], at: Record<string, number[][]> } | null} */
	const atl = untrack(() => atlas);
	if (atl) picture(atl.sheets[0][0]);
	/** Each thing's average color, from level 0, for the pictures drawn too small to show. @type {Map<string, string>} */
	const colors = new Map();
	function atlasColors() {
		const p = atl && pictures.get(atl.sheets[0][0]);
		if (!p?.ok || colors.size) return;
		try {
			const c = document.createElement('canvas');
			c.width = p.img.naturalWidth;
			c.height = p.img.naturalHeight;
			const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
			g.drawImage(p.img, 0, 0);
			const d = g.getImageData(0, 0, c.width, c.height).data;
			for (const [id, at] of Object.entries(atl.at)) {
				const [, x, y, w, h] = at[0];
				const i = ((y + (h >> 1)) * c.width + x + (w >> 1)) * 4;
				colors.set(id, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`);
			}
		} catch {}
	}
	/**
	 * Where to draw a thing from in the atlas: the smallest level as sharp as the screen wants, or
	 * failing that the finest one loaded below it. Asks for the wanted sheet when the thing is on screen.
	 * @param {string} id @param {number} want pixels on the screen @param {boolean} seen
	 */
	function fromAtlas(id, want, seen) {
		const at = atl?.at[id];
		if (!atl || !at) return null;
		let level = atl.cells.findIndex((c) => c >= want);
		if (level < 0) level = atl.cells.length - 1;
		if (seen) picture(atl.sheets[level][at[level][0]]);
		for (let l = level; l >= 0; l--) {
			const p = pictures.get(atl.sheets[l][at[l][0]]);
			if (p?.ok) return { img: p.img, r: at[l] };
		}
		return null;
	}

	// Light (packages/craftspace/LIGHT.md): the ambient light, magnets as street lamps lighting
	// their things, and presentation mode's light at the pointer, leaving a fading trail.
	const LIGHT_DEFAULTS = { ambient: 1, lamps: true, reach: 250, bright: 1, pointer: false, pointerReach: 160, trail: 4 };
	/** @type {typeof LIGHT_DEFAULTS} */
	let light = $state({ ...LIGHT_DEFAULTS });
	$effect(() => {
		try {
			light = { ...LIGHT_DEFAULTS, ...JSON.parse(localStorage.getItem(`${KEY}:light`) ?? '{}') };
		} catch {
			light = { ...LIGHT_DEFAULTS };
		}
	});
	/** @param {Partial<typeof LIGHT_DEFAULTS> | 'reset'} l */
	function setLight(l) {
		light = l === 'reset' ? { ...LIGHT_DEFAULTS } : { ...light, ...l };
		try {
			localStorage.setItem(`${KEY}:light`, JSON.stringify(light));
		} catch {}
		wake();
	}
	/** Where the pointer's light has been, in the world, fading: { x, y, t }. */
	let trail = [];
	/** The shade over the things, drawn off screen and laid over them. @type {HTMLCanvasElement | null} */
	let shade = null;

	/**
	 * The light: a shade over everything as dark as the ambient light is low, with a pool of light
	 * cut in it under each magnet that is on, and, in presentation mode, at the pointer and along
	 * where it has just been. True while a trail is still fading, so the frames keep coming.
	 * @param {CanvasRenderingContext2D} g
	 */
	function drawLight(g) {
		const now = performance.now() / 1000;
		trail = trail.filter((p) => now - p.t < light.trail);
		if (light.ambient >= 0.999) return false;
		shade ??= document.createElement('canvas');
		if (shade.width !== canvas.width || shade.height !== canvas.height) {
			shade.width = canvas.width;
			shade.height = canvas.height;
		}
		const sg = shade.getContext('2d');
		if (!sg) return false;
		sg.setTransform(dpr, 0, 0, dpr, 0, 0);
		sg.globalCompositeOperation = 'source-over';
		sg.clearRect(0, 0, W, H);
		sg.fillStyle = `rgba(4,5,8,${1 - light.ambient})`;
		sg.fillRect(0, 0, W, H);
		sg.globalCompositeOperation = 'destination-out';
		/** @param {number} x @param {number} y @param {number} r @param {number} a */
		const pool = (x, y, r, a) => {
			if (r <= 1 || a <= 0) return;
			const gr = sg.createRadialGradient(x, y, 0, x, y, r);
			gr.addColorStop(0, `rgba(0,0,0,${a})`);
			gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.75})`);
			gr.addColorStop(1, 'rgba(0,0,0,0)');
			sg.fillStyle = gr;
			sg.beginPath();
			sg.arc(x, y, r, 0, 2 * Math.PI);
			sg.fill();
		};
		if (light.lamps)
			for (const m of space.magnets) {
				if (!m.params.enabled) continue;
				pool((m.position.x - cam.x) * cam.scale + W / 2, (m.position.y - cam.y) * cam.scale + H / 2, light.reach * cam.scale, light.bright);
			}
		if (light.pointer) {
			for (const p of trail) pool((p.x - cam.x) * cam.scale + W / 2, (p.y - cam.y) * cam.scale + H / 2, light.pointerReach, 0.8 * (1 - (now - p.t) / light.trail));
			if (resting) pool(resting.x, resting.y, light.pointerReach, 1);
		}
		g.drawImage(shade, 0, 0, W, H);
		return light.pointer && trail.length > 0;
	}

	// The family album (album.js): pages of this space, each a picture, a caption and the setup.
	/** @type {import('./album.js').Page[]} */
	let album = $state([]);
	let albumNote = $state('');
	$effect(() => {
		album = loadAlbum(id);
	});

	/** Take a page: the screen as it is, a caption, and the whole setup, to come back to. */
	function snapPage() {
		if (!space || !canvas) return;
		const caption = prompt('A caption for this page of the album:', '') ?? null;
		if (caption === null) return;
		const page = newPage(caption.trim(), snapPicture(canvas), {
			arrangement: space.arrangement(),
			camera: { x: cam.x, y: cam.y, scale: cam.scale },
			facet: chosen,
			show,
			light: { ...light }
		});
		album = [...album, page];
		albumNote = saveAlbum(id, album) ? '' : 'The browser has no more room for pages: save the album as a file.';
	}

	/** Go back into a page: its things and magnets where they were, its view, its camera, eased there. @param {import('./album.js').Page} page */
	function goToPage(page) {
		if (!space || !page?.setup) return;
		const s = page.setup;
		if (typeof s.show === 'string' && s.show !== show) {
			show = s.show;
			space.setVisible(shownBy);
			count = space.shown().length;
		}
		if (s.facet) chosen = s.facet;
		pinned = null;
		if (s.arrangement?.version === 1) space.restore(s.arrangement);
		readWorld();
		tick++;
		if (s.light) setLight(s.light);
		if (s.camera) setCamera(s.camera.x, s.camera.y, s.camera.scale);
		wake();
		save();
	}

	/** @param {import('./album.js').Page} page */
	function captionPage(page) {
		const caption = prompt('Its caption:', page.caption);
		if (caption === null) return;
		album = album.map((p) => (p.id === page.id ? { ...p, caption: caption.trim() } : p));
		saveAlbum(id, album);
	}

	/** @param {import('./album.js').Page} page */
	function dropPage(page) {
		if (!confirm(`Take "${page.caption || 'this page'}" out of the album?`)) return;
		album = album.filter((p) => p.id !== page.id);
		saveAlbum(id, album);
	}

	/** Write the album out as a file, to keep or share. */
	function saveAlbumFile() {
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([albumFile(id, album)], { type: 'application/json' }));
		a.download = `${id}-album.json`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	}

	/** Read an album file in, adding its pages to this space's album. @param {Event} e */
	async function openAlbumFile(e) {
		const f = /** @type {HTMLInputElement} */ (e.currentTarget).files?.[0];
		if (!f) return;
		try {
			const more = readAlbumFile(await f.text(), album);
			album = [...album, ...more];
			albumNote = saveAlbum(id, album) ? `${more.length} pages added.` : 'Read, but the browser has no room to keep them.';
		} catch (err) {
			albumNote = `Not an album: ${/** @type {Error} */ (err).message}`;
		}
	}

	function save() {
		try {
			localStorage.setItem(KEY, JSON.stringify(space.arrangement()));
		} catch {}
	}

	function load() {
		const k = kept.get(id);
		if (k && k.space.bodies.length === things.length) {
			space = k.space;
			cam = k.cam;
			presences = k.presences;
			me = presences.get('you') ?? presences.add({ id: 'you', name: 'you', color: '#7fffd4' });
			game = presences.get('game') ?? null;
			count = things.length;
			readWorld();
			applyVisible(true);
			wake();
			return;
		}
		space = new Space(things, { baseSize: 64 });
		space.setVisible(shownBy);
		count = space.shown().length;
		let arr = null;
		try {
			arr = JSON.parse(localStorage.getItem(KEY) ?? 'null');
		} catch {}
		arr ??= initial;
		const asked = url ? viewFromUrl(location.search) : null;
		if (asked) {
			// A link's view: what it shows, its magnets around a circle or a facet's.
			show = asked.show;
			if (asked.magnets.length || asked.center) pinned = { magnets: asked.magnets, center: asked.center };
			else if (asked.facet) chosen = asked.facet;
			space.setVisible(shownBy);
			count = space.shown().length;
			placeMagnets();
		} else if (arr?.version === 1 && !outgrown(arr)) {
			space.restore(arr);
			readWorld();
		} else space.magnetsFor(chosen, 12, facetOrder[chosen] ?? []);
		presences = new Presences(space);
		me = presences.add({ id: 'you', name: 'you', color: '#7fffd4' });
		const first = space.shown()[0];
		if (first) presences.land(me, first.thing.id);
		placeGame();
		kept.set(id, { space, cam, facet: chosen, presences });
		fit();
		wake();
	}

	/**
	 * A saved arrangement the collection has outgrown: things were added since, and its magnets are
	 * only the ones a facet made, which a new machine or topic would have one more of. Then the
	 * facet's magnets are made again, so what's new gets its magnet. Magnets someone placed by hand
	 * are kept. @param {any} arr
	 */
	function outgrown(arr) {
		const added = things.some((t) => !arr.bodies?.[t.id]);
		const facetMade = (arr.magnets ?? []).every((/** @type {any} */ m) => m.facet && m.id === `${m.facet}:${m.search}`);
		return added && facetMade;
	}

	/** Show what `visible` accepts, magnets for what shows, and ease the camera over to it. */
	function applyVisible(ease = false) {
		if (!space) return;
		space.setVisible(shownBy);
		count = space.shown().length;
		// A typed view picks the facet that sorts what it shows best, as a folder does.
		if (show.trim() && !pinned) chosen = bestFacet(space.shown().map((b) => b.thing), facets) ?? chosen;
		placeMagnets();
		// A new view fits the camera to what it shows; F follows your avatar again.
		if (ease) {
			follow = false;
			fit(true);
		}
		wake();
	}
	$effect(() => {
		facet;
		if (space) chosen = facet;
	});
	$effect(() => {
		shownBy;
		// A map grows as you go: a room coming into view leaves the camera to follow you.
		if (space) applyVisible(!map);
	});

	/** A link's magnets around a circle; else magnets for the chosen facet; else none, and a grid to start from, for people to add magnets to. */
	function placeMagnets() {
		space.magnets = [];
		if (pinned) space.magnetsAround(pinned.magnets, pinned.center);
		else if (chosen) space.magnetsFor(chosen, 12, facetOrder[chosen] ?? []);
		// A map keeps its rooms where they are; magnets are added by hand.
		else if (!map) space.grid();
	}

	/** Copy this view as a link: what shows and the magnets there are now (where they sit is left to the circle). */
	async function copyLink() {
		const ms = space.magnets.map(magnetSpec);
		const mid = space.magnets.find((m) => Math.hypot(m.position.x, m.position.y) < space.ringRadius() / 4);
		const href = urlForView(location.href, {
			show,
			center: mid && space.magnets.length > 1 ? magnetSpec(mid) : '',
			magnets: mid && space.magnets.length > 1 ? ms.filter((m) => m !== magnetSpec(mid)) : ms,
			facet: chosen
		});
		history.replaceState(history.state, '', href);
		try {
			await navigator.clipboard.writeText(href);
			linkNote = 'link copied';
		} catch {
			linkNote = 'link in the address bar';
		}
		setTimeout(() => (linkNote = ''), 2500);
	}

	/** The toggles from the world, after a restore. */
	function readWorld() {
		gravity = !!space.world.gravity.y;
		swirl = !!space.world.swirl.strength;
		fizz = !!space.world.fizz;
		crystal = space.aggregate.on;
	}

	/** Fit what shows in view: at once, or eased toward over the next frames. @param {boolean} [ease] */
	function fit(ease = false) {
		if (!space || !W || !H) return;
		const b = space.bounds();
		// At least a few cards' room each way, so one or two things are not blown up to fill the view.
		const room = space.o.baseSize * 8;
		const w = Math.max(b.x1 - b.x0, room);
		const h = Math.max(b.y1 - b.y0, room);
		const to = { scale: Math.min(1.5, Math.min(W / w, H / h) * 0.9), x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
		if (ease) camTo = to;
		else Object.assign(cam, to), (camTo = null);
	}

	/** @param {number} sx @param {number} sy */
	const toWorld = (sx, sy) => ({ x: (sx - W / 2) / cam.scale + cam.x, y: (sy - H / 2) / cam.scale + cam.y });

	function wake() {
		idleFrames = 0;
		if (running) return;
		running = true;
		requestAnimationFrame(frame);
	}

	function frame() {
		// Gone from the page (another page's view has taken over the space): stop.
		if (!space || !canvas?.isConnected) return void (running = false);
		let fastest = 0;
		keysToCamera();
		for (let i = 0; i < 3; i++) {
			keysToThrust();
			presences.step();
			fastest = Math.max(fastest, space.step());
		}
		const flying = me && !me.on && !me.hovering;
		if (magnetQueue.length && me && !me.target) toMagnet(/** @type {number} */ (magnetQueue.shift()));
		standingOn = me?.on ?? '';
		// The thing you stand on is in full focus, so it shows itself: its label, its card, its guides.
		if (me?.on) focus.raise(me.on, 1);
		// Things flowing under a still pointer are pointed at, as if it had moved.
		if (resting && !drag && pieAt === null) pointAt(resting);
		if (follow && me) {
			const p = presences.where(me);
			camTo = { x: p.x, y: p.y, scale: cam.scale };
			camRate = 0.12;
		}
		const fading = focus.step();
		if (camTo) {
			// The camera eases toward where it is going; the scale in proportion, so zooming feels even.
			cam.x += (camTo.x - cam.x) * camRate;
			cam.y += (camTo.y - cam.y) * camRate;
			cam.scale *= Math.pow(camTo.scale / cam.scale, camRate);
			if (Math.abs(camTo.x - cam.x) * cam.scale < 0.5 && Math.abs(camTo.y - cam.y) * cam.scale < 0.5 && Math.abs(Math.log(camTo.scale / cam.scale)) < 0.002) (camTo = null), (camRate = 0.12);
		}
		draw();
		const moving = fastest > space.o.restSpeed || drag || fading || flying || held.size || (camTo && !follow) || space.world.fizz || space.world.swirl.strength || space.world.wind.x || space.world.wind.y;
		idleFrames = moving ? 0 : idleFrames + 1;
		if (idleFrames > 20) {
			running = false;
			settledNote = 'settled';
			save();
			return;
		}
		settledNote = '';
		requestAnimationFrame(frame);
	}

	function draw() {
		const g = canvas?.getContext('2d');
		if (!g) return;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.fillStyle = '#14161c';
		g.fillRect(0, 0, W, H);
		g.save();
		g.translate(W / 2, H / 2);
		g.scale(cam.scale, cam.scale);
		g.translate(-cam.x, -cam.y);
		const w = space.world.walls;
		if (w.on) {
			g.strokeStyle = '#445';
			g.lineWidth = 2 / cam.scale;
			g.strokeRect(w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0);
		}
		// A map's exits, under the rooms: plain, dashed through a door, dotted where a flag decides.
		if (map) {
			const at = new Map(space.bodies.map((b) => [b.thing.id, b]));
			g.lineWidth = 2 / cam.scale;
			for (const b of space.bodies) {
				if (b.hidden) continue;
				for (const e of exitsOf(b.thing)) {
					const o = at.get(e.to);
					if (!o || o.hidden || o === b) continue;
					g.strokeStyle = 'rgba(160,180,210,0.55)';
					g.setLineDash(e.kind === 'door' ? [8 / cam.scale, 5 / cam.scale] : e.kind === 'flag' ? [2 / cam.scale, 4 / cam.scale] : []);
					g.beginPath();
					g.moveTo(b.x, b.y);
					g.lineTo(o.x, o.y);
					g.stroke();
				}
			}
			g.setLineDash([]);
		}
		// Lines between related things (a thing's links with rel "related", to "#<id>"): faint, and
		// brighter, with an arrow toward what it led to, when either end is in focus.
		if (!map) {
			const at = new Map(space.bodies.map((b) => [b.thing.id, b]));
			for (const b of space.bodies) {
				if (b.hidden) continue;
				for (const l of b.thing.links ?? []) {
					if (l.rel !== 'related' || !l.url?.startsWith('#')) continue;
					const o = at.get(l.url.slice(1));
					if (!o || o.hidden || o === b) continue;
					const fw = Math.max(focus.weight(b.thing.id), focus.weight(o.thing.id));
					g.strokeStyle = `rgba(127,255,212,${0.18 + 0.6 * fw})`;
					g.lineWidth = (1.2 + 2 * fw) / cam.scale;
					g.beginPath();
					g.moveTo(b.x, b.y);
					g.lineTo(o.x, o.y);
					g.stroke();
					if (fw > 0.2) {
						// An arrowhead at the edge of what it led to.
						const d = Math.hypot(o.x - b.x, o.y - b.y) || 1;
						const ux = (o.x - b.x) / d, uy = (o.y - b.y) / d;
						const tip = { x: o.x - ux * o.size * 0.6, y: o.y - uy * o.size * 0.6 };
						const s2 = 10 / cam.scale;
						g.fillStyle = g.strokeStyle;
						g.beginPath();
						g.moveTo(tip.x, tip.y);
						g.lineTo(tip.x - ux * s2 * 1.6 - uy * s2, tip.y - uy * s2 * 1.6 + ux * s2);
						g.lineTo(tip.x - ux * s2 * 1.6 + uy * s2, tip.y - uy * s2 * 1.6 - ux * s2);
						g.fill();
					}
				}
			}
		}
		// What draws each thing in focus, or with its places open: a line to every magnet pulling it.
		for (const b of space.bodies) {
			if (b.hidden) continue;
			const fw = focus.weight(b.thing.id);
			if (fw < 0.1) continue;
			for (const m of space.magnets) {
				if (!m.pulls(b.thing)) continue;
				g.strokeStyle = `rgba(255,214,10,${0.15 + 0.6 * fw})`;
				g.lineWidth = (1 + 2 * fw) / cam.scale;
				g.setLineDash([6 / cam.scale, 4 / cam.scale]);
				g.beginPath();
				g.moveTo(b.x, b.y);
				g.lineTo(m.position.x, m.position.y);
				g.stroke();
			}
			g.setLineDash([]);
		}
		atlasColors();
		for (const b of space.bodies) {
			const s = b.size;
			const px = s * cam.scale;
			const x = b.x - s / 2;
			const y = b.y - s / 2;
			const url = b.thing.pictures[0]?.url;
			const want = px * dpr;
			const inAtlas = !!atl?.at[b.thing.id];
			const sx = (b.x - cam.x) * cam.scale + W / 2;
			const sy = (b.y - cam.y) * cam.scale + H / 2;
			const seen = sx > -px && sx < W + px && sy > -px && sy < H + px;
			// The thing's own picture: always without an atlas; with one, only drawn bigger than its largest level.
			const p = url && (!inAtlas || (seen && want > atl.cells[atl.cells.length - 1])) ? picture(url) : null;
			const a = inAtlas && !b.hidden && !p?.ok ? fromAtlas(b.thing.id, want, seen) : null;
			if (b.hidden) {
				g.globalAlpha = 0.35;
				g.fillStyle = p?.color ?? colors.get(b.thing.id) ?? '#556';
				g.fillRect(x, y, s, s);
				g.globalAlpha = 1;
				continue;
			}
			// A stack: the thing's other places as cards behind it.
			const n = placesOf(b.thing).length;
			if (n > 1 && px >= 12) {
				const off = Math.min(6, 2 + n) / cam.scale;
				for (let k = Math.min(3, n - 1); k >= 1; k--) {
					g.fillStyle = `rgba(120,120,140,${0.5 - k * 0.1})`;
					g.fillRect(x + k * off, y - k * off, s, s);
				}
			}
			if (a && px >= 2) {
				const [, ax, ay, aw, ah] = a.r;
				const k = Math.min(s / aw, s / ah);
				g.drawImage(a.img, ax, ay, aw, ah, b.x - (aw * k) / 2, b.y - (ah * k) / 2, aw * k, ah * k);
			} else if (px < 6 || !p?.ok) {
				g.fillStyle = p?.color ?? colors.get(b.thing.id) ?? '#556';
				g.fillRect(x, y, s, s);
			} else {
				const iw = p.img.naturalWidth || 1;
				const ih = p.img.naturalHeight || 1;
				const k = Math.min(s / iw, s / ih);
				g.drawImage(p.img, b.x - (iw * k) / 2, b.y - (ih * k) / 2, iw * k, ih * k);
			}
			const fw = b === drag?.body ? 1 : focus.weight(b.thing.id);
			if (fw > 0.15) {
				g.strokeStyle = `rgba(255,233,79,${fw})`;
				g.lineWidth = (1 + 3 * fw) / cam.scale;
				g.strokeRect(x - 2 / cam.scale, y - 2 / cam.scale, s + 4 / cam.scale, s + 4 / cam.scale);
			}
			// Your marks: read dims it and puts a green corner on it, to read frames it in blue, and
			// a rating is that many gold pips along its top edge.
			const mk = marks[b.thing.id];
			if (mk) {
				if (mk.hidden) {
					// Hidden, shown only while Hidden is on: faint, behind a dashed frame.
					g.fillStyle = 'rgba(20,22,28,0.7)';
					g.fillRect(x, y, s, s);
					g.strokeStyle = '#889';
					g.lineWidth = 1.5 / cam.scale;
					g.setLineDash([5 / cam.scale, 4 / cam.scale]);
					g.strokeRect(x, y, s, s);
					g.setLineDash([]);
				}
				if (mk.state === 'read') {
					g.fillStyle = 'rgba(12,14,18,0.45)';
					g.fillRect(x, y, s, s);
					const c = Math.max(10 / cam.scale, s * 0.18);
					g.fillStyle = MARK_COLORS.read;
					g.beginPath();
					g.moveTo(x + s - c, y);
					g.lineTo(x + s, y);
					g.lineTo(x + s, y + c);
					g.closePath();
					g.fill();
				} else if (mk.state === 'toread') {
					g.strokeStyle = MARK_COLORS.toread;
					g.lineWidth = 3 / cam.scale;
					g.strokeRect(x - 1 / cam.scale, y - 1 / cam.scale, s + 2 / cam.scale, s + 2 / cam.scale);
				}
				if (mk.rating) {
					const r = Math.max(2.5 / cam.scale, s * 0.035);
					g.fillStyle = MARK_COLORS.rating;
					g.strokeStyle = '#000';
					g.lineWidth = 1 / cam.scale;
					for (let i = 0; i < mk.rating; i++) {
						g.beginPath();
						g.arc(x + r * 2 + i * r * 2.6, y + r * 2, r, 0, 2 * Math.PI);
						g.fill();
						g.stroke();
					}
				}
			}
			if (b.stuck && space.aggregate.on) {
				g.strokeStyle = '#7fd4ff';
				g.lineWidth = 1.5 / cam.scale;
				g.strokeRect(x, y, s, s);
			}
		}
		// The avatars: an arrow pointing the way each faces, its platform outlined in its color.
		for (const a of presences?.avatars ?? []) {
			const p = presences.where(a);
			const pb = presences.platform(a);
			if (pb) {
				g.strokeStyle = a.color;
				g.lineWidth = 3 / cam.scale;
				g.setLineDash([8 / cam.scale, 4 / cam.scale]);
				g.strokeRect(pb.x - pb.size / 2 - 5 / cam.scale, pb.y - pb.size / 2 - 5 / cam.scale, pb.size + 10 / cam.scale, pb.size + 10 / cam.scale);
				g.setLineDash([]);
			}
			const r = 13 / cam.scale;
			g.save();
			g.translate(p.x, p.y);
			g.rotate(a.heading);
			g.beginPath();
			g.moveTo(r * 1.4, 0);
			g.lineTo(-r, r);
			g.lineTo(-r * 0.5, 0);
			g.lineTo(-r, -r);
			g.closePath();
			g.fillStyle = a.color;
			g.globalAlpha = a.hovering ? 0.6 : 1;
			g.fill();
			g.globalAlpha = 1;
			g.lineWidth = 2 / cam.scale;
			g.strokeStyle = '#000';
			g.stroke();
			g.restore();
		}
		g.restore();
		// Labels in screen space, so they stay readable at any zoom, each as much as its focus.
		// A thing big on the screen gets a faint label of its own; the most focused are drawn last,
		// on top.
		g.textAlign = 'center';
		const labeled = [];
		/** Big enough on the screen, a thing shows its card under it instead of a label. */
		const cards = [];
		// A card opens as the picture grows on screen, from cards.from pixels to cards.to, eased:
		// no pop, and its growing reach pushes the others aside through the space's inflate spring.
		const cw = space.world.cards;
		for (const b of space.bodies) {
			if (b.hidden) continue;
			const px = b.size * cam.scale;
			const f = Math.min(1, Math.max(0, (px - cw.from) / Math.max(1, cw.to - cw.from)));
			const open = f * f * (3 - 2 * f) * cw.height;
			if (open > 0.002) cards.push({ b, px, open });
			// Its label shows until the card has opened far enough to show the title itself.
			if (open > 0.15) continue;
			let w = focus.weight(b.thing.id);
			if (b === drag?.body) w = 1;
			if (px >= 90) w = Math.max(w, 0.2);
			const l = labelFor(b.thing.label ?? b.thing.title, w);
			if (l) labeled.push({ b, l, w, px });
		}
		labeled.sort((a, b) => a.w - b.w);
		for (const { b, l, px } of labeled) {
			const sx = (b.x - cam.x) * cam.scale + W / 2;
			// The label hangs from the picture's bottom edge, so it is plainly that picture's.
			const sy = (b.y - cam.y) * cam.scale + H / 2 + px / 2 + l.size + 1;
			g.font = `${Math.round(l.size)}px system-ui, sans-serif`;
			// A long label wraps at a width, centered under its picture, as a card's description does.
			const lines = wrap(g, l.text, LABEL_WIDTH);
			lines.forEach((t, i) => {
				const ly = sy + i * (l.size + 4);
				const tw = g.measureText(t).width;
				g.fillStyle = `rgba(0,0,0,${l.background})`;
				g.fillRect(sx - tw / 2 - 4, ly - l.size - (i ? 3 : 1), tw + 8, l.size + (i ? 7 : 5));
				g.fillStyle = `rgba(232,232,238,${l.alpha})`;
				g.fillText(t, sx, ly);
			});
		}
		g.textAlign = 'left';
		hits = [];
		// Each card says how far below its picture its thing's shape should reach, so the shape
		// inflates to make room for it and pushes the others aside; with no card, it deflates.
		// A card never reaches over the picture of a thing below it: it stops at that picture's top,
		// and still asks for its whole height, so the shape keeps pushing the things below away and
		// the card opens as they move.
		const carded = new Set();
		const shown = space.bodies.filter((/** @type {any} */ x) => !x.hidden);
		for (const { b, px, open } of cards) {
			const left = b.x - b.size / 2, right = b.x + b.size / 2, bottom = b.y + b.size / 2;
			let room = Infinity;
			for (const o of shown) {
				if (o === b) continue;
				const ot = o.y - o.size / 2;
				if (ot < b.y || o.x + o.size / 2 <= left || o.x - o.size / 2 >= right) continue;
				room = Math.min(room, (ot - bottom) * cam.scale - 3);
			}
			const want = card(g, b, px, open, Math.max(0, room));
			b.openH = want / cam.scale;
			carded.add(b);
		}
		for (const b of space.bodies) if (!carded.has(b)) b.openH = 0;
		g.textAlign = 'left';
		// The shade of the light, over the things and their cards, under the magnets, which are the lamps.
		if (drawLight(g)) wake();
		g.textAlign = 'center';
		g.font = 'bold 13px system-ui, sans-serif';
		// Each magnet is a solid disc, drawn over the things, so what it pulls never hides it
		// (things gather around it, not on it), with its name above.
		const magnetR = space.o.baseSize * space.o.magnetBody;
		space.magnets.forEach((m, i) => {
			const sx = (m.position.x - cam.x) * cam.scale + W / 2;
			const sy = (m.position.y - cam.y) * cam.scale + H / 2;
			g.beginPath();
			g.arc(sx, sy, Math.max(18, magnetR * cam.scale), 0, 2 * Math.PI);
			// Bright yellow when on; a darker yellowish brown when off, still easy to see.
			g.fillStyle = m.params.enabled ? '#ffd60a' : '#7a5a12';
			g.fill();
			g.strokeStyle = m.params.enabled ? '#fff3a0' : '#a8842a';
			g.lineWidth = 4;
			g.stroke();
			if (m === chosenMagnet) {
				g.beginPath();
				g.arc(sx, sy, Math.max(18, magnetR * cam.scale) + 7, 0, 2 * Math.PI);
				g.strokeStyle = '#7fffd4';
				g.lineWidth = 3;
				g.stroke();
			}
			// Its letter, A to Z in the order the magnets were made, in the disc; its name above.
			{
				g.fillStyle = m.params.enabled ? '#1a1400' : '#f0d890';
				g.font = `bold ${Math.round(Math.max(14, Math.min(28, magnetR * cam.scale * 1.1)))}px system-ui, sans-serif`;
				g.textBaseline = 'middle';
				g.fillText(magnetLetter(i), sx, sy + 1);
				g.textBaseline = 'alphabetic';
				g.font = 'bold 13px system-ui, sans-serif';
			}
			label(g, m.params.enabled ? m.search : `${m.search} (off)`, sx, sy - 24, 200, m.params.enabled ? '#ffd60a' : '#c9a24a');
		});
		// The magnet a pie is pointing at, joined to the pointer, so you see which one it is.
		if (pieMagnet && pieAt) {
			const r = canvas.getBoundingClientRect();
			const sx = (pieMagnet.position.x - cam.x) * cam.scale + W / 2;
			const sy = (pieMagnet.position.y - cam.y) * cam.scale + H / 2;
			g.beginPath();
			g.moveTo(pointerX - r.left, pointerY - r.top);
			g.lineTo(sx, sy);
			g.strokeStyle = '#7fffd4';
			g.lineWidth = 3;
			g.setLineDash([10, 6]);
			g.stroke();
			g.setLineDash([]);
		}
	}

	/**
	 * A thing's card, under its picture: its title, its description wrapped to the picture's
	 * width, and its tags.
	 * @param {CanvasRenderingContext2D} g @param {import('@wwsff/craftspace').Body} b @param {number} px
	 */
	/**
	 * A thing's card under its picture, `open` of the way (0 to 1 and over): the full title, the
	 * description and the tags, touching the picture, with one outline round picture and card so
	 * they read as one thing, no taller than `room`. Returns the height it wants, all of it, which
	 * may be more than it had room to draw.
	 * @param {CanvasRenderingContext2D} g @param {any} b @param {number} px @param {number} open @param {number} [room]
	 */
	function card(g, b, px, open = 1, room = Infinity) {
		const left = (b.x - cam.x) * cam.scale + W / 2 - px / 2;
		const top = (b.y - cam.y) * cam.scale + H / 2 - px / 2;
		const y0 = top + px;
		let y = y0;
		const width = px;
		const lines = [];
		g.font = 'bold 15px system-ui, sans-serif';
		for (const l of wrap(g, b.thing.title, width - 12)) lines.push({ text: l, font: 'bold 15px system-ui, sans-serif', color: '#fff', h: 19 });
		g.font = '13px system-ui, sans-serif';
		const about = b.thing.text[0] ?? '';
		const maxLines = Math.max(2, Math.floor(px / 40));
		const wrapped = wrap(g, about, width - 12);
		for (const l of wrapped.slice(0, maxLines)) lines.push({ text: l, font: '13px system-ui, sans-serif', color: '#dde', h: 17 });
		if (wrapped.length > maxLines) lines[lines.length - 1].text += '…';
		const tags = Object.entries(b.thing.facets)
			.filter(([k]) => k !== 'folder' && k !== 'runnable')
			.flatMap(([k, vs]) => vs.map((v) => `${k}:${v}`))
			.join('  ');
		g.font = '11px system-ui, sans-serif';
		for (const l of wrap(g, tags, width - 12).slice(0, 2)) lines.push({ text: l, font: '11px system-ui, sans-serif', color: '#ff9fe8', h: 15 });
		const full = lines.reduce((s, l) => s + l.h, 0) + 10;
		const want = full * open;
		const h = Math.min(want, room);
		g.save();
		g.beginPath();
		g.rect(left, y0, width, h);
		g.clip();
		g.fillStyle = 'rgba(10,12,18,0.92)';
		g.fillRect(left, y0, width, h);
		y += 4;
		for (const l of lines) {
			y += l.h;
			g.font = l.font;
			g.fillStyle = l.color;
			g.fillText(l.text, left + 6, y - 4);
		}
		g.restore();
		g.strokeStyle = `rgba(159,232,160,${Math.min(0.7, 0.2 + open)})`;
		g.lineWidth = 2;
		g.strokeRect(left - 1, top - 1, width + 2, px + h + 2);
		return want;
	}

	/** How wide a thing's label may run before it wraps, in screen pixels. */
	const LABEL_WIDTH = 240;

	/** Text broken into lines that fit a width. @param {CanvasRenderingContext2D} g @param {string} text @param {number} width */
	function wrap(g, text, width) {
		const out = [];
		let line = '';
		for (const word of text.split(/\s+/).filter(Boolean)) {
			const next = line ? `${line} ${word}` : word;
			if (g.measureText(next).width > width && line) {
				out.push(line);
				line = word;
			} else line = next;
		}
		if (line) out.push(line);
		return out;
	}

	/** @param {CanvasRenderingContext2D} g @param {string} text @param {number} x @param {number} y @param {number} max @param {string} [color] */
	function label(g, text, x, y, max, color = '#e8e8ee') {
		let t = text;
		while (t.length > 4 && g.measureText(t).width > max) t = t.slice(0, -2);
		if (t !== text) t = t.trimEnd() + '…';
		const w = g.measureText(t).width;
		g.fillStyle = 'rgba(0,0,0,0.6)';
		g.fillRect(x - w / 2 - 3, y - 11, w + 6, 15);
		g.fillStyle = color;
		g.fillText(t, x, y);
	}

	// Pointing.

	/** @type {import('@wwsff/craftspace').Body | undefined} */
	let hover;
	/** @type {{ kind: 'body' | 'magnet' | 'pan', body?: any, magnet?: any, x: number, y: number, ox: number, oy: number, moved: boolean, last: { x: number, y: number, t: number }[], wasPinned?: boolean, hold?: ReturnType<typeof setTimeout> } | null} */
	let drag = null;
	/** Pointers down, for a pinch. @type {Map<number, { x: number, y: number }>} */
	const pointers = new Map();
	let pinch = 0;

	/** @param {PointerEvent} e */
	function local(e) {
		const r = canvas.getBoundingClientRect();
		return { x: e.clientX - r.left, y: e.clientY - r.top };
	}

	/** When a pie was last closed by a press outside it: that press's release opens nothing. */
	let pieClosedAt = 0;

	/** @param {PointerEvent} e */
	function down(e) {
		// A press while a pie is up, or the one that just closed it, only closes it.
		const dismissing = pieAt !== null || performance.now() - pieClosedAt < 400;
		if (pieAt) (pieAt = null), (pieClosedAt = performance.now());
		if (dismissing && e.button !== 2) {
			dismissPress = e.pointerId;
			return;
		}
		if (e.button === 2) {
			e.preventDefault();
			return openPie(e);
		}
		camTo = null;
		canvas.setPointerCapture(e.pointerId);
		const p = local(e);
		pointers.set(e.pointerId, p);
		if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			pinch = Math.hypot(a.x - b.x, a.y - b.y);
			drag = null;
			return;
		}
		// The guides' links beside a card first: they are drawn on top.
		for (let i = hits.length - 1; i >= 0; i--) {
			const h = hits[i];
			if (p.x < h.x || p.x > h.x + h.w || p.y < h.y || p.y > h.y + h.h) continue;
			if (h.url) {
				if (h.open) pieAt = { x: e.clientX, y: e.clientY, pie: linkPie({ url: h.url, title: h.title, presences, me, onplace, wake }), lock: false };
				else if (onplace) onplace(h.url);
				else window.open(h.url, '_blank', 'noopener');
			}
			wake();
			return;
		}
		const w = toWorld(p.x, p.y);
		const magnet = space.magnetAt(w, Math.max(22 / cam.scale, space.o.baseSize * space.o.magnetBody));
		const body = magnet ? undefined : space.bodyAt(w);
		if (magnet) drag = { kind: 'magnet', magnet, x: p.x, y: p.y, ox: magnet.position.x, oy: magnet.position.y, moved: false, last: [] };
		else if (body) {
			drag = { kind: 'body', body, x: p.x, y: p.y, ox: body.x, oy: body.y, moved: false, last: [], wasPinned: body.pinned };
			body.pinned = true;
			// Held still a moment, the press opens the thing's pie, as a right press does: the pie
			// takes the pointer from here, so the card stays where it was.
			const held = drag;
			const at = { x: e.clientX, y: e.clientY, id: e.pointerId, lock: lockFor(e) };
			held.hold = setTimeout(() => {
				if (drag !== held || held.moved) return;
				drag = null;
				body.pinned = !!held.wasPinned;
				pointers.delete(at.id);
				try {
					canvas.releasePointerCapture(at.id);
				} catch {}
				showLinkPie(body, at.x, at.y, at.lock, true);
			}, HOLD_MS);
		} else drag = { kind: 'pan', x: p.x, y: p.y, ox: cam.x, oy: cam.y, moved: false, last: [] };
		wake();
	}

	/** Where the pointer rests over the space, or null when it's away; each frame points again there. @type {{ x: number, y: number } | null} */
	let resting = null;

	/**
	 * What pointing at a place on the canvas does: the thing under it is hovered, and it and its
	 * neighbors come into focus. Run when the pointer moves, and every frame while things move, so
	 * what flows under a still pointer acts as if it were pointed at. @param {{ x: number, y: number }} p
	 */
	function pointAt(p) {
		const w = toWorld(p.x, p.y);
		const h = space.bodyAt(w);
		if (h !== hover) {
			hover = h;
			canvas.style.cursor = h ? 'pointer' : 'grab';
		}
		focus.pointAt(space.bodies.map((b) => ({ id: b.thing.id, x: b.x, y: b.y })), w, 140 / cam.scale);
		if (h) focus.raise(h.thing.id, 1);
	}

	/** @param {PointerEvent} e */
	function move(e) {
		const p = local(e);
		if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
		if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			const d = Math.hypot(a.x - b.x, a.y - b.y);
			if (pinch) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch);
			pinch = d;
			wake();
			return;
		}
		if (!drag) {
			if (!space) return;
			resting = p;
			if (light.pointer) {
				const w = toWorld(p.x, p.y);
				const last = trail[trail.length - 1];
				if (!last || Math.hypot(w.x - last.x, w.y - last.y) * cam.scale > 24) trail.push({ ...w, t: performance.now() / 1000 });
			}
			pointAt(p);
			wake();
			return;
		}
		const dx = (p.x - drag.x) / cam.scale;
		const dy = (p.y - drag.y) / cam.scale;
		if (Math.hypot(p.x - drag.x, p.y - drag.y) > 4) drag.moved = true;
		if (drag.kind === 'pan') {
			follow = false;
			cam.x = drag.ox - dx;
			cam.y = drag.oy - dy;
		} else if (drag.kind === 'magnet') {
			drag.magnet.position = { x: drag.ox + dx, y: drag.oy + dy };
		} else {
			drag.body.x = drag.ox + dx;
			drag.body.y = drag.oy + dy;
			drag.body.home = { x: drag.body.x, y: drag.body.y };
		}
		drag.last.push({ x: p.x, y: p.y, t: e.timeStamp });
		if (drag.last.length > 5) drag.last.shift();
		wake();
	}

	/** How long a press on a thing is held still before it opens the thing's pie. */
	const HOLD_MS = 280;
	/** The pointer whose press closed a pie: its release is ignored. */
	let dismissPress = -1;

	/** @param {PointerEvent} e */
	function up(e) {
		if (e.pointerId === dismissPress) {
			dismissPress = -1;
			return;
		}
		pointers.delete(e.pointerId);
		if (pointers.size < 2) pinch = 0;
		const d = drag;
		drag = null;
		if (!d) return;
		if (d.hold) clearTimeout(d.hold);
		if (d.kind === 'body') {
			d.body.pinned = !!d.wasPinned;
			if (!d.moved) {
				if (e.shiftKey) focus.toggle(d.body.thing.id);
				// A sound bite plays when pressed, again and again, each copy strayed at random.
				else if (d.body.thing.bite) playBite(d.body.thing.bite, biteSettings(id, d.body.thing.id, d.body.thing.bite));
				// Anything else: a click never opens anything by itself: it asks how, or whether, with a pie.
				else showLinkPie(d.body, e.clientX, e.clientY, false);
			} else if (d.last.length >= 2) {
				// A flick: the speed of the last few moves, kept.
				const a = d.last[0];
				const b = d.last[d.last.length - 1];
				const dt = Math.max(1, b.t - a.t) / 16;
				space.poke(d.body, ((b.x - a.x) / cam.scale / dt) * 0.8, ((b.y - a.y) / cam.scale / dt) * 0.8);
			}
		}
		save();
		wake();
	}

	/** @param {number} sx @param {number} sy @param {number} k */
	function zoomAt(sx, sy, k) {
		const before = toWorld(sx, sy);
		cam.scale = Math.min(20, Math.max(0.02, cam.scale * k));
		const after = toWorld(sx, sy);
		cam.x += before.x - after.x;
		cam.y += before.y - after.y;
	}

	/** @param {WheelEvent} e */
	function wheel(e) {
		e.preventDefault();
		camTo = null;
		const p = local(/** @type {any} */ (e));
		zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
		wake();
	}

	// Keys, while the space has the focus (click it first), as in SpaceCraft (InputManager.cs):
	// - ' or / then a letter goes to that magnet (A to Z, either case); keys typed on the way are kept.
	// - Arrows hop to the neighbor that way: the nearest thing in that quarter of the circle.
	// - Shift and arrows push the thing you stand on (puck), or turn and thrust (turtle; T
	//   switches); Caps Lock pushes without Shift, and Shift then hops. Held longer, the push
	//   grows smoothly stronger. B brakes.
	// - W A S D pan the view, Q and E zoom out and in (and , and .).
	// - + and − make the thing you stand on bigger and smaller; 0 its own size again.
	// - Space jumps along your heading, held longer for further. H stops in mid-air and goes on.
	//   F follows you with the camera again. Enter opens the thing you stand on.

	const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
	/** Whether the arrows push now: Shift, or Caps Lock without Shift. */
	let pushing = false;
	/** @param {KeyboardEvent} e */
	const pushMode = (e) => e.shiftKey !== e.getModifierState('CapsLock');
	/** The thing you stand on, a size bigger or smaller (k), or its own size (0). @param {number} k */
	function resize(k) {
		const b = presences.platform(me);
		if (!b) return;
		b.scale = k ? Math.min(6, Math.max(0.25, b.scale * k)) : 1;
	}

	/** Send your avatar to magnet i: onto the thing nearest it among those it pulls, or the nearest at all. @param {number} i */
	function toMagnet(i) {
		const m = space?.magnets[i];
		if (!m || !me) return;
		chosenMagnet = m;
		const shown = space.shown();
		const d = (/** @type {any} */ b) => Math.hypot(b.x - m.position.x, b.y - m.position.y);
		const pulled = shown.filter((/** @type {any} */ b) => m.pulls(b.thing));
		const pick = (pulled.length ? pulled : shown).reduce((/** @type {any} */ best, /** @type {any} */ b) => (!best || d(b) < d(best) ? b : best), null);
		if (pick) presences.hopOnto(me, pick);
		follow = true;
		wake();
	}

	/** @param {KeyboardEvent} e */
	function keydown(e) {
		if (!me) return;
		const k = e.key;
		pushing = pushMode(e);
		if (k in ARROWS) {
			e.preventDefault();
			follow = true;
			if (pushing) held.add(k);
			else if (!e.repeat) {
				const d = ARROWS[/** @type {keyof typeof ARROWS} */ (k)];
				const to = presences.nextInDirection(me, d[0], d[1]);
				if (to) presences.hopOnto(me, to);
			}
			return wake();
		}
		if (k === ' ') {
			e.preventDefault();
			if (!e.repeat) spaceDown = performance.now();
			return;
		}
		// ' or / then a letter: magnets A to Z. Twice, then two letters: AA to ZZ, past the 26th.
		if ((k === "'" || k === '/') && !e.metaKey && !e.ctrlKey && !e.altKey) {
			e.preventDefault();
			magnetKey = magnetKey ? 2 : 1;
			magnetFirst = -1;
			return;
		}
		if (magnetKey && /^[a-z]$/i.test(k)) {
			e.preventDefault();
			const n = k.toUpperCase().charCodeAt(0) - 65;
			let i = -1;
			if (magnetKey === 1) i = n;
			else if (magnetFirst < 0) return void (magnetFirst = n);
			else i = 26 + magnetFirst * 26 + n;
			magnetKey = 0;
			if (space.magnets[i]) {
				if (me.target || magnetQueue.length) magnetQueue.push(i);
				else toMagnet(i);
			}
			return wake();
		}
		magnetKey = 0;
		const lower = k.toLowerCase();
		if ('wasdqe,.b'.includes(lower) && lower.length === 1 && !e.metaKey && !e.ctrlKey) {
			held.add(lower);
			if (lower === 'b') follow = true;
		} else if (lower === 'h') presences.hover(me);
		else if (lower === 'f') follow = true;
		else if (lower === 't') steering = steering === 'puck' ? 'turtle' : 'puck';
		else if (k === '+' || k === '=') resize(1.25);
		else if (k === '-' || k === '_') resize(1 / 1.25);
		else if (k === '0') resize(0);
		else if (k === 'Enter' && me.on) {
			const b = presences.platform(me);
			if (b) {
				const r = canvas.getBoundingClientRect();
				showLinkPie(b, r.left + (b.x - cam.x) * cam.scale + W / 2, r.top + (b.y - cam.y) * cam.scale + H / 2);
			}
		} else return;
		e.preventDefault();
		wake();
	}

	/** @param {KeyboardEvent} e */
	function keyup(e) {
		pushing = pushMode(e);
		held.delete(e.key);
		held.delete(e.key.toLowerCase());
		// Out of push mode, the arrows held stop pushing.
		if (!pushing) for (const a of Object.keys(ARROWS)) held.delete(a);
		if (e.key === ' ' && spaceDown) {
			e.preventDefault();
			// Held longer, a harder jump: a quarter second is a short hop, a second the longest.
			const power = Math.min(1, 0.15 + (performance.now() - spaceDown) / 1000);
			spaceDown = 0;
			presences.jump(me, power);
			follow = true;
			wake();
		}
	}

	/** The held arrows, as this step's push, and B as its brake. */
	function keysToThrust() {
		if (!me || !held.size) return;
		if (held.has('b')) presences.brake(me);
		const L = held.has('ArrowLeft'), R = held.has('ArrowRight'), U = held.has('ArrowUp'), D = held.has('ArrowDown');
		if (!(L || R || U || D)) return;
		if (steering === 'puck') presences.pushPuck(me, (R ? 1 : 0) - (L ? 1 : 0), (D ? 1 : 0) - (U ? 1 : 0));
		else presences.steerTurtle(me, (R ? 1 : 0) - (L ? 1 : 0), (U ? 1 : 0) - (D ? 0.5 : 0));
	}

	/** W A S D pan the view, by a share of what shows; Q and E (, and .) zoom about its middle. */
	function keysToCamera() {
		if (!held.size) return;
		const dx = (held.has('d') ? 1 : 0) - (held.has('a') ? 1 : 0);
		const dy = (held.has('s') ? 1 : 0) - (held.has('w') ? 1 : 0);
		const z = (held.has('e') || held.has('.') ? 1 : 0) - (held.has('q') || held.has(',') ? 1 : 0);
		if (!dx && !dy && !z) return;
		follow = false;
		camTo = null;
		cam.x += (dx * 12) / cam.scale;
		cam.y += (dy * 12) / cam.scale;
		if (z) zoomAt(W / 2, H / 2, Math.exp(z * 0.03));
	}

	// The bar.

	function byFacet() {
		pinned = null;
		placeMagnets();
		wake();
	}
	function addSearch() {
		const q = search.trim();
		if (!q) return;
		space.addMagnet(q, { x: cam.x, y: cam.y });
		search = '';
		wake();
	}
	function toggleGravity() {
		gravity = !gravity;
		if (gravity) panels.Gravity = panels.Walls = true;
		const b = space.bounds();
		const pad = 200;
		space.setWorld(
			gravity
				? { gravity: { x: 0, y: 0.6 }, walls: { on: true, wrap: false, x0: b.x0 - pad, y0: b.y0 - pad, x1: b.x1 + pad, y1: b.y1 + pad, bounce: 0.4 }, mass: 1 }
				: { gravity: { x: 0, y: 0 }, walls: { on: false }, mass: 0 }
		);
		wake();
	}
	function toggleSwirl() {
		swirl = !swirl;
		if (swirl) panels.Swirl = true;
		space.setWorld({ swirl: { x: cam.x, y: cam.y, strength: swirl ? 1.5 : 0, radius: Math.max(400, W / cam.scale) } });
		wake();
	}
	function toggleFizz() {
		fizz = !fizz;
		if (fizz) panels.Fizz = true;
		space.setWorld({ fizz: fizz ? 1.5 : 0 });
		wake();
	}
	function toggleCrystal() {
		crystal = !crystal;
		if (crystal) panels.Crystal = true;
		space.aggregate = { on: crystal, stickiness: 1, magnetSeeds: true };
		if (crystal) {
			if (!fizz) toggleFizz();
			space.scatter();
		} else for (const b of space.bodies) b.stuck = false;
		wake();
	}
	function reset() {
		try {
			localStorage.removeItem(KEY);
		} catch {}
		gravity = swirl = fizz = crystal = false;
		load();
	}

	onMount(() => {
		dpr = window.devicePixelRatio || 1;
		const ro = new ResizeObserver(() => {
			W = box.clientWidth;
			H = box.clientHeight;
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			canvas.style.width = `${W}px`;
			canvas.style.height = `${H}px`;
			if (!space) load();
			else wake();
		});
		ro.observe(box);
		canvas.addEventListener('wheel', wheel, { passive: false });
		return () => {
			ro.disconnect();
			canvas.removeEventListener('wheel', wheel);
			running = false;
		};
	});
</script>

<div class="craftspace">
	<div class="bar">
		<label
			>Magnets for <select bind:value={chosen} onchange={byFacet}>
				<option value="">nothing</option>
				{#each facets as f (f)}<option value={f}>{f}</option>{/each}
			</select></label
		>
		<input class="show" bind:value={show} placeholder="Show: topic:education -system:squeakjs" aria-label="Show what matches a tag expression" title="A tag expression: facet:value, words, and, or, not, -, parentheses. Empty shows the page's own view." />
		<form onsubmit={(e) => (e.preventDefault(), addSearch())}>
			<input bind:value={search} placeholder="Search magnet" aria-label="Add a magnet for a search" />
		</form>
		<button type="button" title="Kick every thing in a random direction" onclick={() => (space.shake(25 * space.spread()), wake())}>Shake</button>
		<button type="button" title="Blow everything away from the middle of the view" onclick={() => { const k = space.spread(); space.explode({ x: cam.x, y: cam.y }, 60 * k, 3000 * k); wake(); }}>Explode</button>
		<button type="button" title="Throw everything to random places" onclick={() => (space.scatter(), wake())}>Scatter</button>
		<button type="button" title="Line everything up in a grid" onclick={() => (space.grid(), wake())}>Grid</button>
		<button type="button" class:on={gravity} aria-pressed={gravity} title="Gravity down, walls around, big things heavier" onclick={toggleGravity}>Gravity</button>
		<button type="button" class:on={swirl} aria-pressed={swirl} title="A whirlpool at the middle of the view" onclick={toggleSwirl}>Swirl</button>
		<button type="button" class:on={fizz} aria-pressed={fizz} title="A random jiggle on everything" onclick={toggleFizz}>Fizz</button>
		<button type="button" class:on={crystal} aria-pressed={crystal} title="Diffusion-limited aggregation: things wander and stick to what has stuck, growing crystals from the magnets" onclick={toggleCrystal}>Crystal</button>
		<button type="button" title="Fit everything in view" onclick={() => (fit(), wake())}>Fit</button>
		{#if map?.here}<button type="button" title="Back to the room the game says you are in" onclick={home}>Where you are</button>{/if}
		<button type="button" title="Forget where this browser has put the things and magnets, and start again from the collection's own layout; every other setting is kept" onclick={reset}>Reset layout</button>
		{#if hideRated >= 0}
			<button type="button" class="on" title="Stop hiding things by their rating" onclick={() => setHideRated(-1)}>{hideRated >= 5 ? 'All hidden by rating' : hideRated ? `Unrated and ${'★'.repeat(hideRated)} or less hidden` : 'Unrated hidden'} ✕</button>
		{/if}
		{#if hiddenCount}
			<button type="button" class:on={showHidden} aria-pressed={showHidden} title={showHidden ? 'Hide again the things you hid' : 'Show the things you hid, faintly, so you can unhide them from their pie'} onclick={toggleHidden}>Hidden ({hiddenCount})</button>
		{/if}
		{#if url}<button type="button" onclick={copyLink} title="Copy a link that opens this view: what shows, and its magnets around a circle">Link</button>{/if}
		<span class="note">{count} things{settledNote ? `, ${settledNote}` : ''}{linkNote ? `, ${linkNote}` : ''}</span>
		<span class="note keys" title="Click the space first">Right press: pie menus · ' or / then a letter goes to that magnet · Arrows hop · Shift+arrows push ({steering}, T) · B brakes · WASD pan · Q/E zoom · +/− size · Space jumps · Enter opens</span>
	</div>
	<div class="stage" bind:this={box} style:height>
		<canvas
			bind:this={canvas}
			tabindex="0"
			aria-label="The space: arrows hop to the next thing, Shift and arrows push the thing you stand on, B brakes, W A S D pan, Q and E zoom, plus and minus resize, Space jumps, H hovers, F follows, T switches puck and turtle, Enter opens"
			onkeydown={keydown}
			onkeyup={keyup}
			onblur={() => held.clear()}
			onpointerdown={(e) => (canvas.focus({ preventScroll: true }), down(e))}
			oncontextmenu={(e) => e.preventDefault()}
			onclick={() => canvas.focus({ preventScroll: true })}
			onpointermove={move}
			onpointerleave={() => (resting = null)}
			onpointerup={up}
			onpointercancel={up}
			ondblclick={(e) => {
				const p = local(/** @type {any} */ (e));
				if (!space.bodyAt(toWorld(p.x, p.y))) (fit(), wake());
			}}
		></canvas>
	</div>
	<!-- The physics panels: every setting of an effect, from the world's own sheet. -->
	<div class="panels">
		{#each PANELS as cat (cat)}
			<details class="panel" bind:open={panels[cat]}>
				<summary>{cat}</summary>
				{#if panels[cat] && space}
					{#key tick}
						{#if cat === 'Album'}
							<!-- The family album: a page for each moment you keep; click one to go back into it. -->
							<div class="album-bar">
								<button type="button" onclick={snapPage} title="Keep this moment: a picture, a caption, and every magnet, thing and the view, to come back to">Take a page</button>
								<button type="button" onclick={saveAlbumFile} disabled={!album.length} title="Write the album out as a file, to keep or share">Save as file</button>
								<label class="album-open" title="Add the pages of an album file to this space's album">Open a file<input type="file" accept=".json,application/json" onchange={openAlbumFile} /></label>
							</div>
							{#if albumNote}<p class="album-note">{albumNote}</p>{/if}
							{#if !album.length}<p class="album-note">No pages yet. Take a page to keep the space as it is now.</p>{/if}
							<div class="album">
								{#each album as page (page.id)}
									<figure class="album-page">
										<button type="button" class="album-go" onclick={() => goToPage(page)} title={`Go back into this page${page.caption ? `: ${page.caption}` : ''}`}>
											{#if page.picture}<img src={page.picture} alt={page.caption || 'A page of the album'} />{:else}<span class="album-blank">no picture</span>{/if}
										</button>
										<figcaption>
											<button type="button" class="album-caption" onclick={() => captionPage(page)} title="Change its caption">{page.caption || 'Untitled'}</button>
											<button type="button" class="album-drop" onclick={() => dropPage(page)} aria-label="Take it out of the album" title="Take it out of the album">✕</button>
										</figcaption>
									</figure>
								{/each}
							</div>
						{:else if cat === 'Light'}
							<!-- The light: the ambient level, magnets as lamps, and presentation mode's light at the pointer. -->
							<label class="row" title="How bright the whole space is: 1 all lit, 0 dark but for the lamps"><span>Ambient light</span><input type="range" min="0" max="1" step="0.01" value={light.ambient} oninput={(e) => setLight({ ambient: Number(e.currentTarget.value) })} /><output>{light.ambient}</output></label>
							<label class="row" title="Each magnet that is on lights its things like a street lamp"><span>Magnets are lamps</span><input type="checkbox" checked={light.lamps} onchange={(e) => setLight({ lamps: e.currentTarget.checked })} /></label>
							<label class="row" title="How far a lamp's pool of light reaches, in the space's own units"><span>Lamp reach</span><input type="range" min="100" max="3000" step="10" value={light.reach} oninput={(e) => setLight({ reach: Number(e.currentTarget.value) })} /><output>{light.reach}</output></label>
							<label class="row" title="How bright a lamp's pool is"><span>Lamp brightness</span><input type="range" min="0" max="1" step="0.01" value={light.bright} oninput={(e) => setLight({ bright: Number(e.currentTarget.value) })} /><output>{light.bright}</output></label>
							<label class="row" title="Presentation mode: a light follows the pointer and leaves a trail that fades"><span>Light at the pointer</span><input type="checkbox" checked={light.pointer} onchange={(e) => setLight({ pointer: e.currentTarget.checked })} /></label>
							<label class="row" title="How far the pointer's light reaches, in screen pixels"><span>Its reach</span><input type="range" min="40" max="600" step="5" value={light.pointerReach} oninput={(e) => setLight({ pointerReach: Number(e.currentTarget.value) })} /><output>{light.pointerReach}</output></label>
							<label class="row" title="How many seconds the trail takes to fade"><span>Trail, seconds</span><input type="range" min="0" max="20" step="0.5" value={light.trail} oninput={(e) => setLight({ trail: Number(e.currentTarget.value) })} /><output>{light.trail}</output></label>
							<button type="button" onclick={() => setLight('reset')}>All lit</button>
						{:else if cat === 'Sizes'}
							<!-- A thing's size: the base, grown by how well it matches a magnet that pulls it. -->
							<label class="row" title="A thing a magnet pulls grows by how well it matches: 1 doubles a perfect match, 0 keeps everything one size"><span>How much a match grows it</span><input type="range" min="0" max="3" step="0.05" value={space.o.grow} oninput={(e) => ((space.o.grow = Number(e.currentTarget.value)), wake())} /><output>{space.o.grow}</output></label>
							<label class="row" title="Every thing's size before any magnet grows it"><span>Base size</span><input type="range" min="16" max="200" step="1" value={space.o.baseSize} oninput={(e) => ((space.o.baseSize = Number(e.currentTarget.value)), wake())} /><output>{space.o.baseSize}</output></label>
						{:else if cat === 'Center'}
							<!-- Center's pull-out: close in at the label, out to far as it's pulled, along a curve. -->
							{#each CENTER_ROWS as [k, words, lo, hi, step] (k)}
								<label class="row" title={words}><span>{words}</span><input type="range" min={lo} max={hi} {step} value={centerZoom[k]} oninput={(e) => (setCenterZoom({ [k]: Number(e.currentTarget.value) }), tick++)} /><output>{centerZoom[k]}</output></label>
							{/each}
							<button type="button" onclick={() => (setCenterZoom('reset'), tick++)} title={`Back to near ${CENTER_ZOOM_DEFAULTS.near}, far ${CENTER_ZOOM_DEFAULTS.far}, reach ${CENTER_ZOOM_DEFAULTS.reach}, curve ${CENTER_ZOOM_DEFAULTS.curve}`}>Defaults</button>
						{:else if cat === 'Crystal'}
							<label class="row"><span>Stickiness</span><input type="range" min="0" max="1" step="0.01" value={space.aggregate.stickiness} oninput={(e) => ((space.aggregate.stickiness = Number(e.currentTarget.value)), wake())} /><output>{space.aggregate.stickiness}</output></label>
							<label class="row"><span>Grow from magnets</span><input type="checkbox" checked={space.aggregate.magnetSeeds} onchange={(e) => ((space.aggregate.magnetSeeds = e.currentTarget.checked), wake())} /></label>
							<label class="row"><span>On</span><input type="checkbox" checked={crystal} onchange={toggleCrystal} /></label>
						{:else}
							{#each settingsOf(cat) as [path, d] (path)}
								{@const v = getPath(space.world, path)}
								<label class="row" title={d.description}>
									<span>{d.description}</span>
									{#if typeof v === 'boolean'}
										<input type="checkbox" checked={v} onchange={(e) => (setPath(space.world, path, e.currentTarget.checked), wake(), tick++)} />
									{:else}
										{#if d.curve}
											<!-- A curved slider: its position, 0 to 1, raised to the curve's power, spans the range, so small values get most of it. -->
											{@const lo = d.min ?? 0}
											{@const hi = d.max ?? 1}
											<input type="range" min="0" max="1" step="0.001" value={Math.max(0, (Number(v) - lo) / (hi - lo)) ** (1 / d.curve)} oninput={(e) => {
												const x = Number((lo + (hi - lo) * Number(e.currentTarget.value) ** d.curve).toPrecision(3));
												setPath(space.world, path, x);
												const o = e.currentTarget.nextElementSibling;
												if (o) o.textContent = String(x);
												wake();
											}} />
										{:else}
											<input type="range" min={d.min} max={d.max} step={d.step} value={Number(v)} oninput={(e) => (setPath(space.world, path, Number(e.currentTarget.value)), wake())} />
										{/if}
										<output>{Number(Number(v).toPrecision(4))}</output>
									{/if}
								</label>
							{/each}
						{/if}
					{/key}
				{/if}
			</details>
		{/each}
	</div>
</div>

<svelte:window onpointermove={(e) => { pointerX = e.clientX; pointerY = e.clientY; if (pieMagnet) wake(); }} />

{#if pieAt}
	<PieMenu {...pieProps()} pie={pieAt.pie} at={pieAt} pressed={pieAt.pressed ?? true} lock={pieAt.lock} policy={{ showDelay: piePrefs.delay }} onchoose={pieChose} oncancel={() => ((pieAt = null), (pieMagnet = null), (pieClosedAt = performance.now()), refocus())} onhighlight={(_id, item) => ((pieMagnet = /** @type {any} */ (item)?.magnet ?? null), wake())} />
{/if}

<style>
	.craftspace {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
		font-size: 0.85em;
	}
	.bar form {
		display: inline;
	}
	.bar input {
		width: 10em;
	}
	.bar input.show {
		width: 18em;
	}
	.bar button.on {
		background: #ff4fd8;
		color: #000;
	}
	.note {
		opacity: 0.7;
		margin-left: 4px;
	}
	.panels {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 4px;
	}
	.panel {
		background: #1b1e26;
		border-radius: 6px;
		padding: 2px 8px;
		font-size: 0.85em;
	}
	.panel[open] {
		flex: 1 1 22em;
		padding-bottom: 6px;
	}
	.panel summary {
		cursor: pointer;
		font-weight: 600;
	}
	.album-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 4px 0;
	}
	.album-open input {
		display: none;
	}
	.album-open {
		cursor: pointer;
		text-decoration: underline;
	}
	.album-note {
		margin: 4px 0;
		color: #aab;
	}
	.album {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 8px;
		max-width: 60em;
	}
	.album-page {
		margin: 0;
	}
	.album-go {
		display: block;
		width: 100%;
		padding: 0;
		border: 1px solid #3c6e3d;
		background: #000;
		cursor: pointer;
	}
	.album-go img {
		display: block;
		width: 100%;
	}
	.album-blank {
		display: block;
		padding: 30px 0;
		color: #778;
	}
	.album-page figcaption {
		display: flex;
		gap: 4px;
		align-items: flex-start;
	}
	.album-caption {
		flex: 1;
		text-align: left;
		background: none;
		border: 0;
		color: #e8e8ee;
		font: inherit;
		cursor: pointer;
	}
	.album-drop {
		background: none;
		border: 0;
		color: #aab;
		cursor: pointer;
	}
	.panel .row {
		display: grid;
		grid-template-columns: 1fr 9em 3.5em;
		align-items: center;
		gap: 6px;
		margin: 2px 0;
	}
	.panel output {
		font-variant-numeric: tabular-nums;
		opacity: 0.8;
	}
	.stage {
		position: relative;
		width: 100%;
		border-radius: 6px;
		overflow: hidden;
		background: #14161c;
	}
	canvas {
		display: block;
		touch-action: none;
		cursor: grab;
	}
</style>
