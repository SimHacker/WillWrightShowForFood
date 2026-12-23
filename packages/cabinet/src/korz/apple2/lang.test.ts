import assert from "node:assert/strict";
import { test } from "node:test";
import { Apple2Plus } from "./plus.js";

/** A 12K ROM of `$D000 + i` so a banked read is obvious. Reset vector `$F800`. */
function rom(): Uint8Array {
	const out = new Uint8Array(0x3000);
	for (let i = 0; i < out.length; i++) out[i] = i & 0xff;
	out[0xfffc - 0xd000] = 0x00;
	out[0xfffd - 0xd000] = 0xf8;
	return out;
}

test("language card: two odd accesses arm a write, and the banks stay apart", () => {
	const board = new Apple2Plus(rom());
	const card = board.installLanguageCard();
	assert.equal(board.read(0xd010), 0x10, "power-up reads the motherboard ROM");
	board.read(0xc083);
	board.read(0x0000);
	board.write(0xd000, 0x99);
	assert.equal(card.bank2[0], 0, "one access does not enable writing");
	board.read(0xc083);
	assert.equal(board.read(0xd000), 0);
	board.write(0xd000, 0x11);
	board.write(0xe000, 0x77);
	assert.equal(board.read(0xd000), 0x11);
	assert.equal(board.read(0xe000), 0x77);
	board.read(0xc08b);
	board.read(0xc08b);
	board.write(0xd000, 0x22);
	board.read(0xc080);
	assert.equal(board.read(0xd000), 0x11, "bank 2");
	assert.equal(board.read(0xe000), 0x77, "the 12K is shared");
	board.read(0xc088);
	assert.equal(board.read(0xd000), 0x22, "bank 1");
	board.read(0xc082);
	assert.equal(board.read(0xd000), 0x00, "an even switch reads the ROM again");
	board.write(0xd000, 0x33);
	board.read(0xc080);
	assert.equal(board.read(0xd000), 0x11, "writing was off");
	assert.equal(card.writing, false);
});

/** Write enable, RAM read, `$D000` bank 2, on a bigger card's first bank. */
function ready(select: "saturn" | "legend", banks: number) {
	const board = new Apple2Plus(rom());
	const card = board.installLanguageCard({ select, banks });
	board.read(0xc083);
	board.read(0xc083);
	return { board, card };
}

test("a Legend RAM card: a number written to $C084 picks the bank, and the switches stay", () => {
	const { board, card } = ready("legend", 256);
	for (let n = 0; n < 256; n++) {
		board.write(0xc084, n);
		board.write(0xd000, n);
		board.write(0xffff, n ^ 0xff);
	}
	for (let n = 255; n >= 0; n--) {
		board.write(0xc084, n);
		assert.equal(board.read(0xd000), n);
		assert.equal(board.read(0xffff), n ^ 0xff);
	}
	board.write(0xc084, 9);
	board.read(0xc084);
	board.read(0xc08c);
	assert.equal(card.bank, 9, "only a write to $C084 picks");
	assert.equal(card.readRam && card.writing, true);
});

test("a Saturn 128K: $C084-$C087 and $C08C-$C08F pick banks 0-7, read or written", () => {
	const { board, card } = ready("saturn", 8);
	[0x84, 0x85, 0x86, 0x87, 0x8c, 0x8d, 0x8e, 0x8f].forEach((a, n) => {
		if (n & 1) board.write(0xc000 | a, 0);
		else board.read(0xc000 | a);
		assert.equal(card.bank, n);
		assert.equal(card.bank1Selected, false);
		board.write(0xe000, n + 1);
	});
	board.read(0xc086);
	assert.equal(board.read(0xe000), 3);
});

test("a big card's state keeps the banks in use, and takes a 16K card's", () => {
	const { board, card } = ready("legend", 64);
	board.write(0xc084, 40);
	board.write(0xd123, 0x5a);
	assert.equal(card.bytes().length, 0x8000, "the first bank and the fortieth");
	const other = ready("legend", 64).card;
	other.setState(card.state(), card.bytes());
	assert.equal(other.bank, 40);
	assert.equal(other.bank2[0x123], 0x5a);
	const small = new Apple2Plus(rom()).installLanguageCard();
	small.bank2[1] = 7;
	other.setState(small.state(), small.bytes());
	assert.equal(other.bank, 0);
	assert.equal(other.bank2[1], 7);
	assert.throws(() => small.setState(card.state(), card.bytes()));
});
