/**
 * A duel of two MacLisps on two of ITS's terminals (LispDuel.svelte). A spell is a line typed at
 * the other's terminal for it to evaluate: it sets IBASE, the base numbers are read in, or BASE,
 * the base they are printed in. What each Lisp counts in is read out of its memory, so what is
 * said of a spell is what it did.
 *
 * 10 is always the base it is read in, so (setq ibase 10) changes nothing, whatever IBASE is. A
 * number with a point is decimal in any base: (setq ibase 10.) is the counterspell.
 */
import { pdp10 } from './pdp10.svelte.js';

/** The TK10 line the second Lisp is on: ITS's TTY 1. */
export const LINE = 0;

/** @typedef {{ id: string, name: string, line: string, about: string }} Spell */
/** @type {Spell[]} */
export const SPELLS = [
	{ id: 'octal', name: 'Octal ears', line: '(setq ibase 8.)', about: 'It reads numbers in octal: you type 10 and it hears eight' },
	{ id: 'binary', name: 'Binary tongue', line: '(setq base 2.)', about: 'It prints numbers in binary' },
	{ id: 'roman', name: 'Roman tongue', line: "(setq base 'roman)", about: 'It prints numbers in Roman numerals, which MacLisp can really do' },
	{ id: 'three', name: 'Ears of three', line: '(setq ibase 3.)', about: 'It reads numbers in base three' },
	{ id: 'both', name: 'Babel', line: '(setq ibase 7. base 5.)', about: 'It reads in base seven and prints in base five' }
];
/** @type {Spell} */
export const WEAK = { id: 'weak', name: 'Weak counterspell', line: '(setq ibase 10 base 10)', about: '10 is read in the base it already has, so if its ears are cursed this does nothing for them' };
/** @type {Spell} */
export const COUNTER = { id: 'counter', name: 'Counterspell', line: '(setq ibase 10. base 10.)', about: 'With a point, 10. is ten in any base' };
export const SUM = '(+ 10 10)';

/** Logging MERLIN in on the line, and starting a Lisp there. @type {import('./its-programs.js').ItsStep[]} */
const SUMMON = [
	{ keys: '\x1a', wait: 'Happy hacking!' },
	{ idle: 2 },
	{ keys: ':tctyp printing\r' },
	{ idle: 1 },
	{ keys: ':login merlin\r' },
	{ idle: 3 },
	{ keys: ':lisp\r', wait: 'Alloc?' },
	{ keys: 'n\r', wait: '*' },
	{ keys: '(setq base 10. ibase 10. *nopoint t)\r', wait: 'T' }
];

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const wait = (/** @type {number} */ ms) => new Promise((ok) => setTimeout(ok, ms));

/** @param {import('./pdp10.svelte.js').ItsWorld} w @param {string} name */
const fact = (w, name) => (w.facts.find((f) => f.label === name)?.text ?? '').replace(/\.$/, '');

/** One of the two: its Lisp as last read, and how to type at it. */
export class Side {
	/** @param {number} tty @param {(text: string) => void} type */
	constructor(tty, type) {
		this.tty = tty;
		this.type = type;
	}

	world = $derived.by(() => pdp10.worlds.find((w) => w.tty === this.tty && w.current && w.language === 'MacLisp') ?? null);
	name = $derived.by(() => this.world?.uname ?? (this.tty ? 'MERLIN' : 'GUEST'));
	ibase = $derived.by(() => (this.world ? fact(this.world, 'IBASE') : ''));
	base = $derived.by(() => (this.world ? fact(this.world, 'BASE') : ''));
	/** What it takes 10 to be. */
	hears = $derived.by(() => (/^\d+$/.test(this.ibase) ? (WORDS[Number(this.ibase)] ?? this.ibase) : this.ibase === 'ROMAN' ? 'not a numeral' : '?'));
	/** How it prints ten. */
	says = $derived.by(() => {
		const b = Number(this.base);
		return this.base === 'ROMAN' ? 'X' : b >= 2 && b <= 36 ? (10).toString(b).toUpperCase() : '?';
	});
	cursed = $derived.by(() => !!this.world && (this.ibase !== '10' || this.base !== '10'));
}

export class LispDuel {
	here = new Side(0, (text) => pdp10.type(text));
	there = new Side(LINE + 1, (text) => pdp10.plugged.get(LINE)?.type(text));
	/** What has happened. @type {string[]} */
	log = $state([]);
	dueling = $state(false);
	terminal = $derived.by(() => pdp10.plugged.get(LINE) ?? null);
	ready = $derived.by(() => !!this.here.world && !!this.there.world && !this.terminal?.phase);

	summon() {
		pdp10.plug(LINE, [{ ...SUMMON[0], phase: 'MERLIN is logging in on TTY 1 and starting a Lisp' }, ...SUMMON.slice(1)]).phase = 'Plugging in TTY 1';
	}

	/** @param {string} text */
	#say(text) {
		this.log = [...this.log, text].slice(-60);
	}

	/** Type a line at a Lisp, and say what became of its bases. @param {Side} from @param {Side} to @param {Spell} spell */
	async cast(from, to, spell) {
		const before = [to.ibase, to.base];
		to.type(`${spell.line}\r`);
		// Read twice a second; a spell that does nothing is known by the wait.
		for (let i = 0; i < 12 && to.ibase === before[0] && to.base === before[1]; i++) await wait(250);
		const what = from === to ? `${from.name} tries ${spell.line}` : `${from.name} casts ${spell.name} on ${to.name}: ${spell.line}`;
		const heard = to.ibase !== before[0] ? `10 is now ${to.hears} to it` : '';
		const said = to.base !== before[1] ? `it prints ten as ${to.says}` : '';
		const did = [heard, said].filter(Boolean).join(' and ');
		this.#say(`${what}. ${did ? `${did[0].toUpperCase()}${did.slice(1)}.` : `Nothing changes: 10 is still ${to.hears} to it.`}`);
	}

	/** They take turns: a spell, a sum to show what it did, and the way back. */
	async duel() {
		if (this.dueling || !this.ready) return;
		this.dueling = true;
		let [from, to] = [this.there, this.here];
		const going = () => this.dueling && this.ready;
		for (const spell of SPELLS) {
			if (!going()) break;
			await this.cast(from, to, spell);
			await wait(1200);
			if (!going()) break;
			to.type(`${SUM}\r`);
			await wait(2500);
			if (going() && to.cursed) await this.cast(to, to, WEAK);
			await wait(1200);
			if (going() && to.cursed) await this.cast(to, to, COUNTER);
			await wait(1500);
			[from, to] = [to, from];
		}
		this.dueling = false;
	}

	stop() {
		this.dueling = false;
	}
}
