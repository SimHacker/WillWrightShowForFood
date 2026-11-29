/**
 * What a machine page says about a game it runs, in an About node the person can pin to the
 * toolbar: a few lines of its history, links to where it came from, and songs about it. Every
 * link opens in the page's viewer (web-panel.svelte.js). A song with `heard` also opens by
 * itself, once, when the game first prints those words: only the grue's does so far
 * (grue.svelte.js); the others could, given words to wait for.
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
		title: 'His song of 2007, its video directed by Jason Scott while he was filming Get Lamp, his film about the text adventures. It opens by itself the first time Zork warns of a grue',
		heard: /likely to be eaten by a grue/i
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
