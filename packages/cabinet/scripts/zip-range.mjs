// One file out of a zip on a web server, without fetching the rest: the zip's index is at its end,
// so a range request reads it, and another reads the one entry, which is then inflated.
//   node scripts/zip-range.mjs URL NAME-IN-ZIP OUT
import { writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

const [url, name, out] = process.argv.slice(2);
if (!url || !name || !out) throw new Error("usage: zip-range.mjs URL NAME-IN-ZIP OUT");
const range = async (from, to) => {
	const r = await fetch(url, { headers: { Range: `bytes=${from}-${to}` } });
	if (r.status !== 206) throw new Error(`${url}: no range requests (HTTP ${r.status})`);
	return Buffer.from(await r.arrayBuffer());
};
const head = await fetch(url, { method: "HEAD" });
const size = Number(head.headers.get("content-length"));
// The end of central directory record is in the last 64K + 22 bytes.
const tail = await range(Math.max(0, size - 65_558), size - 1);
const eocd = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
if (eocd < 0) throw new Error("no end of central directory");
let cdSize = tail.readUInt32LE(eocd + 12);
let cdAt = tail.readUInt32LE(eocd + 16);
// A zip64 archive keeps the real numbers in its zip64 end record.
if (cdAt === 0xffffffff) {
	const loc = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x06, 0x06]));
	cdSize = Number(tail.readBigUInt64LE(loc + 40));
	cdAt = Number(tail.readBigUInt64LE(loc + 48));
}
const cd = await range(cdAt, cdAt + cdSize - 1);
for (let p = 0; p < cd.length && cd.readUInt32LE(p) === 0x02014b50; ) {
	const method = cd.readUInt16LE(p + 10);
	const csize = cd.readUInt32LE(p + 20);
	const nlen = cd.readUInt16LE(p + 28);
	const elen = cd.readUInt16LE(p + 30);
	const clen = cd.readUInt16LE(p + 32);
	const local = cd.readUInt32LE(p + 42);
	const entry = cd.subarray(p + 46, p + 46 + nlen).toString("utf8");
	if (entry === name) {
		const lh = await range(local, local + 29);
		const data = await range(local + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28), local + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28) + csize - 1);
		writeFileSync(out, method === 8 ? inflateRawSync(data) : data);
		process.exit(0);
	}
	p += 46 + nlen + elen + clen;
}
throw new Error(`${name} is not in ${url}`);
