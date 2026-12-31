// The Korz Commodore 64 at every Korz rung, on the same work, as apple-bench.mjs does for the Apple.
// Run `npm run build` first.
//   node scripts/c64-bench.mjs [jmp|boot|basic|simcity] [--level switch|compile|resolve|interpret]
// jmp:     DEX / JMP in RAM at $C000, with the CIAs and the VIC-II running. The compiler's own loop.
// boot:    reset to READY. The KERNAL clears the screen, tests RAM and sets up BASIC.
// basic:   BASIC V2 `10 GOTO 10`, the guest interpreter's loop.
// simcity: SimCity's original disk, from LOAD"*",8,1 to its edit screen, through the virtual drive.
//          Nearly all of it is SimCity building its map. Needs ~/GroundUp/git/c64-packs/disks/simcity-c64.d64.
// Each is run twice in a fresh process per rung, and the quicker round is reported.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { M6502 } from "../dist/m6502/m6502.js";
import { Korz6502 } from "../dist/korz/m6502.js";
import { C64 } from "../dist/korz/c64/board.js";
import { D64 } from "../dist/c64/d64.js";

const C64_HZ = 985_248;
const ROMS = new URL("../roms/c64/", import.meta.url);
const SIMCITY = join(homedir(), "GroundUp/git/c64-packs/disks/simcity-c64.d64");
const rom = (n) => new Uint8Array(readFileSync(new URL(n, ROMS)));
const roms = () => ({ basic: rom("basic-901226-01.bin"), kernal: rom("kernal-901227-03.bin"), chargen: rom("chargen-901225-01.bin") });

const args = process.argv.slice(2);
const opt = (name) => {
	const i = args.indexOf(name);
	return i < 0 ? undefined : args[i + 1];
};
const level = opt("--level");
const work = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--level");

function machine(rung) {
	const board = new C64(roms());
	const cpu = rung === "switch" ? new M6502(board) : new Korz6502(board, { korz: rung });
	board.attach(cpu);
	cpu.reset();
	const run = (cycles) => {
		for (const end = board.cycles + cycles; board.cycles < end; ) {
			if (board.trap(cpu)) continue;
			cpu.step();
		}
	};
	return { board, cpu, run };
}

const ready = (board) => /READY\./.test(board.text().join("\n"));

/** One timed round: emulated cycles over host milliseconds. */
function round(rung, name) {
	const { board, cpu, run } = machine(rung);
	if (name === "boot") {
		const t0 = performance.now();
		while (!ready(board)) run(20_000);
		return { cycles: board.cycles, ms: performance.now() - t0 };
	}
	run(2_500_000);
	if (name === "jmp") {
		board.ram.set([0xca, 0x4c, 0x00, 0xc0], 0xc000);
		cpu.pc = 0xc000;
		cpu.p |= 4; // interrupts off, so the loop is the whole run
	} else if (name === "basic") {
		board.type("10 GOTO 10\rRUN\r");
		run(1_500_000);
	} else if (name === "simcity") {
		board.disk = new D64(new Uint8Array(readFileSync(SIMCITY)));
		board.type('LOAD"*",8,1\r');
		const c0 = board.cycles;
		const t0 = performance.now();
		for (let i = 0; i < 1200; i++) {
			run(C64_HZ / 20);
			if ((board.peek(0xd020) & 15) === 0 && board.loaded.length > 2) return { cycles: board.cycles - c0, ms: performance.now() - t0 };
		}
		throw new Error("SimCity did not reach its edit screen");
	}
	const c0 = board.cycles;
	const t0 = performance.now();
	// The interpreter is slow enough that a shorter stretch measures it as well.
	run(rung === "interpret" ? 8_000_000 : name === "jmp" ? 60_000_000 : 40_000_000);
	return { cycles: board.cycles - c0, ms: performance.now() - t0 };
}

if (level) {
	// One rung, in this process: two rounds, the quicker one.
	const rounds = [round(level, work), round(level, work)];
	const best = rounds.reduce((a, b) => (b.cycles / b.ms > a.cycles / a.ms ? b : a));
	const mhz = best.cycles / best.ms / 1000;
	console.log(JSON.stringify({ work, level, mhz, times: (mhz * 1e6) / C64_HZ, ms: best.ms, cycles: best.cycles }));
} else {
	const works = work ? [work] : ["jmp", "boot", "basic", ...(existsSync(SIMCITY) ? ["simcity"] : [])];
	const rungs = ["switch", "compile", "resolve", "interpret"];
	const me = fileURLToPath(import.meta.url);
	const rows = [];
	for (const w of works) {
		const row = { work: w };
		for (const r of rungs) {
			const out = spawnSync(process.execPath, [me, w, "--level", r], { encoding: "utf8" });
			if (out.status !== 0) throw new Error(out.stderr);
			const res = JSON.parse(out.stdout.trim().split("\n").pop());
			row[r] = res;
		}
		rows.push(row);
		console.log(`${w.padEnd(8)} ${rungs.map((r) => `${r} ${row[r].times.toFixed(1)}× (${row[r].mhz.toFixed(1)} MHz, ${row[r].ms.toFixed(0)} ms)`).join("  ")}`);
	}
}
