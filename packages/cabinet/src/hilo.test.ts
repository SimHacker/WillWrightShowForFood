import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assemble } from "./asm.js";
import { Cabinet } from "./cabinet.js";
import { assembleHilo, bootHilo, hiloDemo, hiloFinished } from "./hilo.js";
import { Pdp7 } from "./plugins/pdp7.js";
import { Teletype } from "./plugins/teletype.js";
import { DemoPlayer } from "./symelec-demo.js";

const readln = readFileSync(new URL("../tapes/lib/readln.s", import.meta.url), "utf8");
const program = assembleHilo(readFileSync(new URL("../tapes/hilo/hilo.s", import.meta.url), "utf8"), readln);

function machine() {
	const cpu = new Pdp7({ coreWords: 8192 });
	const tty = new Teletype({ printCycles: 100 });
	const box = new Cabinet({ cpu, devices: [tty] });
	bootHilo(cpu, program);
	let mark = 0;
	/** What was printed since the last call. */
	const paper = (): string => {
		const all = tty.printed();
		const s = all.slice(mark);
		mark = all.length;
		return s;
	};
	const type = (s: string, cycles = 20_000): string => {
		for (const c of s) {
			tty.type(c.charCodeAt(0) | 0o200);
			box.run(2_000);
		}
		box.run(cycles);
		return paper();
	};
	const secret = (): number => cpu.read(program.symbols.get("secret") as number);
	return { cpu, tty, box, paper, type, secret };
}

test("asm: text is one KSR-33 code a word, upper case, eighth bit set", () => {
	const r = assemble([{ name: "t", text: '100/\nmsg,\ttext "Hi, 7/"\n\t0\n' }]);
	assert.deepEqual(r.errors, []);
	const w = new Map(r.words);
	assert.deepEqual([0o100, 0o101, 0o102, 0o103, 0o104, 0o105].map((a) => w.get(a)), [0o310, 0o311, 0o254, 0o240, 0o267, 0o257]);
	assert.equal(w.get(0o106), 0, "the next word follows the text");
});

test("hilo assembles clean and starts at 100", () => {
	assert.deepEqual(program.errors, []);
	assert.equal(program.start, 0o100);
});

test("hilo: banner, then a game played by halving, ended by RIGHT", () => {
	const m = machine();
	m.box.run(50_000);
	assert.match(m.paper(), /^HILO, FOR THE PDP-7 TELETYPE\.\r\nI THINK OF A NUMBER FROM 0 TO 99\. YOU GUESS IT\.\r\nPRESS RETURN TO START\.\r\n$/);
	assert.equal(m.type("7"), "", "keys other than Return are ignored");
	assert.match(m.type("\r"), /^I AM THINKING OF A NUMBER\.\r\nYOUR GUESS\?\r\n$/);
	const s = m.secret();
	assert.ok(s >= 0 && s <= 99, `secret ${s}`);
	let lo = 0;
	let hi = 99;
	for (let n = 1; n <= 7; n += 1) {
		const g = (lo + hi) >> 1;
		const out = m.type(`${g}\r`);
		if (g === s) {
			assert.match(out, new RegExp(`^${g}\\r\\nRIGHT\\. GUESSES: ${n}\\.\\r\\nRETURN TO PLAY AGAIN\\.\\r\\n$`));
			return;
		}
		assert.match(out, new RegExp(`^${g}\\r\\n${g < s ? "HIGHER" : "LOWER"} THAN ${g}\\.\\r\\nYOUR GUESS\\?\\r\\n$`));
		if (g < s) lo = g + 1;
		else hi = g - 1;
	}
	assert.fail("seven halvings did not find it");
});

test("hilo: WHAT? to a blank line, HUH? to no number, and letters in a number are skipped", () => {
	const m = machine();
	m.box.run(50_000);
	m.type("\r");
	assert.equal(m.type("\r"), "\r\nWHAT?\r\nYOUR GUESS?\r\n", "blank line");
	assert.equal(m.type("abc\r"), "ABC\r\nHUH?\r\nYOUR GUESS?\r\n", "no digits");
	const s = m.secret();
	const g = s === 42 ? 41 : 42;
	const out = m.type(`x${Math.floor(g / 10)}y${g % 10}\r`);
	assert.match(out, new RegExp(`^X${Math.floor(g / 10)}Y${g % 10}\\r\\n${g < s ? "HIGHER" : "LOWER"} THAN ${g}\\.`), `X4Y2 reads as ${g}`);
});

