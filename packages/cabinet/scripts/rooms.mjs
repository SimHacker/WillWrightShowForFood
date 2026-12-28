// The cabinet's catalog as rooms (packages/catalog/src/rooms.ts, after MOOLLM's room skill), for
// the scripts that read it and write it: machine-room/, a directory for every folder and every
// entry. An entry's room is its ROOM.yml (generic fields), its RUNS.yml (what the Machine Room
// boots), and capitalized files for its other sections (SHOT.yml, how its picture is made).
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse, parseDocument } from "yaml";
import { loadCatalog } from "@wwsff/catalog/node";

const HERE = dirname(new URL(import.meta.url).pathname);
export const ROOMS = join(HERE, "..", "machine-room");

/** The catalog's style: one line each, `{ maps }` padded, `[sequences]` not; prose left alone. */
export const catalogText = (doc) =>
	doc
		.toString({ lineWidth: 0, flowCollectionPadding: true })
		.split("\n")
		.map((line) => (/^\s*(-\s+)?(title|name|description|about|intro):/.test(line) ? line : line.replace(/\[ ([^[\]]*?) \]/g, "[$1]")))
		.join("\n");

/** Every entry's room directory, by id. */
export function roomDirs() {
	const out = new Map();
	const walk = (dir) => {
		for (const name of readdirSync(dir).sort()) {
			const path = join(dir, name);
			if (!statSync(path).isDirectory()) continue;
			const room = join(path, "ROOM.yml");
			if (existsSync(room)) {
				const r = parse(readFileSync(room, "utf8")) ?? {};
				if (r.type === "room" && r.id) out.set(r.id, path);
			}
			walk(path);
		}
	};
	walk(ROOMS);
	return out;
}

/** The catalog, as the page sees it: every entry with its defaults applied. */
export const roomsCatalog = () => loadCatalog([ROOMS]);

/** Read a file of a room, parsed, or undefined. */
export function readRoomFile(dir, name) {
	const p = join(dir, name);
	return existsSync(p) ? parse(readFileSync(p, "utf8")) : undefined;
}

/** Edit a file of a room in place, comments kept: `fn(doc)` returns whether it changed anything. */
export function editRoomFile(dir, name, fn, header) {
	const p = join(dir, name);
	const doc = existsSync(p) ? parseDocument(readFileSync(p, "utf8")) : parseDocument(`${header ? `# ${header}\n\n` : ""}{}\n`);
	if (!fn(doc)) return false;
	mkdirSync(dir, { recursive: true });
	writeFileSync(p, catalogText(doc));
	return true;
}
