import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { M6502 } from "../../m6502/m6502.js";
import { Korz6502 } from "../m6502.js";
import { textRows } from "../../microm8/microm8.js";
import { haveMicroM8, startMicroM8Node } from "../../microm8/node.js";
import { Apple2Plus, PANEL_BASE, PANEL_BYTES, parsePokes } from "./plus.js";
import { scanAddress } from "./scan.js";

/** A 12K ROM whose reset vector is `$F800`, with `code` planted there. */
function romAtReset(code: number[]): Uint8Array {
	const rom = new Uint8Array(0x3000);
	rom.set(code, 0xf800 - 0xd000);
	rom[0xfffc - 0xd000] = 0x00;
	rom[0xfffd - 0xd000] = 0xf8;
	return rom;
}

const screen = (board: Apple2Plus) => textRows(board.textPage()).map((row) => row.trimEnd()).filter((row) => row.length > 0);

test("apple ][+: RAM, ROM, the keyboard and the speaker", () => {
	const rom = romAtReset([
		0xa9, 0xdd, // LDA #']'  (normal video)
		0x8d, 0x00, 0x04, // STA $0400
		0xad, 0x51, 0xc0, // LDA $C051  text
		0xad, 0x30, 0xc0, // LDA $C030  speaker
		0x4c, 0x00, 0xf8, // JMP $F800
	]);
	const board = new Apple2Plus(rom);
	const cpu = new M6502(board);
	board.press(0x41);
	assert.equal(board.read(0xc000), 0xc1);
	assert.equal(board.read(0xc010), 0x41);
	assert.equal(board.read(0xc000), 0x41);
	board.write(0x1234, 0x55);
	assert.equal(board.read(0x1234), 0x55);
	const romByte = board.read(0xf800);
	board.write(0xf800, 0);
	assert.equal(board.read(0xf800), romByte);
	board.read(0xc050);
	assert.equal(board.graphics, true);
	board.read(0xc059);
	assert.equal(board.annunciators & 1, 1);
	cpu.reset();
	for (let i = 0; i < 5; i += 1) cpu.step();
	assert.equal(board.ram[0x400], 0xdd);
	assert.ok(textRows(board.textPage())[0]!.startsWith("]"));
	assert.equal(board.graphics, false);
	assert.equal(board.speakerClicks, 1);
	const cycle = board.cycles;
	const addr = scanAddress(cycle, board.mode());
	board.ram[addr] = 0x5a;
	assert.equal(board.read(0xc030), 0x5a);
	board.plug(6, { rom: Uint8Array.of(0x60), expansion: Uint8Array.of(0x11) });
	assert.equal(board.read(0xc600), 0x60);
	assert.equal(board.read(0xc800), 0x11);
	assert.equal(board.expansion, 6);
	board.read(0xcfff);
	assert.equal(board.expansion, 0);
	assert.ok(board.video.some((event) => event.graphics));
});

describe("apple ][+ ROM", { skip: !haveMicroM8() && "microm8/dist not built" }, () => {
	test("the Autostart ROM reaches the Applesoft prompt", async () => {
		const m = await startMicroM8Node({ profile: "apple2-plus" });
		const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
		try {
			let up = false;
			for (let t = 0; t < 100 && !up; t += 1) {
				up = m.status().pureBoot && m.peek(0xfbb3, 1)[0] === 0xea;
				if (!up) await sleep(100);
			}
			assert.ok(up, `microM8 did not reach the II+ ROM:\n${m.text().join("\n")}`);
			const rom = m.peek(0xd000, 0x3000);
			assert.equal(rom[0xfbb3 - 0xd000], 0xea, "II+ ROM version byte");
			const board = new Apple2Plus(rom);
			const cpu = new M6502(board);
			cpu.reset();
			let steps = 0;
			for (; steps < 2_000_000; steps += 1) {
				if (screen(board).some((row) => row.startsWith("]"))) break;
				cpu.step();
			}
			assert.ok(steps < 2_000_000, `no prompt after ${steps} instructions:\n${textRows(board.textPage()).join("\n")}`);
		} finally {
			await m.stop();
		}
	});
});

test("apple ][+: the panel's bits at $C041-$C04F are lights the program sets and switches the person flips", () => {
	const rom = romAtReset([
		0xee, 0x41, 0xc0, // INC $C041   count on the lights
		0xad, 0x4f, 0xc0, // LDA $C04F   the last byte's switches
		0x8d, 0x00, 0x03, // STA $0300
		0x4c, 0x00, 0xf8, // JMP $F800
	]);
	for (const make of [(b: Apple2Plus) => new M6502(b), (b: Apple2Plus) => new Korz6502(b, { korz: "compile" })]) {
		const board = new Apple2Plus(rom);
		const cpu = make(board);
		cpu.reset();
		board.flip(PANEL_BYTES * 8 - 1);
		for (let round = 0; round < 4; ) {
			if (cpu instanceof Korz6502) cpu.step(0);
			else cpu.step();
			if (cpu.pc === 0xf800) round += 1;
		}
		assert.equal(board.panel[0], 4, "four times round, four counts");
		assert.equal(board.ram[0x300], 0x80, "the program sees the person's switch");
		assert.equal(board.peek(PANEL_BASE + PANEL_BYTES - 1), 0x80);
		assert.equal(board.read(PANEL_BASE), 4, "reading changes nothing");
		assert.equal(board.read(PANEL_BASE), 4);
	}
	const board = new Apple2Plus(rom);
	board.write(0xc040, 0xff);
	board.write(0xc041, 0x12);
	assert.deepEqual([...board.panel], [0x12, ...new Array(PANEL_BYTES - 1).fill(0)], "$C040 is the strobe, not a panel byte");
});

test("apple ][+: $C020 flips the cassette output and $C060's bit 7 reads the cassette input", () => {
	const board = new Apple2Plus(new Uint8Array(0x3000));
	board.read(0xc020);
	board.write(0xc02f, 0);
	board.read(0xc030);
	assert.equal(board.tape, 0, "two flips, back where it was");
	assert.equal(board.takeTape().length, 2);
	assert.equal(board.takeSpeaker().length, 1, "the speaker is its own line");
	assert.equal(board.read(0xc060) & 0x80, 0, "nothing plugged in reads 0");
	board.tapeIn = (cycle) => cycle & 1;
	const levels = [board.read(0xc060) & 0x80, board.read(0xc060) & 0x80];
	assert.deepEqual([...levels].sort(), [0, 0x80], "the input follows the tape's level at each cycle");
});

test("apple ][+: a URL's pokes go into RAM and the panel, and nowhere else", () => {
	const pokes = parsePokes("c041:5e008f, $0300:a9ff ,c000:01,nonsense,0400:1");
	assert.deepEqual(pokes.map((p) => [p.addr, [...p.bytes]]), [
		[0xc041, [0x5e, 0x00, 0x8f]],
		[0x300, [0xa9, 0xff]],
		[0xc000, [0x01]],
	]);
	const board = new Apple2Plus(new Uint8Array(0x3000));
	const stored = pokes.flatMap(({ addr, bytes }) => [...bytes].map((b, i) => board.poke(addr + i, b)));
	assert.deepEqual(stored, [true, true, true, true, true, false]);
	assert.deepEqual([...board.panel.slice(0, 3)], [0x5e, 0x00, 0x8f]);
	assert.deepEqual([board.peek(0x300), board.peek(0x301)], [0xa9, 0xff]);
});
