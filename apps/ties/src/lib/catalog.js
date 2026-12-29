/**
 * The catalog the page browses (packages/cabinet/CARTRIDGES.md §7a): the tree of rooms under
 * packages/cabinet/machine-room/, and an entry per Apple app in APPS.yml. Only the entries load with the
 * page; a disk image is a URL fetched when it goes in a drive, and each machine is imported
 * when an entry needs it (machines.js).
 */
import { load as loadYaml } from 'js-yaml';
import { Catalog, roomsFrom } from '@wwsff/catalog';
import { appEntries } from '@wwsff/cabinet/disk-catalog';
import disksYaml from '../../../../packages/cabinet/disks/apple2/DISKS.yml?raw';
import appsYaml from '../../../../packages/cabinet/disks/apple2/APPS.yml?raw';
import picturesYaml from '../../static/pictures/SOURCES.yml?raw';

/** Where the catalog is served; an entry's URL is this plus its path. */
export const CATALOG_BASE = '/machine/';

// The catalog's tree of rooms (packages/catalog/src/rooms.ts, after MOOLLM's room skill): a
// directory for every folder and every entry, its ROOM.yml and RUNS.yml and section files.
const ROOMS = '../../../../packages/cabinet/machine-room/';
const roomFiles = import.meta.glob(['../../../../packages/cabinet/machine-room/**/*.yml'], {
	query: '?raw',
	import: 'default',
	eager: true
});

const DISK_ROOT = '../../../../packages/cabinet/disks/apple2/';
const roms = import.meta.glob(['../../../../packages/cabinet/disks/apple2/**/*.{rom,bin}'], {
	query: '?url',
	import: 'default'
});
const images = import.meta.glob(['../../../../packages/cabinet/disks/apple2/**/*.{dsk,do,po,nib,woz,2mg,hdv}'], {
	query: '?url',
	import: 'default'
});

/** @param {string} path */
const sourceOf = (path) => path.replace(/^(\.\.\/)+/, '');

const built = appEntries(
	/** @type {any} */ (loadYaml(appsYaml)),
	/** @type {any} */ (loadYaml(disksYaml))
);

function build() {
	const catalog = new Catalog();
	try {
		roomsFrom(Object.fromEntries(Object.entries(roomFiles).map(([path, text]) => [path.slice(ROOMS.length), /** @type {string} */ (text)])), catalog);
	} catch (e) {
		catalog.problems.push({ source: 'packages/cabinet/machine-room', message: e instanceof Error ? e.message : String(e) });
	}
	catalog.add({ entries: built.entries }, 'packages/cabinet/disks/apple2/APPS.yml');
	for (const message of built.problems) catalog.problems.push({ source: 'packages/cabinet/disks/apple2/APPS.yml', message });
	return catalog;
}

export const catalog = build();

/** A room for one of the cats (tagged topic: cat), which runs on no machine. @param {import('@wwsff/catalog').Entry | undefined} entry */
const isCat = (entry) => [entry?.tags?.topic ?? []].flat().includes('cat');

/**
 * How a runnable entry starts, shown before its title wherever it is listed (CARTRIDGES.md):
 * resumed from a snapshot, or booted from power on. A cat, which runs on nothing, gets a cat. A
 * container has none.
 * @param {import('@wwsff/catalog').Entry | undefined} entry
 * @returns {{ glyph: string, says: string } | null}
 */
export function startOf(entry) {
	if (!entry?.runs) return isCat(entry) ? { glyph: '🐈', says: 'a cat' } : null;
	return entry.runs.snapshot ? { glyph: '📸', says: 'resumes a snapshot' } : { glyph: '🥾', says: 'boots from power on' };
}

/** @typedef {import('@wwsff/cabinet/disk-catalog').AppleApp} AppleApp */

/** The Apple apps by id. */
export const appleApps = new Map(built.apps.map((a) => [a.id, a]));

/** The URL of a disk image, by its DISKS.yml path, fetched only when asked. */
export async function diskUrl(/** @type {string} */ file) {
	const load = images[DISK_ROOT + file];
	if (!load) throw new Error(`no disk image ${file}`);
	return String(await load());
}

/** The URL of a cartridge character ROM, by its path under disks/apple2. */
export async function chargenUrl(/** @type {string} */ file) {
	const load = roms[DISK_ROOT + file];
	if (!load) throw new Error(`no character ROM ${file}`);
	return String(await load());
}

/**
 * Every app's disks as MicroM8.svelte lists them, named by app and label. A disabled app's
 * disks are still here, for ?disk= links; the menu leaves them out unless the URL has ?all.
 * @type {{ name: string, label: string, profile: string, enabled: boolean, url: () => Promise<string> }[]}
 */
export const appleDisks = built.apps.flatMap((app) =>
	Object.values(app.disks).map((d) => ({
		name: d.file,
		label: `${app.title}: ${d.label}`,
		profile: app.profile ?? '',
		enabled: app.enabled !== false,
		url: () => diskUrl(d.file)
	}))
);

/** The shared collection's groups, by the folder under disks/apple2/collection/. */
const GROUPS = {
	'scott-adams': 'Scott Adams',
	infocom: 'Infocom',
	'microsoft-adventure': 'Microsoft',
	arcade: 'Arcade',
	classics: 'Classics'
};

/**
 * The shared collection (DISKS.yml rows under collection/ with a title): every Apple
 * configuration's disk menu offers these after its own disks.
 * @type {{ name: string, label: string, group: string, note: string, url: () => Promise<string> }[]}
 */
export const collectionDisks = /** @type {{ file: string, title?: string, note?: string }[]} */ (
	/** @type {any} */ (loadYaml(disksYaml)).disks ?? []
)
	.filter((d) => d.title && d.file.startsWith('collection/'))
	.map((d) => {
		const folder = d.file.split('/')[1] ?? '';
		return {
			name: d.file,
			label: String(d.title),
			group: GROUPS[/** @type {keyof typeof GROUPS} */ (folder)] ?? folder,
			note: d.note ?? '',
			url: () => diskUrl(d.file)
		};
	});

/** The entry that runs an Apple app. */
export function entryForApp(/** @type {string} */ id) {
	return catalog.entry(`apple2:${id}`);
}

/** The entry that runs a PDP-7 program, by its id in cabinet-programs.js. */
export function entryForProgram(/** @type {string} */ id) {
	return catalog.entries.find((e) => e.runs?.machine === 'pdp7' && e.runs.program === id);
}

const pictureSources = /** @type {Record<string, { by?: string, licence?: string, source?: string }>} */ (loadYaml(picturesYaml) ?? {});
/** Who took a machine's picture under /pictures/, and its licence, for its caption; null for a screen. @param {string} url */
export function pictureCredit(url) {
	const s = url.startsWith('/pictures/') ? pictureSources[url.slice(10).split('?')[0]] : undefined;
	return s?.by ? { says: `Photo: ${s.by}, ${s.licence}`, source: s.source ?? '' } : null;
}
