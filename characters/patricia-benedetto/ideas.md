# Ideas with Patricia Benedetto

Things to build and talk about with Patricia, from her work and Don's. See [README.md](README.md) for who she is and [invitation.md](invitation.md) for the draft letter.

## Cooking together: trading rules

Not a contest. More like Julia Child and Jacques Pépin in their kitchen: two cooks who learned from the same book, each showing the other their own dishes and tricks, and making a feast together.

- **Trade rules.** Her bestiary and Don's, each rule brought over and tried in the other's machine, in one Machine Room page. What does MAC•CAM do with Don's rules, and CAM6 with hers?
- **Show each other's kitchens.** The features only one of them has: her FHP gas, reversible rules and pseudo-hexagonal neighborhood; Don's zooming views, lava lamp, pie menus and the HyperLook stacks around the machine.
- **Three Forths, and Tom's.** Her 1990 MAC•CAM Forth, her CAM-Forth in MacCam-6, the Forth layer in Don's CAM6, and Tom Toffoli's original CAM-6 Forth screens, which Don kept. What each needed, and the tricks each found.
- **The book's listings.** MacCam-6 runs the 1987 Forth listings from *Cellular Automata Machines*. Cook them in CAM6 too.
- **The book, made playable.** [Norman Margolus](../norman-margolus/) has given Don permission to take chapters of *Cellular Automata Machines* and make fun, educational web versions of them, with his own text explaining them. Patricia, who knows the book this well, is the ideal partner: chapter by chapter, with the rules running live beside the text, in English and in French.
- **Brian's Brain, the FHP gas, reversible rules.** The dishes both of them love, served for Toffoli and Margolus.
- **The CAM-6 as a Forth teacher.** It made Forth programmers of Patricia, of Don, and of [Rudy Rucker](../rudy-rucker/), who learned it in 1987 because "if I needed to know Forth to see cellular automata, then by God I'd know Forth" ([CelLab manual](https://www.fourmilab.ch/cellab/manual/chap5.html#t2)). A conversation with all three.
- **Ants.** Langton's ant, Worms, and the ants she watched as a child: the talk she already plans.

## The wire service

- **The design.** A small JSON message bridge between a WebAssembly program and its page: named channels, publish and listen on both sides, no framework. Don's redesign of UnityJS, after the wire service in TNT.
- **Micropolis first.** Apply it to Micropolis's WASM/JS bridge, where Don controls both sides.
- **Then HC.** XCMDs and XFCNs written in JavaScript; stacks that call out to the page and hear from it; two stacks talking.
- **JS libraries as XCMDs.** Web services have good JavaScript libraries and little else; wrap them as XCMDs any stack can call, in place of rewriting them in C.
- **Play along.** HC controls, and is controlled by, the other machines in the room and visual languages like Snap!.
- **MAC•CAM on the wire.** Its cells go out to Don's CAM6 views, and Don's pie menus and controls drive it.

## HyperCard and HyperLook

- **Two stack systems.** HyperCard on the Mac and HyperLook on NeWS, from about the same years: the differences in how each used scripts, cards and graphics.
- **A corpus sweep.** Run the Internet Archive's HyperCard stacks through HC-Web and the emulated Mac, and record which behave differently: the bug reports she asked for, found automatically.
- **The HyperCard Archive.** Find *HyperCard Archive vol. 1*, with MAC•CAM in it, and put the collection in the Machine Room.
- **A CraftSpace of stacks.** Every stack a card with its pictures, credits and a button that plays it.

- **Emulator, interpreter or simulator?** A visitor to #labynet called HC-Web an emulator; she said it is an interpreter, with no 68000 and no Apple code, keeping HyperCard's time in ticks. Don asks the same of his CAM6: an emulator of a simulator. A good conversation for the room.
- **Video in cards.** Her new release puts masked video in a card. Cards that show Machine Room videos, or CAM fields as live video.

## Music

Le Musicologue, HyperCard with C drivers and sequencers for musicologists in 1987, opens a whole other conversation.

- **Which tools?** Did she use Max, or later Max/MSP? Does she remember antiorp, [Netochka Nezvanova](../netochka-nezvanova/) (NN), the net-art persona behind NATO.0+55+3d, the real-time video externals for Max on the Mac?
- **Which circles?** Was she on nettime or the other mailing lists of the time? Was she associated with IRCAM in Paris, or STEIM in Amsterdam?
- **Introductions.** [David Levitt](../david-levitt/), who did computational jazz with Minsky at MIT and visual music programming in Hookup, and [Paul Lamere](../paul-lamere/), of music recommendation and the Infinite Jukebox.
- **Musical gas.** Don's [Musical Gas](../don-hopkins/musical-gas-granular-ca-synth.md) is a lattice-gas CA whose collisions fire grains of sound. Making it pleasing to the ear is a hard, interesting problem; his fart gas and laughing gas were the fun ones, and you could mix them in any proportion and at any pressure. Her FHP gas in MacCam-6 could sing the same way, and her music background is what the problem needs.
- **MaCamusik meets Musical Gas.** Her plan to draw stencils over MAC•CAM and read melody, rhythm, velocity and duration from the automaton, and Don's gas whose collisions play grains, are two answers to the same question: how do you make a CA sound good? Trade them.
- **MinSynth and MiniDrum.** Her pocket synth and drum pads in HyperTalk, played from the Machine Room's other machines over the wire service.
- **The ear-training evaluator.** Le Musicologue compared a student's dictation with the score, a tree explored by recursion. What would it be now?
- **Score analysis then and now.** Her XFCNs for a musicologist, beside what the Machine Room does with music today.

## Stacks on the web, then and now

- **LiveCard and MacHTTP.** In 1996 LiveCard served HyperCard stacks on the web through Chuck
  Shotton's MacHTTP and WebSTAR, as image maps with HTML form controls for their fields and
  buttons. Don has talked it over with Chuck, a friend invited to WWSFF.
- **Angelic controls for HC-Web.** The same idea, as the Machine Room's screen angels do it: HTML
  controls below the card, bound both ways to its fields and buttons over the WASM/JS bridge, so a
  stack gets accessibility, copy and paste, dictation, speech and password managers for free.
  HC-Web already draws fields as HTML, a head start
  ([HYPERCARD-PLAYER.md](../../packages/cabinet/HYPERCARD-PLAYER.md#angelic-controls-livecards-lesson-don-1-january-2027)).

## Her projects and Don's

- **A museum of recovered HyperCard stacks.** She is naming one; the Machine Room has a HyperCard machine waiting for the Internet Archive's stacks. Build it together.
- **One lookup table per cell.** Her CAM with a bank of tables and mutating rules, beside Don's CAM work and the Korz machines.
- **A multitasking Forth and the GA144.** With [Mitch Bradley](../mitch-bradley/), who knows Forth inside out.
- **Her book and Don's method.** *Mes aventures avec Claude*, "anti-slop and anti-anti-AI", beside Don's [Your Work in Files](../../YOUR-WORK-IN-FILES.md): two people writing openly about working with Claude.
- **The Minitel trie.** She wants to rebuild her 1991 forest of letters for fun on a Sunday; the Machine Room has terminals and could give it a Minitel to run on.

## Stories

- **Le Musicologue.** HyperCard, C drivers and a C++ score editor for musicologists in 1987, and its prizes.
- **Working with Claude.** Her four months on HC, the clean-room method of measuring HyperCard in Basilisk II, and the Reddit readers who dismissed it. Don works the same way, and both could say what the collaboration is like.
- **Bringing old software back.** Her second Reddit post: her 1990s stack back to life on a 2026 Mac, its 68000 XFCNs running as sandboxed WebAssembly, and an offer to restore other people's old apps the same way. That is exactly what Don does in the Machine Room, recreating the environment old software ran on. His HyperLook CAM is the perfect parallel to her MAC•CAM.
- **Self-taught in C.** Her path from the Mac SE and THINK C to CNAM's evening classes, and back to the same stack thirty-six years later.
- **Emergence.** Her line from 1990: numbers make things emerge that the rules don't predict. A conversation about that with Don, Toffoli and Margolus.
