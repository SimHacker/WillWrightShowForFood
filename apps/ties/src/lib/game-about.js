/**
 * What a machine page says about a game it runs, in an About node the person can pin to the
 * toolbar: a few lines of its history, links to where it came from, and songs about it. Every
 * link opens in the page's viewer (web-panel.svelte.js). A song with `heard` is an easter egg's
 * too (easter-eggs.svelte.js), opening by itself when the game prints those words: only the
 * grue's so far (grue.svelte.js); the others could, given words to wait for.
 *
 * The PDP-10 page shows the About of the program it runs (its-programs.js), the Apple page the
 * About its screen angel's game names (`about:` in angels/text-adventures/ANGEL.yml).
 */

/** @typedef {{ label: string, url: string, title: string }} AboutLink */
/** @typedef {AboutLink & { heard?: RegExp }} Song */
/** @typedef {{ id: string, title: string, lines: string[], links: AboutLink[], songs: Song[] }} GameAbout */

/** @type {Record<string, Song>} */
export const SONGS = {
	pitchDark: {
		label: 'It Is Pitch Dark, by MC Frontalot',
		url: 'https://www.youtube.com/watch?v=YeV0pLRyM7o',
		title: 'His song of 2007, its video directed by Jason Scott while he was filming Get Lamp, his film about the text adventures',
		heard: /likely to be eaten by a grue|it is now pitch black/i
	},
	walkthrough: {
		label: 'Walkthrough, by Debs & Errol',
		url: 'https://debsanderrol.bandcamp.com/track/walkthrough',
		title: 'Errol sings the solution to Zork I, command by command, to an instrumental Pifie gave him for the 50/90 challenge in 2009; on Songs in the Key of Geek (2012)'
	},
	textAdventure: {
		label: 'Text Adventure Song, by VitaminDynamite',
		url: 'https://www.youtube.com/watch?v=C5FbxN1Tejo',
		title: "A song of 2026 about the text adventures: the white house, the lantern, the grue, HELLO SAILOR and Enchanter's spells. YouTube marks it as made with AI"
	},
	allThisTime: {
		label: 'All This Time, by Jonathan Coulton',
		url: 'https://www.youtube.com/watch?v=TvVNxqosZ7s',
		title: 'From Solid State (2017); Coulton made the video himself, on a green text screen drawn with the Cathode terminal app'
	},
	internetSucks: {
		label: 'Internet Sucks, by MC Frontalot',
		url: 'https://www.youtube.com/watch?v=m7QEWz-72bw',
		title: 'From Net Split (2019): the internet he loved, "typing into MUD games, geeking on the weeknights", and what it became'
	}
};

/** Videos about the PDP-10, ITS and TOPS-10: tutorials, history, and the easter egg's playlist. @type {Record<string, AboutLink>} */
export const VIDEOS = {
	itsLiveCoding: {
		label: 'Tutorial: hello world, live coding on ITS, by Lars Brinkhoff',
		url: 'https://www.youtube.com/watch?v=kVmFqmiiM-0',
		title: "Twenty-eight minutes on SDF's public ITS: logging in with ^Z, a new directory, INFO, then hello world in MIDAS, written in EMACS and stepped through in DDT"
	},
	pidp10Ddt: {
		label: 'PiDP10, Computerphile: the command line of ITS is the debugger',
		url: 'https://www.youtube.com/watch?v=hISbyatih44&list=PLO5WTGuS5ZjUn1hsRVrgr7UV9alEE5keL&t=377',
		title:
			"Computerphile's tour of ITS on Oscar Vermeulen's PiDP-10 (2026), from 6:17: Spacewar stopped with Control-Z and its number of suns changed in DDT while it runs, then EMACS, LISP, munching squares, Gosper's Life and Maze War. Number 50 of Lars Brinkhoff's PDP-10 playlist, which plays on after it"
	},
	ddtHello: {
		label: 'Tutorial: live debugging in DDT, by Lars Brinkhoff',
		url: 'https://www.youtube.com/watch?v=7Ub36q03vkc',
		title: "Twenty-two minutes writing hello world in DDT, the debugger that is ITS's command line"
	},
	monkeyOnYourBack: {
		label: 'Aldo Nova, "Monkey On Your Back"',
		url: 'https://www.youtube.com/watch?v=qs6iMer68co',
		title: "1983: a hacker at a terminal is zapped by the machine and beamed in dots into its room of tapes and disk drives. Number 38 of Lars Brinkhoff's PDP-10 playlist"
	},
	codeMonkey: {
		label: 'Jonathan Coulton, "Code Monkey"',
		url: 'https://www.youtube.com/watch?v=qYodWEKCuGg',
		title:
			"Coulton's 2006 song about a programmer, from Thing a Week Three, animated in 2008 by idleambition and Tom Weiser in two and a half weeks for an ASIFA event"
	},
	larsPlaylist: {
		label: "Lars Brinkhoff's PDP-10 playlist",
		url: 'https://www.youtube.com/watch?v=EO5qUswP2Y4&list=PLO5WTGuS5ZjUn1hsRVrgr7UV9alEE5keL',
		title: 'Sixty-one videos of PDP-10s, gathered by the man who leads the ITS restoration: KA10s, KIs and KLs, SC-40s, WAITS, ITS, Zork, Maze and the PiDP-10'
	},
	tops10: {
		label: 'TOPS-10 Operating System, by ChipTask',
		url: 'https://www.youtube.com/watch?v=pjS2WR-QwoI',
		title: "Seven minutes on TOPS-10, January 2026: time-sharing, DECWAR, FORUM and MUD, and the extensions, wildcards and switches MS-DOS took from it"
	},
	tops10Hello: {
		label: 'TOPS-10 hello world, by Lars Brinkhoff',
		url: 'https://www.youtube.com/watch?v=0FIgXaB2DHo',
		title: "Living Computers Museum's TOPS-10, 2022: CREATE HELLO.MAC in the line editor, then COMPILE, LOAD, START, SAVE and RUN, all at the dot"
	},
	compuserve: {
		label: 'CompuServe PDP-10 SC-40 Boot Up, by Gerry Moersdorf',
		url: 'https://www.youtube.com/watch?v=sBKHT1GodBk',
		title: "One of CompuServe's SC-40s, Systems Concepts' PDP-10, booting"
	},
	sc40Diagnostics: {
		label: 'SC-40 PDP-10 (KL10) Diagnostics, by Madeline Autumn-Rose',
		url: 'https://www.youtube.com/watch?v=mOeH-RU7Yd4',
		title: "An SC-40 running DEC's KL10 diagnostics, 2015: the first pass fails, the second passes after the reset switch"
	},
	ks10: {
		label: 'KS10 DECSYSTEM-2020, first power-up in 15 years, by Mike Ross',
		url: 'https://www.youtube.com/watch?v=SVAHSzz9-Zg',
		title: 'The last and smallest PDP-10, which ran TOPS-10, TOPS-20 and ITS, powered up again'
	}
};

