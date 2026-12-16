# Things to talk about with Chris Stacy

Starting points, not a script. His room: [README.md](README.md). His papers:
[sources/](sources/README.md). The invitation: [invitation.md](invitation.md).

## The lab

1. **Getting Started Computing at the AI Lab** (AI WP 235, 7 September 1982). Who asked for it,
   how it was written, and how often "updated by the author from time to time" happened. What
   newcomers got wrong most often. What he would put in a 2026 edition for people meeting ITS in
   a browser.
2. **Useful Spells And Incantations** (AI WP 227, 27 January 1982). Crash recovery for people who
   were not system wizards: who used it, which spell was needed most, and the TV-11, "the large
   rack with all the wires hanging out. It is extremely fragile." Who kept it alive, and `STUFF`.
3. **The Knight TVs and the ninth floor.** Chapter 5: Escape D for the door, Escape E for the
   elevator, the TV-11 mapped into the PDP-10. The cabinet plans the whole floor, tourists
   knocking included ([PDP10.md](../../packages/cabinet/PDP10.md#the-ninth-floor-the-tv-11-the-door-the-elevator-and-the-tourists)).
   What a day at a Knight TV was like.
4. **MIT-AI the machine.** His guide's description: "a modified PDP-10 model KA processor with
   Stardust Memories, a homebrew pager, PDP10/PDP11 computer interfaces, a 7 track tape drive, and
   eight Calcomp disk drives." What Stardust Memories was, and what broke.
5. **Music.** Don's visit: "This is the Most Important Machine In The Room." WP 235 §1.3.3 on
   Minsky's AI Music group and its Chroma synthesizers on the Lisp Machine; the PDP-6's speakers
   before that ([AM-RADIO.md](../../packages/cabinet/AM-RADIO.md)). What was on the stereo.

## Mail, mailing lists and the ARPANET

6. **Mailing lists.** WP 235 §2.5: "Through years of experimentation on the ITS computers and its
   advanced mail software, MIT pioneered the development of mailing lists." INFO- lists as
   receive-only, BBoards for system messages versus "other stuff", and the etiquette section
   (§2.4.2). Which lists he ran or read, and which ones went wrong.
7. **TACs, TIPs and TACACS.** §2.7 tells newcomers how to dial a TAC; his `TBMOFF` (5 May 1983)
   turns off a TAC's binary mode; his 19 January 1984 message about TACACS, the TAC logins,
   starts the thread Don published as
   [How Jerry Pournelle got kicked off the ARPANET](http://www.art.net/~hopkins/Don/text/pourne-smut.html).
   What changed when the TACs got passwords.
8. **Tourists, from the staff side.** Don was one of them
   ([MIT AI Lab Tourist Policy](../don-hopkins/mit-ai-lab-tourist-policy.md)), and Kent's 1985
   "I'd rather recycle his account for some bright 12-yr-old" was addressed to Chris
   ([teach-lisp.md](../kent-pitman/teach-lisp.md)). Who decided who stayed.

## Programming

9. **His code still runs.** The PDP-10/its restoration builds three of his programs from
   `src/cstacy/`: `GUNNER`, the "Trivial Gunner Demon", which logs in on every boot of the
   cabinet's ITS; `NETRTN` (December 1983), the MacLisp network package INQUIR loads; and
   `TBMOFF`. What else was in CSTACY;, and what he'd want rebuilt.
10. **MIDAS, MacLisp, TECO and Emacs, ZWEI and the Lisp Machines.** WP 235 chapters 3 and 4. Why
    he wrote what in which, and when he moved from ITS to the Lisp Machine.
11. **ANIMAL.** Kent's game kept the lab's tree on MIT-MC; CSTACY wrote 19 of its nodes, among
    them Cookie Monster, Cthulhu, Piglet, a 1957 Chevy, and the koala and panda bears
    ([the learned tree](../kent-pitman/sources/kmp-animal-its.md)). The restoration's packs have
    the tree, and ANIMAL runs on the cabinet's KA10, but it says "Hey! You should run :INQUIR. I
    don't play with strangers." until the player has an INQUIR entry.

## An interactive guide to ITS

12. **His guides, in the emulator.** The page already offers each program's lines as buttons that
    type into ITS ([its-programs.js](../../apps/ties/src/lib/its-programs.js)). WP 235 chapter 6,
    "Using ITS", fits that shape: logging in, `--More--`, `:INFO`, jobs, files, wholines, login
    inits, `:INQUIR`, SENDs, comlinks and TALK, each section with its own buttons and his text
    beside them. WP 227's spells fit a machine that can be crashed on purpose and put back from a
    snapshot. The plan: [PDP10.md](../../packages/cabinet/PDP10.md#chris-stacys-guides-in-the-emulator-planned).
    What he'd change, add or cut, and whether he'd write the new parts.

## With others

- [Kent Pitman](../kent-pitman/README.md): ANIMAL, the elevator and the door, the Pournelle mail.
- [Lars Brinkhoff](../lars-brinkhoff/): the PDP-10/its restoration that builds his programs.
- The planned [ITS show](../../repo-shows/richard-stallman-its-minsky-memorial/README.md).

↑ [Chris Stacy](README.md)
