import { parse } from "yaml";
import { MemoryStore } from "../save/store.js";
import { toYaml } from "../save/yaml.js";
import type { Ka10Rung } from "./bus.js";
import { isWrittenPack, type Ka10DeviceState, type PaperTape, type Rp10 } from "./devices.js";
import type { Unit } from "./events.js";
import type { Ka10State } from "./ka10.js";

const STATE = "cpus/ka10/state.yml";
const CORE = "cpus/ka10/core.bin";
const EVENTS = "events.yml";
const TAPE = "devices/ptr/tape.bin";
const BLOCK_BYTES = 128 * 8;

export type Ka10Snapshot = {
	format: "snapshot";
	version: 1;
	id: string;
	requires: { cpu: "ka10"; machine: string; memWords: number };
	cycles: number;
};

/** A device as a snapshot sees it. */
type Saved = { state(): Ka10DeviceState; setState(s: Ka10DeviceState): void };

/** What a KA10 machine shows a snapshot: every device by name and every unit that can wait on the queue. */
export type Ka10Box = {
	machine: string;
	cpu: Ka10Rung;
	devices: Record<string, Saved>;
	dp: Rp10;
	pt?: PaperTape;
	units: Unit[];
};

const deviceFile = (name: string): string => `devices/${name}/state.yml`;
const packFiles = (unit: number): { list: string; bin: string } => ({ list: `packs/dpa${unit}/written.yml`, bin: `packs/dpa${unit}/written.bin` });

/**
 * Save a machine between runs: the processor's state and core, every device, the event queue in
 * order, the tape in the reader, and the blocks written to each pack. The packs as given are not
 * saved; loading wants the same ones attached.
 */
export function saveKa10(store: MemoryStore, box: Ka10Box, id: string): void {
	const { cpu } = box;
	const snap: Ka10Snapshot = { format: "snapshot", version: 1, id, requires: { cpu: "ka10", machine: box.machine, memWords: cpu.memWords }, cycles: cpu.instructions };
	store.put("SNAPSHOT.yml", toYaml(snap));
	store.put(STATE, toYaml({ ...cpu.state(), memWords: cpu.memWords, core: "core.bin", encoding: "uint64-le" }));
	store.put(CORE, cpu.saveMemory());
	store.put(EVENTS, toYaml({ now: cpu.events.now, queue: cpu.events.save() }));
	for (const [name, dev] of Object.entries(box.devices)) store.put(deviceFile(name), toYaml(dev.state()));
	if (box.pt) {
		store.put(deviceFile("ptr"), toYaml(box.pt.state()));
		const tape = box.pt.mounted;
		if (tape) store.put(TAPE, tape);
	}
	box.dp.units.forEach((u, i) => {
		const pack = u.pack;
		if (!pack) return;
		if (!isWrittenPack(pack)) throw new Error(`dpa${i}'s pack doesn't keep its writes apart, so a snapshot can't save them`);
		const blocks = [...pack.dirty.keys()].sort((a, b) => a - b);
		const bin = new Uint8Array(blocks.length * BLOCK_BYTES);
		const view = new DataView(bin.buffer);
		blocks.forEach((b, n) => pack.dirty.get(b)!.forEach((w, k) => view.setBigUint64(n * BLOCK_BYTES + k * 8, w, true)));
		const f = packFiles(i);
		store.put(f.list, toYaml({ blocks, encoding: "uint64-le", words: 128 }));
		store.put(f.bin, bin);
	});
}

/** Load into a machine built the same way, with the same packs attached. */
export function loadKa10(store: MemoryStore, box: Ka10Box): Ka10Snapshot {
	const { cpu } = box;
	const snap = parse(store.text("SNAPSHOT.yml")) as Ka10Snapshot;
	if (snap?.format !== "snapshot" || snap.version !== 1 || snap.requires?.cpu !== "ka10") throw new Error("not a KA10 snapshot");
	if (snap.requires.machine !== box.machine) throw new Error(`this snapshot is of the ${snap.requires.machine} machine, not ${box.machine}`);
	const doc = parse(store.text(STATE)) as Ka10State & { memWords: number; encoding: string };
	if (doc.encoding !== "uint64-le") throw new Error(`unknown core encoding in ${STATE}`);
	if (doc.memWords !== cpu.memWords) throw new Error(`snapshot core is ${doc.memWords} words, the machine has ${cpu.memWords}`);
	const core = store.get(CORE);
	if (!core || core.byteLength !== cpu.memWords * 8) throw new Error(`${CORE} is missing or the wrong size`);
	const packs = box.dp.units.map((u, i) => {
		const f = packFiles(i);
		if (!store.has(f.list)) return null;
		if (!isWrittenPack(u.pack)) throw new Error(`the snapshot has blocks written to dpa${i}, which has no pack to put them on`);
		const list = parse(store.text(f.list)) as { blocks: number[] };
		const bin = store.get(f.bin) ?? new Uint8Array(0);
		if (bin.byteLength !== list.blocks.length * BLOCK_BYTES) throw new Error(`${f.bin} is the wrong size`);
		return { pack: u.pack, blocks: list.blocks, view: new DataView(bin.buffer, bin.byteOffset, bin.byteLength) };
	});
	const events = parse(store.text(EVENTS)) as { now: number; queue: [string, number][] };
	const known = new Set(box.units.map((u) => u.name));
	const stranger = events.queue.find(([name]) => !known.has(name));
	if (stranger) throw new Error(`the saved event queue has a unit ${stranger[0]} this machine doesn't`);
	const devices = Object.entries(box.devices).map(([name, dev]) => [dev, (parse(store.text(deviceFile(name))) ?? {}) as Ka10DeviceState] as const);
	const ptr = box.pt && store.has(deviceFile("ptr")) ? ((parse(store.text(deviceFile("ptr"))) ?? {}) as Ka10DeviceState) : null;

	// Everything is read and checked; from here on nothing throws.
	cpu.setState(doc);
	cpu.loadMemory(core);
	for (const [dev, s] of devices) dev.setState(s);
	if (box.pt && ptr) box.pt.setState(ptr, store.get(TAPE));
	for (const p of packs) {
		if (!p) continue;
		p.pack.dirty.clear();
		p.blocks.forEach((b, n) => p.pack.dirty.set(b, BigUint64Array.from({ length: 128 }, (_, k) => p.view.getBigUint64(n * BLOCK_BYTES + k * 8, true))));
	}
	cpu.events.restore(events.now, events.queue, box.units);
	return snap;
}
