# Invitation to Patricia Benedetto

## What Don has sent so far

On 1 January 2027 Don introduced himself in #labynet, the public chat on her site, Radio Labynet. He wrote as a web visitor, and sent:

- how he found her work, looking for a HyperCard in the browser, and their shared love of Toffoli and Margolus's *Cellular Automata Machines*;
- his [CAM6 demo](https://www.youtube.com/watch?v=LyLMHxRNuck), recorded for Norman Margolus, with rules programmed in Forth right out of the book;
- the original Forth that drove the CAM-6 (which also made Rudy Rucker learn Forth, in [his words](https://www.fourmilab.ch/cellab/manual/chap5.html#t2)), which Don preserved: [the CAM Forth screens](https://donhopkins.com/home/code/tomt-cam-forth-scr.txt) and [the users' screens](https://donhopkins.com/home/code/tomt-users-forth-scr.txt);
- his email address;
- the [Machine Room](https://hyperties.org/machine/), where he wants HC to play along with, control, and be controlled by the other emulators, web apps and visual languages like Snap!;
- [Micropolis](https://micropolisweb.com/) and [Bridge](https://github.com/SimHacker/bridge), his WASM and JavaScript work;
- the idea of XCMDs written in JavaScript, and JS libraries wrapped as XCMDs.
- and that nothing else comes close to what she has done, that he really needs it, and that he'd like to collaborate, improve it and build on top of it.

Patricia wasn't in the channel to answer when he wrote. The letter below is the follow-up, in English. It goes to her by email in French ([invitation-fr.md](invitation-fr.md)), and the two are side by side in [invitation-en-fr.md](invitation-en-fr.md); she can answer in either.

---

Dear Patricia,

I'm Don Hopkins, the visitor who left you a long message in #labynet on New Year's Day. Here it is again, properly, with more room.

I found HC while looking for a HyperCard that runs in a browser, and then I found MAC•CAM Workshop inside it, with its Forth compiling rules to tables. I think we may have been separated at birth.

## Our two CAMs

I've been playing with the same machine for decades. In the early 1990s I wrote a CAM-6 simulator for HyperLook, the HyperCard-like system I built on NeWS, Sun's PostScript window system. C wrote the cells into shared memory, and PostScript drew them, in zooming views and even in a lava-lamp-shaped window.

Your second post on Reddit, about bringing your 1990s stack back to life on a 2026 Mac, is exactly what I'm doing with my own old software: recreating the environments it ran on, so it runs again. And your X11 CAM is real old school. Burger Becky, Rebecca Heineman, would have loved it.

I've ported mine from platform to platform since. It is now JavaScript, [CAM6](https://github.com/SimHacker/CAM6), which [runs on my site](https://donhopkins.com/home/CAM6/) and programs its rules in Forth, right out of the book.

I recorded a [demo for Norman Margolus](https://www.youtube.com/watch?v=LyLMHxRNuck) to tell him how much the book inspired me. I also kept copies of Tom Toffoli's original Forth that drove the real CAM-6: [the CAM screens](https://donhopkins.com/home/code/tomt-cam-forth-scr.txt) and [the users' screens](https://donhopkins.com/home/code/tomt-users-forth-scr.txt). You may enjoy comparing them with your own Forths.

The CAM-6 made a Forth programmer of [Rudy Rucker](../rudy-rucker/) too. When San José State's board arrived in 1987 with no software, Toffoli sent him the Forth, and Rudy wrote: "if I needed to know Forth to see cellular automata, then by God I'd know Forth." He picked it up fast, hacked the CAM-6 for months, and demoed it all night at the Hackers conference that October. Hackers is where he and I met ([his account, in the CelLab manual](https://www.fourmilab.ch/cellab/manual/chap5.html#t2)).

We never knew of each other, yet the same book sent us down the same road, each with a Forth, each in a HyperCard-like system, at about the same time. I love that kind of parallel evolution, and I know Tom and Norm will be delighted to hear about it.

## HC in the Machine Room

I run the [HyperTIES Machine Room](https://hyperties.org/machine/), a museum of live software where many web-based emulators and apps, WASM modules and JavaScript, run side by side with their history.

HC-Web is already its HyperCard player, built from your repository at a pinned commit, credited to you and to Claude, with your MIT license beside it. It plays your Home stack, Tetris, Arkaprout and the others. An emulated Mac with Apple's HyperCard can later run beside it as a reference.

I'd like MAC•CAM to be the centerpiece. I'd love for us to trade rules, yours in my CAM6 and mine in MAC•CAM, and show each other the tricks our machines have that the other's doesn't: two cooks from the same cookbook making a feast together. And I saw pluie.stack, video in a card through a mask: beautiful.

## The book, made playable

Norman Margolus has given me permission to take chapters of *Cellular Automata Machines* and make fun, educational web versions of them, even with his own text explaining them. I can't think of a better partner for that than you. Would you like to work on it with me, chapter by chapter, with the rules running live beside the text, in English and in French?

## A bridge between WASM and JavaScript

What I want most is for HC to play along with everything else in the room: to control, and be controlled by, the other emulators, web apps, and visual programming languages like Snap!.

I've done a lot of this. [Bridge](https://github.com/SimHacker/bridge) lets you control and develop Unity3D apps in JavaScript, so they can be extended and live-coded while they run. Its most important back end is Unity's WebGL build in WebAssembly. [Micropolis](https://micropolisweb.com/), the open-source SimCity, is a C++ engine in WASM driven from JavaScript.

The lesson from both: most web services have complete, well-maintained JavaScript libraries, and few have anything else. So don't reimplement them inside the WASM module. Use the best JS libraries in the browser, and let the module call them over a bridge.

I want to redesign that bridge from scratch, independent of Unity, as a small "wire service" like the one TNT, the NeWS Toolkit, had: JSON messages on named channels that either side can send and listen to. I'll use it first for Micropolis, where I control both sides.

It's how my HyperLook stacks in the NeWS server talked to programs written in C: SimCity, my Cellular Automata Machine, a sound mixer and a video capture app, with messages going both ways and shared memory so both sides could draw on the same bitmaps. When you pasted a HyperLook drawing into the CAM's cells, PostScript drew it into the very memory the C code was running the automaton in.

For HC it would mean:

- XCMDs and XFCNs written in JavaScript, beside the WASM ones;
- JavaScript libraries and web services wrapped as XCMDs that any stack can use;
- the page sending messages into a stack, and a stack asking the page for a map, a sound or a camera;
- two stacks in two windows, or a stack and my CAM6, talking to each other.

Nothing else comes close to what you've done, and it's something I really need. I'd like to collaborate with you, improve it, and build on top of it. If you like the idea, I'd be glad to write the bridge with you and send you pull requests, so HC stays yours and it fits the way HC works.

## Music

And Le Musicologue! We have a lot to talk about. Did you use Max, or Max/MSP? Do you remember antiorp, Netochka Nezvanova, and NATO.0+55? Were you on nettime, or around IRCAM or STEIM? I'd love to introduce you to my friends David Levitt, who made computational jazz with Marvin Minsky at MIT, and Paul Lamere, who made the Infinite Jukebox.

I've also made a "musical gas", a lattice-gas CA whose collisions play grains of sound. Making it pleasing to the ear is a hard and interesting problem, though my fart gas and laughing gas were fun, and you could mix them in any proportion and at any pressure. Your FHP gas could sing too.

## A conversation

I also make Repo Shows: long recorded conversations with people about their code, with the code on screen. I'd love to do one with you about HC, MAC•CAM, Le Musicologue, your Forths and your ants. It could be in French, with subtitles.

Thank you for HC, and for bringing MAC•CAM back. Reading your carnet made my year, and it's only the first day of it.

Don Hopkins
