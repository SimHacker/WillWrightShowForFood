/**
 * What the PDP-10 page offers on ITS, and MUD on TOPS-10, by the `runs.program` of an entry in
 * the ITS entries' RUNS.yml files (packages/cabinet/machine-room/): how each program is started after logging in, how to leave
 * it, and lines to type into it, simple ones first and the long ones last. Each program's list was
 * run in order, in one session, on the cabinet's KA10 (packages/cabinet/its/README.md).
 * In `keys`, \r is Return, \x1a is Control-Z and \x1b is Altmode.
 *
 * A line with `steps` is typed a step at a time: each step waits for its `wait` text, or for
 * the output to end with its `prompt`, before the next is typed. Logo drops what is typed
 * ahead of its prompt, so a procedure goes in a line at a time.
 *
 * A game has short `words` instead, in paragraphs of buttons, and `compass` for a rose of the
 * ten directions: `true` for all of them, or the words of the ones the game knows, the others'
 * places left empty so every direction stays where it is.
 */

import mudWords from '../../../../packages/cabinet/tops10/mud-words.json';
import { VIDEOS } from './game-about.js';

/** @typedef {{ keys?: string, wait?: string, prompt?: string, idle?: number }} ItsStep */
/** @typedef {{ label: string, title: string, keys?: string, steps?: ItsStep[] }} ItsLine */
/** @typedef {{ title: string, lines: ItsLine[] }} ItsWords */
/** A page to open in the viewer beside the program: another machine's, or anything the viewer shows. */
/** @typedef {{ label: string, url: string, title: string }} ItsSee */
/**
 * `styles`: the bus dance's styles offered on the program's panel, as a soundtrack.
 * `song`: what listens to the game's text and plays its events (mud-song.js). `system`: what it
 * runs on, ITS unless it says `tops10`.
 * What to tell the person while the program waits at a prompt: `when` is tried, as a regular
 * expression, on the end of what has printed; the first that matches is said under the paper.
 * `id` names the prompt, for `play` and MUD's arrival (MudArrival.svelte).
 * `play`: the prompt at which the person is in the game; the compass and the words wait for it.
 * `says`: short words said in full when the line you typed is read aloud (tty-voice.svelte.js `sayLine`).
 * `home`: before `start`, the boot makes the login's directory and the `_MSGS_` file in it, which
 * is what Zork's SAVE needs (ITS's doc/games.md); without them a guest's save fails.
 * @typedef {{ id: string, when: string, say: string }} ItsAsk
 * `caps`: the program knows only capitals (ITS Adventure does), so the keyboard, a paste, the
 * compass and the word buttons all type in upper case, as on an upper-case-only terminal.
 * `view`: the console the program needs, which the page switches to for it: a screen editor
 * needs the display, MACSYMA the glass terminal, and the text games paper, so the whole story
 * stays on the printout to scroll back through and copy. `resume`: steps typed after a snapshot made inside the program loads,
 * such as a screen editor's Control-L to draw the page's empty screen again.
 * @typedef {{ id: string, title: string, about: string, start: ItsStep[], quit: ItsLine, lines: ItsLine[], words?: ItsWords[], compass?: boolean | string[], see?: ItsSee[], asks?: ItsAsk[], play?: string, says?: Record<string, string>, baud?: number, styles?: import('@wwsff/cabinet/dance').Style[], song?: 'mud', system?: 'tops10', clock?: boolean, home?: boolean, caps?: boolean, view?: 'paper' | 'glass' | 'display', resume?: ItsStep[] }} ItsProgram
 */

/** The compass rose's directions, as Zork takes them, in the rose's reading order, with LOOK in the middle. */
export const COMPASS = [
	['NW', 'nw', 'Northwest'], ['N', 'n', 'North'], ['NE', 'ne', 'Northeast'],
	['W', 'w', 'West'], ['LOOK', 'look', ''], ['E', 'e', 'East'],
	['SW', 'sw', 'Southwest'], ['S', 's', 'South'], ['SE', 'se', 'Southeast'],
	['UP', 'u', 'Up'], ['DOWN', 'd', 'Down'], ['OUT', 'out', 'Out'], ['IN', 'in', 'In']
].map(([label, word, title]) => ({ label, keys: `${word}\r`, title: title ? `Go ${title.toLowerCase()}` : 'Look around again', area: label.toLowerCase() }));

/** The directions as they are typed and as they are said. */
const DIRECTIONS = { n: 'north', s: 'south', e: 'east', w: 'west', ne: 'northeast', nw: 'northwest', se: 'southeast', sw: 'southwest', u: 'up', d: 'down' };

/** MUD's abbreviations, said in full when your voice reads what you typed: from MUD's own `syn` lists (packages/cabinet/scripts/mud-words.mjs). */
const MUD_SAYS = mudWords.words;

/**
 * TECO echoes as it reads, and a long line typed at once overflows ITS's input buffer (it rings
 * the bell and drops keys), so TECO's lines go in a key at a time, 30 simulated ms apart, as
 * scripts/ka10-its.mjs --type-ms 30 typed them for the snapshot.
 * @param {string} text @returns {ItsStep[]}
 */
const slowly = (text) => [...text].map((keys) => ({ keys, idle: 0.03 }));
/** How a TECO command reads on a button: Altmode as $, Control-^ as ^^, Control-] as ^]. @param {string} t */
const tecoLabel = (t) => t.replace(/\x1b/g, '$').replace(/\x1e/g, '^^').replace(/\x1d/g, '^]').replace(/\x07/g, '^G');
/** @param {string} text a whole TECO command, ending in two Altmodes @param {string} title @returns {ItsLine} */
const teco = (text, title) => ({ label: tecoLabel(text), title, steps: command(text) });
/** A command typed slowly, its last Return waiting for TECO's & prompt. @param {string} text @returns {ItsStep[]} */
const command = (text) => [...slowly(text), { keys: '\r', wait: '&' }];

/**
 * Marvin Minsky's TECO Universal Turing Machine, as he posted it to ITS in March 1981
 * (characters/marvin-minsky/sources/teco-utm/), and the same program with other tables: the
 * first line inserts the dispatcher, the rows are one state each, as read-write-move-next
 * quadruples, two search loops compile them into TECO conditionals, X copies them into
 * Q-registers B and 1 to 7, and the last line lays the tape out round the point, which is the head.
 * @param {string[]} rows @param {string} tape @returns {string[]} the lines, typed with Return between
 */
