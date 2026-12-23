/**
 * The Machine Room's machines' dialects and the translators between them (EVENT-STREAMS.md),
 * registered with @micropolis/stream's registry, which keeps the general ones.
 */
import { asciiKeys, defineDialect, defineTranslator, textEvents, type Arg, type Made } from "@micropolis/stream";

defineDialect({
	name: "type340-pen",
	about: "A DEC 340 light pen: positions in the 340's 1024 by 1024 grid.",
	kinds: {
		at: { args: ["x", "y", "down", "aperture?"], level: true },
		aperture: { args: ["n"], level: true },
		color: { args: ["rgb"], level: true, about: "the page's color for this pen, #rrggbb" },
	},
});


defineDialect({
	name: "ksr33",
	about: "A Teletype KSR-33: 7-bit codes, upper case only; the machine's interface adds the eighth bit.",
	kinds: { key: { args: ["code..."] }, text: { args: ["text"] } },
	text: (t) => asciiKeys(t, "key", true),
});


for (const name of ["pdp7-switches", "ka10-switches"])
	defineDialect({ name, about: "A console's switch register.", kinds: { set: { args: ["word"], level: true } } });


defineDialect({
	name: "pdp7-core",
	about: "Deposits from outside the PDP-7, and a start; bound to that machine.",
	kinds: { poke: { args: ["addr", "word..."] }, go: { args: ["pc"] } },
});


defineDialect({
	name: "sun-type5",
	about: "A Sun Type 5 keyboard: its key codes, down and up; text through keyForChar at the adapter.",
	kinds: { down: { args: ["code"] }, up: { args: ["code"] }, text: { args: ["text"] } },
});


defineDialect({
	name: "sun-mouse",
	about: "A Sun mouse: relative moves and buttons 0 to 2, left to right.",
	kinds: { move: { args: ["dx", "dy"] }, button: { args: ["n", "down"] } },
});


defineDialect({
	name: "serial",
	about: "A serial line: characters, and a BREAK.",
	kinds: { text: { args: ["text"] }, break: { args: [] } },
});


defineDialect({
	name: "apple2-keyboard",
	about: "An Apple ][ keyboard: the byte $C000 shows, high bit set, upper case on the ][ and ][+.",
	kinds: { key: { args: ["byte"] }, text: { args: ["text"] } },
	text: (t) => asciiKeys(t, "key", true, 0x80),
});


defineDialect({
	name: "apple2-board",
	about: "The Apple ][ beyond its keyboard: RESET, the cabinet's panel at $C041 (a bit flipped, or all 15 bytes), and a disk put in a drive, 0 or 1: its name, the file beside the recording that is its image, 1 if write-protected, and the hardware it asks for.",
	kinds: { reset: { args: [] }, flip: { args: ["bit"] }, panel: { args: ["byte..."], level: true }, insert: { args: ["drive", "name", "file", "protect", "profile"] } },
});


defineDialect({
	name: "ka10-its",
	about: "The TK10's lines, 0 to 15, plugged in or out and typed on; and what the page writes in ITS's own tables: that a console is typed on now, and where the system job logs.",
	kinds: { line: { args: ["line", "on"] }, text: { args: ["line", "text"] }, present: { args: ["tty"] }, log: { args: ["tty"] } },
});


defineDialect({
	name: "sketchpad",
	about: "Alex Warth's Sketchpad beyond its pen and keys: a command from the page's menus, its arguments as JSON with #n for the nth thing in the drawing; how many rounds the solver had time for in a frame that ran out of it; and how many milliseconds had gone by.",
	kinds: { do: { args: ["name", "json"] }, budget: { args: ["rounds"] }, at: { args: ["ms"], level: true } },
});


defineDialect({
	name: "apple2-gameport",
	about: "The Apple ][ game port: paddles 0 to 3 at 0 to 255, buttons 0 to 2.",
	kinds: { paddle: { args: ["n", "value"], level: true }, button: { args: ["n", "down"], level: true } },
});


defineDialect({
	name: "datahand",
	about: "A hand: MediaPipe's 21 landmarks, x y z each, with handedness.",
	kinds: { frame: { args: ["hand", "points..."], level: true } },
});


const chars = (codes: Arg[]): string => String.fromCharCode(...codes.map((c) => Number(c) & 0x7f));

defineTranslator({
	from: "ksr33",
	to: "serial",
	about: "A teletype's keys as characters on a line.",
	make: () => (kind, args) => (kind === "key" ? [["text", chars(args)]] : kind === "text" ? [["text", String(args[0])]] : []),
});

defineTranslator({
	from: "serial",
	to: "ksr33",
	about: "A line's characters as teletype keys.",
	make: () => (kind, args) => (kind === "text" ? textEvents("ksr33", String(args[0])) : []),
});

defineTranslator({
	from: "apple2-keyboard",
	to: "serial",
	about: "Apple ][ key bytes as characters.",
	make: () => (kind, args) => (kind === "key" ? [["text", chars(args)]] : kind === "text" ? [["text", String(args[0])]] : []),
});

defineTranslator({
	from: "serial",
	to: "apple2-keyboard",
	about: "A line's characters as Apple ][ keys.",
	make: () => (kind, args) => (kind === "text" ? textEvents("apple2-keyboard", String(args[0])) : []),
});

defineTranslator({
	from: "serial",
	to: "sun-type5",
	about: "A line's characters typed on a Sun keyboard.",
	make: () => (kind, args) => (kind === "text" ? [["text", String(args[0])]] : []),
});

defineTranslator({
	from: "ksr33",
	to: "sun-type5",
	about: "A teletype's keys typed on a Sun keyboard.",
	make: () => (kind, args) => (kind === "key" ? [["text", chars(args)]] : kind === "text" ? [["text", String(args[0])]] : []),
});

defineTranslator({
	from: "sun-mouse",
	to: "type340-pen",
	about: "A Sun mouse as a 340 light pen: moves walk the pen over the grid, the left button holds it down.",
	make: () => {
		let x = 512;
		let y = 512;
		let down = 0;
		const clamp = (v: number) => Math.max(0, Math.min(1023, v));
		return (kind, args) => {
			if (kind === "move") {
				x = clamp(x + Number(args[0]));
				y = clamp(y - Number(args[1]));
			} else if (kind === "button" && Number(args[0]) === 0) down = Number(args[1]) ? 1 : 0;
			else return [];
			return [["at", x, y, down]];
		};
	},
});

