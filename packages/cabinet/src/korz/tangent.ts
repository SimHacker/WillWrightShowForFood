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
	/**
	 * Another machine's state taken in place, read straight from it, if the machine can: no copy is
	 * made first, and the code compiled on this one is kept unless what it came from changed.
	 */
	pull?(from: this): void;
}

export class Tangent<M extends Restorable<S>, S> {
	/** How many questions it has answered. */
	asked = 0;

	constructor(readonly side: M) {}

	/** The live machine's state brought over: pulled straight across if the machine can, else saved and loaded. */
	private take(live: M): void {
		if (this.side.pull) this.side.pull(live);
		else this.side.load(live.save());
	}

	/** Ask the program a question in a universe that collapses when it returns. */
	ask<R>(live: M, question: (side: M) => R): R {
		this.take(live);
		this.asked++;
		return question(this.side);
	}

	/** Several questions from the same moment, each from the live state as it was when asked. */
	askAll<R>(live: M, questions: ((side: M) => R)[]): R[] {
		return questions.map((q) => {
			this.take(live);
			this.asked++;
			return q(this.side);
		});
	}
}
