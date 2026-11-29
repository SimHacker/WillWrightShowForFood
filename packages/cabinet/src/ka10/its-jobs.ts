/**
 * ITS's jobs, read out of a running system's core the way PEEK reads them (SYSEN2; PEEK): every
 * job is a block of LUBLK words of user variables, its user index is its job number times LUBLK,
 * and a variable such as UNAME is at UNAME's address plus the index. USRHI holds the index past
 * the last block in use. What the words mean is in SYSTEM; ITS, at each variable:
 *
 * - UNAME, JNAME: the user's and the job's names in SIXBIT; 0 in a free block. A tree's top job
 *   is HACTRN, DDT; the others are named for the file the job was loaded from.
 * - SUPPRO: -1 for a top-level job, otherwise the superior's user index in the right half.
 * - TTYTBL: sign bit clear, the job has its tree's terminal and the right half is the TTY;
 *   set (%TBNOT), the right half is the inferior it gave the terminal to.
 * - USTP nonzero: stopped. FLSINS nonzero: blocked, waiting in a system call. Neither: running.
 * - UPC: the PC, with the user-mode bit (10000 in the left half).
 * - APRC: sign bit set when the tree is disowned, with no terminal.
 *
 * ITS changes these as it runs, between our reads, so nothing read is trusted: an index is
 * followed only to a block in use, and the walk down a tree's terminal stops at a loop.
 */
import type { Ka10Bus } from "./bus.js";
import { sixbit10 } from "./disasm10.js";
import { ITS_DDT, itsSymbols } from "./its-symbols.js";

const NAMES = ["LUBLK", "USRHI", "UNAME", "JNAME", "XUNAME", "XJNAME", "SUPPRO", "TTYTBL", "USTP", "FLSINS", "UPC", "APRC"] as const;

/** Where ITS keeps the job table: LUBLK as its value, the rest as addresses. */
export type ItsJobTable = Record<(typeof NAMES)[number], number>;

export type ItsJobState = "running" | "blocked" | "stopped";

export type ItsJob = {
	/** The job number, as PEEK and DDT's :JOBS show it. */
	number: number;
	uname: string;
	jname: string;
	/** Who the job's user really is, and the job name asked for before ITS made it unique. */
	xuname: string;
	xjname: string;
	/** The superior's job number; null for the top of a tree. */
	superior: number | null;
	/** The TTY the job has now; null if it has none. */
	tty: number | null;
	state: ItsJobState;
	pc: number;
	userMode: boolean;
	disowned: boolean;
};

/** A tree of jobs: a top-level job and its inferiors, one user's on one terminal. */
export type ItsTree = {
	uname: string;
	top: number;
	/** Job numbers, top first, each before its inferiors. */
	jobs: number[];
	/** The TTY the tree's terminal is, if it has one. */
	tty: number | null;
	/** The job the terminal is given to now, the one typed to; null if none has it. */
	current: number | null;
	disowned: boolean;
};

export type ItsJobs = { jobs: ItsJob[]; trees: ItsTree[] };

/** More jobs than any ITS had (MAXJ was 64 on MIT-AI). */
const MAX_JOBS = 0o400;
const RH = 0o777777n;
const SIGN = 1n << 35n;

/** Where the job table is, from exec DDT's symbols; null before ITS has them. */
export function itsJobTable(bus: Ka10Bus, ddt = ITS_DDT): ItsJobTable | null {
	const want = new Set<string>(NAMES);
	const found: Partial<ItsJobTable> = {};
	for (const s of itsSymbols(bus, ddt)) {
		if (!want.has(s.name)) continue;
		const name = s.name as (typeof NAMES)[number];
		found[name] = name === "LUBLK" ? s.value : s.value & 0o777777;
		want.delete(s.name);
		if (!want.size) break;
	}
	if (want.size || !found.LUBLK || found.LUBLK <= 0 || found.LUBLK > 0o10000) return null;
	return found as ItsJobTable;
}

