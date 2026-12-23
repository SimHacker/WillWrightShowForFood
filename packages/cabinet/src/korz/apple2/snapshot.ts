import { parse } from "yaml";
import type { M6502, M6502State } from "../../m6502/m6502.js";
import { MemoryStore } from "../../save/store.js";
import { toYaml } from "../../save/yaml.js";
import { Korz6502 } from "../m6502.js";
import { Apple2e, type Apple2eState } from "./iie.js";
import type { DiskII, DiskIIState } from "./disk2.js";
import type { Apple2Plus, Apple2PlusState } from "./plus.js";
import type { Mockingboard, MockingboardState } from "./mockingboard.js";
import { type HardDisk, type HardDiskState, packWritten, unpackWritten } from "./hard.js";
import type { Videx } from "./videx.js";

export type AppleSnapshot = {
	format: "snapshot";
	version: 1;
	id: string;
	requires: { cpu: "6502"; machine: "apple2plus" } | { cpu: "65c02"; machine: "apple2e" };
	cycles: number;
};

/** What an Apple shows a snapshot: the board, its 6502, and the cards it has. */
export type AppleBox = { board: Apple2Plus; cpu: M6502; disk: DiskII | null; videx: Videx | null; mockingboard?: Mockingboard | null; hard?: HardDisk | null };

const CPU = "cpus/6502/state.yml";
const BOARD = "board/state.yml";
const RAM = "board/ram.bin";
const AUX = "board/aux.bin";
const AUX_LANGUAGE = "devices/language/aux.yml";
const AUX_LANGUAGE_RAM = "devices/language/aux.bin";
const LANGUAGE = "devices/language/state.yml";
const LANGUAGE_RAM = "devices/language/ram.bin";
const DISK = "devices/disk2/state.yml";
const VIDEX = "devices/videx/state.yml";
const VIDEX_RAM = "devices/videx/ram.bin";
const MOCKINGBOARD = "devices/mockingboard/state.yml";
const HARD = "devices/hard/state.yml";
const HARD_WRITTEN = "devices/hard/written.bin";
const disk = (n: number): { dos: string; nibbles: string } => ({ dos: `devices/disk2/drive${n}.dsk`, nibbles: `devices/disk2/drive${n}.nib` });
const loadedDrives = (s: DiskIIState): number[] => s.drives.flatMap((d, i) => (d.loaded ? [i + 1] : []));

/**
 * Save an Apple between instructions: the 6502, the board's RAM and switches, the language
 * card, the Disk II with both disks as they are now, the Videx and the Mockingboard. The ROMs are not saved;
 * loading wants a board built with the same ones.
 */
export function saveApple(store: MemoryStore, box: AppleBox, id: string): void {
	const { board, cpu } = box;
	const snap: AppleSnapshot = { format: "snapshot", version: 1, id, requires: board instanceof Apple2e ? { cpu: "65c02", machine: "apple2e" } : { cpu: "6502", machine: "apple2plus" }, cycles: board.cycles };
	store.put("SNAPSHOT.yml", toYaml(snap));
	store.put(CPU, toYaml(cpu.state()));
	store.put(BOARD, toYaml(board.state()));
	store.put(RAM, board.ram);
	if (board instanceof Apple2e) {
		store.put(AUX, board.aux);
		store.put(AUX_LANGUAGE, toYaml(board.auxLanguage.state()));
		store.put(AUX_LANGUAGE_RAM, board.auxLanguage.bytes());
	}
	if (board.language) {
		store.put(LANGUAGE, toYaml(board.language.state()));
		store.put(LANGUAGE_RAM, board.language.bytes());
	}
	if (box.disk) {
		const { state, images } = box.disk.state();
		store.put(DISK, toYaml(state));
		const drives = loadedDrives(state);
		images.forEach((image, i) => {
			store.put(disk(drives[i]!).dos, image.dos);
			store.put(disk(drives[i]!).nibbles, image.tracks);
		});
	}
	if (box.videx) {
		store.put(VIDEX, toYaml(box.videx.state()));
		store.put(VIDEX_RAM, box.videx.ram);
	}
	if (box.mockingboard) store.put(MOCKINGBOARD, toYaml(box.mockingboard.state()));
	if (box.hard) {
		store.put(HARD, toYaml(box.hard.state()));
		store.put(HARD_WRITTEN, packWritten(box.hard.image.written));
	}
}

