import { type Assist, type Discipline, type Prompt, Tty } from "./tty.js";

/**
 * The terminal for SimCity's console: lines edited here and printed as typed, since the console
 * does not echo, and Tcl to try.
 */
export class SimCityConsoleTty extends Tty {
	override readonly kind = "SimCity's Tcl console";
	constructor(disc: Partial<Discipline> = {}) {
		super({ mode: "cooked", echo: true, eol: "\n", immediate: "", eof: "", ...disc });
	}
	override assist(): Assist {
		return {
			controls: [],
			examples: [
				{ text: "sim Funds 1000000", does: "a million dollars" },
				{ text: "sim TaxRate 0", does: "no taxes" },
				{ text: "sim Disasters 0", does: "no disasters" },
				{ text: "sim Speed 7", does: "the fastest the simulation runs" },
				{ text: "sim Year", does: "the year" },
				{ text: "sim Tile 60 50", does: "the tile at column 60, row 50" },
				{ text: "melt", does: "the heat automaton: the city melts (oops stops it)" },
				{ text: "eco", does: "Rudy Rucker's eco rule, Brian's Brain with Don's anti-life (oops stops it)" },
				{ text: "oops", does: "stops the automaton" },
				{ text: "sim MakeMonster", does: "a monster" },
				{ text: "info procs UI*", does: "the interface's procedures" },
			],
		};
	}
	override prompt(): Prompt | null {
		const last = this.paper.lines[this.paper.lines.length - 1] ?? "";
		if (last === "% ") return { kind: "tcl", ask: "a Tcl command" };
		if (last === "> ") return { kind: "more", ask: "the rest of the command" };
		return null;
	}
}
