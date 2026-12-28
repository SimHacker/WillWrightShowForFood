/**
 * Collections from the file system. `readSpaceCraft(dir, coverUrl)` reads one of SpaceCraft's
 * collection folders; `coverUrl(id)` says where the page will find an item's cover, since the
 * covers are served, not read.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spacecraftCollection, type SpaceCraftItem } from "./sources/spacecraft.js";
import type { Collection } from "./things.js";

export function readSpaceCraft(dir: string, coverUrl: (id: string) => string = (id) => `items/${id}/cover.jpg`): Collection {
	const metaPath = join(dir, "collection.json");
	const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, "utf8")) : {};
	const itemsDir = join(dir, "items");
	const items: { item: SpaceCraftItem; cover?: string }[] = [];
	for (const id of existsSync(itemsDir) ? readdirSync(itemsDir).sort() : []) {
		const file = join(itemsDir, id, "item.json");
		if (!existsSync(file)) continue;
		const item = { id, ...JSON.parse(readFileSync(file, "utf8")) } as SpaceCraftItem;
		items.push({ item, ...(existsSync(join(itemsDir, id, "cover.jpg")) ? { cover: coverUrl(id) } : {}) });
	}
	return spacecraftCollection({ id: meta.id ?? dir.split("/").pop() ?? "spacecraft", title: meta.title, description: meta.description }, items);
}
