// SHA-1, fed in pieces, for the sha1 sidecars the page keys its caches on. Browser-safe; Node
// code can use node:crypto instead and get the same hex.

export class Sha1 {
	private readonly h = new Uint32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]);
	private readonly block = new Uint8Array(64);
	private readonly w = new Uint32Array(80);
	private fill = 0;
	private length = 0;

	update(data: Uint8Array): this {
		this.length += data.length;
		let i = 0;
		if (this.fill) {
			const n = Math.min(64 - this.fill, data.length);
			this.block.set(data.subarray(0, n), this.fill);
			this.fill += n;
			i = n;
			if (this.fill < 64) return this;
			this.compress(this.block, 0);
			this.fill = 0;
		}
		for (; i + 64 <= data.length; i += 64) this.compress(data, i);
		if (i < data.length) {
			this.block.set(data.subarray(i));
			this.fill = data.length - i;
		}
		return this;
	}

	hex(): string {
		const bits = this.length * 8;
		const pad = new Uint8Array((this.fill < 56 ? 56 : 120) - this.fill + 8);
		pad[0] = 0x80;
		const v = new DataView(pad.buffer);
		v.setUint32(pad.length - 8, Math.floor(bits / 2 ** 32));
		v.setUint32(pad.length - 4, bits >>> 0);
		this.update(pad);
		return [...this.h].map((x) => x.toString(16).padStart(8, "0")).join("");
	}

	private compress(b: Uint8Array, at: number): void {
		const w = this.w;
		for (let t = 0; t < 16; t++) w[t] = (b[at + t * 4]! << 24) | (b[at + t * 4 + 1]! << 16) | (b[at + t * 4 + 2]! << 8) | b[at + t * 4 + 3]!;
		for (let t = 16; t < 80; t++) {
			const x = w[t - 3]! ^ w[t - 8]! ^ w[t - 14]! ^ w[t - 16]!;
			w[t] = (x << 1) | (x >>> 31);
		}
		let [a, b2, c, d, e] = this.h as unknown as [number, number, number, number, number];
		for (let t = 0; t < 80; t++) {
			const f = t < 20 ? (b2 & c) | (~b2 & d) : t < 40 ? b2 ^ c ^ d : t < 60 ? (b2 & c) | (b2 & d) | (c & d) : b2 ^ c ^ d;
			const k = t < 20 ? 0x5a827999 : t < 40 ? 0x6ed9eba1 : t < 60 ? 0x8f1bbcdc : 0xca62c1d6;
			const tmp = (((a << 5) | (a >>> 27)) + f + e + k + w[t]!) | 0;
			e = d;
			d = c;
			c = (b2 << 30) | (b2 >>> 2);
			b2 = a;
			a = tmp;
		}
		this.h[0] = this.h[0]! + a;
		this.h[1] = this.h[1]! + b2;
		this.h[2] = this.h[2]! + c;
		this.h[3] = this.h[3]! + d;
		this.h[4] = this.h[4]! + e;
	}
}

export const sha1 = (data: Uint8Array): string => new Sha1().update(data).hex();
