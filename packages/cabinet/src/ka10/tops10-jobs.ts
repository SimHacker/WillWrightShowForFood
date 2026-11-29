/**
 * TOPS-10's jobs, read out of a running monitor's core through the tables GETTAB serves, as
 * SYSTAT reads them. Location 410 holds the address of NUMTAB, GETTAB's table of tables: each
 * entry has the largest index in its top nine bits and the table's address in its right half, and
 * entry 23 (.GTSLF) is NUMTAB itself, which is how the reader knows it has found it. From 6.03's
 * S.MAC and UUOSYM:
 *
 * - .GTSTS (0), JBTSTS: RUN (the sign bit) the job wants to run; CMWB a command waits for core;
 *   JNA (1B3) the job number is assigned; JLOG (1B15) logged in; the wait code in bits 10–14.
 * - .GTPPN (2), the project-programmer number; .GTPRG (3), the program's name in SIXBIT.
 * - .GTTTY (10), TTYTAB: the job's terminal's DDB, whose first word is its name (CTY, TTY12).
 * - .GTCNF (11), the configuration: item 15 (%CNSJN) has JOBN, the job count with the null job.
 * - .GTWSN (25), the wait codes' names, two SIXBIT letters each, three to a word: RN, TI, SL…
 *   (S.MAC's QUEUES, RWAITS and CODES; the last, ST, is STOP).
 *
 * The monitor changes these as it runs, so every address is checked before it is followed.
 */
import type { Ka10Bus } from "./bus.js";
import { sixbit10 } from "./disasm10.js";

const RH = 0o777777n;
const RUN = 1n << 35n;
const CMWB = 1n << 34n;
const JNA = 1n << 32n;
const JLOG = 1n << 20n;
/** More jobs than a 6.03 monitor could have. */
const MAX_JOBS = 512;

type Gt = { at: number; max: number };

/** Where TOPS-10 keeps its job tables; null before the monitor has set them up. */
export type Tops10JobTable = { sts: Gt; ppn: Gt; prg: Gt; tty: Gt; jobn: number; waits: string[] };

export type Tops10Job = {
	number: number;
	/** [project, programmer], octal as TOPS-10 prints them. */
	ppn: [number, number];
	/** The program run last, which stays named after it exits to the monitor. */
	program: string;
	/** The terminal's name, CTY or TTYn; null if detached. */
	tty: string | null;
	/** SYSTAT's state: ^C stopped at the monitor, CW waiting for core, or the wait code's name (RN, TI, SL, NA…). */
	state: string;
	/** The program is running, not stopped at the monitor's dot. */
	running: boolean;
	loggedIn: boolean;
};

const NUMTAB_AT = 0o410;
const GTSLF = 0o23;

/** The job tables, from NUMTAB; null if location 410 does not lead to a NUMTAB yet. */
export function tops10JobTable(bus: Ka10Bus): Tops10JobTable | null {
	const numtab = Number(bus.examine(NUMTAB_AT) & RH);
	if (numtab === 0 || numtab + GTSLF >= bus.memWords) return null;
	if (Number(bus.examine(numtab + GTSLF) & RH) !== numtab) return null;
	const entry = (n: number): Gt | null => {
		const e = bus.examine(numtab + n);
		const at = Number(e & RH);
		const max = Number(e >> 27n);
		return at === 0 || at + max >= bus.memWords ? null : { at, max };
	};
	const sts = entry(0);
	const ppn = entry(2);
	const prg = entry(3);
	const tty = entry(0o10);
	const cnf = entry(0o11);
	const wsn = entry(0o25);
	if (!sts || !ppn || !prg || !tty || !cnf || cnf.max < 0o15) return null;
	const jobn = Number(bus.examine(cnf.at + 0o15) & RH);
	if (jobn < 2 || jobn > MAX_JOBS || jobn - 1 > Math.min(sts.max, ppn.max, prg.max, tty.max)) return null;
	const waits: string[] = [];
	if (wsn) for (let i = 0; i <= wsn.max; i++) waits.push(...(sixbit10(bus.examine(wsn.at + i)).match(/../g) ?? []));
	while (waits.at(-1) === "  ") waits.pop();
	return { sts, ppn, prg, tty, jobn, waits };
}

/** Every job with its number assigned, in order; the null job, 0, is left out. */
export function tops10Jobs(bus: Ka10Bus, t: Tops10JobTable): Tops10Job[] {
	const jobs: Tops10Job[] = [];
	for (let n = 1; n < t.jobn; n++) {
		const sts = bus.examine(t.sts.at + n);
		if ((sts & JNA) === 0n) continue;
		const ppn = bus.examine(t.ppn.at + n);
		const ddb = Number(bus.examine(t.tty.at + n) & RH);
		const name = ddb && ddb < bus.memWords ? sixbit10(bus.examine(ddb)).trimEnd() : "";
		const code = Number((sts >> 21n) & 0o37n);
		const running = (sts & RUN) !== 0n;
		jobs.push({
			number: n,
			ppn: [Number(ppn >> 18n), Number(ppn & RH)],
			program: sixbit10(bus.examine(t.prg.at + n)).trimEnd(),
			tty: name || null,
			state: !running ? "^C" : (sts & CMWB) !== 0n ? "CW" : (t.waits[code] ?? code.toString(8)),
			running,
			loggedIn: (sts & JLOG) !== 0n,
		});
	}
	return jobs;
}
