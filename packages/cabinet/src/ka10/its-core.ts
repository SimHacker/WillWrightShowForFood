/**
 * One ITS job's memory, as the job sees it, read out of physical core. ITS keeps each job's page
 * map in its user variables at UPGMP (SYSTEM; ITS): 256 halfwords, one for each 1K page, with the
 * access in the top two bits and the page of core in the low ten. A page with no access is not in
 * core: never touched, or on the drum. Reading changes nothing, and does not bring a page in.
 */
import type { Ka10Bus } from "./bus.js";
import type { ItsJobTable } from "./its-jobs.js";
import { ITS_DDT, itsSymbols } from "./its-symbols.js";

const PAGE = 1024;
const PAGES = 256;

/** Where the page maps are, from exec DDT's symbols; null before ITS has them. */
export function itsPageMaps(bus: Ka10Bus, ddt = ITS_DDT): number | null {
	for (const s of itsSymbols(bus, ddt)) if (s.name === "UPGMP") return s.value & 0o777777;
	return null;
}

/** A copy of a job's memory. Words are 36-bit and fit a double; NaN is a word not in core. */
export type JobCore = { words: Float64Array; pages: number };

export function itsJobCore(bus: Ka10Bus, t: ItsJobTable, maps: number, job: number, into?: JobCore): JobCore {
	const words = into?.words ?? new Float64Array(PAGE * PAGES);
	const map = maps + job * t.LUBLK;
	let pages = 0;
	words.fill(NaN);
	if (map + PAGES / 2 > bus.memWords) return { words, pages };
	for (let p = 0; p < PAGES; p++) {
		const pair = Number(bus.examine(map + (p >> 1)));
		const entry = p & 1 ? pair % 0o1000000 : Math.floor(pair / 0o1000000);
		if (!(entry >> 16)) continue;
		const from = (entry & 0o1777) * PAGE;
		if (from + PAGE > bus.memWords) continue;
		for (let i = 0; i < PAGE; i++) words[p * PAGE + i] = Number(bus.examine(from + i));
		pages++;
	}
	return { words, pages };
}
