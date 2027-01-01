/**
 * The machines an entry can run, by the name in its `runs.machine`. Each adapter is imported
 * when an entry first needs it, so browsing the catalog loads no emulator.
 *
 * `fresh` means the machine cannot be swapped for another in a running page: going from one
 * to the other reloads the page, so two emulators never share it. `reboot` means each of its
 * entries starts from a fresh page too: the Apple's drives, cards, memory and microM8's profile
 * outlive a component, and only a load sets them all from the entry.
 * @type {Record<string, { name: string, title: string, fresh: boolean, reboot?: boolean, adapter: () => Promise<{ default: import('svelte').Component<any> }> }>}
 */
export const MACHINES = {
	pdp7: { name: 'pdp7', title: 'PDP-7', fresh: true, adapter: () => import('./machines/Pdp7Machine.svelte') },
	pdp10: { name: 'pdp10', title: 'PDP-10', fresh: true, reboot: true, adapter: () => import('./machines/Pdp10Machine.svelte') },
	apple2: { name: 'apple2', title: 'Apple II', fresh: true, reboot: true, adapter: () => import('./machines/Apple2Machine.svelte') },
	sparc: { name: 'sparc', title: 'SPARCstation', fresh: true, reboot: true, adapter: () => import('./machines/SparcMachine.svelte') },
	sketchpad: { name: 'sketchpad', title: 'Sketchpad page', fresh: false, adapter: () => import('./machines/SketchpadMachine.svelte') },
	micropolis: { name: 'micropolis', title: 'Micropolis page', fresh: false, adapter: () => import('./machines/MicropolisMachine.svelte') },
	// Mounted, the game's own code runs in this page and stays once loaded: going to another
	// machine reloads the page.
	'micropolis-mounted': { name: 'micropolis-mounted', title: 'Micropolis, mounted', fresh: true, adapter: () => import('./machines/MicropolisMachine.svelte') },
	// The Sims' characters dancing: micropolisweb.com/vitamoo/ framed, reached through its port.
	vitamoo: { name: 'vitamoo', title: 'VitaMoo page', fresh: false, adapter: () => import('./machines/VitaMooMachine.svelte') },
	// The base Snap! cartridge; what is plugged into it (runs.with) mounts in the page, so it is fresh,
	// and each entry plugs in its own (Snap! alone, with Micropolis, with VitaMoo), so it reboots.
	snap: { name: 'snap', title: 'Snap!', fresh: true, reboot: true, adapter: () => import('./machines/SnapMachine.svelte') },
	// SqueakJS, Vanessa Freudenberg's Squeak VM: each entry a world of its own (packages/cabinet/squeak/WORLDS.yml).
	// CraftSpace (packages/craftspace): the catalog itself as a space of pictures, arranged by magnets.
	craftspace: { name: 'craftspace', title: 'CraftSpace', fresh: false, adapter: () => import('./machines/CraftSpaceMachine.svelte') },
	squeak: { name: 'squeak', title: 'SqueakJS', fresh: true, reboot: true, adapter: () => import('./machines/SqueakMachine.svelte') },
	// PCjs, Jeff Parsons's IBM PC emulator: an IBM PC AT booting a hard disk built from a folder (apps/ties/PCJS.md).
	pcjs: { name: 'pcjs', title: 'IBM PC', fresh: true, reboot: true, adapter: () => import('./machines/PcjsMachine.svelte') },
	// VirtualC64 as vc64web, Dirk W. Hoffmann's and mithrendal's Commodore 64 emulator: a C64 loading a disk from drive 8 (apps/ties/C64.md).
	// HyperCard stacks, played by HC-Web, Patricia Benedetto's clean-room HyperCard (with Claude), its C99 kernel in WebAssembly (packages/cabinet/HYPERCARD-PLAYER.md).
	hypercard: { name: 'hypercard', title: 'HyperCard', fresh: true, reboot: true, adapter: () => import('./machines/HyperCardMachine.svelte') },
	c64: { name: 'c64', title: 'Commodore 64', fresh: true, reboot: true, adapter: () => import('./machines/C64Machine.svelte') },
	// The Korz NES, the Machine Room's own, on the Korz 6502 in its nes flavor (packages/cabinet/KORZ-NES.md).
	nes: { name: 'nes', title: 'NES', fresh: true, reboot: true, adapter: () => import('./machines/NesMachine.svelte') }
};

/** @param {string | undefined} name */
export const machineFor = (name) => (name ? MACHINES[name] : undefined);
