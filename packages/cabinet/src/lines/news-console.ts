import { type Assist, type Discipline, type Prompt, Tty } from "./tty.js";

/**
 * The NeWS psh executive: a terminal on a connection Titan opens to the NeWS server's port 2000, where
 * every connection is a PostScript process of its own, as psh's are. The page sends
 * console.ps first (sparcstation/news-workstation/hyperlook-funtime/machine-room/), which begins
 * the NeWS package, OpenWindows' debugger and, where it runs, HyperLook's class, and starts an
 * executive, so the debugger's words work, and HyperLook's, and messages reach HyperLook
 * SimCity's stacks. The executive prints no prompt.
 */
export class NewsConsoleTty extends Tty {
	override readonly kind = "NeWS psh executive";
	constructor(
		private readonly simcity = false,
		disc: Partial<Discipline> = {},
	) {
		super({ mode: "cooked", echo: true, eol: "\n", immediate: "", eof: "", ...disc });
	}
	override assist(): Assist {
		const news = [
			{ text: "3 4 add ==", does: "PostScript adds: 7" },
			{ text: "(Hello from the page) ==", does: "a string, printed back" },
			{ text: "currentcursorlocation exch == ==", does: "where the pointer is" },
			{ text: "framebuffer ==", does: "the screen, as a canvas" },
			{ text: "dbghelp", does: "the debugger's help topics" },
			{ text: "dbgstart", does: "make this process the debugger" },
			{ text: "dbgps", does: "every process on the server (after dbgstart)" },
			{ text: "/errors dbgtopic", does: "the debugger's commands for errors" },
		];
		const simcity = [
			{ text: "[1] /StartScenario /SimCity PostSend", does: "Dullsville (2 San Francisco, 3 Hamburg … 8 Rio)" },
			{ text: "(Hello from the NeWS console) say", does: "a line in the editor's message field" },
			{ text: "[0] /SetSpeed /SimCityEditor PostSend", does: "pause (1 slow … 3 fast)" },
			{ text: "[12] /DoSetWandState /SimCityEditor PostSend", does: "the coal power tool (2 road, 6 residential)" },
			{ text: "NIL /MakeMonster /SimCityEditor PostSend", does: "a monster" },
			{ text: "NIL /MakeTornado /SimCityEditor PostSend", does: "a tornado" },
			{ text: "NIL /MakeEarthquake /SimCityEditor PostSend", does: "an earthquake" },
		];
		return { controls: [], examples: this.simcity ? [...simcity, ...news] : news };
	}
	override prompt(): Prompt | null {
		return { kind: "postscript", ask: "PostScript" };
	}
}
