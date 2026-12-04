// Zips as the cabinet writes its snapshots (packages/cabinet/src/save/zip.ts): stored or deflated
// entries, no zip64. Entries are kept as stored, so a rewrite copies the ones it does not change
// byte for byte. Browser-safe: deflate is the platform's CompressionStream.

export interface ZipEntry {
	name: string;
	/** 0 stored, 8 deflated. */
	method: number;
	crc: number;
	size: number;
	/** The bytes as they sit in the zip. */
	stored: Uint8Array;
}

const CRC = new Uint32Array(256).map((_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c;
});

export function crc32(data: Uint8Array): number {
	let c = 0xffffffff;
	for (let i = 0; i < data.length; i++) c = CRC[(c ^ data[i]!) & 0xff]! ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

async function through(data: Uint8Array, stream: TransformStream<Uint8Array, Uint8Array>): Promise<Uint8Array> {
	const out = new Blob([new Uint8Array(data)]).stream().pipeThrough(stream);
	return new Uint8Array(await new Response(out).arrayBuffer());
}

export function readZip(bytes: Uint8Array): ZipEntry[] {
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	let eocd = -1;
	for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i--)
		if (v.getUint32(i, true) === 0x06054b50) {
			eocd = i;
			break;
		}
	if (eocd < 0) throw new Error("not a zip");
	const count = v.getUint16(eocd + 10, true);
	let cd = v.getUint32(eocd + 16, true);
	const out: ZipEntry[] = [];
	for (let n = 0; n < count; n++) {
		if (v.getUint32(cd, true) !== 0x02014b50) throw new Error("the zip's directory is damaged");
		const method = v.getUint16(cd + 10, true);
		const crc = v.getUint32(cd + 16, true);
		const csize = v.getUint32(cd + 20, true);
		const size = v.getUint32(cd + 24, true);
		const nameLen = v.getUint16(cd + 28, true);
		const skip = nameLen + v.getUint16(cd + 30, true) + v.getUint16(cd + 32, true);
		const name = new TextDecoder().decode(bytes.subarray(cd + 46, cd + 46 + nameLen));
		const local = v.getUint32(cd + 42, true);
		if (v.getUint32(local, true) !== 0x04034b50) throw new Error(`${name}: the zip entry is damaged`);
		const at = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
		out.push({ name, method, crc, size, stored: bytes.subarray(at, at + csize) });
		cd += 46 + skip;
	}
	return out;
}

export async function entryBytes(e: ZipEntry): Promise<Uint8Array> {
	const data = e.method === 0 ? e.stored : e.method === 8 ? await through(e.stored, new DecompressionStream("deflate-raw")) : null;
	if (!data) throw new Error(`${e.name}: zip method ${e.method} is not supported`);
	if (data.length !== e.size) throw new Error(`${e.name} is ${data.length} bytes, the zip says ${e.size}`);
	return data;
}

/** An entry for new bytes, deflated as the cabinet does when it is 64 KB or more. */
export async function makeEntry(name: string, data: Uint8Array): Promise<ZipEntry> {
	const method = data.length >= 65536 ? 8 : 0;
	return { name, method, crc: crc32(data), size: data.length, stored: method ? await through(data, new CompressionStream("deflate-raw")) : data };
}

export function writeZip(entries: readonly ZipEntry[]): Uint8Array {
	const enc = new TextEncoder();
	const names = entries.map((e) => enc.encode(e.name));
	const localSize = entries.reduce((n, e, i) => n + 30 + names[i]!.length + e.stored.length, 0);
	const cdSize = names.reduce((n, name) => n + 46 + name.length, 0);
	const out = new Uint8Array(localSize + cdSize + 22);
	const v = new DataView(out.buffer);
	let at = 0;
	const offsets: number[] = [];
	entries.forEach((e, i) => {
		const name = names[i]!;
		offsets.push(at);
		v.setUint32(at, 0x04034b50, true);
		v.setUint16(at + 4, 20, true);
		v.setUint16(at + 6, 0x800, true);
		v.setUint16(at + 8, e.method, true);
		v.setUint32(at + 14, e.crc, true);
		v.setUint32(at + 18, e.stored.length, true);
		v.setUint32(at + 22, e.size, true);
		v.setUint16(at + 26, name.length, true);
		out.set(name, at + 30);
		out.set(e.stored, at + 30 + name.length);
		at += 30 + name.length + e.stored.length;
	});
	const cdAt = at;
	entries.forEach((e, i) => {
		const name = names[i]!;
		v.setUint32(at, 0x02014b50, true);
		v.setUint16(at + 4, 20, true);
		v.setUint16(at + 6, 20, true);
		v.setUint16(at + 8, 0x800, true);
		v.setUint16(at + 10, e.method, true);
		v.setUint32(at + 16, e.crc, true);
		v.setUint32(at + 20, e.stored.length, true);
		v.setUint32(at + 24, e.size, true);
		v.setUint16(at + 28, name.length, true);
		v.setUint32(at + 42, offsets[i]!, true);
		out.set(name, at + 46);
		at += 46 + name.length;
	});
	v.setUint32(at, 0x06054b50, true);
	v.setUint16(at + 8, entries.length, true);
	v.setUint16(at + 10, entries.length, true);
	v.setUint32(at + 12, cdSize, true);
	v.setUint32(at + 16, cdAt, true);
	return out;
}
