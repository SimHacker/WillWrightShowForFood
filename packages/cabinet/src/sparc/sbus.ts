// An SBus card in one of the sun4c's three slots. Each slot is 32 MB of type 1 space from
// 0x0a000000 (MAME's sbus.cpp); the card sees the offset within its slot.

export interface SbusHost {
	/** The CPU cycle count. */
	now(): number;
	/** CPU cycles a second. */
	readonly clock: number;
	/** Calls fn once the CPU has run to cycle t. */
	at(t: number, fn: () => void): void;
	/** The card's interrupt line changed. */
	irq(): void;
}

export interface SbusCard {
	/** The SBus interrupt level, 1 to 7, the card raises. */
	readonly level: number;
	readonly irq: boolean;
	attach(host: SbusHost): void;
	reset(): void;
	/** Reschedules the card's own timers after the board drops its event queue. */
	resume?(): void;
	/** A word read at a byte offset in the slot, word aligned; mask selects the byte lanes. */
	read(offset: number, mask: number): number;
	write(offset: number, data: number, mask: number): void;
	/**
	 * The byte index in video memory of this page, when the whole 4 KB page is pixels.
	 * The offset is the page-aligned address within the slot.
	 */
	framePage?(offset: number): { vram: Uint8Array; index: number; dirty: Uint8Array; stride: number } | null;
}

/** The processor interrupt level for each SBus level on the sun4c (MAME's sun4c_state). */
export const SBUS_TO_CPU = [0, 1, 2, 3, 5, 7, 8, 9];
