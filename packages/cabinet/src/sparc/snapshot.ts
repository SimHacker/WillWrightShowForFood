// A sun4c snapshot, in the cabinet's layout (SAVE-FILES.md): SNAPSHOT.yml names the machine, and the
// rest is the state that running it again depends on. The PROM, the frame buffer PROM and the
// disk image are not in it. The machine loads into was built with those, and the blocks the
// machine has written to its disks are here. Each disk's sha1, when the saver knew it, is in
// `requires`: a disk rebuilt under the same name is refused, since the saved kernel's view of
// its file systems would be wrong. A loaded machine runs in lockstep with the one
// that was saved, which the test in snapshot.test.ts checks.

import { unpackZip, packZip } from "../save/zip.js";
import { MemoryStore } from "../save/store.js";
import { toYaml } from "../save/yaml.js";
import { parse } from "yaml";
import { Bwtwo } from "./bwtwo.js";
import { Cgthree } from "./cgthree.js";
import type { EspSaved, LinkSaved } from "./esp.js";
import type { BlockDevice } from "./scsi.js";
import { ScsiCdrom, type CdromSaved } from "./cdrom.js";
import { ScsiDisk } from "./scsi.js";
import type { Sun4c } from "./sun4c.js";

const STATE = "cpus/sparc/state.yml";
const REGS = "cpus/sparc/regs.bin";
const FPREGS = "cpus/sparc/fpregs.bin";
const BOARD = "board/state.yml";
const RAM = "board/ram.bin";
const SEGMAP = "board/segmap.bin";
const PTE = "board/pte.bin";
const NVRAM = "board/nvram.bin";
const TAGS = "board/cache-tags.bin";
const CACHE = "board/cache-data.bin";
const BUSERR = "board/buserr.bin";

export interface SparcSnapshot {
	format: "snapshot";
	version: 1;
	id: string;
	requires: { cpu: "sparc"; model: string; ramWords: number; slots: (string | null)[]; disks: { id: number; blocks: number; sha1?: string }[] };
	cycles: number;
}

/** A disk that keeps the blocks it was asked to write apart from the image, as the page's disk and the harness's disk do. */
interface WrittenDisk {
	writtenBlocks(): ReadonlyMap<number, Uint8Array>;
	setWrittenBlocks(blocks: Iterable<[number, Uint8Array]>): void;
}

function writtenDisk(dev: BlockDevice): WrittenDisk | null {
	const d = dev as BlockDevice & Partial<WrittenDisk>;
	if (typeof d.writtenBlocks === "function" && typeof d.setWrittenBlocks === "function") return d as WrittenDisk;
	return null;
}

function putI32(a: ArrayLike<number>): Uint8Array {
	const out = new Uint8Array(a.length * 4);
	const v = new DataView(out.buffer);
	for (let i = 0; i < a.length; i++) v.setInt32(i * 4, a[i]!, true);
	return out;
}

function getI32(bytes: Uint8Array, into: Int32Array, what: string): void {
	if (bytes.byteLength !== into.byteLength) throw new Error(`${what} is ${bytes.byteLength} bytes, the machine has ${into.byteLength}`);
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	for (let i = 0; i < into.length; i++) into[i] = v.getInt32(i * 4, true);
}

function slotKind(card: Sun4c["sbus"][number]): string | null {
	if (card instanceof Cgthree) return "cgthree";
	if (card instanceof Bwtwo) return "bwtwo";
	if (card) throw new Error("a snapshot can save a cgthree or a bwtwo, and this machine has another card");
	return null;
}

interface FbState {
	kind: string;
	regs: number[];
	irq: boolean;
	due: number;
	dac?: { address: number; rgb: number; readMask: number; blinkMask: number; command: number; control: number };
}

interface EspFile extends Omit<EspSaved, "link"> {
	link: (Omit<LinkSaved, "dataIn" | "dataOut"> & { hasDataIn: boolean; hasDataOut: boolean }) | null;
}

/** The sha1 of each disk's image, by SCSI target, where it is known. */
export type DiskShas = Record<number, string | undefined>;

