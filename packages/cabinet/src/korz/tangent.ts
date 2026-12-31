/**
 * Tangent runs (KORZ-MACHINES.md, "Tangent runs"): a second machine beside the live one, its state
 * pulled from the live one in place, a question run on it, and the answer returned. The live machine
 * is never touched. The side machine lives as long as the tangent does, so its compiled code stays
 * warm from one question to the next.
 *
 * Any machine fits that can take its whole state and put it back: the NES, the Apple, the C64.
 */
export interface Restorable<S> {
	/** The whole machine's state, between instructions. */
	save(): S;
	/** That state put back, in place. */
	load(state: S): void;
}

export class Tangent<M extends Restorable<S>, S> {
	/** How many questions it has answered. */
	asked = 0;

	constructor(readonly side: M) {}

	/** Ask the program a question in a universe that collapses when it returns. */
	ask<R>(live: Restorable<S>, question: (side: M) => R): R {
		this.side.load(live.save());
		this.asked++;
		return question(this.side);
	}

	/** Several questions from the same moment, each from the live state as it was when asked. */
	askAll<R>(live: Restorable<S>, questions: ((side: M) => R)[]): R[] {
		const at = live.save();
		return questions.map((q) => {
			this.side.load(at);
			this.asked++;
			return q(this.side);
		});
	}
}
