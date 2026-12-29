/**
 * The catalog as a tree of rooms, after MOOLLM's room skill (skills/room in the moollm repo): a
 * directory is a room, its `ROOM.yml` says what it is, and its directory's place in the tree is
 * its place in the outline. The catalog's folders are hubs, rooms you pass through to the
 * rooms inside them; its entries are rooms of their own.
 *
 *   machine-room/ROOM.yml                    the root: the welcome, `featured`
 *   machine-room/games/ROOM.yml              a folder: type hub, name, description, order, query
 *   machine-room/games/zork/ROOM.yml         an entry: type room, id, name, tags, picture...
 *   machine-room/games/zork/RUNS.yml         the Machine Room's own: runs, inputs, mixins
 *   machine-room/games/zork/ANGEL.yml        any other section, by its capitalized name
 *
 * Shared defaults, as MOOLLM's rooms have them: a hub's `defaults:` (tags, runs, inputs,
 * picture, mixins) reach the rooms inside it, and the rooms that name it in `inherits:`, a
 * prototype's way. The SPARCstation's shared settings are the defaults of its machine's folder,
 * and every SPARCstation room inherits machines/sparcstation.
 *
 * The generic fields are the catalog's (GENERIC_FIELDS), with MOOLLM's names where they differ:
 * a room's `name` is the catalog's `title`, and the catalog's short `name` (its label in its own
 * folder) is `short`. An application asks for its own file by name, as MOOLLM finds a skill's
 * file by its capitalized name: RUNS.yml is the Machine Room's. Sections and RUNS.yml are kept
 * as they are; nothing here reads them.
 *
 * Order is in the names, big-endian, so a directory listing sorts the way the outline does: a
 * room with an order has it as a fixed-width number in front of its directory's name,
 * `01-games/`, `07-squeak-6-0/`. The number is not part of the path (the URL stays
 * /machine/games/); it is the room's `order`, so no `order:` key needs keeping in step.
 *
 * `roomsFrom` builds a catalog from the files, given as path → text (from the disk, or from a
 * bundler's glob in a page); `roomsOf` writes a catalog's rooms as path → text, which is how the
 * catalog's whole tree can be written from any catalog.
 */
import { parse, stringify } from "yaml";
import { Catalog, type CatalogFile, type Entry, type Folder } from "./catalog.js";

/** A room's own file, and the Machine Room's. */
export const ROOM_FILE = "ROOM.yml";
export const RUNS_FILE = "RUNS.yml";

const SECTION_FILE = /^[A-Z][A-Z0-9-]*\.yml$/;
/** A directory name's order and slug: `01-games` is order 1, slug games. */
const ORDERED = /^(\d+)-(.+)$/;
const slugOf = (seg: string) => ORDERED.exec(seg)?.[2] ?? seg;
const orderOf = (seg: string) => {
	const m = ORDERED.exec(seg);
	return m ? Number(m[1]) : undefined;
};
/** A directory's path in the outline: its names without their order numbers. */
const outlinePath = (dir: string) => dir.split("/").filter(Boolean).map(slugOf).join("/");

const HEADER = (what: string) =>
	`# ${what}\n# A room of the Machine Room's catalog (packages/catalog/src/rooms.ts, after MOOLLM's room skill).\n`;

/**
 * A catalog from room files, by path from the tree's top: `games/zork/ROOM.yml` → text. Files
 * other than ROOM.yml, RUNS.yml and capitalized section files are ignored, so a room's directory
 * can hold its README, its pictures and anything else.
 */
export function roomsFrom(files: Record<string, string>, catalog = new Catalog()): Catalog {
	/** Each room's directory, its files by name. */
	const dirs = new Map<string, Map<string, string>>();
	for (const [path, text] of Object.entries(files)) {
		const at = path.replace(/^\/+/, "");
		const slash = at.lastIndexOf("/");
		const dir = slash < 0 ? "" : at.slice(0, slash);
		const name = slash < 0 ? at : at.slice(slash + 1);
		if (name !== ROOM_FILE && !SECTION_FILE.test(name)) continue;
		const m = dirs.get(dir) ?? new Map<string, string>();
		m.set(name, text);
		dirs.set(dir, m);
	}
	const file: CatalogFile = { folders: [] };
	/** Each hub's defaults, by outline path: what it gives the rooms inside it and the rooms that inherit it. */
	const defaultsAt = new Map<string, Record<string, unknown>>();
	const entries: { entry: Record<string, unknown>; inherits: string[] }[] = [];
	for (const [dir, m] of [...dirs].sort((a, b) => a[0].localeCompare(b[0]))) {
		const roomText = m.get(ROOM_FILE);
		if (!roomText) continue;
		const room = (parse(roomText) ?? {}) as Record<string, unknown>;
		const { type, name, short, defaults, inherits, ...rest } = room;
		const own = orderOf(dir.split("/").pop() ?? "");
		if (rest.order === undefined && own !== undefined) rest.order = own;
		const path = outlinePath(dir);
		if (type === "hub") {
			if (defaults && typeof defaults === "object") defaultsAt.set(path, defaults as Record<string, unknown>);
			const folder: Record<string, unknown> = { ...rest, path };
			if (typeof name === "string") folder.title = name;
			if (dir === "") file.root = { ...folder, path: undefined };
			else file.folders!.push(folder);
			continue;
		}
		const entry: Record<string, unknown> = { ...rest, path };
		if (typeof name === "string") entry.title = name;
		if (typeof short === "string") entry.name = short;
		for (const [fname, text] of m) {
			if (fname === ROOM_FILE) continue;
			const value = parse(text);
			if (fname === RUNS_FILE) Object.assign(entry, value ?? {});
			else entry[fname.replace(/\.yml$/, "").toLowerCase()] = value;
		}
		entries.push({ entry, inherits: (Array.isArray(inherits) ? inherits : inherits ? [inherits] : []).map((p) => outlinePath(String(p).replace(/^\/+|\/+$/g, ""))) });
	}
	catalog.add(file, "rooms");
	// An entry's defaults: those of every hub it is inside, outermost first, then those of the
	// hubs it inherits, in the order it names them; each later one wins where they overlap.
	for (const { entry, inherits } of entries) {
		const path = String(entry.path);
		const chain: Record<string, unknown>[] = [];
		const parts = path.split("/");
		for (let k = 0; k < parts.length; k++) {
			const d = defaultsAt.get(parts.slice(0, k).join("/"));
			if (d) chain.push(d);
		}
		for (const h of inherits) {
			const d = defaultsAt.get(h);
			if (d) chain.push(d);
			else catalog.problems.push({ source: "rooms", message: `${path} inherits ${h}, which has no defaults` });
		}
		catalog.addEntry(entry, "rooms", mergeDefaults(chain));
	}
	return catalog;
}