/** Saves the machine into a snapshot directory. */
export function saveSun4c(store: MemoryStore, m: Sun4c, id: string, shas: DiskShas = {}): void {
	const cpu = m.cpu;
	const disks = m.esp.targets.flatMap((t, id) => (t instanceof ScsiDisk ? [{ id, blocks: t.dev.blocks, ...(shas[id] ? { sha1: shas[id] } : {}) }] : []));
	const snap: SparcSnapshot = {
		format: "snapshot", version: 1, id,
		requires: { cpu: "sparc", model: m.model.name, ramWords: m.ram.length, slots: m.sbus.map(slotKind), disks },
		cycles: cpu.cycles,
	};
	store.put("SNAPSHOT.yml", toYaml(snap));
	store.put(STATE, toYaml(cpu.state()));
	store.put(REGS, putI32(cpu.r));
	store.put(FPREGS, putI32(cpu.f));
	store.put(BOARD, toYaml(m.boardState()));
	store.put(RAM, putI32(m.ram));
	store.put(SEGMAP, m.segmap.slice());
	store.put(PTE, putI32(m.pte));
	store.put(NVRAM, m.nvram.slice());
	store.put(TAGS, putI32(m.cacheTags));
	store.put(CACHE, putI32(m.cacheData));
	store.put(BUSERR, putI32(m.buserr));
	store.put("devices/scc0/state.yml", toYaml(m.scc0.state()));
	store.put("devices/scc1/state.yml", toYaml(m.scc1.state()));
	const esp = m.esp.saveState();
	const link = esp.link;
	const { link: _dropped, ...espRest } = esp;
	void _dropped;
	const file: EspFile = {
		...espRest,
		link: link
			? {
					target: link.target, phase: link.phase, free: link.free, lun: link.lun, identified: link.identified,
					cdb: link.cdb, status: link.status, pos: link.pos, msgIn: link.msgIn, msgPos: link.msgPos,
					resume: link.resume, ackHeld: link.ackHeld, hasDataIn: !!link.dataIn, hasDataOut: !!link.dataOut,
				}
			: null,
	};
	store.put("devices/esp/state.yml", toYaml(file));
	if (link?.dataIn) store.put("devices/esp/data-in.bin", link.dataIn);
	if (link?.dataOut) store.put("devices/esp/data-out.bin", link.dataOut);
	store.put("devices/lance/state.yml", toYaml(m.lance.state()));
	store.put("devices/fdc/state.yml", toYaml(m.fdc.state()));
	const { keyboard, mouse } = m.attached();
	if (keyboard) store.put("devices/keyboard/state.yml", toYaml(keyboard.state()));
	if (mouse) store.put("devices/mouse/state.yml", toYaml(mouse.state()));
	m.sbus.forEach((card, slot) => {
		if (!card) return;
		const fb = card instanceof Cgthree ? card : card instanceof Bwtwo ? card : null;
		if (!fb) return;
		const head: FbState = { kind: slotKind(card)!, regs: [...fb.fbc.regs], irq: fb.fbc.irq, due: fb.fbc.due };
		if (fb instanceof Cgthree) {
			const d = fb.dac;
			head.dac = { address: d.address, rgb: d.rgb, readMask: d.readMask, blinkMask: d.blinkMask, command: d.command, control: d.control };
			store.put(`sbus/${slot}/colors.bin`, d.colors.slice());
			store.put(`sbus/${slot}/overlay.bin`, d.overlay.slice());
			store.put(`sbus/${slot}/vram.bin`, fb.vram.slice());
		} else store.put(`sbus/${slot}/vram.bin`, putI32(fb.vram));
		store.put(`sbus/${slot}/state.yml`, toYaml(head));
	});
	for (const disk of disks) {
		const target = m.esp.targets[disk.id];
		if (!(target instanceof ScsiDisk)) continue;
		store.put(`scsi/${disk.id}/sense.bin`, target.senseBytes());
		if (target.image) store.put(`scsi/${disk.id}/disk.yml`, target.image);
		const over = writtenDisk(target.dev);
		if (!over) throw new Error(`SCSI target ${disk.id} doesn't keep its writes apart, so a snapshot can't save them`);
		const blocks = [...over.writtenBlocks().keys()].sort((a, b) => a - b);
		if (!blocks.length) continue;
		const bin = new Uint8Array(blocks.length * 512);
		blocks.forEach((lba, i) => {
			const b = over.writtenBlocks().get(lba)!;
			if (b.length !== 512) throw new Error(`the block written at ${lba} is ${b.length} bytes, not 512`);
			bin.set(b, i * 512);
		});
		store.put(`scsi/${disk.id}/written.yml`, toYaml({ blocks, bytes: 512 }));
		store.put(`scsi/${disk.id}/written.bin`, bin);
	}
	// A CD drive keeps its state, not its disc: the disc is whatever image the run puts in it.
	m.esp.targets.forEach((t, id) => {
		if (t instanceof ScsiCdrom) store.put(`scsi/${id}/cdrom.yml`, toYaml(t.save()));
	});
}

