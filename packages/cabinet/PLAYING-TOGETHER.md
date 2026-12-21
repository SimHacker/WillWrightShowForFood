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
6. All at once, with remote controllers on the machine's own ports.
7. A Commodore 64 emulator (and the Atari 8-bit), for M.U.L.E. and the C64 Little Computer People.
