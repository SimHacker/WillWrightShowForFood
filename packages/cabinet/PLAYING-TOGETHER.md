# Playing together: passing a running machine around

Status: design. Builds on snapshots, the room server (`apps/rooms`), and the accounts, groups and
grants in [../../server/ACCOUNTS-AND-LIBRARY.md](../../server/ACCOUNTS-AND-LIBRARY.md).

Many people at one running machine, the way people played at home: one at the keyboard and the
rest watching and shouting advice, the keyboard passed on when you lose a life, two players taking
turns back and forth, four people with a joystick each at once. Over the network, during a show or
between friends, with nothing installed.

## Ways to play

- **Pass it on.** One person has the controls; everyone else watches the same machine. The
  controls go to the next person in turn, or to whoever is chosen, when the player passes them,
  after so many moves or minutes, or when the game says so (a life lost, a turn over, a level
  done). A text adventure taken a few moves at a time by each person in the room is the plainest
  case.
- **Back and forth.** Two players alternating, as two-player games on one machine expected:
  player one's turn, then player two's.
- **Snapshot volleyball.** The machine itself is passed: each turn starts from the snapshot the
  last player left, and anyone can keep a copy and branch off from any turn to play on alone.
  The trail of snapshots is the game's history, every turn of it runnable.
- **All at once.** Several players on one machine together, each with their own controller, as
  the game was made for. M.U.L.E. (Ozark Softscape, 1983) is the model: four players trading,
  bidding and building at the same time, its auctions a race between them. Each remote player's
  joystick is one of the machine's ports.
- **Watching.** Any number of people following without the controls: the audience of a show,
  learning a game by watching it played, waiting for their turn.

## Passing devices

What is passed is a device, or a set of them, the machine's own: the light pen on PIXIE and the
340 ([LIGHTPEN.md](LIGHTPEN.md)), one player's ship controls in DUEL (Spacewar for two on the
PDP-7), an Apple ]['s paddle knob and its button, a joystick, the keyboard. Each is its own token.
Holding a device means your mouse, keys or game controller drive that device on everyone's
machine, and only that device:

- **One device, passed round.** The light pen goes from person to person, each drawing on the same
  340 in turn while the rest watch.
- **One device each.** Two people play DUEL, each holding one ship's controls; two more play an
  Apple ][ paddle game, a knob and button each.
- **A set, passed as one.** A player's whole station (a ship's four controls, a joystick and its
  fire button) goes to the next player together.

A cartridge says which devices its machine has and how they group into stations, so a room can
offer them by name ("the light pen", "player 2's ship") and pass them by the same rules as any
token.

## How it works

- **The controls are tokens**, one per device or station (above). The room has one holder for
  each (one for pass it on, one per port or station for all at once). Only the holder's inputs go to the machine; the room server relays
  them, and moves the token by the room's rules. If the holder leaves, it goes back to the host.
