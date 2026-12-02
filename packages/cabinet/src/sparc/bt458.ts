// The Brooktree Bt458 colour map, after MAME's video/bt45x.cpp: 256 colours and 4 overlay colours
// of 8-bit red, green and blue, written a component at a time through four ports.

const PORT_ADDRESS = 0;
const PORT_PALETTE = 1;
const PORT_REGISTER = 2;
const PORT_OVERLAY = 3;

const REG_READ_MASK = 4;
const REG_BLINK_MASK = 5;
const REG_COMMAND = 6;
const REG_CONTROL = 7;

export class Bt458 {
	/** Red, green, blue for each of the 256 colours. */
	readonly colors = new Uint8Array(256 * 3);
	readonly overlay = new Uint8Array(4 * 3);
	/** The colours as 0xAABBGGRR words, for an RGBA canvas on a little-endian machine. */
	readonly abgr = new Uint32Array(256).fill(0xff000000);
	/** Bumped on every colour change, so a display can tell when to recolour. */
	generation = 0;
	address = 0;
	/** Which of red, green, blue the next palette byte is. */
	rgb = 0;
	readMask = 0xff;
	blinkMask = 0;
	command = 0;
	control = 0;

	read(port: number): number {
		switch (port) {
			case PORT_ADDRESS:
				return this.address;
			case PORT_PALETTE: {
				const v = this.colors[this.address * 3 + this.rgb]!;
				this.advance();
				return v;
			}
			case PORT_REGISTER:
				switch (this.address) {
					case REG_READ_MASK: return this.readMask;
					case REG_BLINK_MASK: return this.blinkMask;
					case REG_COMMAND: return this.command;
					case REG_CONTROL: return this.control;
				}
				return 0;
			case PORT_OVERLAY: {
				const v = this.overlay[(this.address & 3) * 3 + this.rgb]!;
				this.advance();
				return v;
			}
		}
		return 0;
	}

	write(port: number, b: number): void {
		switch (port) {
			case PORT_ADDRESS:
				this.address = b;
				this.rgb = 0;
				return;
			case PORT_PALETTE: {
				const a = this.address;
				this.colors[a * 3 + this.rgb] = b;
				if (this.rgb === 2) {
					const c = this.colors;
					this.abgr[a] = (0xff000000 | (c[a * 3 + 2]! << 16) | (c[a * 3 + 1]! << 8) | c[a * 3]!) >>> 0;
					this.generation++;
				}
				this.advance();
				return;
			}
			case PORT_REGISTER:
				switch (this.address) {
					case REG_READ_MASK: this.readMask = b; return;
					case REG_BLINK_MASK: this.blinkMask = b; return;
					case REG_COMMAND: this.command = b; return;
					case REG_CONTROL: this.control = b; return;
				}
				return;
			case PORT_OVERLAY:
				this.overlay[(this.address & 3) * 3 + this.rgb] = b;
				this.advance();
				return;
		}
	}

	/** Rebuilds the display colours from `colors` after a snapshot load. */
	recolor(): void {
		const c = this.colors;
		for (let a = 0; a < 256; a++) this.abgr[a] = (0xff000000 | (c[a * 3 + 2]! << 16) | (c[a * 3 + 1]! << 8) | c[a * 3]!) >>> 0;
		this.generation++;
	}

	private advance(): void {
		this.rgb = (this.rgb + 1) % 3;
		if (this.rgb === 0) this.address = (this.address + 1) & 0xff;
	}
}
