/**
 * Engelbart's mouse, from the wheels up. Two wheels stand at right angles under the body, each on
 * the shaft of a potentiometer. A wheel turns by the part of a movement that lies along its own
 * rolling direction and slides sideways through the rest, so a mouse held at an angle moves the
 * cursor at that angle. The computer reads the two voltages, not motion. At the end of a
 * potentiometer's travel its wheel stops and drags. Pick the mouse up and nothing turns.
 *
 * "Potentiometers are connected to the orthogonal wheels on the mouse, and they provide analogue
 * signals that are translated into digital x and y coordinates by a two channel A to D convertor."
 * Donald Andrews, "Line processor", AFIPS 1974.
 */

export interface MouseShape {
	/** Wheel radius, millimetres. */
	radius: number;
	/** Turns of a potentiometer from one stop to the other. */
	turns: number;
}

/** Placeholders until an original is measured: together they give 250 mm of travel each way. */
export const SHAPE: MouseShape = { radius: 13.3, turns: 3 };

export interface Rolled {
	/** Change in each potentiometer's reading, in fractions of its whole travel. */
	dx: number;
	dy: number;
	/** A wheel hit its stop on this move, and wasn't there before. */
	clunk: boolean;
}

export class WheelMouse {
	/** Where the body is on the desk, millimetres, x right and y away from the hand. */
	x = 0;
	y = 0;
	/** How far it is turned, radians, counterclockwise from above. */
	angle = 0;
	lifted = false;
	/** The potentiometers, 0 to 1. */
	potX = 0.5;
	potY = 0.5;

	constructor(readonly shape: MouseShape = SHAPE) {}

	/** Millimetres of rolling that take a potentiometer from stop to stop. */
	get travel(): number {
		return 2 * Math.PI * this.shape.radius * this.shape.turns;
	}

	/** Each wheel's angle, radians, from the middle of its travel. */
	get wheels(): { x: number; y: number } {
		const all = 2 * Math.PI * this.shape.turns;
		return { x: (this.potX - 0.5) * all, y: (this.potY - 0.5) * all };
	}

	/** Slide the body across the desk. */
	move(dx: number, dy: number): Rolled {
		this.x += dx;
		this.y += dy;
		if (this.lifted) return { dx: 0, dy: 0, clunk: false };
		const c = Math.cos(this.angle);
		const s = Math.sin(this.angle);
		const [wasX, wasY] = [this.potX, this.potY];
		this.potX = clamp(wasX + (dx * c + dy * s) / this.travel);
		this.potY = clamp(wasY + (dy * c - dx * s) / this.travel);
		return {
			dx: this.potX - wasX,
			dy: this.potY - wasY,
			clunk: hit(wasX, this.potX) || hit(wasY, this.potY),
		};
	}

	/** What the converter reads, `bits` wide on each axis. */
	read(bits = 8): { x: number; y: number } {
		const top = 2 ** bits - 1;
		return { x: Math.round(this.potX * top), y: Math.round(this.potY * top) };
	}
}

const clamp = (n: number): number => Math.max(0, Math.min(1, n));
const hit = (was: number, is: number): boolean => is !== was && (is === 0 || is === 1);
