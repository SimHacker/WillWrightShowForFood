# Easter eggs

The Machine Room's easter eggs are videos that pop up at the top of a machine page when a
program does something. The registry is `EGGS` in `apps/ties/src/lib/easter-eggs.svelte.js`; the
videos' links are in `game-about.js`, their credits in [CREDITS.yml](CREDITS.yml).

Each egg is armed until the person unticks it, in Machine Room Preferences under Easter Eggs, or
on its video, whose box says "Grue Easter Egg" and so on. Popping up does not disarm it: the next
time its moment comes, it pops up again. An egg never cuts off a video that is up, its own or
another; the cycle monkey has one try a boot, so with another video up it stays in until the next
boot. Shift-click on an egg's box in the prefs hatches
it now. ⌘-click (Ctrl-click off a Mac) on the box on a video goes to that egg's box in the prefs,
opening them, and leaves it as it was; each page says where its prefs are (`eggs.placed`), since
a closed node has not drawn them. The labels say nothing of what sets them off.

## The eggs

| Egg | Video | What sets it off | Watcher |
|-----|-------|------------------|---------|
| Grue | MC Frontalot, "It Is Pitch Dark" | Zork's grue, or your lamp going off in the dark, on the Apple and on ITS | `grue.svelte.js` |
| PDP-10 | Lars Brinkhoff's PDP-10 playlist | dying in MUD, or MUD ending, on TOPS-10 | `Pdp10Machine.svelte` |
| ITS | Computerphile's PiDP10, from 6:17, where Spacewar is stopped with Control-Z and its number of suns changed in DDT while it runs ("the command line of ITS is the debugger"), then on through Lars's PDP-10 playlist | the console going back to DDT from Zork, by quit, SAVE or Control-Z | `Pdp10Machine.svelte`, from the job table |
| Billion Cycle Monkey | Aldo Nova, "Monkey On Your Back" | the KA10 running 1,000,000,000 instructions after the boot's typing is done; in MUD, whose world runs on the machine's clock, counted no faster than a KA10's own pace, so at least about 37 minutes at any speed | `Pdp10Machine.svelte`, from the stats |
| Code Monkey | Jonathan Coulton, "Code Monkey" | ten minutes in a program to program with: MIDAS, TECO, EMACS, LISP on ITS; MACRO, COMPIL, FORTRA, SOS on TOPS-10; on the Apple, ten minutes after pressing a start of an app that is a language (Forth, both Logos, Pascal) | `Pdp10Machine.svelte`, from the job tables; `AppleApp.svelte`, from `tags.language` in APPS.yml |

**Mister T and Mister NIL** (Don, 22 December 2026) live in the pie menu of any constraint in
Sketchpad, opposite each other, because a constraint is true or it isn't. T pops up "I PITY THE
FOOL!", as in Alex Warth's video about [text](https://www.youtube.com/watch?v=KDmGsFM1jNc). NIL
pops up "I FITTY THE POOL!". They speak over the drawing and change nothing in it. T and NIL were
also two Lisps: Yale's T, and NIL, MIT's New Implementation of Lisp, which followed MacLisp.

**The cycle monkey** counts instructions, since the simulator keeps no count of clock cycles,
and counts from when the boot's typing is done, since Zoom flies the boot through a hundred
million or so. Measured on the ITS page: Zoom runs about 12 million a second while the machine
answers, and between the prompt and MIDAS's star it ran some 350 simulated seconds; left alone,
the real speed runs half a million a second. So ten to the eighth came within twenty seconds of
using it, too soon. Ten to the ninth is a minute and a half of answers, or half an hour left
alone: most people get it some minutes into playing. With the speed all the way up it runs 36
million a second, and the monkey came about twenty seconds after the speed went up (checked on the page). (In node, ITS takes 19 million instructions
to come up and idles at 0.3 million a simulated second; TOPS-10 starts in 8 million and runs 0.47
million a second in MUD.) Aldo Nova's video is number 38 of Lars's PDP-10 playlist: a hacker at a
terminal is zapped by the machine and beamed, in dots, into its room of tapes and disk drives.

**Code Monkey** hatches after ten minutes of programming (`CODE_MONKEY_MS`), not when it starts:
a coding program has been running all that time, counted from when the page finished starting the
machine, so a snapshot that resumes in MacLisp or MACSYMA does not cover it up on arrival. Leaving
the program stops the count. The names are `CODING` in `Pdp10Machine.svelte`, matched against
ITS's job names and TOPS-10's program names. On the Apple the count starts with a press, a start
button or the first click on the screen, not the start the page does by itself on opening.

## The hunt (plan, not built)

Don, 2026-11-29: "A whole game could be looking for easter eggs! We have LOTS of videos and
possible triggers. All those Apple ][ games!"

- **Found eggs.** The prefs list shows each egg found in this browser, and a `?` for each not
  found yet, with a count: "5 of 12 found". Hatching marks it found. Shift-click hatches only
  found ones, so the list does not give the rest away.
- **Triggers on the Apple.** The grue's watcher reads what the game prints; the same can catch
  other moments. Candidates, each still wanting its video: a death in Mystery House or
  Transylvania, a meltdown in Three Mile Island, a robot destroyed in RobotWar, Buckaroo Banzai's
  "no matter where you go, there you are".
- **Code Monkey on the other machines.** Assembling on the PDP-7; on the Apple, a numbered line
  in Applesoft, or defining a word in Forth or a procedure in Logo (`TO`) rather than starting it.
- **Cycle monkeys on the other machines.** The same count on the Apple's 6502 and the PDP-7,
  each named for its number.
- **The PDP-6's music** ([PDP10.md](PDP10.md#the-pdp-6-beside-it-and-its-music)), when there is
  one: MUSRUN playing a song could be an egg of its own.
