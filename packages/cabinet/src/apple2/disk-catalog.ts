/**
 * The Apple apps of disks/apple2/APPS.yml as catalog entries, one per app, for
 * @wwsff/catalog's `add`. An app names its disks, what goes in each drive to start, and the
 * moves a player makes mid-program; the page reads the app itself through `apps`.
 */

export const DISK_IMAGE = /\.(dsk|do|po|nib|woz|2mg|hdv)$/i;

/** The catalog picture of an app that has none of its own (apps/ties/static/pictures/SOURCES.yml). */
export const APPLE2_PICTURE = "/pictures/apple2-badge.jpg";

export interface AppDisk {
	/** A DISKS.yml path. */
	file: string;
	/** What the disk is for, in the words a player would use. */
	label: string;
	/** Goes in with the write-protect tab on, as copy protection that checks for it needs. */
	write_protected?: boolean;
}

export interface AppStart {
	label: string;
	/** Disk ids for drive 1 and drive 2. */
	drives: string[];
	/** The hard disk's disk id, an .hdv. The Apple boots from it before the drives. */
	hard?: string;
	/** Disks to use instead of the ones the actions name, after this start: { house: rob-house }. */
	use?: Record<string, string>;
	/** An action the screen angel makes by itself wherever its state offers it: a menu disk's game. */
	pick?: string;
	/** The Apple this start needs; without it, the Apple stays as it is. */
	machine?: "apple2plus" | "apple2e";
}

export interface AppAction {
	label: string;
	/** The screen text that asks for this move, copied from the screen. */
	prompt?: string;
	/** Disk ids by drive: { drive1: "house" }. */
	insert?: Record<string, string>;
	/** Typed after the disks go in. */
	keys?: string;
}

export interface AppleApp {
	id: string;
	title: string;
	path: string;
	description?: string;
	/** An image of it, by URL: a screen of the program. Absent, the Apple ]['s badge. */
	picture?: string;
	order?: number;
	/** A markdown guide, by its path from the repo root. */
	guide?: string;
	/** A screen angel's ANGEL.yml, by its path from the repo root. */
	angel?: string;
	/** The page's About node for the app, by its id (apps/ties/src/lib/game-about.js). */
	about?: string;
	/** The speed a start boots at, as the speed slider's: 1 is a real Apple, 100 is MAX. Absent, it stays as it was. */
	speed?: number;
	/**
	 * A motherboard character ROM, by its path under disks/apple2. Absent, the emulator
	 * uses the ][+ generator. 64 glyphs, 8 bytes each, low 7 bits, bit 0 at the left.
	 */
	chargen?: string;
	tags?: Record<string, unknown>;
	/** false: not working yet; its entry and disks are listed only with ?all. */
	enabled?: boolean;
	profile?: string;
	/**
	 * The music seed: the 15 bytes the cabinet's panel at `$C041`–`$C04F` holds at the start, as
	 * 30 hex digits, `$C041` first. They twist the dance (switchWord, twist in dance.ts). With a
	 * seed, the music does not follow the Apple's prompts unless the person turns that back on.
	 */
	panel?: string;
	/** How many drives the app uses, 1 or 2; the panel offers only those. 2 by default. */
	drives?: number;
	disks: Record<string, AppDisk>;
	starts: AppStart[];
	actions?: AppAction[];
	people?: { bridge: string; disks: string[] };
}

export interface AppEntries {
	apps: AppleApp[];
	entries: Record<string, unknown>[];
	/** Disk ids that name no disk, files DISKS.yml does not list. */
	problems: string[];
}

/** The drive index an action's `drive1` / `drive2` key names: 0 or 1. */
export const driveIndex = (key: string) => Number(key.replace(/^drive/, "")) - 1;

export function appEntries(catalog: { apps?: AppleApp[] }, disks: { disks?: { file: string }[] }): AppEntries {
	const listed = new Set((disks.disks ?? []).map((d) => d.file));
	const apps = catalog.apps ?? [];
	const entries: Record<string, unknown>[] = [];
	const problems: string[] = [];
	for (const app of apps) {
		const need = (id: string, where: string) => {
			if (!app.disks[id]) problems.push(`${app.id}: ${where} names no disk ${id}`);
		};
		for (const [id, d] of Object.entries(app.disks)) if (!listed.has(d.file)) problems.push(`${app.id}: ${id} is ${d.file}, not in DISKS.yml`);
		if (!app.starts?.length) problems.push(`${app.id}: no start`);
		if (app.panel !== undefined && !/^[0-9a-f]{30}$/i.test(String(app.panel))) problems.push(`${app.id}: panel is not 30 hex digits, quoted`);
		for (const s of app.starts ?? []) {
			for (const id of s.drives) need(id, `start ${s.label}`);
			if (s.hard) need(s.hard, `start ${s.label}`);
			for (const [from, to] of Object.entries(s.use ?? {})) {
				need(from, `start ${s.label}`);
				need(to, `start ${s.label}`);
			}
			if (s.machine && !["apple2plus", "apple2e"].includes(s.machine)) problems.push(`${app.id}: start ${s.label} names no Apple ${s.machine}`);
			if (s.pick && !app.actions?.some((a) => a.label === s.pick)) problems.push(`${app.id}: start ${s.label} picks no action ${s.pick}`);
		}
		for (const a of app.actions ?? []) {
			for (const [drive, id] of Object.entries(a.insert ?? {})) {
				if (![0, 1].includes(driveIndex(drive))) problems.push(`${app.id}: action ${a.label} names ${drive}`);
				need(id, `action ${a.label}`);
			}
		}
		for (const id of app.people?.disks ?? []) need(id, "people");
		const entry: Record<string, unknown> = {
			id: `apple2:${app.id}`,
			title: app.title,
			path: app.path,
			tags: { machine: "apple2", ...app.tags },
			runs: { machine: "apple2", app: app.id, ...(app.profile && { profile: app.profile }) },
		};
		entry.picture = app.picture ?? APPLE2_PICTURE;
		if (app.description) entry.description = app.description;
		if (typeof app.order === "number") entry.order = app.order;
		if (typeof app.guide === "string") entry.guide = app.guide;
		if (app.enabled === false) entry.enabled = false;
		entries.push(entry);
	}
	return { apps, entries, problems };
}