/** Loads a snapshot into a machine built with the same PROM, the same disks and the same cards. */
export function loadSun4c(store: MemoryStore, m: Sun4c, shas: DiskShas = {}): SparcSnapshot {
	const snap = parse(store.text("SNAPSHOT.yml")) as SparcSnapshot;
	if (snap?.format !== "snapshot" || snap.version !== 1 || snap.requires?.cpu !== "sparc") throw new Error("not a SPARCstation snapshot");
	if (snap.requires.model !== m.model.name) throw new Error(`this snapshot is of ${snap.requires.model}, not ${m.model.name}`);
	if (snap.requires.ramWords !== m.ram.length) throw new Error(`snapshot RAM is ${snap.requires.ramWords} words, the machine has ${m.ram.length}`);
	const slots = m.sbus.map(slotKind);
	if (snap.requires.slots.some((k, i) => k !== slots[i])) throw new Error(`this snapshot's frame buffers are ${snap.requires.slots.join(", ")}, the machine's are ${slots.join(", ")}`);
	// The disks the snapshot was made with must all be here, the same size. A disk in a slot the
	// snapshot had empty is one plugged in since: the machine finds it when it next looks
	// (rc.disks again, as root), as a drive added to a running machine would be.
	const have = m.esp.targets.flatMap((t, id) => (t instanceof ScsiDisk ? [{ id, blocks: t.dev.blocks, disk: t }] : []));
	const missing = snap.requires.disks.some((r) => !have.some((d) => d.id === r.id && d.blocks === r.blocks));
	if (missing) throw new Error("the snapshot's disks are not the disks in this machine");
	for (const d of snap.requires.disks) {
		const sha = shas[d.id];
		if (d.sha1 && sha && d.sha1 !== sha) throw new Error(`the snapshot was made on another image of SCSI target ${d.id}, and needs making again on this one`);
	}
	const { keyboard, mouse } = m.attached();
	if (store.has("devices/keyboard/state.yml") !== !!keyboard) throw new Error(keyboard ? "the snapshot has no keyboard" : "the snapshot has a keyboard and this machine does not");
	if (store.has("devices/mouse/state.yml") !== !!mouse) throw new Error(mouse ? "the snapshot has no mouse" : "the snapshot has a mouse and this machine does not");

	const cpuState = parse(store.text(STATE));
	const board = parse(store.text(BOARD));
	const esp = parse(store.text("devices/esp/state.yml")) as EspFile;
	const linkIn = esp.link?.hasDataIn ? must(store, "devices/esp/data-in.bin") : null;
	const linkOut = esp.link?.hasDataOut ? must(store, "devices/esp/data-out.bin") : null;
	const scc0 = parse(store.text("devices/scc0/state.yml"));
	const scc1 = parse(store.text("devices/scc1/state.yml"));
	const lance = parse(store.text("devices/lance/state.yml"));
	const fdc = parse(store.text("devices/fdc/state.yml"));
	const kbdState = keyboard ? parse(store.text("devices/keyboard/state.yml")) : null;
	const mouseState = mouse ? parse(store.text("devices/mouse/state.yml")) : null;
	const fbs = m.sbus.map((card, slot) => {
		if (!(card instanceof Cgthree || card instanceof Bwtwo)) return null;
		const head = parse(store.text(`sbus/${slot}/state.yml`)) as FbState;
		const vram = must(store, `sbus/${slot}/vram.bin`);
		const colors = card instanceof Cgthree ? must(store, `sbus/${slot}/colors.bin`) : null;
		const overlay = card instanceof Cgthree ? must(store, `sbus/${slot}/overlay.bin`) : null;
		return { card, head, vram, colors, overlay };
	});
	// Only the snapshot's own disks have state in it; a disk plugged in since starts as it is.
	const writes = have.filter((d) => snap.requires.disks.some((r) => r.id === d.id)).map((d) => {
		const sense = must(store, `scsi/${d.id}/sense.bin`);
		const image = store.get(`scsi/${d.id}/disk.yml`) ?? null;
		if (!store.has(`scsi/${d.id}/written.yml`)) return { disk: d.disk, sense, image, blocks: null as number[] | null, bin: null as Uint8Array | null };
		const list = parse(store.text(`scsi/${d.id}/written.yml`)) as { blocks: number[]; bytes: number };
		const bin = must(store, `scsi/${d.id}/written.bin`);
		if (list.bytes !== 512 || bin.byteLength !== list.blocks.length * 512) throw new Error(`scsi/${d.id}/written.bin is the wrong size`);
		const over = writtenDisk(d.disk.dev);
		if (!over) throw new Error(`the snapshot has blocks written to SCSI target ${d.id}, which has nowhere to put them`);
		return { disk: d.disk, sense, image, blocks: list.blocks, bin, over };
	});
	const regs = must(store, REGS);
	const fpregs = must(store, FPREGS);
	const ram = must(store, RAM);
	const segmap = must(store, SEGMAP);
	const pte = must(store, PTE);
	const nvram = must(store, NVRAM);
	const tags = must(store, TAGS);
	const cache = must(store, CACHE);
	const buserr = must(store, BUSERR);
	if (segmap.byteLength !== m.segmap.byteLength) throw new Error(`${SEGMAP} is the wrong size`);
	if (nvram.byteLength !== m.nvram.byteLength) throw new Error(`${NVRAM} is the wrong size`);

	// Everything is read and checked. From here on the machine changes.
	getI32(regs, m.cpu.r, REGS);
	getI32(fpregs, m.cpu.f, FPREGS);
	m.cpu.setState(cpuState);
	getI32(ram, m.ram, RAM);
	m.segmap.set(segmap);
	getI32(pte, m.pte, PTE);
	m.nvram.set(nvram);
	m.repairIdprom();
	getI32(tags, m.cacheTags, TAGS);
	getI32(cache, m.cacheData, CACHE);
	getI32(buserr, m.buserr, BUSERR);
	m.setBoardState(board);
	m.scc0.setState(scc0);
	m.scc1.setState(scc1);
	m.lance.setState(lance);
	m.fdc.setState(fdc);
	const restored: EspSaved = {
		...esp,
		link: esp.link ? { ...esp.link, dataIn: linkIn, dataOut: linkOut } : null,
	};
	m.esp.loadState(restored);
	if (keyboard && kbdState) keyboard.setState(kbdState);
	if (mouse && mouseState) mouse.setState(mouseState);
	for (const fb of fbs) {
		if (!fb) continue;
		fb.card.fbc.regs.set(fb.head.regs);
		fb.card.fbc.irq = fb.head.irq;
		fb.card.fbc.due = fb.head.due;
		if (fb.card instanceof Cgthree && fb.colors && fb.overlay && fb.head.dac) {
			fb.card.vram.set(fb.vram);
			fb.card.dac.colors.set(fb.colors);
			fb.card.dac.overlay.set(fb.overlay);
			const d = fb.head.dac;
			fb.card.dac.address = d.address;
			fb.card.dac.rgb = d.rgb;
			fb.card.dac.readMask = d.readMask;
			fb.card.dac.blinkMask = d.blinkMask;
			fb.card.dac.command = d.command;
			fb.card.dac.control = d.control;
			fb.card.dac.recolor();
		} else if (fb.card instanceof Bwtwo) getI32(fb.vram, fb.card.vram, "video memory");
		fb.card.dirty.fill(1);
	}
	for (const w of writes) {
		w.disk.setSense(w.sense);
		w.disk.image = w.image;
		if (w.blocks && w.bin && "over" in w) {
			w.over.setWrittenBlocks(w.blocks.map((lba, i) => [lba, w.bin!.subarray(i * 512, (i + 1) * 512)] as [number, Uint8Array]));
		}
	}
	// A drive saved with a different disc in it, or none, reads the change as a drive did.
	m.esp.targets.forEach((t, id) => {
		if (t instanceof ScsiCdrom && store.has(`scsi/${id}/cdrom.yml`)) t.load(parse(store.text(`scsi/${id}/cdrom.yml`)) as CdromSaved);
	});
	m.rearm();
	return snap;
}

function must(store: MemoryStore, path: string): Uint8Array {
	const bytes = store.get(path);
	if (!bytes) throw new Error(`snapshot has no ${path}`);
	return bytes;
}

/** The snapshot as one zip. */
export async function saveSun4cZip(m: Sun4c, id: string, shas: DiskShas = {}): Promise<Uint8Array> {
	const store = new MemoryStore();
	saveSun4c(store, m, id, shas);
	return packZip(store, "auto");
}

/** Loads a snapshot zip. */
export async function loadSun4cZip(m: Sun4c, bytes: Uint8Array, shas: DiskShas = {}): Promise<SparcSnapshot> {
	return loadSun4c(await unpackZip(bytes), m, shas);
}
