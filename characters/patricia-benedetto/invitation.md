# Invitation to Patricia Benedetto (draft)

Draft in Don's voice. Not sent. It can go in English, or in French if she prefers; she can answer in either.

---

Dear Patricia,

I'm Don Hopkins. I found HC while looking for a HyperCard that runs in a browser, and then I found MAC•CAM Workshop inside it, with its Forth compiling rules to tables, and I had to write to you.

I've been playing with the same machine for a long time. In the early 1990s I wrote a CAM-6 simulator for HyperLook, the HyperCard-like system I built on NeWS, Sun's PostScript window system. C wrote the cells into shared memory, and PostScript drew them, in zooming views and even in a lava-lamp-shaped window.

Years later I rewrote it in JavaScript as [CAM6](https://github.com/SimHacker/CAM6), which [runs on my site](https://donhopkins.com/home/CAM6/). It has a Forth layer for rules too. I also wrote the multi-player SimCity for HyperLook.

I showed the CAM6 to [Norman Margolus](../norman-margolus/the-cam6-demo-for-norman.md). So your stack and mine are cousins, both children of the same book.

## What I've done with HC already

I run a museum of live software, the HyperTIES Machine Room, where old machines run in the browser beside their history. HC-Web is now its HyperCard player, built from your repository at a pinned commit, credited to you and to Claude, with your MIT license beside it.

The HyperCard machine plays your Home stack, Tetris, Arkaprout and the others. Each machine in the room can have several players, so later an emulated Mac with Apple's HyperCard can run beside HC-Web as the reference.

I'd like MAC•CAM to be the centerpiece: your 1990 stack running next to my CAM6, the same rules on both.

## A wire service between WASM and JavaScript

HC-Web is a beautiful example of a C program compiled to WebAssembly, and I'd like to use it to show how such a program can talk to the page around it.

I wrote a bridge like that for Unity, UnityJS, that passes JSON messages between C# and JavaScript. I want to redesign it from scratch, independent of Unity, as a small "wire service" like the one TNT, the NeWS Toolkit, had: named channels that either side can publish on and listen to.

I'd use it first for my own Micropolis, the open-source SimCity, whose engine is C++ in WebAssembly.

For HC it could mean XCMDs and XFCNs written in JavaScript, not only in WASM:

- a stack asks the page for data, a map, a sound, a camera;
- the page sends messages into a stack;
- two stacks in two windows talk to each other.

If you like the idea, I'd be glad to write it with you and send you pull requests, so it stays yours and fits the way HC works.

## A conversation

I also make Repo Shows: long conversations with people about their code, recorded, with the code on screen. I'd love to do one with you about HC, MAC•CAM, Le Musicologue, your Forths and your ants. It could be in French, with subtitles.

Thank you for HC, and for bringing MAC•CAM back. Reading your carnet made my year.

Don Hopkins