const utm = (rows, tape) => [
	'hki1Aul qq+\x1e0:iqm\x1b29iiq',
	...rows,
	'\x1bj<sR\x1b;-d-2ciql-\x1e\x1bci"ed\x1e\x1bcii\x1bciuq\'\x1b>',
	'j<sL\x1b;-d-2ciql-\x1e\x1bci"ed\x1e\x1bcii-2c\x1bciuq\'\x1b>jxblx1lx2lx3lx4lx5lx6lx7hk',
	tape
];
/** Minsky's 7-state, 4-symbol universal machine (AI Memo 33) and the tape his mail gives it: 1,870 steps to halt. */
export const MINSKY_UTM = utm(
	['y0L1 00L1 11L2 A1L1', 'y0L1 0yR2 1AR2 AyR6', 'yyL3 00L0 1AL3 A1L4', 'yyL4 0yR5 11L7 A1L4', 'yyR5 0yL3 1AR5 A1R5', 'yyR6 0AL3 1AR6 A1R6', 'y0R7 0yR6 11R7 A0R2'],
	'iyyAyyAyy\x1b32<i0\x1b>ji110101110000010011011\x1b 1uq\x1b\x1b'
);
/** Christopher Cherniak's PCOMP machines (BUSY2.TM, ADD.TM, BCOUNT.TM) in Minsky's notation. */
const PCOMP_UTM = {
	busy2: utm(['01R2 11L2', '01L1 11L0'], '12<i0\x1b>j12<i0\x1b>1uq\x1b\x1b'),
	add: utm(['00R1 10R2', '01L0 11R2'], 'i011101110\x1b8<i0\x1b>j4<i0\x1b>1uq\x1b\x1b'),
	bcount: utm(['00R1 11L2', '01R1 10L2'], 'i1\x1b8<i0\x1b>j16<i0\x1b>1uq\x1b\x1b')
};
/** @param {string[]} lines @param {string} label @param {string} title @returns {ItsLine} */
const tecoLoad = (lines, label, title) => ({ label, title, steps: command(lines.join('\r')) });

/** @param {string} text @param {string} title @returns {ItsLine} */
const line = (text, title) => ({ label: text, keys: `${text}\r`, title });

/**
 * A Logo procedure, typed a line at a time at Logo's > prompt.
 * @param {string[]} body @param {string} title @returns {ItsLine}
 */
const procedure = (body, title) => ({
	label: body.join('\n'),
	title,
	steps: body.map((text, i) => ({ keys: `${text}\r`, ...(i < body.length - 1 ? { prompt: '>' } : {}) }))
});

