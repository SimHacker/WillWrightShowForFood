import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Ka10Bus } from "./bus.js";
import { itsJobOnTty, itsJobs, itsJobTable } from "./its-jobs.js";
import { ITS_DDT, squoze } from "./its-symbols.js";

// A core with exec DDT's symbol table and a job table laid out as in a booted ITS (the
// addresses are the ones the cabinet's ITS has), holding only the words the reader looks at.
const L = 0o746;
const SYMS = {
	LUBLK: L,
	USRHI: 0o210027,
	TTYTBL: 0o211015,
	UPC: 0o211024,
	APRC: 0o211205,
	USTP: 0o211207,
	SUPPRO: 0o211217,
	FLSINS: 0o211220,
	UNAME: 0o211222,
	JNAME: 0o211223,
	XUNAME: 0o211254,
	XJNAME: 0o211255,
} as const;
type Sym = keyof typeof SYMS;
const TABLE = 0o700000;
const ALL = 0o777777777777n;
const SIGN = 1n << 35n;

function sixbit(s: string): bigint {
	return [...s.padEnd(6).slice(0, 6)].reduce((w, c) => (w << 6n) | BigInt(c.charCodeAt(0) - 0o40), 0n);
}

type Job = { n: number; uname: string; jname: string; sup?: number; tty?: number; gave?: number; stopped?: boolean; blocked?: boolean };

function core(jobs: Job[], count = 12) {
	const words = new Map<number, bigint>();
	const names = Object.keys(SYMS) as Sym[];
	words.set(ITS_DDT - 2, (BigInt(0o1000000 - names.length * 2) << 18n) | BigInt(TABLE));
	names.forEach((name, i) => {
		words.set(TABLE + 2 * i, BigInt(squoze(name)));
		words.set(TABLE + 2 * i + 1, BigInt(SYMS[name]));
	});
	words.set(SYMS.USRHI, BigInt(count * L));
	const put = (v: Sym, n: number, w: bigint) => words.set(SYMS[v] + n * L, w);
	for (const j of jobs) {
		put("UNAME", j.n, sixbit(j.uname));
		put("JNAME", j.n, sixbit(j.jname));
		put("SUPPRO", j.n, j.sup === undefined ? ALL : BigInt(j.sup * L));
		put("TTYTBL", j.n, j.tty !== undefined ? BigInt(j.tty) : SIGN | BigInt((j.gave ?? 0) * L));
		put("USTP", j.n, j.stopped ? 1n : 0n);
		put("FLSINS", j.n, j.blocked ? 1n : 0n);
		put("UPC", j.n, (0o10000n << 18n) | 0o1234n);
	}
	return { memWords: 0o1000000, examine: (a: number) => words.get(a) ?? 0n } as unknown as Ka10Bus;
}

test("no table before ITS has its symbols", () => {
	const bus = { memWords: 0o1000000, examine: () => 0n } as unknown as Ka10Bus;
	assert.equal(itsJobTable(bus), null);
});

test("two users: one in Zork, one in DDT, and the system's jobs with no terminal", () => {
	const bus = core([
		{ n: 0, uname: "SYS", jname: "SYS", blocked: true },
		{ n: 3, uname: "___003", jname: "HACTRN", tty: 1, blocked: true },
		{ n: 5, uname: "DON", jname: "ZORK", sup: 6, tty: 0, blocked: true },
		{ n: 6, uname: "DON", jname: "HACTRN", gave: 5, blocked: true },
	]);
	const t = itsJobTable(bus);
	assert.ok(t);
	const all = itsJobs(bus, t);
	assert.deepEqual(
		all.jobs.map((j) => [j.number, j.uname, j.jname, j.superior, j.tty, j.state]),
		[
			[0, "SYS", "SYS", null, null, "blocked"],
			[3, "___003", "HACTRN", null, 1, "blocked"],
			[5, "DON", "ZORK", 6, 0, "blocked"],
			[6, "DON", "HACTRN", null, null, "blocked"],
		],
	);
	assert.deepEqual(all.trees.find((x) => x.top === 6), { uname: "DON", top: 6, jobs: [6, 5], tty: 0, current: 5, disowned: false });
	assert.equal(itsJobOnTty(all, 0)?.job?.jname, "ZORK");
	assert.equal(itsJobOnTty(all, 1)?.job?.jname, "HACTRN");
	assert.equal(itsJobOnTty(all, 2), null);
	assert.equal(all.jobs[2]?.userMode, true);
});

test("^Z out of Zork: Zork stopped, the terminal back with DDT", () => {
	const bus = core([
		{ n: 5, uname: "DON", jname: "ZORK", sup: 6, stopped: true },
		{ n: 6, uname: "DON", jname: "HACTRN", tty: 0, blocked: true },
	]);
	const all = itsJobs(bus, itsJobTable(bus)!);
	assert.equal(all.jobs[0]?.state, "stopped");
	assert.equal(itsJobOnTty(all, 0)?.job?.jname, "HACTRN");
});

test("words read mid-change do not mislead it", () => {
	// DDT gave the terminal to a job that is not its inferior, and another names a freed superior.
	const bus = core([
		{ n: 2, uname: "A", jname: "HACTRN", gave: 4 },
		{ n: 4, uname: "B", jname: "HACTRN", gave: 2 },
		{ n: 7, uname: "C", jname: "ORPHAN", sup: 9, tty: 3 },
	]);
	const all = itsJobs(bus, itsJobTable(bus)!);
	assert.deepEqual(
		all.trees.map((x) => [x.top, x.current]),
		[
			[2, null],
			[4, null],
			[7, 7],
		],
	);
	assert.equal(itsJobOnTty(all, 3)?.job?.jname, "ORPHAN");
});

test("a job table bigger than any ITS had, or none yet, reads as empty", () => {
	for (const count of [0o1000, 0]) {
		const bus = core([{ n: 0, uname: "SYS", jname: "SYS" }], count);
		assert.deepEqual(itsJobs(bus, itsJobTable(bus)!), { jobs: [], trees: [] });
	}
});