- **Everyone runs their own copy.** Watchers and players all run the machine in their own
  browsers. Two ways to keep the copies together:
  - **Snapshots**, which works now: the holder's machine is the real one, and it sends a
    snapshot at each hand-off, and every so often between, which the others load. Watchers lag
    a little, and nothing more is needed of the emulator.
  - **Lockstep**, once a machine is deterministic: everyone starts from the same snapshot and
    the room sends only the inputs, stamped with the machine's own clock (its cycle or frame
    count, not the time of day), so every copy shows the same thing at the same point, with no
    frames sent. A machine qualifies when two runs from the same snapshot and the same inputs
    agree, which the cabinet's lockstep comparisons already check between emulators; any part
    that follows the wall clock (as SIMH's clock does, [PDP10.md](PDP10.md)) has to be made to
    follow the machine's own instead.
- **The game says when a turn is over.** A cartridge can name its game's events (a life lost, a
  player's turn, a level done) by what to watch for: a byte in memory, a pattern on the screen,
  the same things a Screen Angel reads. The room's rules then say what each event does to the
  token.
- **Who may play is a grant.** Groups, grants and game roles (host, player, watcher) are in the
  accounts plan; a show's audience can watch with no sign-in, and taking a turn asks for one.

## Turns: what each player did [parent built, the rest proposed] (Don, 21 December 2026)

Don: "when somebody uploads a snapshot, it should point to its parent snapshot and have a journal
of events to play back to recreate its state in lockstep." And: "as you hand a snapshot around
each player gets a recording of their inputs to play into the simulation, and they can upload
that to the server if they consent, and then that becomes part of the show!"

A **turn** is three things: the snapshot it started from, the journal of what the player did, and
the snapshot it ended at. The game is the tree of turns.

- **The parent** [built]. `SNAPSHOT.yml` has `state`, the SHA-1 of the machine's files, which
  renaming or zipping the snapshot doesn't change, and `from: { state, name, shared }`, the
  snapshot the machine continued from; `shared` is the hash in the link it was opened from. It is
  left out when the machine was started afresh, and when it started from an entry's own snapshot
  (to do).
- **The journal**: `JOURNAL.yml` in the snapshot, an event stream ([EVENT-STREAMS.md](EVENT-STREAMS.md))
  whose `from.snapshot` is the parent's `state`, stamped in machine time. The page keeps one from
  the moment a snapshot is loaded, so nobody has to press Record.
- **A journal is checked, not trusted.** Load the parent, play the journal, and hash the machine:
  if it is the child's `state`, the journal is exact, and the child is a cached result that can be
  thrown away and made again. If not, the turn is still watchable but is not marked exact.
- **Every input has to be in it.** On the PDP-7 the recorder has the switches, the pen, the
  teletype, pokes and restarts from a halt. Edits made in the ring views write core without
  passing through it, and a demo's typing is left out on purpose; both have to go in. The Apple ][
  is next (keyboard, paddles, disk swaps), then the PDP-10 and the SPARCstation, where anything
  that follows the wall clock or a second worker breaks an exact replay.
- **Consent is per turn.** The journal stays in the player's browser. Passing the snapshot on
  doesn't send it. At the end of a turn the page plays it back to the player and asks: share it,
  with a name or without, or keep it. It holds everything typed, mistakes and passwords included,
  so the player sees it before saying yes. Saying yes to the room and yes to the show are separate
  questions. A player can take a turn back later: the server drops the journal, the ending
  snapshot stays, and the tree still joins up.
- **In the show**, the turns play end to end from the first snapshot: the whole game, each player
  named as they agreed to be, at any speed, stopping anywhere to take over. Journals are a few
  kilobytes where video is megabytes, and what plays is the machine, not a picture of it.

### A gesture as a post [proposed]

Don: "like tweeting but gesturing with input devices, which becomes reusable content itself,
embeddable in visual programming by demonstration live coding substrate."

A short turn is a post: a circuit drawn with the pen, a loop flown, a riff on the switches. It has
an author, a link and replies, and a reply is a turn that starts where it ended, so a thread is a
branch of the tree. It embeds in a page as a small running machine.

Played into the state it was made in, it is exact. To be **reused** somewhere else it has to
become a program: the raw events turned into steps that name what they acted on and wait for what
they expect, with parameters, as [CARTRIDGES.md §3a](CARTRIDGES.md#3a-branching-from-a-running-machine-proposed)
describes. Then it is a block: drop it into another program, repeat it, put a condition round it,
change its arguments, and open it to see the gesture it came from. The post keeps both: the
events as the original, the steps as the part to edit.

### Memes: segments you can play into another game [proposed]

Don: "mark up segments of speed runs and demos as replayable "memes" including the audio and
video segment of the time, and your inputs. Then you can play those episodes back into other
simulations. this should work great for Zork, an episode that moves you from room a to room z can
be an option in room a. but also for platformers or other games like simcity, drawing patterns
like neighborhoods, and going into "pending" tool mode that has
undo/redo/voting/budget/proposals/pr/review/merge."

A **meme** is a marked segment of a turn: its inputs, the voice and video of the person playing at
that moment, and what it needs and does.

```yaml
meme: window-to-cellar
from: { turn: 3f9c0a..., start: 41250, end: 96400 }   # machine time in the turn's journal
media: { file: don-zork.webm, start: 71.2, end: 168.0 }
needs: { room: West of House }                       # where it can be offered
steps:
  - { say: "north", then: { room: North of House } }
  - { say: "east", then: { room: Behind House } }
  # and on by the window, the kitchen, the living room and the trap door
ends: { room: Cellar }                                # how it knows it worked
```

- **Media and machine share marks.** The recording notes the machine's time against the video's
  every so often, so a cut in one is a cut in the other, at any playback speed. Sharing a voice or a
  face is asked separately from sharing the inputs.
- **How well it travels** depends on the game:

| Game | Played into another state | What makes it work |
|---|---|---|
| Zork | works well | It waits for each command, and says where you are after it. Each step checks the room it expected and stops if it is wrong. |
| SimCity | works well as tool calls, badly as mouse motion | Record "road from here to here", in tiles from an anchor, and place the anchor anywhere. |
| A platformer | only from its own snapshot | Jumps are timed to the frame, so a small difference soon misses. Elsewhere it needs a player that watches the screen and corrects. |

- **In Zork**, standing in room A offers every meme that starts there: "to the Cellar, Don's way".
  Chained, they are a map of routes people have found. What you carry matters as well as the room
  (a lit lamp, the trap door open), so `needs` can name objects. The thief and the troll are
  random, which is why a meme checks every step and hands the keyboard back when it is surprised.
  Reinforcement learning has the same object by the same name: an *option* is where it can start,
  what to do, and when it is over (Sutton, Precup and Singh, 1999).
- **In SimCity**, a neighborhood is a meme placed as a plan before it is built: shown on the map with
  its cost, moved about, undone, voted on, then built or dropped. MicropolisCore owns that part:
  ghosts, plans, votes and blueprints (a saved plan with an anchor, which is what a SimCity meme
  adds its author's voice and video to) in
  [lockstep-multiplayer.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/lockstep-multiplayer.md),
  branches, conflicts and merging by replay in
  [command-timeline-git-branches.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/command-timeline-git-branches.md),
  and the game made of it in
  [github-as-mmorpg-multiverse.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/github-as-mmorpg-multiverse.md).
  Its engine has the start of a pending mode: `ToolEffects` collects a tool's changes and their
  cost, then applies them all if the city can pay, or none. A plan is one of those kept open over
  many tools.
- **A meme merged into a city** is a pull request: the author, the video of them drawing it, the
  tiles it changes, the cost, and the vote. If the land has changed since, it is replayed on the city
  as it is now, and what no longer fits is shown.

First one to build: Zork I on the Apple ][, which already has buttons that type its commands and a
screen angel that reads its text.

## One machine, many screens [proposed] (Don, 21 December 2026)

Don: "multi user simcitynet might work by running users in the same web browser or node server,
then remoting views of their screens and remoting events over the net, instead of them running the
clients. then we don't need separate sparcstation emulators for each player, we just have one
multi headed ss with as many color displays as we can fit in it (like our own mega s-bus card
that has multiple reconfigurable displays)."

A third way to keep people together, beside snapshots and lockstep: **one machine runs, and what
crosses the network is screens out and device events in.** It needs no determinism, a phone can
join, and a player downloads no emulator, disk or snapshot. It suits SimCityNet, which was
already one program drawing on everyone's displays; those displays become heads on one Sun.

**What crosses the network belongs to the device**, as its events do in [EVENT-STREAMS.md](EVENT-STREAMS.md):

| Device | Out | In |
|---|---|---|
| A frame buffer (cgthree, bwtwo) | the rectangles that changed and the color map, as VNC sends them | `sun-mouse`, `sun-type5` |
| The Type 340 | its strokes, or its display list, drawn by the viewer's own 340 and phosphor ([340-WINDOWS.md](340-WINDOWS.md)) | `type340-pen` |
| A teletype or terminal | characters | keys |
| The Apple ][ | the screen page's bytes and the soft switches, painted by the viewer | keys, paddles |
| Micropolis | the tiles that changed inside each view's rectangle | tools and commands |

Micropolis's row was the web SimCity of the OpenLaszlo client: the views said which rectangles they
showed, and the Python server sent each its tile updates over AMF to Flash. The same rule serves
every row: a viewer says what it shows, and gets the changes inside it.

- **The cursor is drawn by the viewer**, at once, and the machine's own cursor catches up, so a
  slow link delays what a click does but not the pointer ([CURSOR-CAMP.md](CURSOR-CAMP.md)).
- **Where it runs**: the host's tab for a few friends, with the host's upload paying for every
  screen; or Node on a server, which is a shard ([SIMCITYNET.md](SIMCITYNET.md#tables-on-the-servers-suns-shards-don-12-december-2026)).
- **The SBus card.** A sun4c has three slots of 32 MB, and a cgthree uses about 1 MB of its slot
  for pixels, so space is no limit. One card's FCode can declare several devices; whether the
  PROM and SunOS's own cgthree driver then attach each as `cgthree0`, `cgthree1` and on is the
  first thing to try. If they do, no driver has to be written.
- **[open] A mouse and keyboard for each head.** One window server on many screens has one
  pointer, which is right for one person with two screens and wrong for two people. Each player
  needs a window server of their own with input devices of their own, and SunOS has one
  `/dev/mouse` and one `/dev/kbd`. This decides whether the design works, so it comes before the
  card.
- **[open] How many players one Sun carries.** Every player's window server and SimCity itself
  share one emulated CPU, where separate Suns each bring their own. To measure with two heads.

## Machines

The Apple ][ and the PDP-7, PDP-10 and SPARCstation run now, so pass it on, back and forth and
snapshot volleyball can start on them. All at once needs each player's input to be one of the
machine's own controllers (the Apple ]['s paddles and buttons, its keyboard). M.U.L.E. needs an
emulator of a machine it ran on: the Atari 8-bit computers, whose four joystick ports it was
made for, or the Commodore 64, which the cabinet has disk tools for (`src/c64/`) but not yet an
emulator.

## Order of work

1. Accounts and roles, then storage and sharing ([ACCOUNTS-AND-LIBRARY.md](../../server/ACCOUNTS-AND-LIBRARY.md),
   milestones 1 to 4): snapshots, floppies, disk images and cartridges people can make, keep and
   share.
2. Snapshots made and shared in a few clicks, with what they are and where they came from.
3. Pass it on and snapshot volleyball, by snapshots, in rooms, with the token and its rules. A room
   keeps its current snapshot, so turns can be days and time zones apart, as the
   [interviews over running software](../../process/live-software-interviews.md#across-time-zones)
   need.
4. Game events in cartridges, read the way Screen Angels read the screen.
5. Lockstep, machine by machine, as each is shown to be deterministic.
6. Turns: the PDP-7's journal, checked by replaying it; then asking the player and sharing it;
   then playing a tree of turns in a show; then the Apple ][.
7. Memes, in Zork I first: mark a segment, and offer it in the room it starts from.
8. One machine, many screens: two window servers with separate input on one Sun, then the card.
9. All at once, with remote controllers on the machine's own ports.
10. A Commodore 64 emulator (and the Atari 8-bit), for M.U.L.E. and the C64 Little Computer People.