/** @type {ItsProgram[]} */
export const PROGRAMS = [
	{
		id: 'ddt',
		title: 'DDT',
		about: "ITS's command line is DDT, the debugger, at its * prompt. A colon runs a program from SYS; Control-Z stops it and comes back here.",
		start: [],
		quit: line(':logout', 'Log out of ITS'),
		see: [VIDEOS.itsLiveCoding, VIDEOS.ddtHello],
		lines: [
			line(':listf sys;', 'List the SYS directory: the system programs'),
			line(':who', "Who's logged in, and on which terminal"),
			line(':finger', "Who's logged in, with their names and where they sit"),
			line(':users', 'The users logged in'),
			line(':time', 'The time, and how long ITS has been up'),
			line(':date', 'The date and time'),
			line(':sstatus', 'How busy the system is, and your fair share'),
			line(':tctyp', 'What ITS thinks this terminal is'),
			line(':listf .info.;', 'List .INFO., the documentation'),
			line(':help', "DDT's help"),
			line(':kill', 'Kill the program Control-Z stopped')
		]
	},
	{
		id: 'macsyma',
		title: 'MACSYMA',
		about: 'MACSYMA numbers what you type (C1), (C2)… and its answers (D1), (D2)…. A line ends with a semicolon. Many commands load a package off the disk the first time.',
		// MACSYMA draws its two-dimensional output for a glass terminal.
		view: 'glass',
		start: [{ keys: ':macsym\r', wait: '(C1)' }],
		quit: line('quit();', 'Leave MACSYMA for DDT'),
		lines: [
			line('diff(x^3,x);', 'Differentiate x cubed'),
			line('expand((x+y)^5);', 'Multiply out (x+y) to the fifth'),
			line('factor(2^64-1);', 'Factor 2^64 - 1'),
			line('ratsimp((x^2-1)/(x-1));', 'Simplify (x²-1)/(x-1) to x+1'),
			line('determinant(matrix([a,b],[c,d]));', 'The determinant of a 2 by 2 matrix: AD - BC'),
			line('100!;', '100 factorial, all 158 digits'),
			line('integrate(1/(1+x^2),x);', 'Integrate 1/(1+x²): ATAN(X)'),
			line('integrate(x*exp(x),x);', 'Integrate x eˣ, by Risch'),
			line('taylor(sin(x),x,0,7);', 'The Taylor series of sin(x) to x⁷'),
			line('laplace(sin(t),t,s);', 'The Laplace transform of sin(t)')
		]
	},
	{
		id: 'lisp',
		title: 'MACLISP',
		about: 'MacLisp counts in octal until told otherwise, and its * and + are for fixnums: times and plus make bignums. Its start sets it to decimal.',
		start: [
			{ keys: ':lisp\r', wait: 'Alloc?' },
			{ keys: 'n\r', wait: '*' },
			{ keys: '(setq base 10. ibase 10. *nopoint t)\r', wait: 'T' }
		],
		quit: line('(quit)', 'Leave Lisp for DDT'),
		lines: [
			line("(reverse '(1 2 3 4 5))", 'Reverse a list'),
			line("(append '(a b) '(c d))", 'Join two lists'),
			line("(length '(a b c d))", 'Count a list'),
			line("(assq 'b '((a . 1) (b . 2)))", 'Look up B in an association list'),
			line("(explode 'hello)", 'Take a symbol apart into characters'),
			line("(implode '(h i))", 'Put characters together into a symbol'),
			line('((lambda (x) (times x x)) 12345)', 'Call a lambda: 12345 squared'),
			line('(expt 2 100)', '2 to the 100th, a bignum'),
			line('(gcd 1071 462)', "Euclid's greatest common divisor"),
			line("(sort (list 3 1 4 1 5 9 2 6) 'lessp)", 'Sort, loading SORT the first time'),
			line('(status date)', 'The date, as Lisp sees it'),
			line('(defun f (n) (cond ((zerop n) 1) (t (times n (f (sub1 n))))))', 'Define factorial with times, so it makes bignums'),
			line('(f 30)', '30 factorial'),
			line('(defun fib (n) (cond ((lessp n 2) n) (t (plus (fib (sub1 n)) (fib (difference n 2))))))', 'Define Fibonacci, the slow way'),
			line("(mapcar 'fib '(1 2 3 4 5 6 7 8 9 10 11 12))", 'Map it over a list'),
			line("(apply 'plus (mapcar (function (lambda (x) (times x x))) '(1 2 3 4 5 6 7 8 9 10)))", 'The sum of the first ten squares'),
			line("(defun hanoi (n a b c) (cond ((zerop n) nil) (t (hanoi (sub1 n) a c b) (print (list 'move n 'from a 'to c)) (hanoi (sub1 n) b a c))))", 'Define the towers of Hanoi'),
			line("(hanoi 3 'a 'b 'c)", 'Move three discs from A to C'),
			line('(defun perms (l) (cond ((null l) (list nil)) (t (mapcan (function (lambda (x) (mapcar (function (lambda (p) (cons x p))) (perms (delete x (append l nil)))))) l))))', 'Define permutations'),
			line("(perms '(a b c))", 'Every order of A, B and C'),
			line("(defun deriv (e x) (cond ((atom e) (cond ((eq e x) 1) (t 0))) ((eq (car e) 'plus) (list 'plus (deriv (cadr e) x) (deriv (caddr e) x))) ((eq (car e) 'times) (list 'plus (list 'times (cadr e) (deriv (caddr e) x)) (list 'times (deriv (cadr e) x) (caddr e)))) (t 'unknown)))", 'Define symbolic differentiation, the first thing Lisp was for'),
			line("(deriv '(plus (times x x) (times 3 x)) 'x)", 'Differentiate x² + 3x, unsimplified')
		]
	},
	{
		id: 'logo',
		title: 'LOGO',
		about: 'CLOGO prompts with ?, and with > inside a procedure, whose lines are numbered. A quoted word ends with a quote too: MAKE "X" 7. Logo drops what is typed ahead, so a procedure goes in a line at a time.',
		start: [{ keys: ':clogo\r', wait: '?' }],
		quit: line('GOODBYE', 'Leave Logo; this logs out'),
		lines: [
			line('PRINT SUM 3 4', 'Add'),
			line('MAKE "X" 7', 'Give X the value 7'),
			line('PRINT PRODUCT :X :X', 'Print X times X'),
			line('PRINT FIRST "HELLO"', 'The first letter of a word'),
			line('PRINT BUTFIRST "HELLO"', 'All but the first letter'),
			line('PRINT LAST "HELLO"', 'The last letter'),
			line('PRINT SENTENCE "HELLO" "WORLD"', 'Two words into a sentence'),
			line('PRINT WORD "SUN" "SHINE"', 'Two words into one'),
			procedure(['TO SQUARE :N', '10 OUTPUT PRODUCT :N :N', 'END'], 'Define SQUARE'),
			line('PRINT SQUARE 12', 'Square 12'),
			procedure(['TO FACT :N', '10 IF :N = 0 OUTPUT 1', '20 OUTPUT PRODUCT :N FACT DIFFERENCE :N 1', 'END'], 'Define factorial, recursively'),
			line('PRINT FACT 10', '10 factorial'),
			procedure(['TO COUNTDOWN :N', '10 PRINT :N', '20 IF :N = 0 STOP', '30 COUNTDOWN DIFFERENCE :N 1', 'END'], 'Define a countdown'),
			line('COUNTDOWN 5', 'Count down from 5'),
			procedure(['TO REV :W', '10 IF EMPTYP :W OUTPUT :W', '20 OUTPUT WORD REV BUTFIRST :W FIRST :W', 'END'], 'Define reversing a word'),
			line('PRINT REV "LOGO"', 'Reverse LOGO'),
			procedure(['TO FIB :N', '10 IF :N < 2 OUTPUT :N', '20 OUTPUT SUM FIB DIFFERENCE :N 1 FIB DIFFERENCE :N 2', 'END'], 'Define Fibonacci'),
			line('PRINT FIB 15', 'The 15th Fibonacci number'),
			procedure(['TO PIG :W', '10 OUTPUT WORD BUTFIRST :W WORD FIRST :W "AY"', 'END'], 'Define Pig Latin for a word'),
			procedure(['TO PIGS :S', '10 IF EMPTYP :S OUTPUT :S', '20 OUTPUT SENTENCE PIG FIRST :S PIGS BUTFIRST :S', 'END'], 'Define Pig Latin for a sentence'),
			line('PRINT PIGS "THE QUICK BROWN FOX"', 'Pig Latin'),
			line('LIST ALL', 'List every procedure defined')
		]
	},
	{
		id: 'emacs',
		title: 'EMACS',
		about: "EMACS 163 on ITS, the display editor Richard Stallman and Guy Steele built in 1976 out of TECO macros, the first Emacs, here running its own tutorial, TEACH-EMACS. It needs a display, so the console switches to the Display view, and ITS is told it is one. Read the tutorial and do what it says: Control-V for the next screen, Control-F, Control-B, Control-N and Control-P to move. Control-X Control-C goes back to DDT. Altmode is Meta.",
		start: [{ keys: ':teachemacs\r', wait: 'EMACS tutorial' }],
		// The snapshot was made in the tutorial on a display; the page's screen starts empty, so
		// Control-L has EMACS draw it again once ITS has revived.
		resume: [{ idle: 3 }, { keys: '\x0c' }],
		quit: { label: 'C-x C-c', keys: '\x18\x03', title: 'Leave EMACS for DDT' },
		lines: [
			{ label: 'C-v', keys: '\x16', title: 'The next screen of the tutorial' },
			{ label: 'C-l', keys: '\x0c', title: 'Draw the screen again' },
			{ label: 'C-_ H', keys: '\x1fH', title: "EMACS's help: then a letter, like C for what a key does" },
			{ label: 'M-x', keys: '\x1bx', title: 'An extended command by name (Altmode X); end it with Return' },
			{ label: 'C-x C-b', keys: '\x18\x02', title: 'List the buffers' },
			line(':emacs', 'From DDT, EMACS by itself, with an empty buffer')
		],
		view: 'display',
		// TEACH-EMACS writes its copy of the tutorial into the login's directory.
		home: true
	},
	{
		id: 'teco',
		title: 'TECO',
		about: "ITS TECO 1213, the editor EMACS is written in, with Marvin Minsky's 1981 Universal Turing Machine already typed in: his 7-state, 4-symbol machine compiled into Q-registers 1 to 7, the dispatcher in B, and its tape in the buffer, where the point is the head. TECO prompts with &. A command ends with two Altmodes, shown as $$. Run it, step it, count its steps, or load one of Christopher Cherniak's machines instead. Control-G stops a run; Control-Z goes back to DDT.",
		start: [{ keys: ':teco\r', wait: '&' }, ...command(MINSKY_UTM.join('\r'))],
		quit: { label: '^Z :kill', title: 'Back to DDT, and kill TECO', steps: [{ keys: '\x1a', wait: ')' }, { keys: ':kill\r', wait: '*' }] },
		lines: [
			teco('ht\x1b\x1b', 'Type the whole buffer: the tape'),
			teco('.=\x1b\x1b', 'Where the point is: the head, between two cells'),
			teco('htmbqq=\x1b\x1b', 'One step: type the tape, run the dispatcher in Q-register B, type the new state'),
			teco('<htmbqq=>\x1b\x1b', "Minsky's own loop: step until state 0, which has no macro, stops TECO with an error. That error is the halt"),
			teco('20<htmbqq=>\x1b\x1b', 'Twenty steps, for BCOUNT, which never halts'),
			teco('0uc<mb%c\x1b>\x1b\x1b', 'Run to the halt without typing anything, counting the steps in Q-register C'),
			teco('qc=\x1b\x1b', 'How many steps that took: 1870 for Minsky\'s machine'),
			teco('ft\x1d1\x1b\x1b', "State 1 as Minsky's search loops compiled it: four TECO conditionals"),
			teco('2 2=\x1b\x1b', 'Arithmetic: a space is a plus sign'),
			{ label: '^G', keys: '\x07', title: 'Stop a run' },
			tecoLoad(MINSKY_UTM, "Minsky's UTM", "Type Minsky's 1981 program in again: his machine and its tape"),
			tecoLoad(PCOMP_UTM.busy2, 'BUSY2', "Cherniak's 2-state busy beaver: 6 steps, 4 ones"),
			tecoLoad(PCOMP_UTM.add, 'ADD', "Cherniak's unary adder, 3 + 3: 5 steps"),
			tecoLoad(PCOMP_UTM.bcount, 'BCOUNT', "Cherniak's binary counter, which counts forever")
		]
	},
	{
		id: 'animal',
		title: 'ANIMAL',
		about:
			"ANIMAL II, Kent Pitman's animal guessing game on ITS, from about 1980, with the tree of animals the MIT AI Lab's players taught it over the years. Think of an animal and it asks questions until it guesses; if it's wrong, you teach it a new one. It knows players by their INQUIR entry, so the first time it meets the name Tourist it asks whether you're a guy or a girl. Answer in sentences ending with a period. Control-Z goes back to DDT.",
		// A story told on paper: the whole printout stays, to scroll back, copy and edit.
		view: 'paper',
		start: [{ keys: ':games;animal\r', wait: 'Which are you?' }],
		quit: { label: '^Z', keys: '\x1a', title: 'Control-Z: stop ANIMAL and come back to DDT' },
		lines: [line('guy.', 'Tell ANIMAL you are a guy'), line('girl.', 'Tell ANIMAL you are a girl'), line('yes.', 'Yes'), line('no.', 'No')],
		baud: 9600,
		home: true,
		asks: [
			{ id: 'sex', when: 'Which are you\\?\\s*$', say: "ANIMAL doesn't know the name Tourist, so it asks whether you're a guy or a girl. Answer in a sentence ending with a period, like guy." },
			{ id: 'news', when: 'Read news\\?\\s*$', say: 'ANIMAL offers its news, the changes KMP made over the years. Answer yes. or no.' },
			{ id: 'strangers', when: "don't play with strangers", say: 'ANIMAL plays only with people it finds in INQUIR, the lab\'s directory of users. GUEST has an entry on these packs; another login needs one too.' }
		],
		see: [VIDEOS.itsLiveCoding]
	},
	{
		id: 'doctor',
		title: 'DOCTOR',
		about:
			"Kent Pitman's DOCTOR on ITS, a psychiatrist in MacLisp in the line of Joseph Weizenbaum's ELIZA of 1966, at MIT, where Weizenbaum taught him. Describe your problems in sentences ending with a period, and it answers. The lab kept games off the machine from 9am to 8pm on weekdays, and DOCTOR still checks: the snapshot was made after hours, so it is already running; a new boot in working hours is turned away, unless you log in as KMP or another of its regulars. Control-Z goes back to DDT.",
		// A story told on paper: the whole printout stays, to scroll back, copy and edit.
		view: 'paper',
		start: [{ keys: ':lisp games;doc\r', wait: 'PROBLEMS' }],
		quit: { label: '^Z', keys: '\x1a', title: 'Control-Z: stop DOCTOR and come back to DDT' },
		lines: [
			line('I feel sad about old computers.', 'A first problem'),
			line('My mother says I spend too much time on the terminal.', 'Family'),
			line('I am afraid my program will never work.', 'Work'),
			line('Nobody reads my email.', 'Loneliness')
		],
		asks: [
			{ id: 'problems', when: 'DESCRIBE YOUR PROBLEMS\\s*\\.?\\s*$', say: 'DOCTOR is listening. Type a sentence ending with a period and press Return.' },
			{ id: 'hours', when: 'time of day to be playing games', say: 'DOCTOR keeps the AI Lab\'s rule: no games from 9am to 8pm on weekdays, except for its regulars, KMP among them. Log in as KMP, or start from the snapshot, which was made after hours.' }
		],
		see: [VIDEOS.itsLiveCoding]
	},
	{
		id: 'shrdlu',
		title: 'SHRDLU',
		about:
			"Terry Winograd's SHRDLU, from his MIT thesis of 1968 to 1970: a robot arm in a world of blocks, pyramids and a box, which you talk to in English. It parses what you type with a systemic grammar, works out what you mean from the world it sees, plans with Micro-Planner, and answers or moves the blocks. This is the version reconstructed by EJS and built by the PDP-10/its project, in MacLisp. End a sentence with a period or a question mark. Most of the 1971 dialogue still works; a few sentences that refer back, like THE ONE YOU ARE HOLDING, stop at a Lisp break (>>>), and GO carries on. Control-Z goes back to DDT.",
		// It asks whether you sit at a DEC 340 display; N, then GO, puts it at READY.
		// A conversation on paper: the whole printout stays, to scroll back, copy and edit.
		view: 'paper',
		start: [
			{ keys: ':shrdlu;shrdlu\r', wait: 'OR N' },
			{ idle: 1 },
			{ keys: 'N', wait: '>>>' },
			{ keys: 'GO\r', wait: 'READY' }
		],
		quit: { label: '^Z', keys: '\x1a', title: 'Control-Z: stop SHRDLU and come back to DDT' },
		// From the dialogue in Winograd's thesis, the ones this SHRDLU answers, in order from a fresh start.
		lines: [
			line('PICK UP A BIG RED BLOCK.', 'The first command of the 1971 dialogue: the arm clears a green block off the red one and picks it up'),
			line('GRASP THE PYRAMID.', 'There are three: it asks which you mean'),
			line('PUT THE BLUE PYRAMID IN THE BOX.', 'A command with a place'),
			line('WHAT DOES THE BOX CONTAIN?', 'A question about the world as it is now'),
			line('HOW MANY BLOCKS ARE NOT IN THE BOX?', 'Counting'),
			line('CAN A PYRAMID BE SUPPORTED BY A BLOCK?', 'A question about what is possible, from what it has seen'),
			line('CAN A PYRAMID SUPPORT A PYRAMID?', "It doesn't know: it has never seen one"),
			line('STACK UP TWO PYRAMIDS.', "It tries, and says it can't"),
			line('WHICH CUBE IS SITTING ON THE TABLE?', 'A description of each, by where it is and what it holds up'),
			line('GO', 'After a Lisp break (>>>): back to READY')
		],
		asks: [
			{ id: 'display', when: 'OR N\\s*\\)\\s*$', say: 'SHRDLU asks whether you sit at a DEC 340 display, to draw the blocks. Type N: this page has no 340 on the PDP-10.' },
			{ id: 'break', when: '(^|\\n)>>>\\s*$', say: "SHRDLU stopped at a Lisp break, in its read-eval-print loop. Type GO and press Return to carry on at READY." },
			{ id: 'ready', when: 'READY\\s*$', say: 'SHRDLU is READY: type a sentence ending with a period or a question mark and press Return, like PICK UP A BIG RED BLOCK.' }
		],
		play: 'ready',
		see: [
			{ label: 'SHRDLU', url: 'https://en.wikipedia.org/wiki/SHRDLU', title: "SHRDLU on Wikipedia: the blocks world, the dialogue and what came of it" },
			{ label: 'Terry Winograd', url: 'https://en.wikipedia.org/wiki/Terry_Winograd', title: "SHRDLU's author, later at Stanford, where his CS547 seminar recorded the talks in SeminarSpace" },
			{ label: 'SeminarSpace', url: '/machine/applications/seminarspace/', title: "Terry Winograd's Stanford seminar, its talks as a CraftSpace" },
			{ label: 'DOCTOR', url: '/machine/games/doctor/', title: 'Another conversation in MacLisp on this same ITS' }
		]
	},
	{
		id: 'zork',
		title: 'ZORK',
		about: "Zork as MIT's Dynamic Modelling group wrote it in MDL from 1977, the whole game that Infocom later cut into Zork I, II and III. Start at West of House; the way in is round the back. A sentence ends with Return; only the first five letters of a word count. On paper and glass, Rubout prints a backslash and the letter it took back, as MDL does on a terminal that can't move its cursor; on the display it erases the letter.",
		// The first room: on a display ITS moves the cursor with its own codes, so no Line Feed comes before the >.
		// A story told on paper: the whole printout stays, to scroll back, copy and edit.
		view: 'paper',
		start: [{ keys: ':zork\r', wait: 'West of House' }],
		// YES/NO (LCF; UTIL) throws away what was typed ahead, after the question prints, and then reads a line.
		quit: { label: 'quit', title: 'Leave Zork for DDT, answering y when it asks', steps: [{ keys: 'quit\r', wait: 'affirmative):' }, { idle: 1 }, { keys: 'y\r' }] },
		lines: [],
		compass: true,
		home: true,
		// A story told at a glass terminal's 960 characters a second, unless the person has picked a rate.
		baud: 9600,
		says: { ...DIRECTIONS, i: 'inventory', l: 'look' },
		asks: [
			{ id: 'command', when: '(^|\\n)>\\s*$', say: 'Zork waits at the >: type a sentence and press Return, like OPEN MAILBOX, or N to go north.' },
			// SAVE writes ZORK SAVE in your directory and leaves the game.
			{
				id: 'saved',
				when: 'Saving\\.[^>]*(^|\\n)\\*\\s*$',
				say: 'Zork saved the game in your directory and gave the console back to DDT. :ZORK and then RESTORE carry on from there. The save lasts until Start again; a snapshot keeps it for good.'
			}
		],
		see: [
			{
				label: "Infocom's Zork on the Apple ][",
				url: '/machine/games/infocom/zork/',
				title: 'Zork I, II and III as Infocom sold them from 1981, cut from this one, running on an Apple ][ in the viewer beside it'
			},
			VIDEOS.itsLiveCoding
		],
		words: [
			{
				title: 'Around the house',
				lines: [
					line('examine mailbox', 'Look at the mailbox'),
					line('open mailbox', 'Open the mailbox'),
					line('read leaflet', 'Read the leaflet inside'),
					line('inventory', 'What you carry'),
					line('open window', 'Open the window behind the house'),
					line('in', 'Climb in'),
					line('take all', 'Take everything here'),
					line('take lamp', 'Take the brass lantern'),
					line('turn on lamp', 'Light the lantern; it is dark below'),
					line('take sword', 'Take the elvish sword'),
					line('open case', 'Open the trophy case'),
					line('move rug', 'Move the rug in the living room'),
					line('open trap door', 'Open what is under the rug')
				]
			},
			{
				title: 'Magic words',
				lines: [
					line('hello sailor', 'An old password'),
					line('xyzzy', "Adventure's magic word"),
					line('plugh', "Adventure's other one"),
					line('zork', 'Its own name'),
					line('ulysses', 'Who blinded the cyclops')
				]
			},
			{
				title: 'The game',
				lines: [
					line('score', 'Your score and rank'),
					line('diagnose', 'How healthy you are'),
					line('wait', 'Let time pass'),
					line('again', 'Do the last thing again'),
					line('brief', 'Describe a room in full only the first time'),
					line('verbose', 'Describe every room in full'),
					line('superbrief', 'Only the names of rooms'),
					line('info', 'What Zork is about'),
					line('help', 'How to talk to it'),
					line('save', 'Save the game in your directory and leave Zork for DDT'),
					line('restore', 'Back to where the last SAVE was, in a Zork started again with :zork')
				]
			}
		]
	},
	{
		id: 'adventure',
		title: 'ADVENTURE',
		about:
			"Adventure, the Colossal Cave that Will Crowther wrote at BBN and Don Woods finished at Stanford, on ITS on a KA10 PDP-10: the game Zork and MUD grew out of. It takes one or two words, a verb and sometimes an object, and knows the ten directions as N, S, E, W, NE, NW, SE, SW, U and D, as well as places to make for, like BUILDING, FOREST, DOWNSTREAM and ENTER. This early build knows only capitals, so the console types in upper case whatever keys you press; it keeps no SCORE and no INVENTORY, and the way out is Control-Z back to DDT, not a QUIT. The way underground is through the well house; XYZZY carries you between it and the debris room.",
		// WELCOME TO ADVENTURE!! asks about instructions first; the start answers no and sets you down at the end of the road.
		// A story told on paper: the whole printout stays, to scroll back, copy and edit.
		view: 'paper',
		start: [
			{ keys: ':adventure\r', wait: 'INSTRUCTIONS' },
			{ idle: 1 },
			{ keys: 'no\r', wait: 'GULLY' }
		],
		// No QUIT: Control-Z stops the game and comes back to DDT, where :adventure plays again.
		quit: { label: '^Z', keys: '\x1a', title: 'Control-Z: stop Adventure and come back to DDT, where :adventure plays again' },
		lines: [],
		compass: true,
		// Adventure knows only capitals: everything typed into it goes in upper case.
		caps: true,
		// A story told at a glass terminal's speed, unless the person has picked a rate.
		baud: 9600,
		says: { ...DIRECTIONS },
		asks: [
			{ id: 'instructions', when: 'INSTRUCTIONS\\s*\\??\\s*$', say: 'Adventure is asking whether you want its instructions. The start answers No and sets you down at the end of a road; type YES and Return here to read them first.' }
		],
		see: [
			{ label: "MIT's Zork", url: '/machine/games/zork/', title: 'Zork, written in MDL on this same ITS by people who had played this Adventure' },
			VIDEOS.itsLiveCoding
		],
		words: [
			{
				title: 'Getting around',
				lines: [
					line('ENTER', 'Enter whatever there is to enter'),
					line('BUILDING', 'Make for the well house, from anywhere above ground'),
					line('DOWNSTREAM', 'Follow the stream down'),
					line('FOREST', 'Off into the forest')
				]
			},
			{
				title: 'Magic words',
				lines: [
					line('XYZZY', 'The magic word by the debris room: it carries you to and from the well house'),
					line('PLUGH', 'The other magic word')
				]
			},
			{
				title: 'In the well house',
				lines: [
					line('TAKE KEYS', 'Take the keys off the ground'),
					line('TAKE LAMP', 'Take the shiny brass lamp'),
					line('TAKE BOTTLE', 'Take the bottle of water'),
					line('TAKE FOOD', 'Take the food'),
					line('ON', 'Light the lamp; it is dark below'),
					line('OFF', 'Put the lamp out')
				]
			},
			{
				title: 'Deeper in',
				lines: [
					line('LOOK', 'Describe where you are in full again'),
					line('OPEN GRATE', 'Open the grate, once you are at it with the keys'),
					line('WAVE ROD', 'Wave the black rod with the rusty star'),
					line('DRINK WATER', 'Drink from the bottle'),
					line('EAT FOOD', 'Eat the food'),
					line('HELP', "What Adventure knows how to do, in its own words")
				]
			}
		]
	},
	{
		id: 'haunt',
		title: 'HAUNT',
		about:
			"Haunt, John Laird's adventure of 1979 to 1982 at Carnegie-Mellon, before he built Soar, written as rules in OPS4, a production system running in MacLisp, on ITS on a KA10 PDP-10. A man built a mansion, CHEZ MOOSE, after a crazed moose killed his wife, and was never seen again; you may be his lost descendant, and the house's treasures are yours if you get them to the lawn and get off the estate alive. It starts at a bus stop, where walking only brings you back to the same corner: WAIT for the bus and ENTER BUS with your tokens. Directions are N, S, E, W, U and D, or FORWARD, BACK, LEFT and RIGHT, and THEN strings commands together. STOP ends the game and gives your score.",
		// It asks whether you have played before; the start answers no, which prints the story and sets you at the bus stop.
		// A story told on paper: the whole printout stays, to scroll back, copy and edit.
		view: 'paper',
		start: [
			{ keys: ':haunt\r', wait: 'played before' },
			{ idle: 1 },
			{ keys: 'no\r', wait: 'next bus stop.' }
		],
		quit: line('stop', 'End the adventure: Haunt gives your score and goes back to DDT, where :haunt plays again'),
		lines: [],
		// Haunt's own directions: the four, up and down, and LOOK; no diagonals, IN or OUT.
		compass: ['n', 's', 'e', 'w', 'u', 'd', 'look'],
		baud: 9600,
		says: { ...DIRECTIONS, inven: 'inventory' },
		asks: [
			{ id: 'played', when: 'played before\\s*\\?\\s*\\[yes\\]\\s*\\*?\\s*$', say: 'Haunt asks whether you have played before. No prints the story of the house and sets you at the bus stop; Yes skips the story.' },
			{ id: 'command', when: '(^|\\n)\\*\\s*$', say: 'Haunt waits at the *: type one to five words and press Return, like WAIT, ENTER BUS or LOOK.' }
		],
		play: 'command',
		see: [
			{ label: "MIT's Zork", url: '/machine/games/zork/', title: 'Zork, in MDL on this same ITS' },
			{ label: 'Adventure', url: '/machine/games/adventure/', title: 'The Colossal Cave, on this same ITS' }
		],
		words: [
			{
				title: 'At the bus stop',
				lines: [
					line('wait', 'Wait for a bus; walking only brings you back to this corner'),
					line('enter bus', 'Get on the bus, once one has stopped; it takes a token'),
					line('get off', 'Leave the bus at the end of the line')
				]
			},
			{
				title: 'Turning',
				lines: [
					line('forward', 'On the way you are facing'),
					line('back', 'Back the way you came'),
					line('left', 'Turn left and go'),
					line('right', 'Turn right and go')
				]
			},
			{
				title: 'The game',
				lines: [
					line('inven', 'What you hold'),
					line('score', 'Your score, out of 440'),
					line('news', 'What is new in this version'),
					line('help', 'Ask for help; Haunt may give it'),
					line('stop', 'End the adventure, with your score')
				]
			}
		]
	},
	{
		id: 'mud',
		title: 'MUD',
		system: 'tops10',
		about:
			"Essex MUD, Roy Trubshaw and Richard Bartle's Multi-User Dungeon of 1978, under TOPS-10 6.03 on the KA10: the page boots TOPS-10, logs in as [100,100], types RUN MUD, and MUD asks what to call you; a new name also gets a sex and a password. Treasure scores only when dropped in the swamp. East through the mist at the start is Valley, MUD's second land. With the music on, every room plays its own tune when you walk in, a fight pulls the music tight, and points get a fanfare.",
		// A story told on paper: the whole printout stays, to scroll back, copy and edit.
		view: 'paper',
		start: [{ keys: 'run mud\r', wait: 'call you' }],
		quit: line('quit', 'Leave MUD for the TOPS-10 monitor; RUN MUD starts again'),
		lines: [
			line('k/f', 'At the monitor: log out. 6.03 has no LOGOUT or BYE; K/F is KJOB, fast, keeping your files')
		],
		compass: true,
		baud: 9600,
		styles: ['minor', 'dorian', 'phrygian', 'lydian', 'wholetone', 'bp'],
		song: 'mud',
		// MUDLIB.BCL's own words: checkname, get.sex and the password questions; then the monitor's.
		asks: [
			{ id: 'name', when: 'By what name shall I call you\\?\\s*\\*?\\s*$', say: 'Type a name for yourself and press Return. A new name makes a new persona; MUD asks its sex and a password next.' },
			{ id: 'retry', when: 'try a different (name|one)\\.?\\s*\\*?\\s*$', say: 'MUD cannot use that name: type another one and press Return.' },
			{ id: 'sex', when: 'What sex do you wish to be\\?\\s*\\*?\\s*$', say: 'Press M or F, one key, no Return.' },
			{ id: 'password', when: 'password for this persona[^\\n]*\\s*\\*?\\s*$', say: 'Type a password for this name and press Return; with it you can come back as this persona.' },
			{ id: 'known', when: "already exists - what's the password\\?\\s*\\*?\\s*$", say: 'That name has played before: type its password and press Return.' },
			{ id: 'command', when: '(^|\\n)\\*\\s*$', say: 'MUD waits at the *: type a command and press Return, like LOOK, N to go north, or HELP.' },
			{ id: 'no-logout', when: '\\?(logout|logoff|log off|bye|exit|quit|off)\\?\\s*\\.\\s*$', say: 'TOPS-10 6.03 logs out with K/F, not LOGOUT or BYE. RUN MUD goes back into MUD.' },
			{ id: 'out', when: 'Runtime [\\d.]+ Sec\\s*\\.\\s*$', say: 'Logged out. LOGIN 100,100 and the password DEMO1 log in again, or Restart boots afresh.' },
			// MUD7.BCL's quit: the game's length, the points "before you died" if you did, then EXIT to the dot.
			{ id: 'died', when: 'before you died\\.[\\s\\S]*(^|\\n)\\.\\s*$', say: "You died, and MUD has let you go to TOPS-10's monitor, where it ran. Play again, or look around: DIR lists MUD's files." },
			{ id: 'over', when: 'Duration of game =[\\s\\S]*(^|\\n)\\.\\s*$', say: "The game is over, and this is TOPS-10's monitor, where MUD ran. Play again, or look around: DIR lists MUD's files." },
			{ id: 'monitor', when: '(^|\\n)\\.\\s*$', say: "MUD has stopped; this is TOPS-10's monitor at its dot. RUN MUD goes back in; K/F logs out." }
		],
		play: 'command',
		// MUD moves its mobiles about once a second on the monitor's clock, and fights on another
		// timer (Richard Bartle): a game sped past the KA10's own pace is a faster, harder world.
		clock: true,
		says: MUD_SAYS,
		see: [
			{ label: 'MUD1 sources', url: 'https://github.com/PDP-10/MUD1', title: "The 1986 sources of MUD, released by Richard Bartle in 2020, which this build's are" },
			{ label: "MIT's Zork", url: '/machine/games/zork/', title: "MIT's Zork in MDL on ITS, the game MUD's authors had played" }
		],
		words: [
			{
				title: 'Looking',
				lines: [
					line('exits', 'Where each way out goes'),
					line('i', 'What you carry'),
					line('score', 'Points, level, strength, stamina and dexterity'),
					line('who', "Who's playing"),
					line('look n', 'Look to the north')
				]
			},
			{
				title: 'Things',
				lines: [
					line('get all', 'Pick up everything here'),
					line('get stick', 'Pick up a stick, from the dense forest north of the road'),
					line('drop all', 'Put everything down; in the swamp, treasure scores'),
					line('value stick', 'What a thing is worth'),
					line('kill rabbit', 'Start a fight with the rabbit'),
					line('flee', 'Run from a fight'),
					line('back', 'Go back the way you came'),
					line('jump', 'Jump, where there is something to jump from'),
					line('swamp', 'Into the swamp, where there is one')
				]
			},
			{
				title: 'Talk',
				lines: [
					line('"hello', 'Say hello to everyone in the room'),
					line('shout hello', 'Shout to everyone in the Land'),
					line('xyzzy', "Adventure's magic word")
				]
			},
			{
				title: 'The game',
				lines: [
					line('help', 'The commands, as Essex printed them'),
					line('commands', 'The short list of commands'),
					line('info', 'What MUD is'),
					line('level', 'The ten levels, Novice to Wizard'),
					line('hours', "Essex's opening hours, when the DECsystem-10 was free"),
					line('brief', 'Describe a room in full only the first time'),
					line('verbose', 'Describe every room in full')
				]
			}
		]
	},
	{
		id: 'monitor',
		title: 'Monitor',
		system: 'tops10',
		about:
			"TOPS-10's command level, which DEC called the monitor. Its prompt is the dot, and what is typed at it are monitor commands, each cut to as few letters as make it unique: DIR is DIRECTORY, R runs a program from SYS:. MUD's files are in [100,100], where the page logs in; DEC's programs are in SYS:, which is [1,4]. Control-C stops a program and comes back to the dot.",
		start: [],
		quit: line('k/f', 'KJOB, fast: log out, keeping your files. 6.03 has no LOGOUT or BYE'),
		lines: [
			{
				label: 'login 100,100',
				title: 'Log in again after K/F, as [100,100] with the password DEMO1, as the page did at boot',
				steps: [
					{ keys: 'login 100,100\r', wait: 'Password:' },
					{ keys: 'demo1\r', wait: '\n.' }
				]
			}
		],
		see: [VIDEOS.tops10, VIDEOS.tops10Hello, VIDEOS.compuserve, VIDEOS.sc40Diagnostics, VIDEOS.ks10, VIDEOS.larsPlaylist],
		words: [
			{
				title: 'MUD',
				lines: [line('run mud', 'Back into MUD: a new game, at "By what name shall I call you?"')]
			},
			{
				title: 'Looking around',
				lines: [
					line('dir', "The files in [100,100]: MUD's sources, its world, and the programs built from them"),
					line('systat', 'Who is on, what each job runs, and how much disk is free'),
					line('daytime', "The date and time, as TOPS-10 keeps them: MUD's build day, 1979"),
					line('pjob', 'Your job number, user name and PPN'),
					line('resources', 'Every device the monitor knows'),
					line('help *', 'Everything HELP knows, and every monitor command')
				]
			},
			{
				title: "MUD's files",
				lines: [
					line('type mud.sub', "MUD's own list of its files, with a line on each"),
					line('dir *.bcl', "MUD's BCPL sources"),
					line('dir *.get', "The world as text: rooms, objects, vocabulary, levels, hours"),
					line('type txtlev.get', 'The ten levels, Novice to Wizard, for each sex'),
					line('type txtrms.get', "The wizards' rooms"),
					line('type txthrs.get', "MUD's opening hours: Essex's as comments, every hour open for this build"),
					line('type mud0.bcl', "The interpreter's statics, under Trubshaw and Bartle's copyright notice")
				]
			},
			{
				title: 'SYS:',
				lines: [
					line('dir sys:*.exe', "DEC's programs, 171 of them: compilers, editors, utilities and a few games"),
					line('r advent', "Crowther and Woods' Adventure, the game before Zork and MUD; Control-C leaves it"),
					line('r monop', 'Monopoly; Control-C leaves it'),
					{ label: '^C', keys: '\x03\x03', title: 'Control-C, twice: stop what is running or printing and come back to the dot' }
				]
			}
		]
	}
];

