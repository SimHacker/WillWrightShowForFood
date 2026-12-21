import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ka10Bus } from "./bus.js";
import { CONI, CONO, DATAI, DATAO } from "./defs.js";
import { Tk10 } from "./devices.js";

const [INT, ODONE, IDONE, SELECT, PIA] = [0o200000, 0o20, 0o40, 0o400000, 3];

/** The TK10 on a bus with nothing else, driven as ITS's interrupt routine drives it. */
function rig() {
	let io: (dev: number, data: bigint) => bigint = () => 0n;
	let level = 0;
	const events = { now: 0, ticksPerUsec: 1, activate() {} };
	const bus = { events, attachDevice: (_: number, f: typeof io) => (io = f), setInterrupt: (_: number, l: number) => (level = l), clrInterrupt: () => (level = 0) } as unknown as Ka10Bus;
	const out: [number, number][] = [];
	const tk = new Tk10(bus, (line, ch) => out.push([line, ch]));
	const status = () => Number(io(CONI, 0n));
	const select = (line: number) => io(CONO, BigInt(SELECT | (line << 12) | PIA));
	select(0);
	return { tk, out, status, select, io: (dev: number, data = 0n) => io(dev, data), scan: () => tk.unit.svc(), interrupting: () => level === PIA };
}

/** Scan, answer each done flag with nothing to send, until only what a line really has is left. */
const settle = (r: ReturnType<typeof rig>) => {
	for (let i = 0; i < 20; i++) {
		r.scan();
		r.select((r.status() >> 8) & 0o17);
		r.io(CONO, BigInt(0o20 | PIA));
	}
};

test("a line's done flag waits for ITS: no other line's takes its place", () => {
	const r = rig();
	r.tk.connect(0);
	r.tk.connect(3);
	settle(r);
	for (const line of [0, 3]) (r.select(line), r.io(DATAO, 0o101n));
	r.scan();
	const first = r.status();
	assert.ok(first & INT && first & ODONE && r.interrupting());
	for (let i = 0; i < 40; i++) r.scan();
	assert.equal(r.status(), first, "the scanner stops while an interrupt is pending");
	const line = (first >> 8) & 0o17;
	r.select(line);
	r.io(DATAO, 0o102n);
	r.scan();
	assert.equal((r.status() >> 8) & 0o17, line === 0 ? 3 : 0, "then the other line has its turn");
	assert.deepEqual(r.out.slice(-3), [[0, 0o101], [3, 0o101], [line, 0o102]]);
});

test("what is typed on a line reaches ITS as that line's", () => {
	const r = rig();
	r.tk.connect(5);
	settle(r);
	r.tk.type(5, "\x1a");
	r.scan();
	assert.ok(r.status() & IDONE);
	assert.equal((r.status() >> 8) & 0o17, 5);
	r.select(5);
	assert.equal(Number(r.io(DATAI)) & 0o177, 0o32);
	assert.equal(r.status() & INT, 0);
});
