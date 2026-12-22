/**
 * What each part of a machine page is called in the pie menus: one or two plain words that mean
 * something to a person who has never seen the page. The outline's own headings can say more.
 * By id, without the machine's prefix; `group` puts it in another of the menu's groups than the
 * page did.
 * @type {Record<string, { label: string, group?: string }>}
 */
const NAMES = {
	'guide-room': { label: 'How to use' },
	pies: { label: 'Pie menus' },
	about: { label: 'About', group: 'guides' },
	viewer: { label: 'Web viewer', group: 'guides' },
	prefs: { label: 'Preferences' },
	config: { label: 'Settings', group: 'page' },
	keys: { label: 'Keyboard' },
	screen: { label: 'Options' },
	run: { label: 'Speed' },
	disk: { label: 'Disk' },
	disks: { label: 'Disks' },
	sound: { label: 'Sound' },
	console: { label: 'Console' },
	tty: { label: 'Teletype' },
	tape: { label: 'Record', group: 'save' },
	snaps: { label: 'Snapshots', group: 'save' },
	net: { label: 'Network', group: 'machine' },
	serial: { label: 'Terminal A', group: 'machine' },
	'serial-b': { label: 'Terminal B', group: 'machine' },
	sunos: { label: 'Processes' },
	jobs: { label: 'Jobs' },
	memory: { label: 'Memory' },
	mem: { label: 'Memory' },
	map: { label: 'Memory map' },
	cpu: { label: 'Processor' },
	regs: { label: 'Front panel' },
	io: { label: 'Inputs' },
	korz: { label: 'Emulator' },
	debug: { label: 'Emulator' },
	lisps: { label: 'Lisp data' },
	rings: { label: 'Drawing data' },
	dance: { label: 'Music', group: 'machine' },
	simcity: { label: 'SimCity\ncommands' },
	programs: { label: 'Commands' },
	game: { label: 'History', group: 'guides' },
	play: { label: 'Play' },
	angel: { label: 'Game helper' },
	zork: { label: 'Dashboard' },
	'zork-map': { label: 'Map' },
	duel: { label: 'Lisp duel' }
};

/** @param {string} id */
const plain = (id) => NAMES[id.replace(/^(sparc|apple|pdp10|pdp7)-/, '')];

/** The menu's name for a place: its plain one, else its heading up to a colon ("Guide: Self" is Self). @param {{ id: string, title: string }} p */
export function placeName(p) {
	const known = plain(p.id)?.label;
	if (known) return known;
	const guide = /^Guide: (.*)$/.exec(p.title);
	return guide ? guide[1] : p.title.split(':')[0];
}

/** The menu's group for a place. @param {{ id: string, group: string }} p */
export const placeGroup = (p) => plain(p.id)?.group ?? p.group;