/** Defaults one over another: maps (tags, runs, inputs) merged key by key, lists joined, the rest replaced. */
function mergeDefaults(chain: Record<string, unknown>[]): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const d of chain)
		for (const [k, v] of Object.entries(d)) {
			const prev = out[k];
			if (Array.isArray(v) && Array.isArray(prev)) out[k] = [...new Set([...prev, ...v])];
			else if (v && typeof v === "object" && !Array.isArray(v) && prev && typeof prev === "object" && !Array.isArray(prev)) out[k] = { ...(prev as object), ...(v as object) };
			else out[k] = v;
		}
	return out;
}


/** One room's YAML, its keys in the order a reader wants them. */
function yaml(header: string, obj: Record<string, unknown>): string {
	const clean = Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0) && !(v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0)));
	return header + stringify(clean, { lineWidth: 100 });
}

/** A folder's room. */
function hubRoom(f: Folder | { title?: string; description?: string; featured?: string[] }, path: string): string {
	const folder = f as Folder;
	return yaml(HEADER(path ? `${folder.title}: a folder of the catalog, a hub` : "The Machine Room: the top of the catalog"), {
		type: "hub",
		name: folder.title || undefined,
		description: folder.description,
		guide: folder.guide,
		featured: folder.featured,
		query: folder.query?.expr ?? (folder.query && (folder.query.tags || folder.query.text || folder.query.runnable !== undefined) ? folder.query : undefined)
	});
}

/** An entry's room and its other files. */
function entryRoom(e: Entry): Record<string, string> {
	const out: Record<string, string> = {};
	out[ROOM_FILE] = yaml(HEADER(e.title), {
		type: "room",
		id: e.id,
		name: e.title,
		short: e.name,
		description: e.description,
		intro: e.intro,
		tags: e.tags,
		picture: e.picture,
		guide: e.guide,
		also: e.also,
		was: e.was,
		enabled: e.enabled
	});
	const runs: Record<string, unknown> = {};
	if (e.runs) runs.runs = e.runs;
	if (Object.keys(e.inputs).length) runs.inputs = e.inputs;
	if (e.mixins.length) runs.mixins = e.mixins;
	if (Object.keys(runs).length) out[RUNS_FILE] = yaml(`# ${e.title}: what the Machine Room boots (its own interface, as RUNS).\n`, runs);
	for (const [k, v] of Object.entries(e.sections ?? {})) out[`${k.toUpperCase()}.yml`] = yaml(`# ${e.title}: its ${k} section.\n`, { [k]: v }).replace(new RegExp(`^${k}:\\n`, "m"), "");
	return out;
}

/** Two digits, or more when needed: the width an order number is written with. */
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Each outline path's directory: every segment with its order in front when it has one, from
 * the folder or entry at that path.
 */
export function dirOf(catalog: Catalog, path: string): string {
	const parts = path.split("/");
	return parts
		.map((seg, i) => {
			const at = parts.slice(0, i + 1).join("/");
			const order = catalog.folders.find((f) => f.path === at)?.order ?? catalog.entry(at)?.order;
			return order === undefined ? seg : `${pad(order)}-${seg}`;
		})
		.join("/");
}

/** A catalog's rooms, as path → text, with a hub for every folder, declared or implied. */
export function roomsOf(catalog: Catalog, root?: { title?: string; description?: string; featured?: string[] }): Record<string, string> {
	const out: Record<string, string> = {};
	const declared = new Map(catalog.folders.map((f) => [f.path, f]));
	const hubs = new Set<string>();
	for (const f of catalog.folders) hubs.add(f.path);
	for (const e of catalog.entries) {
		const parts = e.path.split("/");
		for (let i = 1; i < parts.length; i++) hubs.add(parts.slice(0, i).join("/"));
		for (const a of e.also) {
			const ap = a.split("/");
			for (let i = 1; i <= ap.length; i++) hubs.add(ap.slice(0, i).join("/"));
		}
	}
	out[ROOM_FILE] = hubRoom(root ?? declared.get("") ?? {}, "");
	// Every directory says what it is, as MOOLLM's rooms do: a folder only implied by the paths
	// below it gets a hub too, with no name, so its title is still made from its slug.
	for (const path of [...hubs].sort()) {
		if (!path) continue;
		out[`${dirOf(catalog, path)}/${ROOM_FILE}`] = hubRoom(declared.get(path) ?? { title: "" }, path);
	}
	for (const e of catalog.entries) for (const [name, text] of Object.entries(entryRoom(e))) out[`${dirOf(catalog, e.path)}/${name}`] = text;
	return out;
}
