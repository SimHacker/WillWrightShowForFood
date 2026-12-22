/** Zork's dungeon as its source defines it (LCF; DUNG), before anyone has played. ZORK-MAP.md. */

/** The parser's own directions, five letters each. */
export type Way = "NORTH" | "SOUTH" | "EAST" | "WEST" | "NE" | "NW" | "SE" | "SW" | "UP" | "DOWN" | "ENTER" | "EXIT" | "CROSS" | "LAUNC" | "LAND";

export type DungeonExit = {
	way: Way;
	/** The room's ID; absent where there is only an answer. */
	to?: string;
	/** A conditional exit's flag, and whether the game starts with it set. */
	flag?: string;
	starts?: boolean;
	/** The thing that is a door here: it lets you by when open. */
	door?: string;
	/** What it says when it does not let you by. */
	says?: string;
	/** The routine that decides, or that runs when you are refused. */
	code?: string;
};

export type DungeonRoom = {
	id: string;
	/** Empty where a routine makes it up. */
	name: string;
	/** The source's own heading for this part of the dungeon. */
	region: string;
	/** Its line in DUNG 356. */
	line: number;
	exits: DungeonExit[];
	things: string[];
	/** LAND, LIGHT, WATER, SACRED (the thief keeps out), HOUSE, ENDGAME… */
	bits: string[];
	/** Points for getting here. */
	value?: number;
	code?: string;
};

export type DungeonThing = {
	id: string;
	name: string;
	line: number;
	/** The other nouns it answers to, and its adjectives. */
	words: string[];
	adjectives: string[];
	bits: string[];
	contents: string[];
	code?: string;
	/** Points for finding it, and for putting it in the trophy case. */
	find?: number;
	trophy?: number;
	size?: number;
	capacity?: number;
};

export type Dungeon = { rooms: DungeonRoom[]; things: DungeonThing[] };
