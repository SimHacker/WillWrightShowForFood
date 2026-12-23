import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ProDOSVolume } from "../apple2/prodos.js";
import { assemble65 } from "./ca65.js";
import { figFacts } from "./fig65.js";
import { output65, recover65 } from "./recover65.js";

const hex = (source: string): string => {
	const r = assemble65(source);
	assert.deepEqual(r.errors, []);
	return Buffer.from(output65(r)).toString("hex");
};
// Every expected value here is what cc65's own ca65 and ld65 make of the same source.

test("operand sizes, and a forward reference is absolute", () => {
	assert.equal(hex(".org $1000\nz = $12\nlda z\nlda a:z\nlda later\nlater = $34\nlda (z),y\nsta z,y\nldx z,y"), "a512ad1200ad3400b112991200b612");
});

test("NOP is $EA on the 65C02 too, which has other opcodes that do nothing", () => {
	assert.equal(hex('.setcpu "W65C02"\n.org $1000\nnop\nbra *+2\nphx'), "ea8000da");
});

test("expressions bind the way ca65's do", () => {
	assert.equal(hex(".org $1000\n.byte 1+2*3, 7&3|8, 1<<4, 5<>5, <$1234+1, 10 .mod 3, 2+3=5\n.word .loword(-1), *, 1|2+4"), "070b1000350101ffff09100700");
});

test("macros with locals, blank arguments and recursion", () => {
	assert.equal(hex(".org $1000\n.macro ld2 a1,b1\n.local s\nlda #a1\n.ifnblank b1\nldx #b1\n.endif\ns: bne s\n.endmacro\nld2 1,2\nld2 3\n.macro nest n\n.if n>0\n.byte n\nnest n-1\n.endif\n.endmacro\nnest 3"), "a901a202d0fea903d0fe030201");
});

test("scopes, cheap labels and unnamed labels", () => {
	assert.equal(hex(".org $1000\n.proc a1\nx1: jmp x1\n@c: bne @c\nx2:\n@c: bne @c\n.endproc\nx1: jmp a1::x1\n: dex\nbne :-\nbeq :+\n: rts"), "4c0010d0fed0fe4c0010cad0fdf00060");
});

test("an error names the line, and the macro call it came through", () => {
	const r = assemble65(".org $1000\n.macro bad\nlda #300\n.endmacro\nbad");
	assert.match(r.errors[0]!, /source\.s:3: 300 doesn't fit in a byte[^]*in bad, called at source\.s:5/);
});

test("a doc comment goes with its label, YAML and all", () => {
	const r = assemble65(".org $1000\n;; Wait a while.\n;; ---\n;; spoils: [x]\n.proc wait\ndex\nbne wait\nrts\n.endproc");
	assert.deepEqual(r.docs.map((d) => [d.name, d.kind, d.addr, d.end, d.text, d.meta]), [["wait", "proc", 0x1000, 0x1004, "Wait a while.", { spoils: ["x"] }]]);
});

test("code comes back as source: odd sizes, a jump into an instruction, bytes after an MLI call", () => {
	const bytes = Uint8Array.from([0xad, 0x12, 0x00, 0x2c, 0xa9, 0x01, 0xd0, 0xfc, 0x20, 0x00, 0xbf, 0xc8, 0x00, 0x20, 0x60, 0x02, 0xff]);
	const r = recover65([{ addr: 0x2000, bytes }], { entries: [0x2000] });
	assert.deepEqual(r.problems, []);
	assert.match(r.source, /lda a:\$0012/);
	assert.match(r.source, /L2004 = \* \+ 1/);
	assert.match(r.source, /\.byte \$C8,\$00,\$20/);
	assert.equal(r.code, 12);
});

test("every byte of Don's H19 terminal comes back through source", () => {
	const disk = new URL("../../disks/apple2/forth/forth.po", import.meta.url);
	const file = ProDOSVolume.fromImage(new Uint8Array(readFileSync(disk)), "forth.po").read("H19.SYSTEM");
	const pieces = [{ addr: 0x800, bytes: file.slice(0, 0x2000) }, { addr: 0x4000, bytes: file.slice(0x2000) }];
	const forth = figFacts(pieces);
	const r = recover65(pieces, { ...forth, entries: [0x800, 0x84c, ...forth.entries] });
	assert.deepEqual(r.problems, []);
	assert.deepEqual(output65(r.result), file);
	assert.equal(forth.words.length, 848);
	assert.ok(forth.words.filter((w) => w.pad).every((w) => (w.cfa & 0xff) === 0), "a padded name puts the code field at the start of a page");
	assert.ok(forth.words.every((w) => (w.cfa & 0xff) !== 0xff), "and no code field straddles one");
});
