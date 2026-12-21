# Interviews over running software

Many of the people this show wants to talk to wrote software that no longer runs anywhere. The
show interviews them inside it: the guest, the host and the audience in the guest's own program,
running live, with everyone's video beside it. That makes the
[Machine Room](../packages/cabinet/README.md) part of the show, not a side project. The machine
room recreates the machines; this page is about putting people on them together.

Girder: [`live-software-interviews.yml`](live-software-interviews.yml)

## Why it has to be live

- **The program prompts the memory.** Heinz Lemke reviewed PIXIE running from his own 1972
  listing, against the 1969 films, and came back with seven specific points, a bug in our light pen
  sampling among them ([PIXIE-RESTORATION.md](../packages/cabinet/PIXIE-RESTORATION.md#running-it-against-the-films)).
  A screenshot does not do that.
- **Some guests want to use it, not reminisce.** Heinz wants PIXIE for planning the HCI session he
  is organizing for CARS 2027 in Berlin, on 29 June 2027, sixty years after his first PIXIE lecture
  at Cambridge ([CARS 2027](../characters/heinz-lemke/cars-2027-medicine.md)). Planning it in
  PIXIE with him, and showing the result there, is the episode.
- **The people are still here.** The guests below are alive and active. The software can wait for
  an emulator; they shouldn't have to. See the
  [elders queue](../characters/contact-queue.yml).
- **Their software was interactive and often multi-user.** NeWS was a network window system,
  SimCityNet a multi-player game, ITS a time-sharing system people dropped into with `:OS`. A
  video of one person driving misses what the program was for.

## What an episode is

| Part | What |
|------|------|
| People | Video and audio from each person, in the same page as the machines |
| Machines | One or more running machines; everyone sees the same state |
| Control | Anyone handed a pen, a keyboard or a display can drive: a light pen per person on the PDP-7, a terminal per person on ITS, an X or NeWS display per person on the SPARCstation |
| The room | One link joins it, through the [room server](../packages/cabinet/VIRTUAL-NETWORK.md#rooms-players-over-webrtc-13-and-14-december-2026) |
| The record | The video, plus the machines' input log and snapshots, committed to the repo. A viewer can stop at a snapshot, open the machine as it was then, and take over; on a deterministic machine the input log makes that any minute |
| The audience | A waiting room and a broadcast for people outside the room: [SIMCITYNET.md](../packages/cabinet/SIMCITYNET.md#the-waiting-room-tourists-on-dm-don-12-december-2026), [stream-gateway](../apps/stream-gateway/README.md) |
| Afterward | What the guest finds becomes issues and fixes, as Heinz's review did |

## The guests and their software

State as of 21 December 2026.

| Guests | Software | Machine | Runs today | Missing for the episode | Show seed |
|--------|----------|---------|-----------|------------------------|-----------|
| [Heinz Lemke](../characters/heinz-lemke/), with [David Rosenthal](../characters/david-rosenthal/pdp7-cambridge-memories.md) (Cambridge PDP-7 and Titan, about 1970) | PIXIE (1969), from the 1972 SYMELEC listing | PDP-7, Type 340, light pen | [Yes, live](https://hyperties.org/machine/symelec/) | Pen interpolation for fast drags ([ROADMAP §1](../packages/cabinet/ROADMAP.md#1-tracking-the-pen-is-sampled-once-per-browser-frame)); a pen per person over the network ([§7](../packages/cabinet/ROADMAP.md#7-several-pens-the-engelbart-cursor-party)); loading a saved model back into PIXIE (saving already works: the ring structures reach tiny-titan and decode, [CARS 2027](../characters/heinz-lemke/cars-2027-medicine.md#the-open-machine-already-catches-errors)); his open requests, RSP export of a drawn model and a line printer copy of the screen ([open questions](../packages/cabinet/PIXIE-RESTORATION.md#open-questions)) | [`pixie-pie-menus-pdp7`](../repo-shows/pixie-pie-menus-pdp7/), [`ben-and-heinz-pie-menus`](../repo-shows/ben-and-heinz-pie-menus/) |
| [James Gosling](../characters/james-gosling/), [Mike Gallaher](../characters/mike-gallaher/), Don | NeMACS: UniPress Emacs 2.20 with Don's `emacs.ps` | SPARCstation, NeWS 1.1 and OpenWindows 3 | Yes, opens its own windows ([NEWS-HACKERS.md](../packages/cabinet/sparcstation/NEWS-HACKERS.md#what-runs-where)) | Each person's display on their own machine over the network, as NeWS meant it (`NEWSSERVER`, port 2000); the room carrying the connection | [`james-gosling`](../repo-shows/james-gosling/) |
| [David Rosenthal](../characters/david-rosenthal/), [Stan Switzer](../characters/stan-switzer/), [Arthur van Hoff](../characters/arthur-van-hoff/) | NeWS 1.1, PSIBER, TNT pie menus, FrameMaker 2.1.1 for NeWS (Stan wrote most of it), HyperLook 1.5 and SimCity HyperLook Edition (Arthur), GoodNeWS 1.2, HyperNeWS 1.4, PdB 2.1.1 | SPARCstation | NeWS 1.1, PSIBER, TNT, FrameMaker and HyperLook run. GoodNeWS is installed and does not run yet; HyperNeWS and PdB are installed and not tried | GoodNeWS running, for Arthur; OpenWindows 2 started, for HyperNeWS and PdB; shared displays as for NeMACS | [`david-rosenthal`](../repo-shows/david-rosenthal/) |
| [Scott Adams](../characters/scott-adams/) | Adventureland and the Adventure International games, SAGA, Questprobe | Apple ][ | [Yes](https://hyperties.org/machine/games/scott-adams/): ten of the first twelve, the SAGA disks, Questprobe | The TRS-80 he wrote them on is not in the room; several people at one keyboard (a shared terminal, cheap, since it is text) | [`scott-adams`](../repo-shows/scott-adams/), [`woods-and-adams-adventurers`](../repo-shows/woods-and-adams-adventurers/) |
| [Don Woods](../characters/don-woods/), with [Lars Brinkhoff](../characters/lars-brinkhoff/) | Adventure (Crowther and Woods) | PDP-10 KA10, ITS | [Yes](https://hyperties.org/machine/games/adventure/), from a snapshot, logged in as GUEST | A terminal per person on the one ITS, and `:OS` to watch another; the 1977 version as he left it at Stanford | [`don-woods-adventure`](../repo-shows/don-woods-adventure/), [`woods-and-adams-adventurers`](../repo-shows/woods-and-adams-adventurers/) |
| [Will Wright](../characters/will-wright/), Don | Multi Player SimCity for X11 (SimCityNet, InterCHI '93) | SPARCstation, OpenWindows 3 | Yes. Two players over WebRTC, through the room server, on one computer ([VIRTUAL-NETWORK.md](../packages/cabinet/VIRTUAL-NETWORK.md#for-simcity-on-two-sparcstations)) | A test between two computers (the room server and TURN relay are live); then lockstep Micropolis ([SIMCITYNET.md](../packages/cabinet/SIMCITYNET.md#the-order-of-work)) | [`will-wright-premiere`](../repo-shows/will-wright-premiere/) |
| [Alan Kay](../characters/alan-kay/), [Dan Ingalls](../characters/dan-ingalls/), [Craig Latta](../characters/craig-latta/) | Smalltalk, on [SqueakJS](https://squeak.js.org/) by [Vanessa Freudenberg](../characters/vanessa-freudenberg/) | SqueakJS, as a cartridge with its own engine and a Squeak image as its snapshot ([CARTRIDGES.md](../packages/cabinet/CARTRIDGES.md)) | On its own site; not in the Machine Room | The cartridge; the image saved and handed on as a snapshot; which images to bring, theirs to choose | [`alan-kay-microworld`](../repo-shows/alan-kay-microworld/), [`dan-ingalls`](../repo-shows/dan-ingalls/), [`remembering-vanessa-freudenberg`](../repo-shows/remembering-vanessa-freudenberg/) |
| [Jens Mönig](../characters/jens-monig/), [Brian Harvey](../characters/brian-harvey/) | [Snap!](https://snap.berkeley.edu/) | Snap!, as a cartridge with its own engine and a project as its files, and as blocks that drive the other machines ([TODO](../packages/cabinet/TODO.md)) | On its own site; not in the Machine Room | The cartridge; a first block library for the PDP-7 (load, step, peek, poke, type), so Snap!'s turtle and the PDP-7 Forth turtle draw the same square | [`snap-logo-brian-jens`](../repo-shows/snap-logo-brian-jens/) |

Scott Adams wrote Adventureland after playing Crowther and Woods' Adventure on a mainframe, which
is why Woods and Adams share a seed: both caves, side by side, on the machines they ran on.

## What every episode needs

Built once, used by all of them, in order:

1. **The room server** on hyperties.org. Done: live with a TURN relay since 16 December 2026, and
   two tabs in one browser have met through it. Next, two computers in two places.
2. **Video and audio in the same connection.** WebRTC carries media beside the data channels the
   machines use. Not built.
3. **Sharing a machine.** Two ways, chosen per machine:
   - *One host, many views.* The machine runs in one place; the others send input and get views.
     Views are cheap where the machine's output is already structured: the 340's display list is
     vectors, a terminal is text, X and NeWS are network protocols over the
     [virtual network](../packages/cabinet/VIRTUAL-NETWORK.md). Remote 340 views are
     [340-WINDOWS.md](../packages/cabinet/340-WINDOWS.md).
   - *Lockstep.* Each person runs their own copy and only inputs travel, as
     [lockstep Micropolis](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/lockstep-multiplayer.md)
     is designed.
4. **Handing over control.** A pen per person on the PDP-7, a terminal per person on ITS, a display
   per person on the SPARCstation. The PDP-7's 340 already takes a list of pens.
5. **Recording what can be replayed.** Video tracks plus the machine's input log
   ([sessions](../packages/cabinet/src/session.ts)) and snapshots, committed, so the episode is a
   machine anyone can resume.
6. **The audience outside the room.** The waiting room and the projector from
   [SIMCITYNET.md](../packages/cabinet/SIMCITYNET.md#the-projector-watching-without-a-workstation),
   and a broadcast through the [stream gateway](../apps/stream-gateway/README.md).

## Will Wright plays SimCity [proposed]

Three recordings (Don, 21 December 2026). Will accepted the show in July; he hasn't been asked about
these yet.

**Will plays and talks.** SimCity HyperLook Edition on the SPARCstation, or whichever version he
likes. He builds a city from bare land and says why as he goes: what he looks at first, what he
expects to happen, what he makes happen just to see. No script. It suits recording on his own, at
his own time, or with Don asking questions.

**Will and Don play together.** Multi Player SimCity for X11, one city, a seat each. It is a
cooperative game with voting, so the two players have to talk each other into things, and the
conversation comes from the game. Don builds fast with the pie menus. Don Norman's question to him
was ["Isn't the whole point of SimCity how you think?"](crazy-idea-jam.md#pie-menus-put-out-fires),
and Will is the person to ask.

**The roast.** Will plays SimCity HyperLook Edition cold and reads its user interface to filth, the
way a drag queen would: harsh, funny because it's true, and loving. The interface is Don's, so Don
is the one being roasted, and he asked for it. His opening line, to show how it's done: "Oh honey,
your window frames are so performatively skewmorphic, with actual screws in each corner. They're not
pop-up windows, they're screw-up windows!"

The targets ([screenshot](../characters/don-hopkins/media/micropolis-gallery/hyperlook-simcity-sun.png)):

- a screw in every corner of every window, the pop-up menus with their own bolt, and brushed-metal
  gray as far as the eye can see;
- the Priority menu: Snore Snore, Putter Putter, Chug Chug, Tick Tock, Buzz Buzz, Zoom Zoom, Flat Out!;
- the Time menu, which goes past Fast to Faster, Even Faster, Hyper Turbo and Like an Arrow;
- two pie menus over a city already buried in windows;
- the About box, with five logos;
- all of it drawn in PostScript, a language for printers;
- the sound effects, which are Don's own voice: the "uh-uh", the "oops", the menu items read aloud.
  Drawing with the tools plays, mixes and repeats them, so whoever is roasting can make Don heckle
  himself in rhythm.

Will says his own lines, or none. Nobody writes jokes and puts them in his mouth: the ones here are
Don's. If it isn't Will's kind of fun, a drag queen can do it, with Will beside her as the
expert witness. Don answers from the next chair, and the fixes people laugh loudest at become
issues.

What is kept from each:

- the video, with both voices;
- a snapshot and the saved city at each turning point, linked from that moment in the video, so
  anyone can open the city there and take it another way;
- the input recording, as [the author's run](../packages/cabinet/microm8/TRANSPARENCY.md#the-authors-run).

Before Will is asked to sit down: for the first, SimCity started, saved and resumed on a computer
like his, and a way to keep the snapshots he makes. For the second, also a full game between two
computers in two places, which has not been tried; two tabs in one browser work. An ordinary video
call can carry the talking and be the recording.

## Across time zones

The guests are in California, Europe and Australia, and busy. The
[participation ladder](guest-participation-ladder.md) keeps solo and one-on-one as the default,
and a group call as something guests choose. A shared machine helps with both, because the machine
can stay where the last person left it:

- **The machine waits.** A room has a current snapshot. Someone in Berlin works in the evening and
  leaves the machine with a note; someone in California opens it in their morning exactly there,
  and carries on or branches off. This is snapshot volleyball from
  [PLAYING-TOGETHER.md](../packages/cabinet/PLAYING-TOGETHER.md), played over days.
- **A sitting is short and prepared.** The panel meets live for an hour on a machine everyone has
  already used, so no time goes on setup. 08:00 in California is 17:00 in Berlin, in winter. Eastern
  Australia is then at 02:00 or 03:00, so a panel with guests there needs a second sitting that
  starts from the first one's last snapshot.
- **The invitation shows local time.** Each guest marks the hours that suit them, in their own
  time zone; the page finds the overlap, shows every time in the reader's zone, and gives a
  calendar file. The same link opens the room, before, during and after.
- **A rehearsal, one guest at a time.** Ten minutes with the host on the guest's own computer:
  sound, picture, the machine running, the controls passed over and back.
- **If the live connection fails**, the guest still has the last snapshot running in their own
  browser, and the call can go on by phone.

The first version needs four things: snapshots any browser can open from a link, a room that
remembers its current snapshot, the controls passed from person to person, and an ordinary video
call beside it. Video in the page and lockstep can come after the first panel.

## Order of episodes (proposed)

1. **Heinz and PIXIE**, first, because of the CARS date and because the PDP-7 is furthest along:
   pen interpolation, then several pens over the room, then loading saved models. Planning sessions with
   Heinz can start before video is built, over the shared machine and a phone call.
2. **Will and SimCityNet**, because the network is furthest along on the SPARCstation.
3. **Woods and Adams**, because both caves already run and text is the easiest thing to share.
4. **The NeWS reunion and NeMACS**, once shared NeWS displays work and GoodNeWS runs.
5. **Snap! and Smalltalk**, once each is a cartridge. Both already run in a browser, so neither
   needs an emulator written.

## See also

[The Machine Room](../packages/cabinet/README.md) ·
[ROADMAP.md](../packages/cabinet/ROADMAP.md) ·
[SIMCITYNET.md](../packages/cabinet/SIMCITYNET.md) ·
[PLAYING-TOGETHER.md](../packages/cabinet/PLAYING-TOGETHER.md) ·
[NEWS-HACKERS.md](../packages/cabinet/sparcstation/NEWS-HACKERS.md) ·
[repo-show-format.md](repo-show-format.md) ·
[guest-participation-ladder.md](guest-participation-ladder.md)
