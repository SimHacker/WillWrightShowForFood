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

## Le Musicologue, 1987 to 1990

She worked on Le Musicologue with Francis Rousseaux, Olivier Koechlin and Benoît Widemann, at ACT Informatique and LAFORIA (Paris VI). It was a music-analysis system:

- HyperCard for the interface;
- C drivers and sequencers;
- a score editor in C++;
- her own XFCNs for score analysis, written for a musicologist.

It won first prize at Paris-Cité in 1990 and a Eureka award in 1991.

Her journal says she was self-taught in C, and later took CNAM evening classes in Ada on VAX/VMS and in Prolog.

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

The talk she plans, according to her journal, covers the ants she watched as a child, the CAM-6 and her 1990 stack brought back to life, Worms, the ant, and her thesis.

## Links

- [HC on GitHub](https://github.com/cleobuline/hc), [hc.labynet.fr](https://hc.labynet.fr) and [HC-Web](https://hc-web.labynet.fr)
- [Her guestbook](https://hc.labynet.fr/commentaires.php), where she asks for comments and stacks
- [The Machine Room's HyperCard machine](../../packages/cabinet/HYPERCARD-PLAYER.md)
- [Why HyperCard matters](../bill-atkinson/HYPERCARD.md)
