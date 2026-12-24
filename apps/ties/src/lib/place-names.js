/**
 * What each part of a machine page is called. `name` is its title, on its row in the outline: a few
 * plain words, in title case, that mean something to a person who has never seen the page.
 * `shortName`, if it has one, is for where room is tight: a slice of a pie, a button in a panel or
 * a toolbar; without one those use the name. What a part is for goes in its hint, never its name.
 * By id, without the machine's prefix; `group` puts it in another of the menu's groups than the
 * page did. scripts/pie-audit.mjs checks what the menus show.
 * @type {Record<string, { name: string, shortName?: string, group?: string }>}
 */
const NAMES = {
	'guide-room': { name: 'How to Use' },
	'guide-workbench': { name: 'NeWS Workstation', shortName: 'Workstation' },
	'guide-hyperlook': { name: 'HyperLook and SimCity', shortName: 'HyperLook' },
	guide: { name: 'Sketchpad Guide', shortName: 'Guide' },
	videos: { name: 'Videos' },
	pies: { name: 'Pie Menus' },
	about: { name: 'About', group: 'guides' },
	viewer: { name: 'Web Viewer', group: 'guides' },
	prefs: { name: 'Preferences' },
	config: { name: 'Settings', group: 'page' },
	keys: { name: 'Keyboard' },
	screen: { name: 'Options' },
	run: { name: 'Speed' },
	disk: { name: 'Disk' },
	disks: { name: 'Disks' },
	sound: { name: 'Sound' },
	console: { name: 'Console' },
	tty: { name: 'Teletype' },
	tape: { name: 'Record', group: 'save' },
	snaps: { name: 'Snapshots', group: 'save' },
	net: { name: 'Network', group: 'machine' },
	serial: { name: 'Terminal A', group: 'machine' },
	'serial-b': { name: 'Terminal B', group: 'machine' },
	sunos: { name: 'SunOS Processes', shortName: 'Processes' },
	jobs: { name: 'Jobs' },
	memory: { name: 'Memory' },
	mem: { name: 'Memory' },
	map: { name: 'Memory Map' },
	cpu: { name: 'Processor' },
	regs: { name: 'Front Panel' },
	io: { name: 'Inputs' },
	korz: { name: 'Emulator' },
	debug: { name: 'Emulator' },
	lisps: { name: 'Lisp Data' },
	rings: { name: 'Drawing Data' },
	dance: { name: 'Music', group: 'machine' },
	simcity: { name: 'SimCity Commands', shortName: 'SimCity' },
	programs: { name: 'Commands' },
	game: { name: 'History', group: 'guides' },
	play: { name: 'Play' },
	angel: { name: 'Game Helper' },
	zork: { name: 'Zork Dashboard', shortName: 'Dashboard' },
	'zork-map': { name: 'Zork Map', shortName: 'Map' },
	duel: { name: 'Lisp Duel' },
	engelbart: { name: 'Engelbart Mouse and Keyset', shortName: 'Keyset' }
};

/** @param {string} id */
const plain = (id) => NAMES[id.replace(/^(sparc|apple|pdp10|pdp7|sketchpad|micropolis|snap-micropolis|snap)-/, '')];

/** A place's title: the `name` this page gives it, its name here, else its heading up to a colon ("Guide: Self" is Self). @param {{ id: string, title: string, name?: string }} p */
export function placeName(p) {
	if (p.name) return p.name;
	const known = plain(p.id)?.name;
	if (known) return known;
	const guide = /^Guide: (.*)$/.exec(p.title);
	return guide ? guide[1] : p.title.split(':')[0];
}

/** What a pie, a button or a toolbar calls a place: its short name, or its name when it has none. @param {{ id: string, title: string, name?: string, shortName?: string }} p */
export const placeShortName = (p) => p.shortName ?? p.name ?? plain(p.id)?.shortName ?? placeName(p);

/** The menu's group for a place. @param {{ id: string, group: string }} p */
export const placeGroup = (p) => plain(p.id)?.group ?? p.group;
