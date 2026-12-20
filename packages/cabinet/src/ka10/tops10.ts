import type { Ka10Rung } from "./bus.js";
import { Cty, Rp10 } from "./devices.js";
import { Ka10Halves } from "./halves.js";
import type { RungName } from "./its.js";
import { Ka10 } from "./ka10.js";
import type { MemoryStore } from "../save/store.js";
import { type Ka10Box, loadKa10, saveKa10 } from "./snapshot.js";

/**
 * TOPS-10 6.03 as SIMH's `pdp10-ka` runs it (packages/cabinet/tops10/run.ini): a 256K KA10
 * with DEC's relocation pair, not MIT's pager, the console and the RP10 with four RP03 packs.
 * The DC10's lines, the printer and the tapes are not here; the monitor runs without them.
 */
export class Tops10Machine {
	readonly cpu: Ka10Rung;
	readonly cty: Cty;
	readonly dp: Rp10;
	output = "";

	constructor(opts: { rung?: RungName; shared?: boolean; print?: (ch: number) => void } = {}) {
		const o = { memWords: 256 * 1024, its: false, mpx: false, shared: !!opts.shared };
		this.cpu = opts.rung === "halves" ? new Ka10Halves(o) : new Ka10(o);
		this.cty = new Cty(this.cpu, (ch) => {
			this.output += String.fromCharCode(ch);
			opts.print?.(ch);
		});
		this.dp = new Rp10(this.cpu);
	}

	/** `boot dpa`: reset everything, then start the bootstrap on unit 0's sectors 4 to 7. */
	boot(): void {
		this.cpu.reset();
		this.dp.boot(0);
	}

	get cycles(): number {
		return this.cpu.instructions;
	}

	private get box(): Ka10Box {
		const { cpu, cty, dp } = this;
		return { machine: "tops10", cpu, devices: { cty, dp }, dp, units: [cpu.rtc, cpu.qua, cty.out, cty.inp, ...dp.units] };
	}

	/** Between runs. The packs must keep their writes apart (`WrittenPack`). */
	saveSnapshot(store: MemoryStore, id = "tops10"): void {
		saveKa10(store, this.box, id);
	}

	/** Into a machine with the same packs attached. */
	loadSnapshot(store: MemoryStore): void {
		loadKa10(store, this.box);
	}
}
