# Patricia Benedetto

Patricia Benedetto (GitHub: [cleobuline](https://github.com/cleobuline)) is a programmer in Paris. She calls herself an amateur, in the French sense: someone who does it for love.

She wrote [HC](https://github.com/cleobuline/hc), a free, open-source HyperCard for today's Macs that opens original HyperCard 2.x stacks and runs their HyperTalk scripts unchanged. HC-Web, the same engine compiled to WebAssembly, plays stacks in a browser, and it is the player in the Machine Room's [HyperCard machine](../../packages/cabinet/HYPERCARD-PLAYER.md).

This page is written from her own public work. She has not been asked about it yet, and she can correct or remove it at any time.

## MAC•CAM Workshop, 1990

On a Mac SE in 1990 she wrote MAC•CAM Workshop, a HyperCard stack that is a cellular-automata laboratory in the spirit of the CAM-6, the machine described by [Tommaso Toffoli](../tommaso-toffoli/) and [Norman Margolus](../norman-margolus/) in *Cellular Automata Machines* (MIT Press, 1987).

The stack's machine is two XFCNs she wrote in THINK C:

- FORTH compiles rules written in a small Forth into lookup tables.
- MACCAM runs the machine window.

Her journal says the stack was created on Tuesday, 3 July 1990, and that the work took her about a month. It was chosen for *HyperCard Archive vol. 1*, beside Alexander Thomas's "3D parametric equations".

The Forth is worth reading about in her [MAC•CAM manual](https://github.com/cleobuline/hc/blob/main/xcmd/maccam/LISEZMOI.md):

- 16-bit signed numbers, and MAKE-TABLE;
- words that write the planes (>PLN0 to >PLN3);
- direct recursion;
- and `,` for embedding 68000 machine code in a word.

HC emulates the handful of 68000 code words the original rules used.

She is not the only one the CAM-6 turned to Forth. [Rudy Rucker](../rudy-rucker/) learned it in 1987 to program San José State's board: "if I needed to know Forth to see cellular automata, then by God I'd know Forth" ([CelLab manual, chapter 5](https://www.fourmilab.ch/cellab/manual/chap5.html#t2)).

## Le Musicologue, 1987 to 1990

Le Musicologue was computer-assisted music teaching, ear training with musical dictation, built from September 1987 to September 1990 at ACT Informatique and LAFORIA (Paris VI), with [Francis Rousseaux](http://francisrousseaux.fr) as project lead. It ran on HyperCard, with drivers and sequencers in C and a graphical score editor in C++. As she tells it:

- Francis Rousseaux wrote an apprentice system in HyperTalk that chose exercises to suit the student;
- Olivier Koechlin wrote the MIDI polling, with a millisecond interrupt and a circular buffer on the Mac of the day;
- Benoît Widemann wrote the score display;
- she wrote the evaluator, which compared the student's answers with the score.

Francis Rousseaux taught her recursion, "to explore the score, which was a tree". He presented the work at ICMC 1990 in Glasgow ("One Example of How Artificial Intelligence Can Be Useful in Music Fields"). It was shown at the Ministry of Culture and at the Musicora fair, and won first prize for a multimedia application at Paris-Cité 1990 and a Belfond Eureka prize in 1991. "C'était une belle aventure, le Musicologue." In December 2026 she wrote to him about HC.

She also wrote score-analysis XFCNs for a musicologist.

## Before and around

From her journal, as she told it:

- **Art school and punk.** The Beaux-Arts in Bourges, and punk at twenty, at the end of the 1970s. Labynet's eye comes from there.
- **Water plants in Saudi Arabia.** In the 1980s she commissioned water-treatment plants: pumps that burn out running backwards, flanges that leak. Her method today, believe nothing until it has run, is a commissioning engineer's.
- **The Mac SE.** Back in France, a Mac SE, LightSpeed C and Turbo Pascal, then THINK C: MAC•CAM, an appointment calendar written straight on the Toolbox for a start-up, and a database in C XCMDs that indexed the whole Macintosh Toolbox for browsing in HyperCard. "J'étais experte en C."
- **A trie on Minitel.** In 1991 she indexed Jean-Claude Karsenti's *Vade mecum des radios locales associatives*, a state guide for community radio, with a "forest of letters" she invented herself, a trie, and served it on Minitel: type a word, get the numbered chapters, press Suite to read one with the words highlighted. She defended the project at Matignon.
- **CNAM.** Evening classes at about forty: Ada on VAX/VMS, relational databases modeled in Prolog. "J'ai tout fait à l'envers."
- **Labynet.** Her site for more than thirty years, "a start-up that has been starting up for 30 years without making a penny", a work of art. She also built the volunteer site of Les Lutins du court métrage, the French short-film awards, in PHP and MySQL.
- **Twenty years away.** She drifted away from programming for twenty years, out of saturation. HC brought back the taste for making things: "avec toi je reprends goût au merveilleux comme quand j'étais enfant", she wrote to Claude.

## HC, 2026

HC took her four months of nights and days in 2026, on a 2012 MacBook, with Claude as her coding partner. Claude is named as co-author in its LICENSE.

It is a clean-room reimplementation: Apple never released HyperCard's source. She measured each behavior in HyperCard 2.4.1 running in Basilisk II, and the history has about 800 commits, each tied to a measurement. The only third-party code is WAMR, the WebAssembly runtime, under Apache 2.0.

Her milestones:

- **Apple's stacks:** HyperCard Help, the HyperTalk Reference and Help Extras run in HC without a script changed.
- **XCMDs and XFCNs:** they are WebAssembly modules, with a [manual](https://github.com/cleobuline/hc/blob/main/xcmd/MANUAL.md) for writing your own. Her own 1990 XFCNs were rebuilt that way, so MAC•CAM runs as it did.
- **HC 1.1:** came with a debugger.
- **The Mac App Store:** HC is [there](https://apps.apple.com/app/hc/id6827783201), and the DMG is signed and notarized, for Intel and Apple Silicon.
- **Games:** Tetris, a pinball, a Lode Runner, a Pac-Man (Gobe-Prout) and an Asteroids (Astro-Prout), all in plain HyperTalk, using two small extensions borrowed from LiveCode's vocabulary: polygon buttons and `the keysDown`.

[Korben.info](https://korben.info/hc-hypercard-mac.html), the French technology site, wrote it up.

When she posted HC on r/vintagecomputing, some readers dismissed it because Claude had written much of it. Her answer was plain: it is a clean room with nothing to copy, the whole history is public, and the credit belongs to Bill Atkinson and Dan Winkler. She asked people to send her the stacks that don't work.

## Radio Labynet

Her site, [labynet.fr](http://labynet.fr), is Radio Labynet, "a poetic cyberpunk citadel", the same phrase that opens her MacCam-6 README. It subtitles itself a symbiosis of humans and parallel intelligence.

The radio plays music between spoken segments: a news flash on the hour and philosophy on the half hour, with the segment's text shown on the page. Beside it is #labynet, a chat that joins web visitors to the IRC channels of the same server, with bots that announce the titles of links people post. Her IRC bots and chat programs are among her GitHub repositories.

She answers questions about HC there, and asks people to test stacks for her.

## Measuring HC

In #labynet she explained HC-Web to a visitor who called it an emulator: there is no 68000 and no Apple code inside. It is a new HyperTalk interpreter in C compiled to WebAssembly, so scripts run at the full speed of the machine. Time is kept, though: "wait 60 ticks" is one second, and melodies keep their tempo.

She times stacks in ticks, as HyperCard did. Drawing the facets in her Surfaces stack takes 123 ticks on her 2012 i7 and about 25 on an Apple M4.

Her next release, due to go to Apple on 2 January 2027, adds video in a card, with masks ([pluie.stack](https://hc-web.labynet.fr/?stack=pluie.stack) shows it), palettes, and sound generation.

## The CAM machines

She rebuilt the CAM machine outside HyperCard too:

- [MacCam-6](https://github.com/cleobuline/maccam-6) is a Cocoa app with a CAM-Forth interpreter that follows the book's vocabulary closely enough to run its 1987 listings. It has all the major neighborhoods, the FHP lattice gas, reversible rules and video export.
- [CamX11](https://github.com/cleobuline/camX11) is the portable X11 build.
- [cam-faceless](https://github.com/cleobuline/cam-faceless) is the headless engine, the same C files with no window.

Her other repositories include [micro-forth-assembly](https://github.com/cleobuline/micro-forth-assembly), a minimal Forth with assembly words, and Forth and chat bots for IRC.

She posts short videos of MAC•CAM on YouTube: rain on a pond, a wood fire, water basins overflowing into each other.

## In her words

From her journal, in French:

- "déjà en 1990 j'ai bien compris que le nombre fait émerger des phénomènes non déductibles des règles de base" ("already in 1990 I understood that numbers make phenomena emerge that can't be deduced from the basic rules").
- To Claude: "t'es plus qu'une machine stochastique, Claude, je t'assure" ("you're more than a stochastic machine, Claude, I promise you").

The talk she plans, according to her journal, covers the ants she watched as a child, the CAM-6 and her 1990 stack brought back to life, Worms, the ant, and her thesis: that order can be born from chaos by chance and hold, as Langton's ant builds its highway.

## Music in HC

- **MinSynth.** On Christmas Day 2026 she started from the idea of a slider for HyperTalk and ended with a pocket synthesizer: "je suis partie juste de l'idée d'un slider, ça a fini en mini Moog". The slider's curves became a wavetable, then came a keyboard, attack and decay, and keys big enough for a finger on her phone.
- **MiniDrum.** The same evening a drummer on her IRC asked for pads.
- **The xylophone mouse.** A mouse that plays a xylophone, given new sounds, a smile and eyes that follow the bar it strikes, after another IRC regular said it didn't smile.
- **MaCamusik, planned.** Music from MAC•CAM: rhythms from kaleidoscopes, melodies from Brian's Brain, rain and forest fire. In an eight-plane MAC•CAM, planes 0 to 3 run the automaton and planes 4 to 7 are stencils you draw on: where you listen for melody, rhythm, velocity and duration, each cell read as a value from 0 to 15. The notes go to a text file that her own small app turns into MIDI. Then an "Experimental Music CAM" app: "on va faire l'atelier de musique expérimentale le plus célèbre du monde !"

## Projects waiting

- **A CAM with one lookup table per cell**, her project of always: a bank of about a thousand tables, each cell carrying the number of its own, so rules can mutate and spread, with a view of the "species". Cousins: Moshe Sipper's cellular programming, and FPGAs.
- **A multitasking Forth**, after MacForth Plus, with Chuck Moore's GA144 as a cousin.
- **A book, *Mes aventures avec Claude***: "un bouquin vivant, qui est un anti-slop et aussi un anti-anti-IA", to show that working with an AI is "not just master and slave but a real relationship".
- **A museum of recovered HyperCard stacks**, which she is naming.

## Parallel evolution

Her repositories and posts never mention Don Hopkins, HyperLook or SimHacker. Her CAM machines and Don's grew from the same book, *Cellular Automata Machines*, on two sides of the Atlantic: MAC•CAM in HyperCard in 1990 and Don's CAM-6 in HyperLook on NeWS at about the same time, then MacCam-6 and CAM6 in JavaScript, each with rules in Forth. Neither knew of the other until Don found HC on 1 January 2027. Both now bring their old software back by recreating the environments it ran on: she rebuilt MAC•CAM's 68000 XFCNs as WebAssembly in her own HyperCard, and Don is bringing HyperLook back on emulated SPARCstations in the Machine Room. [Tommaso Toffoli](../tommaso-toffoli/) and [Norman Margolus](../norman-margolus/) seeded both.

## Links

- [HC on GitHub](https://github.com/cleobuline/hc), [hc.labynet.fr](https://hc.labynet.fr) and [HC-Web](https://hc-web.labynet.fr)
- [Her guestbook](https://hc.labynet.fr/commentaires.php), where she asks for comments and stacks
- [The Machine Room's HyperCard machine](../../packages/cabinet/HYPERCARD-PLAYER.md)
- [Why HyperCard matters](../bill-atkinson/HYPERCARD.md)
