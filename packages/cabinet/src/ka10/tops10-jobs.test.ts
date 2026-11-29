import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Ka10Bus } from "./bus.js";
import { tops10JobTable, tops10Jobs } from "./tops10-jobs.js";

// A core holding only what the reader looks at, at the addresses the cabinet's 6.03 has them.
const NUMTAB = 0o142712;
const T = { sts: 0o1421, ppn: 0o2331, prg: 0o3341, tty: 0o5707, cnf: 0o6041, wsn: 0o6212 };
const RUN = 1n << 35n;
const JNA = 1n << 32n;
const JLOG = 1n << 20n;

function sixbit(s: string): bigint {
	return [...s.padEnd(6).slice(0, 6)].reduce((w, c) => (w << 6n) | BigInt(c.charCodeAt(0) - 0o40), 0n);
}
const gt = (max: number, at: number) => (BigInt(max) << 27n) | BigInt(at);

type Job = { n: number; sts: bigint; ppn: [number, number]; prg: string; ddb?: number; tty?: string };

function core(jobs: Job[], jobn = 65) {
	const w = new Map<number, bigint>();
	w.set(0o410, BigInt(NUMTAB));
	w.set(NUMTAB + 0o23, gt(0o23, NUMTAB));
	w.set(NUMTAB + 0, gt(0o201, T.sts));
	w.set(NUMTAB + 2, gt(0o201, T.ppn));
	w.set(NUMTAB + 3, gt(0o201, T.prg));
	w.set(NUMTAB + 0o10, gt(0o100, T.tty));
	w.set(NUMTAB + 0o11, gt(0o133, T.cnf));
	w.set(NUMTAB + 0o25, gt(1, T.wsn));
	w.set(T.cnf + 0o15, BigInt(jobn));
	w.set(T.wsn, sixbit("RNWSTS"));
	w.set(T.wsn + 1, sixbit("TINA"));
	for (const j of jobs) {
		w.set(T.sts + j.n, j.sts);
		w.set(T.ppn + j.n, (BigInt(j.ppn[0]) << 18n) | BigInt(j.ppn[1]));
		w.set(T.prg + j.n, sixbit(j.prg));
		if (j.ddb) {
			w.set(T.tty + j.n, BigInt(j.ddb));
			w.set(j.ddb, sixbit(j.tty ?? ""));
		}
	}
	return { memWords: 0o1000000, examine: (a: number) => w.get(a) ?? 0n } as unknown as Ka10Bus;
}

const code = (n: number) => BigInt(n) << 21n;

test("no table until 410 leads to a NUMTAB that names itself", () => {
	assert.equal(tops10JobTable({ memWords: 0o1000000, examine: () => 0n } as unknown as Ka10Bus), null);
	const bus = core([]);
	const broken = { memWords: bus.memWords, examine: (a: number) => (a === NUMTAB + 0o23 ? 0n : bus.examine(a)) } as unknown as Ka10Bus;
	assert.equal(tops10JobTable(broken), null);
	assert.deepEqual(tops10JobTable(bus)?.waits, ["RN", "WS", "TS", "TI", "NA"]);
});

test("jobs as SYSTAT shows them", () => {
	const bus = core([
		{ n: 1, sts: RUN | JNA | JLOG | code(4), ppn: [0o100, 0o100], prg: "MUD", ddb: 0o117055, tty: "CTY" },
		{ n: 2, sts: JNA | JLOG, ppn: [1, 2], prg: "SYSTAT", ddb: 0o117200, tty: "TTY3" },
		{ n: 3, sts: RUN | JNA | code(3), ppn: [0, 0], prg: "LOGIN" },
		{ n: 4, sts: 0n, ppn: [0o100, 0o100], prg: "GONE" },
	]);
	const jobs = tops10Jobs(bus, tops10JobTable(bus)!);
	assert.deepEqual(
		jobs.map((j) => [j.number, j.ppn, j.program, j.tty, j.state, j.running, j.loggedIn]),
		[
			[1, [0o100, 0o100], "MUD", "CTY", "NA", true, true],
			[2, [1, 2], "SYSTAT", "TTY3", "^C", false, true],
			[3, [0, 0], "LOGIN", null, "TI", true, false],
		],
	);
});

test("a job count past the tables reads as no table", () => {
	assert.equal(tops10JobTable(core([], 0o300)), null);
	assert.equal(tops10JobTable(core([], 1)), null);
});
