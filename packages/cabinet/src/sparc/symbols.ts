// The symbol table of a SunOS 4 a.out, such as /vmunix: what the panels name addresses with.
// struct exec is 32 bytes (a_magic in the low half of the first word, then text, data, bss,
// syms, entry, trsize, drsize); OMAGIC and NMAGIC text follows the header, ZMAGIC text holds it.
// Each nlist is 12 bytes (strx, type, other, desc, value); the string table follows them.

const OMAGIC = 0o407;
const NMAGIC = 0o410;
const ZMAGIC = 0o413;
const N_STAB = 0xe0;
const N_TYPE = 0x1e;
const N_TEXT = 4;
const N_DATA = 6;
const N_BSS = 8;

export interface Symbol {
	name: string;
	value: number;
	/** In the text, as opposed to data or bss. */
	text: boolean;
	/** Global (N_EXT), as opposed to a file's static. */
	global: boolean;
}

export class Symbols {
	/** By value; for one value, globals first. */
	readonly list: Symbol[];
	private byName = new Map<string, Symbol>();

	constructor(list: Symbol[]) {
		this.list = [...list].sort((a, b) => a.value - b.value || Number(b.global) - Number(a.global));
		for (const s of this.list) if (s.global || !this.byName.has(s.name)) this.byName.set(s.name, s);
	}

	/** The symbol an address is in: the last one at or below it. */
	at(va: number): { symbol: Symbol; offset: number } | null {
		const l = this.list;
		va >>>= 0;
		let lo = 0;
		let hi = l.length - 1;
		if (hi < 0 || va < l[0]!.value) return null;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (l[mid]!.value <= va) lo = mid;
			else hi = mid - 1;
		}
		while (lo > 0 && l[lo - 1]!.value === l[lo]!.value && l[lo - 1]!.global) lo--;
		return { symbol: l[lo]!, offset: va - l[lo]!.value };
	}

	get(name: string): Symbol | undefined {
		return this.byName.get(name);
	}
}

/** The text, data and bss symbols of an a.out, or null if it is not one or has none. */
export function aoutSymbols(file: Uint8Array): Symbols | null {
	return aoutSymbolsRead((at, n) => file.subarray(at, at + n));
}

/** The same from a reader of byte ranges, which is asked for the header, the symbols and the strings only. */
export function aoutSymbolsRead(read: (at: number, length: number) => Uint8Array): Symbols | null {
	const head = read(0, 32);
	if (head.length < 32) return null;
	const h = new DataView(head.buffer, head.byteOffset, 32);
	const magic = h.getUint32(0) & 0xffff;
	if (magic !== OMAGIC && magic !== NMAGIC && magic !== ZMAGIC) return null;
	const symoff = (magic === ZMAGIC ? 0 : 32) + h.getUint32(4) + h.getUint32(8) + h.getUint32(24) + h.getUint32(28);
	const nsyms = h.getUint32(16);
	const sizeBytes = read(symoff + nsyms, 4);
	if (!nsyms || sizeBytes.length < 4) return null;
	const syms = read(symoff, nsyms);
	const strs = read(symoff + nsyms, new DataView(sizeBytes.buffer, sizeBytes.byteOffset, 4).getUint32(0));
	const v = new DataView(syms.buffer, syms.byteOffset, syms.byteLength);
	const list: Symbol[] = [];
	for (let at = 0; at + 12 <= syms.length; at += 12) {
		const type = syms[at + 4]!;
		const kind = type & N_TYPE;
		if (type & N_STAB || (kind !== N_TEXT && kind !== N_DATA && kind !== N_BSS)) continue;
		const strx = v.getUint32(at);
		if (strx < 4 || strx >= strs.length) continue;
		let end = strx;
		while (end < strs.length && strs[end]) end++;
		const name = String.fromCharCode(...strs.subarray(strx, end));
		if (!name || name.endsWith(".o")) continue;
		list.push({ name, value: v.getUint32(at + 8), text: kind === N_TEXT, global: !!(type & 1) });
	}
	return list.length ? new Symbols(list) : null;
}