/**
 * Where each program's source is: in the PDP-10/its project at the commit our packs were built
 * from (packages/cabinet/its/README.md), so the source is the one that runs. MUD's is in its own
 * `see`. Added to the end of each program's `see`.
 */
const ITS_COMMIT = 'f2d00b83d7405c647547eb82e284aa66f3e3da69';
/** @param {string} label @param {string} path @param {string} title @param {boolean} [dir] @returns {ItsSee} */
const its = (label, path, title, dir = false) => ({
	label,
	url: `https://github.com/PDP-10/its/${dir ? 'tree' : 'blob'}/${ITS_COMMIT}/${path}`,
	title
});
/** @type {Record<string, ItsSee[]>} */
const SOURCES = {
	ddt: [its('DDT source', 'src/sysen1/ddt.1549', 'DDT 1549 in MIDAS, the version this ITS runs: its banner says DDT.1549')],
	macsyma: [
		its('MACSYMA source', 'src/maxsrc', "MACSYMA's Lisp source, compiled by MacLisp's COMPLR", true),
		its('How it is built', 'build/macsyma.tcl', "The ITS project's script that compiles MACSYMA's source and builds it")
	],
	lisp: [its('MacLisp source', 'src/l', 'MacLisp in MIDAS: *LISP and its parts, dumped as SYS;PURQIO', true)],
	logo: [its('CLOGO source', 'src/rjl/logo.49', 'CLOGO in MIDAS, assembled with the turtle on')],
	zork: [its('Zork source', 'src/lcf', "Zork in MDL: the rooms, the parser, the actions and the dungeon's database, as this ITS compiles them", true)],
	adventure: [
		its('Adventure source', 'src/games/advent.f4', 'ADVENT in FORTRAN IV, compiled under F40 and dumped with DECUUO'),
		its('Its database', 'src/games/advent.dat', "The cave's rooms, words and messages that ADVENT reads")
	],
	haunt: [its('Haunt source', 'src/haunt', "Haunt's rules in OPS4 (HAUNTO, HAUNTP, HAUNTH, HAUNTB) and OPS4 itself in MacLisp", true)]
};
for (const p of PROGRAMS) if (SOURCES[p.id]) p.see = [...(p.see ?? []), ...SOURCES[p.id]];

/** @param {string} id */
/**
 * What a program's start types, as it reads: the steps' keys run together (TECO's go in a key a
 * step), a line per Return, Altmode as $ and other control characters as ^X.
 * @param {ItsStep[]} steps
 */
const startLabel = (steps) =>
	steps
		.map((s) => s.keys ?? '')
		.join('')
		.replace(/\r+$/, '')
		.split('\r')
		.map((l) => l.replace(/\x1b/g, '$').replace(/[\x00-\x1f]/g, (c) => `^${String.fromCharCode(c.charCodeAt(0) + 64)}`))
		.join('\n');
export const programFor = (id) => PROGRAMS.find((p) => p.id === id);

/**
 * The line that starts a program from DDT: its start, typed step by step.
 * @param {ItsProgram} p @returns {ItsLine | undefined}
 */
export const runLine = (p) =>
	p.start.length ? { label: startLabel(p.start), title: `Start ${p.title}`, steps: p.start } : undefined;