const need = (store: MemoryStore, path: string): Uint8Array => {
	const bytes = store.get(path);
	if (!bytes) throw new Error(`snapshot has no ${path}`);
	return bytes;
};

/** Which Apple a snapshot is of, or null when it isn't one. */
export function appleOf(store: MemoryStore): "apple2plus" | "apple2e" | null {
	const machine = store.has("SNAPSHOT.yml") ? (parse(store.text("SNAPSHOT.yml")) as AppleSnapshot | null)?.requires?.machine : null;
	return machine === "apple2plus" || machine === "apple2e" ? machine : null;
}

/** Load into an Apple built the same way: the same ROMs, and a card wherever the snapshot has one. */
export function loadApple(store: MemoryStore, box: AppleBox): AppleSnapshot {
	const { board, cpu } = box;
	const snap = parse(store.text("SNAPSHOT.yml")) as AppleSnapshot;
	if (snap?.format !== "snapshot" || snap.version !== 1 || (snap.requires?.machine !== "apple2plus" && snap.requires?.machine !== "apple2e")) throw new Error("not an Apple ][+ or //e snapshot");
	const e = board instanceof Apple2e ? board : null;
	if ((snap.requires.machine === "apple2e") !== !!e) throw new Error(`the snapshot is an ${snap.requires.machine}; this board isn't`);
	const aux = e ? { ram: need(store, AUX), state: parse(store.text(AUX_LANGUAGE)), bytes: need(store, AUX_LANGUAGE_RAM) } : null;
	const cpuState = parse(store.text(CPU)) as M6502State;
	const boardState = parse(store.text(BOARD)) as Apple2PlusState;
	const ram = need(store, RAM);
	const language = store.has(LANGUAGE) ? { state: parse(store.text(LANGUAGE)), bytes: need(store, LANGUAGE_RAM) } : null;
	if (language && !board.language) throw new Error("the snapshot has a language card; this board doesn't");
	let diskState: DiskIIState | null = null;
	const images: { dos: Uint8Array; tracks: Uint8Array }[] = [];
	if (store.has(DISK)) {
		if (!box.disk) throw new Error("the snapshot has a Disk II; this board doesn't");
		diskState = parse(store.text(DISK)) as DiskIIState;
		for (const n of loadedDrives(diskState)) images.push({ dos: need(store, disk(n).dos), tracks: need(store, disk(n).nibbles) });
	}
	const videx = store.has(VIDEX) ? { state: parse(store.text(VIDEX)), ram: need(store, VIDEX_RAM) } : null;
	if (videx && !box.videx) throw new Error("the snapshot has a Videx; this board doesn't");
	const hard = store.has(HARD) ? { state: parse(store.text(HARD)) as HardDiskState, written: unpackWritten(need(store, HARD_WRITTEN)) } : null;
	if (hard && !box.hard) throw new Error("the snapshot has a hard disk; this board doesn't");
	const mockingboard = store.has(MOCKINGBOARD) ? (parse(store.text(MOCKINGBOARD)) as MockingboardState) : null;
	if (mockingboard && !box.mockingboard) throw new Error("the snapshot has a Mockingboard; this board doesn't");

	if (e && aux) {
		e.setState(boardState as Apple2eState, ram);
		e.aux.set(aux.ram);
		e.auxLanguage.setState(aux.state, aux.bytes);
	} else board.setState(boardState, ram);
	if (language) board.language!.setState(language.state, language.bytes);
	if (diskState) box.disk!.setState(diskState, images);
	if (videx) box.videx!.setState(videx.state, videx.ram);
	if (mockingboard) box.mockingboard!.setState(mockingboard);
	if (hard) box.hard!.setState(hard.state, hard.written);
	cpu.restore(cpuState);
	board.settle();
	if (cpu instanceof Korz6502) cpu.compiler?.flush();
	return snap;
}
