// Host time and PDP-7 cycles for a Forth busy loop on Mitch Bradley's kernel: every CPU level
// (the switch, and Korz interpreting, resolving and compiling), with the Forth device off, at one
// cell a cycle and at eight (FORTH-DEVICE.md, BENCHMARKS.md "The Forth device"). Run `npm run build` first.
//   node scripts/forth-device-bench.mjs [_ [K]]     K times 30000 passes of I + (default 100)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const C = join(dirname(fileURLToPath(import.meta.url)), "..");
const { Cabinet } = await import(`${C}/dist/cabinet.js`);
const { assembleForthKernel, bootForth, compileForth } = await import(`${C}/dist/forth.js`);
const { Clock } = await import(`${C}/dist/plugins/clock.js`);
const { Pdp7 } = await import(`${C}/dist/plugins/pdp7.js`);
const { Teletype } = await import(`${C}/dist/plugins/teletype.js`);
const { Type340 } = await import(`${C}/dist/plugins/type340.js`);
const { ForthDevice } = await import(`${C}/dist/korz/forth-device.js`);
const { KorzPdp7 } = await import(`${C}/dist/korz/pdp7.js`);
const tape = (n) => readFileSync(`${C}/tapes/pdp7forth/${n}`, "utf8");
const image = compileForth({ kernel: assembleForthKernel({ sop: readFileSync(`${C}/tapes/pdp7unix/sop.s`, "utf8"), kernel: tape("kernel-names-full.s"), end: tape("end.s"), kernelName: "kernel-names-full.s" }), sources: ["prelude.fs", "does.fs", "turtle.fs"].map(tape) });
function machine(level, cells) {
	const cpu = level === "pdp7" ? new Pdp7({ coreWords: 8192 }) : new KorzPdp7({ coreWords: 8192, korz: level });
	let paper = "";
	const t340 = new Type340({ fetch: (a) => cpu.read(a), store: (a, w) => cpu.write(a, w), pens: [], onFrame: () => {} });
	const tty = new Teletype({ printCycles: 1000, onPrint: (c) => (paper += String.fromCharCode(c & 0o177)) });
	const box = new Cabinet({ cpu, devices: [t340, tty, new Clock({ cpu })] });
	t340.clock = () => box.cycles;
	bootForth(cpu, image);
	const dev = cells ? new ForthDevice(image.labels, { cellsPerCycle: cells }).install(cpu) : null;
	box.run(300_000);
	const line = (text) => {
		const from = paper.length, at = box.cycles, t0 = performance.now();
		for (const ch of `${text}\r`) tty.type(ch.toUpperCase().charCodeAt(0) | 0o200);
		for (let n = 0; n < 200_000 && !/ok\r\n$|\?\r\n$/.test(paper.slice(from)); n += 1) box.run(1000);
		return { cycles: box.cycles - at, ms: performance.now() - t0, out: paper.slice(from).trim() };
	};
	return { line, dev };
}
const N = Number(process.argv[2] ?? 300000);
const rows = [];
for (const level of ["pdp7", "interpret", "resolve", "compile"]) for (const cells of level === "pdp7" ? [0] : [0, 1, 8]) {
	const m = machine(level, cells);
	m.line(": BUSY 0 SWAP 0 DO I + LOOP DROP ;");
	m.line(`: BIG 0 DO 30000 BUSY LOOP ;`);
	const K = Number(process.argv[3] ?? 100);
	m.line(`2 BIG`); // warm up
	const ms = [];
	let r;
	for (let i = 0; i < 3; i++) { r = m.line(`${K} BIG`); ms.push(Math.round(r.ms)); }
	rows.push({ level, device: cells ? `${cells}/cycle` : "off", Mcycles: +(r.cycles / 1e6).toFixed(2), "ms (3 runs)": ms.join(" "), "best ms": Math.min(...ms), out: r.out.slice(-8), ...(m.dev ? { handoffs: m.dev.stats.handoffs, declined: m.dev.stats.declined } : {}) });
}
console.table(rows);
