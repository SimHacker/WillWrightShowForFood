# How the room's programs talk

Every program in the Machine Room that a script can drive speaks the same two ways, whatever it is:

- **By URL**, on the room's network: `titan://NAME/`. Snap!'s url block, the HTTP library's
  blocks, the command line and the emulated machines' own programs all reach a program there.
- **By message**, inside Snap!: what happens in the program is a Snap! broadcast, and a Snap!
  broadcast named for one of the program's commands runs it.

Underneath both is one thing each program has: a bus of named commands. Every change a person can
make in the program (a click, a key, a pie menu, a slider) is one of those commands, so a script
can make any change a person can, by the same name, and hear every change anyone makes.

| Program | Its vocabulary | A guide with demos |
|---|---|---|
| Micropolis, SimCity's simulator | [micropolis.md](micropolis.md) | [../guides/snap-micropolis.md](../guides/snap-micropolis.md) |
| VitaMoo, The Sims' characters dancing | [vitamoo.md](vitamoo.md) | [../guides/snap-vitamoo.md](../guides/snap-vitamoo.md) |

## By URL

Each program answers the same few routes, so a script can find out what it can do before doing it:

| Route | What comes back |
|---|---|
| `titan://NAME/` | the routes it answers, as text |
| `titan://NAME/commands` | every command, as JSON: its id, label, group and, where the program gives them, its arguments |
| `titan://NAME/do/ID?...` | runs a command, its arguments from the query; answers in words, "done" or why not |
| `POST titan://NAME/command/ID` | runs a command, its context as a JSON body; answers as JSON |

Each program adds routes of its own for what it is: Micropolis its city's numbers and files,
VitaMoo its show's state and values.

Several of one program on a page are numbered from 0: `titan://micropolis/1/` is the second city.
Without a number a URL reaches the first. `titan://micropolis/` lists them when there is more than
one.

Only this page reaches `titan://`: a URL that starts with it goes to the page's own programs, or
over the room's network to Titan and the emulated machines, never to the internet. That is why a
plain GET may run a command.

## By message, in Snap!

When a program is plugged in beside Snap! (Snap! with Micropolis, Snap! with VitaMoo):

| Way | What happens |
|---|---|
| Program to Snap! | Each thing that happens is a broadcast. A **when I receive** hat set to its name runs when it comes, with the details as the broadcast's data and in global variables. |
| Snap! to program | A broadcast named for one of the program's command ids runs that command. The broadcast's data is its arguments: one value, or a list of them in order. The answer goes in the variable *NAME* **answer**. |
| What it is now | Global variables, kept up to date every second, such as **city population** or **vitamoo formation**. |

So the vocabulary of a program is three lists: its commands (what Snap! can broadcast to it), its
events (what Snap! hears), and its variables. Each program's file lists all three.

The broadcasts use Snap!'s own API (its `src/api.js`: `broadcast` and `addMessageListener`),
from outside Snap!'s frame; Snap!'s own files are unchanged. A project loaded later gets the
listeners again within a second.

## Adding a program

A program joins by having a command bus and saying three things about it: the list of its
commands, a way to run one, and a way to be told each one it carries out. In the page that holds
it (apps/ties/src/lib/machines/SnapMachine.svelte, `PLUGINS`), that is a few lines: mount it,
serve it on `titan://NAME/` (apps/ties/src/lib/titan-hosts.js), and connect its commands and events
to Snap!'s broadcasts. Micropolis and VitaMoo are both done this way, and both share their
command system, `@hyperties/commands` in MicropolisCore.
