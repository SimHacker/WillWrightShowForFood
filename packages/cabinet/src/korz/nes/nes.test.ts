import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { assemble65, image65 } from "../../asm/ca65.js";
import { Korz6502 } from "../m6502.js";
import { Nes } from "./board.js";
import { NesMachine, Player, Recorder, demoFromJson, demoToJson } from "./demo.js";
import { Tangent } from "../tangent.js";

/** A small NROM cartridge, assembled here: one solid tile on a black screen, and a frame count in its NMI. */
function testCart(): Uint8Array {
	const src = `
		.org $C000
	reset:	sei
		cld
		ldx #$ff
		txs
		lda #0
		sta $2000
		sta $2001
	wait1:	bit $2002
		bpl wait1
	wait2:	bit $2002
		bpl wait2
		lda #$3f
		sta $2006
		lda #$00
		sta $2006
		lda #$0f
		sta $2007
		lda #$30
		sta $2007
		sta $2007
		sta $2007
		lda #$21
		sta $2006
		lda #$4a
		sta $2006
		lda #1
		sta $2007
		lda #0
		sta $2005
		sta $2005
		lda #$80
		sta $2000
		lda #$0a
		sta $2001
	loop:	jmp loop
	nmi:	inc $11
		rti
	irq:	rti
		.org $FFFA
		.word nmi, reset, irq
	`;
	const { bytes, org } = image65(assemble65(src));
	assert.equal(org, 0xc000);
	const prg = new Uint8Array(0x4000);
	prg.set(bytes);
	const chr = new Uint8Array(0x2000);
	// Tile 1: plane 0 all set, so every pixel is color 1.
	chr.fill(0xff, 16, 24);
	const header = new Uint8Array([0x4e, 0x45, 0x53, 0x1a, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
	const file = new Uint8Array(16 + prg.length + chr.length);
	file.set(header);
	file.set(prg, 16);
	file.set(chr, 16 + prg.length);
	return file;
}

function boot(file: Uint8Array) {
	const nes = new Nes(file);
	const cpu = new Korz6502(nes, { korz: "compile", flavor: "nes" });
	nes.attach(cpu);
	cpu.reset();
	const frames = (n: number) => {
		for (const end = nes.ppu.frame + n; nes.ppu.frame < end; ) cpu.step();
	};
	return { nes, cpu, frames };
}

const px = (nes: Nes, x: number, y: number) => {
	const i = (y * 256 + x) * 4;
	return (nes.ppu.pixels[i]! << 16) | (nes.ppu.pixels[i + 1]! << 8) | nes.ppu.pixels[i + 2]!;
};

test("NES on the Korz 6502: an NROM cartridge draws its tile and counts frames in its NMI", () => {
	const { nes, frames } = boot(testCart());
	frames(10);
	assert.ok(nes.ram[0x11]! >= 6, `NMIs counted: ${nes.ram[0x11]}`);
	// Tile 1 at column 10, row 10 of the nametable is white; the rest is black.
	assert.equal(px(nes, 83, 83).toString(16), "fffeff");
	assert.equal(px(nes, 20, 20).toString(16), "0");
});

const SIMCITY = join(homedir(), "GroundUp/git/nes-packs/carts/simcity-nes.nes");
test("NES SimCity's prototype boots on the MMC5 to a picture", { skip: !existsSync(SIMCITY) && "no simcity-nes.nes (nes-carts.sh)" }, () => {
	const { nes, frames } = boot(new Uint8Array(readFileSync(SIMCITY)));
	assert.equal(nes.cart.mapper, 5);
	frames(300);
	let lit = 0;
	for (let y = 0; y < 240; y += 4) for (let x = 0; x < 256; x += 4) if (px(nes, x, y) !== px(nes, 0, 0)) lit++;
	assert.ok(lit > 100, `a picture: ${lit} sampled pixels differ from the backdrop`);
});

test("NES SimCity: a demo recorded from a snapshot replays to the same picture and RAM", { skip: !existsSync(SIMCITY) && "no simcity-nes.nes (nes-carts.sh)" }, () => {
	const file = new Uint8Array(readFileSync(SIMCITY));
	const { nes, cpu, frames } = boot(file);
	frames(300);
	const rec = new Recorder(nes, cpu, "simcity-nes");
	// Play: Start through the menu into Practice, A through its messages, changes only between frames.
	const hold = (bits: number, n: number) => {
		nes.pads[0] = bits;
		for (let i = 0; i < n; i++) (rec.frame(nes), frames(1));
	};
	for (const [bits, n] of [[8, 6], [0, 40], [8, 6], [0, 120], [1, 6], [0, 60], [1, 6], [0, 60], [0x80, 20], [0, 30]] as const) hold(bits, n);
	rec.frame(nes);
	const demo = demoFromJson(demoToJson(rec.demo(nes, "into Practice")));
	const picture = nes.ppu.pixels.slice();
	const ram = nes.ram.slice();
	// A second NES plays the demo from its snapshot.
	const two = boot(file);
	const player = new Player(two.nes, two.cpu, demo);
	while (player.frame(two.nes)) two.frames(1);
	assert.deepEqual(two.nes.ram, ram);
	assert.deepEqual(two.nes.ppu.pixels, picture);
});

test("a tangent run captures SimCity's Graphs window without touching the live game", { skip: !existsSync(SIMCITY) && "no simcity-nes.nes (nes-carts.sh)" }, () => {
	const file = new Uint8Array(readFileSync(SIMCITY));
	const live = boot(file);
	live.frames(300);
	// Start, Start for Practice, A through its messages: the city.
	for (const [bits, n] of [[8, 6], [0, 60], [8, 6], [0, 120], ...Array.from({ length: 8 }, () => [[1, 6], [0, 30]]).flat(), [0, 200]] as [number, number][]) {
		live.nes.pads[0] = bits;
		live.frames(n);
	}
	const liveMachine = new NesMachine(live.nes, live.cpu, "simcity-nes");
	const before = { ram: live.nes.ram.slice(), pixels: live.nes.ppu.pixels.slice() };
	const side = boot(file);
	const tangent = new Tangent(new NesMachine(side.nes, side.cpu, "simcity-nes"));
	// In the tangent: the hand to the Windows tab, A, then the window's cursor to Graphs, A.
	const graphs = tangent.ask(liveMachine, (m) => {
		const r = m.nes.ram;
		r[0x4f] = r[0xba] = 66; r[0x50] = 44; r[0xbb] = 45;
		m.frames(3);
		m.frames(4, () => 1); m.frames(30);
		r[0xa1] = 154; r[0xa2] = 97;
		m.frames(2);
		m.frames(4, () => 1); m.frames(60);
		return m.nes.ppu.pixels.slice();
	});
	// The live game is as it was, and the tangent's picture is not the city's.
	assert.deepEqual(live.nes.ram, before.ram);
	assert.deepEqual(live.nes.ppu.pixels, before.pixels);
	let differ = 0;
	for (let i = 0; i < graphs.length; i += 4) if (graphs[i] !== before.pixels[i]) differ++;
	assert.ok(differ > 10000, `the Graphs window is in the tangent's picture (${differ} pixels differ)`);
	assert.equal(tangent.asked, 1);
});

test("pulling state from another machine ends where loading its snapshot does, and keeps compiled code", { skip: !existsSync(SIMCITY) && "no simcity-nes.nes (nes-carts.sh)" }, () => {
	const file = new Uint8Array(readFileSync(SIMCITY));
	const live = boot(file);
	live.frames(300);
	for (const [bits, n] of [[8, 6], [0, 60], [8, 6], [0, 120], ...Array.from({ length: 8 }, () => [[1, 6], [0, 30]]).flat(), [0, 200]] as [number, number][]) {
		live.nes.pads[0] = bits;
		live.frames(n);
	}
	const liveMachine = new NesMachine(live.nes, live.cpu, "simcity-nes");
	const a = boot(file);
	const b = boot(file);
	const pulled = new NesMachine(a.nes, a.cpu, "simcity-nes");
	const loaded = new NesMachine(b.nes, b.cpu, "simcity-nes");
	let epochs = 0;
	for (let i = 0; i < 4; i++) {
		live.frames(20);
		const before = a.nes.epoch;
		pulled.pull(liveMachine);
		if (i > 0) epochs += a.nes.epoch - before;
		loaded.load(liveMachine.save());
		pulled.frames(60);
		loaded.frames(60);
		assert.deepEqual(a.nes.ram, b.nes.ram);
		assert.deepEqual(a.nes.ppu.pixels, b.nes.ppu.pixels);
		assert.deepEqual((a.nes.mapper as unknown as { prgRam: Uint8Array }).prgRam, (b.nes.mapper as unknown as { prgRam: Uint8Array }).prgRam);
	}
	assert.ok(epochs <= 3, `the epoch moved ${epochs} times in 3 pulls`);
});