/** @type {Record<string, GameAbout>} */
export const ABOUT = {
	zork: {
		id: 'zork',
		title: 'About Zork',
		lines: [
			"Tim Anderson, Marc Blank, Bruce Daniels and Dave Lebling wrote Zork at MIT's Dynamic Modelling group from 1977, in MDL on the PDP-10s under ITS, after playing Crowther and Woods' Adventure.",
			'In 1979 they and others from the group founded Infocom, which cut the game into Zork I, II and III for home computers, each a story file run by its Z-machine interpreter. The Apple ][ disks here are those.'
		],
		links: [
			{ label: "MIT's Zork on ITS", url: '/machine/games/zork/', title: 'The whole game in MDL, as MIT played it, on the PDP-10' },
			{ label: "Infocom's Zork on the Apple ][", url: '/machine/games/infocom/zork/', title: 'Zork I, II and III as Infocom sold them from 1981' },
			{ label: 'MIT Zork sources', url: 'https://github.com/MITDDC/zork', title: 'Source code for a 1977 version of Zork, from MIT' },
			{ label: 'Zork I sources', url: 'https://github.com/historicalsource/zork1', title: "Infocom's Zork I, the microcomputer version, in ZIL" },
			{ label: 'MUD on TOPS-10', url: '/machine/games/mud/', title: 'Essex MUD, the first multi-user dungeon, on the PDP-10' },
			{ label: "Scott Adams's Adventures", url: '/machine/games/scott-adams/', title: 'The first adventures sold for home computers, on the Apple ][' }
		],
		songs: [SONGS.pitchDark, SONGS.walkthrough, SONGS.textAdventure, SONGS.allThisTime, SONGS.internetSucks]
	},
	haunt: {
		id: 'haunt',
		title: 'About Haunt',
		lines: [
			"John Laird wrote Haunt at Carnegie-Mellon from 1979 to 1982, as a text adventure written entirely in rules for OPS4, a production system that ran in MacLisp. He went on to build Soar, a general architecture for intelligent behaviour built from the same kind of rules.",
			"The game starts at a bus stop. Walking only brings you back to the same corner: wait for the bus, enter it with your tokens, and get off at the gate of CHEZ MOOSE, the mansion whose treasures are yours if you get them out and leave alive. STOP ends the game and gives your score."
		],
		links: [
			{ label: 'Haunt sources', url: 'https://github.com/PDP-10/its/tree/f2d00b83d7405c647547eb82e284aa66f3e3da69/src/haunt', title: 'The OPS4 rules for Haunt, and OPS4 itself, in the ITS sources this page runs' },
			{ label: 'John Laird', url: 'https://en.wikipedia.org/wiki/John_E._Laird', title: "Haunt's author, later a creator of the Soar cognitive architecture" },
			{ label: 'Soar', url: 'https://en.wikipedia.org/wiki/Soar_(cognitive_architecture)', title: 'The architecture Laird built after Haunt, from production rules' },
			{ label: 'OPS5', url: 'https://en.wikipedia.org/wiki/OPS5', title: 'The rule language that followed OPS4, the one Haunt was written in' },
			{ label: "MIT's Zork on ITS", url: '/machine/games/zork/', title: 'Another adventure from the same years, on the same machine' },
			{ label: 'Adventure on ITS', url: '/machine/games/adventure/', title: "Crowther and Woods' Colossal Cave, which started the genre" }
		],
		songs: [SONGS.textAdventure, SONGS.pitchDark, SONGS.walkthrough]
	},
	adventure: {
		id: 'adventure',
		title: 'About Adventure',
		lines: [
			"Will Crowther wrote Adventure at BBN in 1976, in FORTRAN on a PDP-10, drawing on the caves he had mapped in Kentucky. Don Woods found it at Stanford in 1977 and, with Crowther's blessing, expanded it into the Colossal Cave game that spread to computers everywhere.",
			"It is the game Zork and MUD grew out of. Commands are one or two words; the first five letters of each word count."
		],
		links: [
			{ label: 'Adventure sources', url: 'https://github.com/PDP-10/its/blob/f2d00b83d7405c647547eb82e284aa66f3e3da69/src/games/advent.f4', title: 'The FORTRAN source this page runs, from the ITS sources' },
			{ label: 'Colossal Cave Adventure', url: 'https://en.wikipedia.org/wiki/Colossal_Cave_Adventure', title: 'Its history, from Crowther and Woods on' },
			{ label: "MIT's Zork on ITS", url: '/machine/games/zork/', title: 'The game MIT wrote after playing Adventure' },
			{ label: 'MUD on TOPS-10', url: '/machine/games/mud/', title: 'Essex MUD, the first multi-user dungeon' }
		],
		songs: [SONGS.pitchDark, SONGS.walkthrough, SONGS.textAdventure]
	},
	mud: {
		id: 'mud',
		title: 'About MUD',
		lines: [
			"Roy Trubshaw began MUD at the University of Essex in 1978, on its DECsystem-10 under TOPS-10; Richard Bartle joined him and carried it on from 1980. It was the first multi-user dungeon, the game every MUD since is named for.",
			'Bartle released the 1986 sources on 18 May 2020 under the GNU General Public Licence version 3, for not-for-profit use. This page builds them for a KA10.'
		],
		links: [
			{ label: 'MUD1 sources', url: 'https://github.com/PDP-10/MUD1', title: "The 1986 sources of MUD, released by Richard Bartle in 2020, which this build's are" },
			{ label: "Richard Bartle's pages", url: 'https://mud.co.uk/richard/', title: 'His writing on MUD, virtual worlds and game design' },
			{ label: "MIT's Zork on ITS", url: '/machine/games/zork/', title: "The game MUD's authors had played, on the PDP-10" },
			{ label: "Scott Adams's Adventures", url: '/machine/games/scott-adams/', title: 'The first adventures sold for home computers, on the Apple ][' }
		],
		songs: [SONGS.internetSucks, SONGS.pitchDark, SONGS.walkthrough, SONGS.textAdventure, SONGS.allThisTime]
	},
	'scott-adams': {
		id: 'scott-adams',
		title: "About Scott Adams's Adventures",
		lines: [
			"Scott Adams wrote Adventureland in 1978 on a TRS-80, after playing Crowther and Woods' Adventure on a mainframe, and squeezed it into 16K. He and Alexis Adams sold it, and the games after it, as Adventure International, the first adventures sold for home computers.",
			'Each game takes two words, a verb and a noun. The two text disks here hold ten of the first twelve, all but the two parts of Savage Island; the SAGA disks, Scott Adams Graphic Adventures, are the same games with a picture of each place, and Questprobe was made with Marvel.'
		],
		links: [
			{ label: 'Scott Adams', url: 'https://en.wikipedia.org/wiki/Scott_Adams_(game_designer)', title: 'His games, from Adventureland on' },
			{ label: 'Adventure International', url: 'https://en.wikipedia.org/wiki/Adventure_International', title: 'The company he and Alexis Adams ran, 1978 to 1985' },
			{ label: "MIT's Zork on ITS", url: '/machine/games/zork/', title: 'The other adventure of 1977, on the PDP-10' },
			{ label: "Infocom's Zork on the Apple ][", url: '/machine/games/infocom/zork/', title: 'Zork I, II and III as Infocom sold them from 1981' },
			{ label: 'MUD on TOPS-10', url: '/machine/games/mud/', title: 'Essex MUD, the first multi-user dungeon, on the PDP-10' }
		],
		songs: [SONGS.textAdventure, SONGS.pitchDark, SONGS.internetSucks, SONGS.allThisTime]
	}
};
