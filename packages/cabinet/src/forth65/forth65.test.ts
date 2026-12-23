import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ProDOSVolume } from "../apple2/prodos.js";
import { DiskII } from "../korz/apple2/disk2.js";
import { Apple2Plus } from "../korz/apple2/plus.js";
import { Videx } from "../korz/apple2/videx.js";
import { Korz6502 } from "../korz/m6502.js";
import { Forth65, forthFacts, metacompile } from "./index.js";

const HOME = new URL("../../../../characters/don-hopkins/artifacts/Apple2Forth/", import.meta.url);
const file = (p: string): Uint8Array => new Uint8Array(readFileSync(new URL(`../../${p}`, import.meta.url)));
const H19 = ProDOSVolume.fromImage(new Uint8Array(readFileSync(new URL("forth.dsk", HOME))), "forth.dsk").read("H19.SYSTEM");
const facts = forthFacts(readFileSync(new URL("source/h19.yml", HOME), "utf8"));
const source = readFileSync(new URL("source/h19.f", HOME), "utf8");
const forth = new Forth65(facts.pieces(H19), facts);
const see = (n: string): string => forth.source(forth.words.indexOf(forth.find(n)!));

test("h19.f builds H19.SYSTEM, byte for byte", () => {
	const r = metacompile(source);
	assert.deepEqual(r.errors, []);
	assert.equal(r.words.length, 833);
	assert.equal(Buffer.compare(r.output, H19), 0);
});

test("the decompiler writes what the metacompiler builds the same bytes from", () => {
	const r = metacompile(forth.decompile());
	assert.deepEqual(r.errors, []);
	assert.equal(Buffer.compare(r.output, H19), 0);
});

test("words come back as they'd be written", () => {
	assert.equal(see("CPU"), ": CPU <BUILDS C, DOES> C@ C, MEM ;");
	assert.match(see("ENDIF,"), /IF SWAP ! ELSE OVER 1\+ - SWAP C! THEN ;/);
	assert.match(see("DUP"), /^CODE DUP\n +DEX, DEX, SEC LDA, BOT STA, SEC 1\+ LDA, BOT 1\+ STA, NEXT JMP,$/);
	assert.match(see("CL"), /CASE 3 OF CL-ZAP ENDOF 0D OF CL-CR\s+ENDOF/);
});

test("mistakes are named with their line", () => {
	const r = metacompile("0800 ORG\nCODE X\n   FOO\n   BEGIN, INX,\n");
	assert.ok(r.errors.some((e) => /^3: FOO \?/.test(e)), r.errors.join("\n"));
	assert.ok(r.errors.some((e) => /BEGIN, is still open/.test(e)), r.errors.join("\n"));
});

test("a word added low in the dictionary moves everything above it, and the Forth boots and runs it", { timeout: 60_000 }, () => {
	const at = source.indexOf("\n: ", source.indexOf("4000 ORG"));
	const r = metacompile(`${source.slice(0, at)}\n: HELLO CR ." Hello from the metacompiler." CR ;\n${source.slice(at)}`);
	assert.deepEqual(r.errors, []);
	const v = ProDOSVolume.fromImage(file("disks/apple2/forth/forth-ok.po"), "forth-ok.po");
	v.write("H19.SYSTEM", r.output, { type: "SYS", aux: 0x4c });
	const board = new Apple2Plus(file("roms/apple2/apple2plus.rom"));
	board.installLanguageCard();
	const disk = new DiskII(file("roms/apple2/diskii.rom"));
	disk.insert(1, v.image(), "forth.po");
	board.plug(6, disk);
	const card = new Videx(file("roms/apple2/videx-fw24.rom"), file("roms/apple2/videx-chr.rom"));
	board.plug(3, card);
	const cpu = new Korz6502(board, { korz: "compile" });
	cpu.reset();
	const screen = (): string => card.text().map((l) => l.trimEnd()).join("\n");
	const run = (cycles: number, until: () => boolean): void => {
		for (const end = board.cycles + cycles; board.cycles < end && !until(); ) for (let i = 0; i < 10_000; i++) cpu.step();
	};
	run(60e6, () => /Warm start\./.test(screen()));
	const keys = [..."hello 7 6 * .\r"];
	let last = board.cycles;
	run(30e6, () => {
		if (keys.length && !(board.key & 0x80) && board.cycles - last > 200_000) {
			board.press(keys.shift()!.charCodeAt(0));
			last = board.cycles;
		}
		return !keys.length && /42 +Ok\./.test(screen());
	});
	assert.match(screen(), /Hello from the metacompiler\.\n42 +Ok\./);
});
