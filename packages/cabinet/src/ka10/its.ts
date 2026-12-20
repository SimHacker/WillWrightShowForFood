import type { Ka10Rung } from "./bus.js";
import { Cty, PaperTape, PdClock, Rp10, Tk10 } from "./devices.js";
import { Ka10Halves } from "./halves.js";
import { Ka10 } from "./ka10.js";
import type { MemoryStore } from "../save/store.js";
import { type Ka10Box, loadKa10, saveKa10 } from "./snapshot.js";

/** Which engine steps the processor: SIMH's code ported, or the hand-written halves. */
export type RungName = "simh" | "halves";

export function makeRung(rung: RungName, shared = false): Ka10Rung {
	const opts = { memWords: 1024 * 1024, its: true, mpx: true, shared };
	return rung === "halves" ? new Ka10Halves(opts) : new Ka10(opts);
}

/**
 * The ITS machine of the PDP-10/its project's SIMH recipe: a KA10 with MIT's pager and
 * multiplex, the console (TTY 0), the TK10's sixteen lines (TTYs 1 to 16), the paper tape
 * reader and punch, the RP10 and the clock. The network and the displays come later.
 */
export class ItsMachine {
	readonly cpu: Ka10Rung;
	readonly cty: Cty;
	readonly pt: PaperTape;
	readonly dp: Rp10;
	readonly pd: PdClock;
	readonly tk: Tk10;
	output = "";

	/** `print` gets the console's characters, `lineOut` the TK10's, with the line 0–15 (TTY 1–16). */
	/** `shared` puts the halves rung's core in shared memory, where the host allows it. */
	constructor(opts: { rung?: RungName; shared?: boolean; now?: () => Date; print?: (ch: number) => void; lineOut?: (line: number, ch: number) => void } = {}) {
		this.cpu = makeRung(opts.rung ?? "simh", opts.shared);
		this.cty = new Cty(this.cpu, (ch) => {
			this.output += String.fromCharCode(ch);
			opts.print?.(ch);
		});
		this.pt = new PaperTape(this.cpu);
		this.dp = new Rp10(this.cpu);
		this.pd = new PdClock(this.cpu, opts.now);
		this.tk = new Tk10(this.cpu, (line, ch) => opts.lineOut?.(line, ch));
	}

	/** `boot ptr`: reset everything, then load DSKDMP's RIM loader from the tape. */
	bootPtr(): void {
		this.cpu.reset();
		this.pt.boot();
	}

	get cycles(): number {
		return this.cpu.instructions;
	}

	private get box(): Ka10Box {
		const { cpu, cty, pt, dp, pd, tk } = this;
		return { machine: "its", cpu, devices: { cty, tk10: tk, dp, pd }, dp, pt, units: [cpu.rtc, cpu.qua, cty.out, cty.inp, tk.unit, pt.reader, pt.punch, ...dp.units, pd.unit] };
	}

	/** Between runs. The packs must keep their writes apart (`WrittenPack`). */
	saveSnapshot(store: MemoryStore, id = "its"): void {
		saveKa10(store, this.box, id);
	}

	/** Into a machine with the same packs attached. */
	loadSnapshot(store: MemoryStore): void {
		loadKa10(store, this.box);
	}
}
