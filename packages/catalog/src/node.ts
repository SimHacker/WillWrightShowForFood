/**
 * Catalog files from the file system: every `catalog.yml` (or `.yaml`, `.json`) under the
 * given directories, skipping node_modules, dist, build and dot directories. Sources are paths
 * relative to `base`, so problems name the file.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { parse } from "yaml";
import { Catalog } from "./catalog.js";
import { roomsFrom, ROOM_FILE } from "./rooms.js";

const NAMES = new Set(["catalog.yml", "catalog.yaml", "catalog.json"]);
const SKIP = new Set(["node_modules", "dist", "build", ".svelte-kit"]);

/** Every catalog file under the directories, in a stable order. */
export function findCatalogFiles(dirs: readonly string[]): string[] {
	const out: string[] = [];
	const walk = (dir: string) => {
		let names: string[];
		try {
			names = readdirSync(dir).sort();
		} catch {
			return;
		}
		for (const name of names) {
			if (name.startsWith(".") || SKIP.has(name)) continue;
			const path = join(dir, name);
			let isDir = false;
			try {
				isDir = statSync(path).isDirectory();
			} catch {
				continue;
			}
			if (isDir) walk(path);
			else if (NAMES.has(name)) out.push(path);
		}
	};
	for (const d of dirs) walk(d);
	return out;
}

/** Load the files into a catalog (a new one unless given). A file that won't parse is a problem. */
export function loadCatalogFiles(files: readonly string[], { base = process.cwd(), catalog = new Catalog() } = {}): Catalog {
	for (const file of files) {
		const source = relative(base, file);
		try {
			catalog.add(parse(readFileSync(file, "utf8")), source);
		} catch (e) {
			catalog.problems.push({ source, message: e instanceof Error ? e.message : String(e) });
		}
	}
	return catalog;
}

/**
 * Every tree of rooms under the directories (rooms.ts): a directory with a ROOM.yml whose parent
 * has none is a tree's top. Each comes back with its files, by path from that top.
 */
export function findRoomTrees(dirs: readonly string[]): { top: string; files: Record<string, string> }[] {
	const out: { top: string; files: Record<string, string> }[] = [];
	const read = (top: string, dir: string, files: Record<string, string>) => {
		for (const name of readdirSync(dir).sort()) {
			if (name.startsWith(".") || SKIP.has(name)) continue;
			const path = join(dir, name);
			if (statSync(path).isDirectory()) read(top, path, files);
			else if (name.endsWith(".yml")) files[relative(top, path)] = readFileSync(path, "utf8");
		}
	};
	const walk = (dir: string, inRoom: boolean) => {
		let names: string[];
		try {
			names = readdirSync(dir).sort();
		} catch {
			return;
		}
		const isRoom = names.includes(ROOM_FILE);
		if (isRoom && !inRoom) {
			const files: Record<string, string> = {};
			read(dir, dir, files);
			out.push({ top: dir, files });
			return;
		}
		for (const name of names) {
			if (name.startsWith(".") || SKIP.has(name)) continue;
			const path = join(dir, name);
			try {
				if (statSync(path).isDirectory()) walk(path, isRoom);
			} catch {}
		}
	};
	for (const d of dirs) walk(d, false);
	return out;
}

/** Find and load every catalog file and every tree of rooms under the directories. */
export function loadCatalog(dirs: readonly string[], options: { base?: string; catalog?: Catalog } = {}): Catalog {
	const catalog = loadCatalogFiles(findCatalogFiles(dirs), options);
	for (const { files } of findRoomTrees(dirs)) roomsFrom(files, catalog);
	return catalog;
}