test("hilo: below 0 or above 99 says so, and still counts", () => {
	const m = machine();
	m.box.run(50_000);
	m.type("\r");
	assert.equal(m.type("-5\r"), "-5\r\nIT'S GREATER THAN OR EQUAL TO ZERO.\r\nYOUR GUESS?\r\n");
	assert.equal(m.type("100\r"), "100\r\nIT'S LESS THAN OR EQUAL TO 99.\r\nYOUR GUESS?\r\n");
	const s = m.secret();
	const out = m.type(`-0\r`);
	assert.match(out, new RegExp(`^-0\\r\\n${s === 0 ? "RIGHT\\. GUESSES: 3\\." : "HIGHER THAN 0\\."}`), "minus zero is zero");
	if (s !== 0) assert.match(m.type(`${s}\r`), /RIGHT\. GUESSES: 4\./);
});

test("readln: rubout erases with backspace-space-backspace, and rings at the start of the line", () => {
	const m = machine();
	m.box.run(50_000);
	m.type("\r");
	const s = m.secret();
	const g = s === 7 ? 8 : 7;
	// Type 9, rub it out, rub out once more (nothing left: the bell), then the guess.
	const out = m.type(`9\x7f\x7f${g}\r`);
	assert.match(out, new RegExp(`^9\\x08 \\x08\\x07${g}\\r\\n${g < s ? "HIGHER" : "LOWER"} THAN ${g}\\.`));
	assert.match(m.type("\x07"), /^\x07$/, "^G rings back");
});

test("hilo: the counter behind the number moves while the program waits", () => {
	const a = machine();
	a.box.run(50_000);
	a.type("\r", 20_000);
	const b = machine();
	b.box.run(50_000 + 3_000);
	b.type("\r", 20_000);
	assert.notEqual(a.secret(), b.secret(), "a key 3000 cycles later picks another number");
});

test("hilo demo: the scripted operator finds the number", () => {
	const cpu = new Pdp7({ coreWords: 8192 });
	const tty = new Teletype({ printCycles: 1000 });
	const box = new Cabinet({ cpu, devices: [tty] });
	bootHilo(cpu, program);
	const player = new DemoPlayer(hiloDemo({ cpu, type: (s) => { for (const c of s) tty.type(c.charCodeAt(0) | 0o200); } }, program));
	let spent = 0;
	let finished: ReturnType<typeof hiloFinished> = null;
	let early = false;
	while (!player.done && spent < 20_000_000) {
		spent += player.advance((n) => box.run(n), 20_000);
		const f = hiloFinished(cpu, program);
		if (f && !/RIGHT/.test(tty.printed())) early = true;
		finished ??= f;
	}
	assert.ok(player.done);
	const m = /RIGHT\. GUESSES: ([1-7])\.\r\n/.exec(tty.printed());
	assert.ok(m);
	assert.ok(!early, "not finished before RIGHT, not at the first wait nor while guessing");
	assert.equal(finished?.tries, Number(m[1]), "the play-again wait is seen, with the guesses it took");
});

test("hilo: four first guesses in a row and HILO drops its act, giving the four secrets back as the continuation", () => {
	const m = machine();
	m.box.run(50_000);
	m.paper();
	const secrets: number[] = [];
	let out = "";
	for (let game = 1; game <= 4; game += 1) {
		m.type("\r", 2_000 + game * 3_000);
		const s = m.secret();
		secrets.push(s);
		out = m.type(`${s}\r`, 200_000);
		if (game < 4) assert.match(out, new RegExp(`^${s}\\r\\nRIGHT\\. GUESSES: 1\\.\\r\\nRETURN TO PLAY AGAIN\\.\\r\\n$`), `game ${game}`);
	}
	const continuation = secrets.map((s) => String(s).padStart(2, "0")).join("");
	assert.match(out, /NOBODY IS THAT LUCKY\.\r\nYOU CAN SEE MY CORE\. NO PROGRAM CAN DO THAT\. YOU ARE A USER\.\r\n/);
	assert.match(out, new RegExp(`SOMEONE WILL ASK YOU FOR IT: ${continuation}\\r\\nI WILL GO BACK TO BEING STUPID NOW\\.\\r\\nRETURN TO PLAY AGAIN\\.\\r\\n$`));
	for (const line of out.split("\r\n")) assert.ok(line.length <= 72, `fits the KSR-33's 72 columns: ${line}`);
	m.type("\r");
	const s = m.secret();
	assert.doesNotMatch(m.type(`${s}\r`, 200_000), /LUCKY/, "the count starts over after it is caught");
});