const sixbit = (word: bigint) => sixbit10(word).trimEnd();

/** Every job in use and the trees they make. Empty if the table does not read sensibly. */
export function itsJobs(bus: Ka10Bus, t: ItsJobTable): ItsJobs {
	const none: ItsJobs = { jobs: [], trees: [] };
	const L = t.LUBLK;
	const hi = Number(bus.examine(t.USRHI) & RH);
	const count = Math.floor(hi / L);
	const top = Math.max(t.UNAME, t.JNAME, t.XUNAME, t.XJNAME, t.SUPPRO, t.TTYTBL, t.USTP, t.FLSINS, t.UPC, t.APRC);
	if (count <= 0 || count > MAX_JOBS || top + count * L > bus.memWords) return none;
	const at = (v: number, n: number) => bus.examine(v + n * L);
	const index = (w: bigint) => {
		const u = Number(w & RH);
		return u % L === 0 && u / L < count ? u / L : null;
	};

	const byNumber = new Map<number, ItsJob & { gaveTo: number | null }>();
	for (let n = 0; n < count; n++) {
		const uname = at(t.UNAME, n);
		if (uname === 0n) continue;
		const sup = at(t.SUPPRO, n);
		const tty = at(t.TTYTBL, n);
		const upc = at(t.UPC, n);
		const has = (tty & SIGN) === 0n;
		byNumber.set(n, {
			number: n,
			uname: sixbit(uname),
			jname: sixbit(at(t.JNAME, n)),
			xuname: sixbit(at(t.XUNAME, n)),
			xjname: sixbit(at(t.XJNAME, n)),
			superior: (sup & RH) === RH ? null : index(sup),
			tty: has ? Number(tty & RH) : null,
			gaveTo: has ? null : index(tty),
			state: at(t.USTP, n) !== 0n ? "stopped" : at(t.FLSINS, n) !== 0n ? "blocked" : "running",
			pc: Number(upc & RH),
			userMode: ((upc >> 18n) & 0o10000n) !== 0n,
			disowned: (at(t.APRC, n) & SIGN) !== 0n
		});
	}
	// A superior that is not a job in use makes its inferior the top of what is left of the tree.
	for (const j of byNumber.values()) if (j.superior !== null && !byNumber.has(j.superior)) j.superior = null;

	const inferiors = new Map<number, number[]>();
	for (const j of byNumber.values()) if (j.superior !== null) inferiors.set(j.superior, [...(inferiors.get(j.superior) ?? []), j.number]);

	const trees: ItsTree[] = [];
	for (const j of byNumber.values()) {
		if (j.superior !== null) continue;
		const jobs: number[] = [];
		const seen = new Set<number>();
		const walk = (n: number) => {
			if (seen.has(n)) return;
			seen.add(n);
			jobs.push(n);
			for (const i of inferiors.get(n) ?? []) walk(i);
		};
		walk(j.number);
		// Down the tree the terminal was given along, to the job that has it.
		let current: number | null = null;
		let tty: number | null = null;
		for (let n: number | null = j.number, steps = 0; n !== null && steps < jobs.length; steps++) {
			const k = byNumber.get(n);
			if (!k) break;
			if (k.tty !== null) {
				current = k.number;
				tty = k.tty;
				break;
			}
			n = k.gaveTo !== null && byNumber.get(k.gaveTo)?.superior === k.number ? k.gaveTo : null;
		}
		trees.push({ uname: j.uname, top: j.number, jobs, tty, current, disowned: j.disowned });
	}
	const jobs = [...byNumber.values()].map(({ gaveTo: _, ...job }) => job);
	return { jobs, trees };
}

/** The tree on a TTY, and the job typed to there; null if no tree has that terminal. */
export function itsJobOnTty(all: ItsJobs, tty: number): { tree: ItsTree; job: ItsJob | null } | null {
	const tree = all.trees.find((t) => t.tty === tty);
	if (!tree) return null;
	return { tree, job: all.jobs.find((j) => j.number === tree.current) ?? null };
}
