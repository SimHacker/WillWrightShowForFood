import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import test from "node:test";
import { Korz6502 } from "../m6502.js";
import { C64 } from "./board.js";
import { D64 } from "../../c64/d64.js";
import { Keyboard } from "./keyboard.js";
import { Cia } from "./cia.js";

const ROMS = join(import.meta.dirname, "../../../roms/c64");
const rom = (name: string) => new Uint8Array(readFileSync(join(ROMS, name)));
const roms = () => ({ basic: rom("basic-901226-01.bin"), kernal: rom("kernal-901227-03.bin"), chargen: rom("chargen-901225-01.bin") });

/** A C64 on a Korz 6502 rung, reset, and a way to run it a number of cycles, the LOAD trap watched. */
function boot(korz: "switch" | "resolve" | "compile" = "compile") {
	const board = new C64(roms());
	const cpu = new Korz6502(board, korz === "switch" ? {} : { korz });
	board.attach(cpu);
	cpu.reset();
	const run = (cycles: number) => {
		for (const end = board.cycles + cycles; board.cycles < end; ) {
			if (board.trap(cpu)) continue;
			cpu.step();
		}
	};
	return { board, cpu, run };
}

test("CIA: a timer of latch N underflows every N + 1 cycles and sets its flag", () => {
	const cia = new Cia();
	cia.write(13, 0x81);
	cia.write(4, 9);
	cia.write(5, 0);
	cia.write(14, 0x11);
	let under = 0;
	for (let i = 0; i < 100; i++) {
		cia.tick();
		if (cia.irq) (under++, cia.read(13));
	}
	assert.equal(under, 10);
});

test("keyboard: a key joins its column to its row, both ways", () => {
	const k = new Keyboard();
	k.press("A");
	// A is column 1, row 2: with column 1 driven low, row 2 reads low.
	assert.equal(k.rows(~0x02 & 0xff), ~0x04 & 0xff);
	assert.equal(k.rows(~0x01 & 0xff), 0xff);
	assert.equal(k.columns(~0x04 & 0xff), ~0x02 & 0xff);
});

for (const korz of ["resolve", "compile"] as const) {
	test(`C64 on the Korz 6502 (${korz}): the KERNAL boots to READY, and PRINT answers`, () => {
		const { board, run } = boot(korz);
		run(3_000_000);
		const screen = board.text();
		assert.match(screen.join("\n"), /\*\*\*\* COMMODORE 64 BASIC V2 \*\*\*\*/);
		assert.match(screen.join("\n"), /64K RAM SYSTEM {2}38911 BASIC BYTES FREE/);
		assert.match(screen.join("\n"), /READY\./);
		board.type("PRINT 2+2\r");
		run(2_000_000);
		assert.match(board.text().join("\n"), /PRINT 2\+2\n 4\n\nREADY\./);
	});
}

const SIMCITY = join(homedir(), "GroundUp/git/c64-packs/disks/simcity-c64.d64");
test("the virtual drive: LOAD\"$\",8 lists the disk, and SimCity loads in an instant", { skip: !existsSync(SIMCITY) && "no simcity-c64.d64 (c64-disks.sh)" }, () => {
	const { board, run } = boot();
	board.disk = new D64(new Uint8Array(readFileSync(SIMCITY)));
	run(3_000_000);
	board.type('LOAD"$",8\rLIST\r');
	run(6_000_000);
	const listing = board.text().join("\n");
	assert.match(listing, /SIMCITY1\.1/);
	assert.match(listing, /"DULLSVILLE\.C"/);
	board.type('LOAD"*",8,1\r');
	run(3_000_000);
	// The first program, then the pieces SimCity's own loader asks the KERNAL for.
	assert.deepEqual(board.loaded.slice(-2).map((l) => l.name).reverse(), ["$", "SC"]);
});

test("SimCity's original disk reaches its edit screen through the virtual drive", { skip: !existsSync(SIMCITY) && "no simcity-c64.d64 (c64-disks.sh)" }, () => {
	const { board, run } = boot();
	board.disk = new D64(new Uint8Array(readFileSync(SIMCITY)));
	run(2_500_000);
	board.type('LOAD"*",8,1\r');
	// The border turns from red to black on the edit screen, within 40 C64 seconds.
	let at = -1;
	for (let i = 0; i < 160 && at < 0; i++) {
		run(250_000);
		if ((board.peek(0xd020) & 15) === 0 && board.loaded.length > 2) at = board.cycles;
	}
	assert.ok(at > 0, "reached the edit screen");
	const names = new Set(board.loaded.map((l) => l.name));
	for (const f of ["SC", "MET1", "CIT1", "CIT2", "CIT3", "CSET", "SDEF", "DSET"]) assert.ok(names.has(f), `loaded ${f}`);
	// The map is a bitmap: SimCity's raster split has the VIC-II in bitmap mode for part of each frame.
	let bitmap = false;
	for (let i = 0; i < 40 && !bitmap; i++) (run(500), (bitmap = (board.vic.regs[0x11]! & 0x20) !== 0));
	assert.ok(bitmap, "the map in bitmap mode");
});
