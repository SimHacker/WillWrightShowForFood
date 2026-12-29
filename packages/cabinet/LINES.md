# Lines, terminals and the one console

A line carries characters both ways: a serial port, a network socket, an emulator's serial card, a
pipe to a program in the page. A terminal plugs into a line and shows it to a person, or to a
program, or to a language model allowed to type. The machine room has one console that every
machine shares. Each piece of hardware has its own subclass of it, set up to match the hardware
and the help the screen angel gives. Later, modems on an emulated phone network join the machines,
and so do IMPs and gateways, until the network looks as it did when it grew.

This is the line-shaped case of [DEVICES.md](DEVICES.md): a device (the terminal), a CPU (the
machine's serial port) and an adaptor between them. The code is in [src/lines](src/lines).

## What is built

| Piece | What it does |
| --- | --- |
| `Line` ([line.ts](src/lines/line.ts)) | `write(text)` and `read(fn)`; `cable()` makes two connected ends, `plug(a, b)` connects two lines, `endOf(send)` wraps a port |
| `Paper` ([paper.ts](src/lines/paper.ts)) | Column-addressed paper: CR returns, LF feeds (and returns when `newline` is set), BS backs up, tab stops `false`, every N or a list of columns, BEL counted, escape sequences dropped if asked, the last `keep` lines kept |
| `Tty` ([tty.ts](src/lines/tty.ts)) | The line discipline in the page: cooked or raw, echo, end of line, upper case, erase, kill, word erase, reprint, characters sent at once, end of file; events for keys, lines, sent, heard and bells; `assist()` and `prompt()` for the screen angel |
| `Ksr33` | The PDP-7's teletype: raw, echo, upper case, line feed only feeds, no tabs |
| `SunSerialTty` | A SPARCstation serial port at a login or shell: cooked, no echo, return ends a line, ^C ^D ^Z ^\ ^S ^Q as buttons |
| `Pdp10Tty` | A KA10's console with ITS or TOPS-10: raw, no echo, tabs every 8; Altmode ^Z ^G ^S for ITS, ^C ^O ^U ^Z for TOPS-10; DDT's `*` and the monitor's `.` as prompts |
| `ConsolePorts` ([ports.ts](src/lines/ports.ts)) | The page's consoles by machine and port: transcripts of what printed, typing as a person, `listen`; the port half of `LinkMachine`. One per page in [console-ports.js](../../apps/ties/src/lib/console-ports.js), also `globalThis.consolePorts` |
| `Monitor` | Watches a line and types nothing: an adaptor's traffic, a port someone else uses |
| `SimCityTcl` ([@wwsff/simcitynet](../simcitynet/src/tcl.ts)), `SimCityConsoleTty` ([simcity-console.ts](src/lines/simcity-console.ts)) | SimCity's Tcl on its connection to Titan, below |
| `SimCityCity` ([@wwsff/simcitynet](../simcitynet/src/city.ts)) | The city read and set through that Tcl, as the API every SimCity supports: SimCity as a service, below |
| `TextConsole.svelte` ([apps/ties](../../apps/ties/src/lib/TextConsole.svelte)) | The one console |

The console works the same for every terminal. Each feature in it can be turned on, off or set:
- **Typing:** line or key mode, echo, upper case, tab stops.
  They are a property sheet, off the page until asked for: **Settings…** on the terminal's pie (its
  ⌨️, or the menu of the outline row it is in) opens an outline node under the terminal, which folds,
  and which its ✕ dismisses.
- **Help:** buttons for the control characters the terminal uses, and a Try list of examples that go
  into the field to edit before sending.
- **History:** up and down arrows bring back sent lines. A multi-line paste goes out a line at a
  time.
- **Edit mode:** the paper becomes text to delete, fix and copy. Output that arrives while you edit
  is added at the end without moving what you are working on: the live last line is replaced in
  place, and anything new follows it. Done keeps your edits.
- **Copy:** copies the selection, or the whole paper.
- **Bell:** the ASR-33 bell sound and a flash.
- **Speech:** two voices, one for what you type and one for what the machine prints, from the
  `tty` casting in [cast.svelte.js](../../apps/ties/src/lib/cast.svelte.js).
- **Screen readers:** a live region announces new lines.

### Every emulator's console on it [built] (Don, 16 December 2026)

Every machine's console is a `Tty` subclass drawn by `TextConsole`, and registered by name in the
page's port registry, so the link can read and type on it like a SPARCstation's ttya.

- **What the console takes from its owner.** A machine with its own speech (the PDP-10's cast for
  MUD and Zork, the PDP-7's dictation) passes its voice and rings its own bell; the console
  shows its Speak switch but does not feed it. Controls only one machine has (baud, views, the
  data switches) go in the console's bar as a snippet. Keys the machine takes before the
  terminal does (the PDP-7's bindings, its `^\` prefix and Alt commands) go through `onkey`
  first. Paper or glass is a look: cream paper for a teletype, green for a glass tty.
- **What every console gets [built].** A height grip, kept per console. Page and arrow keys
  scroll the paper in key mode. A click on the paper types to it unless it selected text. Keys
  typed with nothing focused can go to it. In key mode, text that reaches the field without
  keys (dictation, a phone's keyboard, an IME) goes as typed.
- **The PDP-10 [built].** `Pdp10Tty`: raw, no echo (ITS and TOPS-10 echo and edit), tabs every
  8, ITS's or TOPS-10's control keys as buttons, DDT's star and the monitor's dot as prompts.
  The baud-paced printer in `pdp10.svelte.js` prints onto its paper, and it is the port
  `pdp10 tty`. The paper view is the `TextConsole`; glass and display stay screens fed the same
  characters, until `Screen` at the bottom of `Paper` (below) takes them in. In the display
  view the paper and the port hear the text drawn, a space for each move of the cursor, not
  ITS's display codes.
- **The PDP-7 [built].** `Ksr33` under the teletype, the port `pdp7 tty`. The program's
  `ttyConfig` sets its discipline: duplex is echo, input is the mode, upcase; in line mode
  Backspace, RUBOUT and `^U` edit and every other control key goes at once. The machine owns
  the far end of the line: `ttyKey`'s mapping and the eighth bit, the keys recorded, and the
  local copy (`echoOf` asks `ttyKey` what the key prints). The bindings, the `^\` prefix and
  Alt commands come through `onkey`; bindings that send a key are the buttons under the paper.
  Its own speech (`speaks` false), its bell, the microphone and dictation (`ontext`, so a number
  game turns spelled numbers into digits), the type size, and the extra height when the
  cabinet fits the window stay the cabinet's. Demos and played-back recordings type as a
  script, past a player holding the keyboard; snapshots put the paper back with `reprint`.
- **The SPARCstation [built].** ttya is the port `sparc ttya`. ttyb is `sparc ttyb` while a
  glass tty is plugged into it, and `sparc simcity`, SimCity's console, while SimCity has the
  line. SimCity's interface line is a `Monitor`, watched and not typed on, so it is not a port.
- **The port registry [built].** `ConsolePorts` keeps each console's transcript since the run began and
  answers `ports`, `text`, `write` and `listen`, the port half of `LinkMachine`, for the tab
  carrier to serve. Each page registers its consoles while it is shown and drops them when
  it goes.
- **The view lives with the Tty [built].** A `TextConsole` comes and goes: the PDP-7's
  teletype panel closes, the PDP-10 switches between paper, glass and display, a page is left
  and come back to. What the person was doing stays on the `Tty`, so whichever console draws
  it next, here or over the link, carries on:
  - where the paper is: following the bottom, or scrolled up to a line, kept as a paper mark
    and not in pixels, since lines fall off the top and the type size changes;
  - the line being typed (`tty.typing`), the caret in it, and the history;
  - an edit in progress: the draft, its `followPaper` mark, and the text area's selection.

  A selection on the paper is not kept: it is a moment's gesture, and one brought back would
  be copied by surprise. Across a reload, only the history is kept, per console in local
  storage, capped like a shell's, never a line typed at a prompt the terminal calls secret.
  That is the terminal's to say: a glass tty's `Password:` is secret, since the far end stops
  echoing it; a KSR-33's is not, since its local copy prints every key. PDP-7 UNIX's
  `password: ken` is on the paper for all to read, as it was. The height is
  kept already. The paper itself is the machine's to bring back, from a snapshot, and its
  scroll and edit come with it or not at all.

  How it is done: `tty.view` (`TtyView`) holds the top line, the caret, the history and the
  edit; `tty.typing` the line. The console finds the top line from the text's layout, by
  binary search over where each line starts, not by pointing, so it works with the paper
  scrolled out of the window, and ignores the scroll a box makes as its panel hides it. The
  caret and an unkept edit are read from the field and the text area as they go. On its way
  back, the console puts the caret in first, since that scrolls the field into view, then the
  scroll, then the edit, which follows whatever printed meanwhile. A line sent by anyone, a
  port included, leaves the field showing what the Tty has left: in line mode a port's keys
  join a line half typed, as two hands on one keyboard would. The history is kept under
  `console-history-` and the console's key.

## Paper with a screen at the bottom [proposed]

Emacs has had two kinds of window on a process. `M-x shell` (comint) is a transcript with local
line editing. `M-x term` (Per Bothner's term.el) is a terminal emulator, and it combines the two:
the buffer is a transcript that keeps growing, a full-screen program gets a screen-sized region at
its bottom, and everything above that region is ordinary text to search, edit and copy. term.el
also has a line mode and a character mode, which are `Tty`'s cooked and raw.

The console takes the same shape. `Paper` becomes the transcript. A terminal that can address the
cursor adds a `Screen` at the bottom of it: cells, cursor, scroll region and attributes. A
teletype, a DECwriter or a glass tty has no screen; it is only paper.

What goes into the scrollback follows xterm:

- A line that scrolls off the top goes onto the paper only when the scroll region starts at the
  top line. xterm keeps `saveLines` of them.
- Full-screen programs switch to the alternate screen (terminfo `smcup` and `rmcup`, termcap `ti`
  and `te`; `\E[?1049h` and `\E[?1049l` in xterm). The alternate screen adds nothing to the paper,
  so when `vi` or `less` exits, the transcript is as it was. xterm's `titeInhibit` turns the switch
  off; the console has the same switch.
- Clearing the screen throws it away in xterm. Some newer terminals push it onto the paper
  first; that is a setting.
- Termcap already describes terminals that kept text off the screen: `da` and `db` (display
  retained above or below) and HP's `ml` and `mu` (memory lock and unlock).

Edit mode works on the paper above the screen. While a program owns the screen, the screen region
stays live and read-only.

## Terminals from termcap [proposed]

James Gosling's NeWS terminal emulator was set up from a termcap entry, and OpenWindows' jet does
the same: a virtual virtual terminal that emulates whatever the entry describes. The console does
the same. A termcap or terminfo entry lists every string a program may send (`cm=\E[%i%d;%dH`) and
what the keys send (`k*`). Each string compiles into a matcher that runs an operation on the
screen or the paper. The flags choose the model:
- `hc` hardcopy: paper only;
- `os`: overstrike, drawn as struck-over characters;
- `am` and `xn`: autowrap, with its newline glitch;
- `pt` and `it#`: the tab stops. `tty33` has no `pt`, so its tabs stay off.

An entry comes from one of two places:
- ncurses's `misc/terminfo.src`, maintained by Thomas Dickey, who also maintains xterm and vttest:
  the newest descriptions of everything.
- The guest's own `/etc/termcap`, for period accuracy. When the console compiles the entry that
  the guest's curses reads, with `TERM` set to match, the two agree by construction, bugs
  included.

Termcap only lists what programs may send. It doesn't cover replies (device attributes,
answerback), DEC private modes, mouse tracking, OSC titles, bracketed paste, character sets beyond
`ac`, or 256 and direct color. So the terminals come in tiers:

1. **Glass tty, teletype, DECwriter:** `Paper`, set up from the entry's flags.
2. **Any entry:** the compiled decoder, enough for curses programs.
3. **xterm, VT100, VT52, H19:** decoders written by hand and checked with vttest running on the
   emulated machines. VT100 is xterm with modes turned off. The H19 is a VT52 plus about thirty
   sequences, and has an ANSI mode. The compiled decoder checks the hand-written ones: send every
   string capability of an entry through both and compare the screens.

What termcap can't say goes in a YAML file per terminal, keyed by the termcap name, with an
optional JS module:
- paper or glass, line length, baud and character timing;
- the glyph ROM, how overstrike is drawn, the bell's sound;
- the whole keyboard and the answerback;
- the default discipline (line or key mode) and the voices;
- extra sequences, as code.

Later terminals: AAA, the Knight TV, SUPDUP (which is a protocol that carries a terminal
description, and a good fit).

## Speech that knows what to say [proposed]

Screen output reaches a speech engine as utterances, not as a stream of characters. Each one says
how much to say and whether it can be interrupted:

| Field | Meaning |
| --- | --- |
| `text`, `short` | What to say, and a short version for when the queue is long or the thing was heard before |
| `voice` | You, the machine, the narrator, or one per kind of text |
| `priority` | Interrupt now, queue, say when idle, or drop if not said soon |
| `preempt` | Whether a later utterance may cut this one off |
| `key` | Replaces a queued utterance with the same key: a status line or a clock says only its latest value |

The rules start simple:
- What you type speaks at once in your voice, and the next key cuts it off.
- Machine output is queued in the machine's voice. When the output arrives faster than speech, the
  console says the short versions, then a count of what it skipped.
- A screen region the program rewrites in place, such as a status line, speaks under its key and
  only when it changes.

Infocom's VERBOSE, BRIEF and SUPERBRIEF are the same choice, made by the game; the console can
make it for any program.

This has precedents:
- T. V. Raman's Emacspeak drives its speech servers with a line protocol of Tcl commands: `q` to
  queue, `d` to dispatch, `s` to stop, `l` for a letter, `t` for a tone, `a` for an audio icon.
  Its voice-lock gives each kind of text its own voice, the way font-lock gives it a color.
- Speech Dispatcher's messages carry priorities: important, message, text, notification and
  progress.
- ARIA live regions are `polite` or `assertive`.

The console's protocol can be Emacspeak's, so its speech servers and the page's voices take the
same commands. `TtyVoice` and `Cast` in the page become one speech server among several.

## Watchers: programs on the line [proposed]

Gosling Emacs ran subprocesses with MLisp procedures called on their output. GNU Emacs has
process filters and sentinels, and comint, term, shells, debuggers and IDEs are built on them. MUD
clients grew the same thing as triggers: TinyFugue's patterns, zMUD's and Mudlet's mappers that
draw rooms from the text going by. Trizbort draws a map from an interactive fiction transcript.

A watcher is a program on a terminal's line. It hears the text, matches patterns, and can:

- **Mark the paper:** regions with a kind (a room heading, an error, a prompt, a SimCity result)
  that the console can color, fold, link or speak in their own voice.
- **Speak:** utterances with the fields above, so a room description is said in full on the first
  visit and by its short version after.
- **Keep a model:** rooms, exits and what was carried, built from a move command and the room
  heading that comes back; drawn as a map of the rooms visited.
- **Show it beside the paper:** the map, the inventory, a SimCity budget, a Forth stack.
- **Send:** answer a "Press RETURN", log in, or run a script. Sending needs a grant, the same one a
  language model needs to type.

Watchers are how the IDEs get built: a Tcl IDE on SimCity's console, a PSIBER-like browser on a
PostScript line, Dasher and completion at the teletype ([TELETYPE-DASHER.md](TELETYPE-DASHER.md)).
A watcher that only reads can be recomputed from the journal, so its model and marks need no save
format of their own.

## Journaling, and the Little Computer People's angel [proposed]

Every `TtyEvent` (key, line, sent, heard, bell) goes into the machine's event stream
([EVENT-STREAMS.md](EVENT-STREAMS.md)), so a session can be played back, and watchers can be rerun
over it.

The LCP screen angel ([UPCYCLING-LCP.md](UPCYCLING-LCP.md#the-screen-angel)) stays as it is. Its
"enter your name", "enter the date" and "enter a line of chat" fields don't become full consoles.
They share the layer below: the same `prompt()` and `assist()` shapes (what is asked, which
controls, which examples), the same speech utterances, and the same events in the journal.

## Terminals that are machines

- **The Apple II as a terminal:** Don's Forth H19 terminal runs on the 2651 serial card in slot 4
  ([APPLE2.md](APPLE2.md)). Plugging the emulated Apple's serial card into the SPARCstation's
  ttyb makes it the terminal, on its own 80-column screen.
- **Real terminals:** a real H19 or VT100 on WebSerial, on a cabinet line
  ([MNEMOPOLIS.md](MNEMOPOLIS.md)).
- **A language model:** a terminal it types into, under the same grant as a watcher that sends.

## Modems, phones, BBSes and the network [proposed]

- **Modems:** D.C. Hayes's Micromodem II for the Apple II, and the AT command set. They plug into
  any serial port, the SPARCstation's or the Apple's.
- **Phones:** tiny-mabell dials numbers that reach machines, with area codes, ringing and busy
  ([MNEMOPOLIS.md](MNEMOPOLIS.md)).
- **BBSes:** first a cartridge with an Apple II BBS, then a snapshot of it already loaded with
  interactive fiction, to dial into.
- **The packet networks:** PDP-10 serial port banks, IMPs and TIPs, and the US–UK gateway, as the
  network grew ([TINY-ARPA.md](TINY-ARPA.md), [VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)).

## SimCity's console [built]

SimCity's Tcl answers on the connection it dials to Titan's 7777
([simcitynet.tcl](sparcstation/news-workstation/simcitynet.tcl), [SIMCITYNET.md](SIMCITYNET.md),
[VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md), "SimCity without serial lines"). The worker passes the
connection to the page, which hands it to `SimCityPort`; ttyb is a serial line again.

Lines from the page to SimCity:
- `c TEXT` is a line typed at the console. `c- TEXT` is part of a long line.
- `u ID TEXT` is a request from the interface. `u- ID TEXT` and `u+ ID TEXT` carry its parts.

SimCity's answers:
- `c LINE`… then `c. ok`, `c. error` or `c. more`.
- `u ID LINE`… then `u. ID ok` or `u. ID error`.

`SimCityTcl` splits the two:
- `console` is a line for `SimCityConsoleTty`;
- `eval()` returns a promise for the interface and for Snap!;
- `traffic` is a line for a `Monitor`, behind "The interface's line" in the page.

The guide's ```` ```simcity ```` blocks get Run buttons, and their `${name=default}` become fields
to edit. The probe
[probe-simcity-console-dev.yml](sparcstation/recipes/news-workstation/probe-simcity-console-dev.yml)
checks both channels on the emulated machine.

## SimCity as a service [built] (Don, 16 December 2026)

SimCity on its line to Titan, for the screen angel, Snap!, the guides, the link, and people hacking. The
guest does the cheap part and TypeScript the rest:

- **In SimCity** ([simcitynet.tcl](sparcstation/news-workstation/simcitynet.tcl)):
  - `SCNKeep` wraps the `UISet` procedures SimCity calls to show what changed (date, funds,
    evaluation, demand, message, options, speed, level, name), so each keeps its last
    arguments.
  - `SCNCity` returns `sim`'s settings and those arguments, as name and value pairs in one
    Tcl list.
  - `SCNTiles x y w h` returns a rectangle of the map, a row a line, four hex digits a tile,
    masked to 16 bits since `sim Tile` prints a powered tile as a negative short.
  - A message also goes to the page as it happens, `e message TEXT`, the third channel on the
    line beside `c` and `u`.
- **Anywhere** ([@wwsff/simcitynet](../simcitynet/src/city.ts)): `SimCityCity` over any way to
  SimCity's Tcl, so it runs in the page, in Node, or on a real serial port. No emulator is in
  the package. It implements the API every SimCity supports, from `@micropolis/city` in
  MicropolisCore ([One SimCity API](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/one-simcity-api.md)),
  which also reads, writes and analyses the city files it saves and loads.
  - `state()` parses `SCNCity` into named values: name, date, funds, tax, speed, options,
    funding, demand, and the evaluation (population, class, score, the worst problems,
    approval), and keeps the raw pairs.
  - `set(what, value)` checks the range before Tcl sees it. `tiles(x, y, w, h)` gives a
    `Uint16Array`, and `TileBits` in `@micropolis/city` names the bits. `tile(x, y, value?)` reads or sets one tile.
  - `say(text, from)` talks on every player's Talk line as `FROM: TEXT`. `events(fn)` hears
    SimCity's messages (kind `message`) and every Talk line (kind `chat`), which
    `simcitynet.tcl` sends as `e chat TEXT` from `DoSendMessage`. Agents join the chat through
    `ChatAgent` in `@micropolis/city`, or MicropolisCore's CLI against the link socket:
    `micropolis chat say | listen | serve --sim link:RUN/link.sock`.
  - `save()` gives the city as a `.cty` file, and `load(bytes, name)` plays one: SimCity saves
    to a fixed path in `/tmp` and `SCNSendFile` sends it on the line as `b ID N` and N bytes. For
    a load, `SCNReceiveFile` dials 7777 again and says `r PID ID N`, and Titan writes the bytes
    and closes: Tcl 6's strings end at a NUL, so a file cannot come on the line.
- **On the SPARCstation's page.** SimCity's node shows the city above its console, read every 5
  seconds while SimCity answers, and SimCity's last message. The same object is `simcity` in
  devtools: `await simcity.state()`, `simcity.set('tax', 0)`, `simcity.say('hello')`,
  `simcity.events(console.log)`, `await simcity.tcl('sim Speed 3')`.
- **On the link** ([link.ts](src/link/link.ts)). A machine that runs SimCity answers
  `simcity()`, and the link adds these ops:
  - `city`, `city.tiles`, `city.tile` and `city.events` for viewers;
  - `city.set`, `city.say` and `city.save` for players;
  - `tcl`, `city.load` and `city.tile.set` for the owner only, since SimCity's Tcl can `exec`
    and writing a tile skips the game's rules.

  The link takes any SimCity behind `simcity()`, not only this one: a city file serves the same
  ops, and `tcl` is refused where there is no Tcl.

The probe
[probe-simcity-city-dev.yml](sparcstation/recipes/news-workstation/probe-simcity-city-dev.yml)
checks the guest side. On SimCity 2.17, in the game saved in the snapshot, `SCNCity` gave
`CityName {} Year 1900 Funds 20000 TaxRate 7 Speed 0`…, paused before anything had called a
`UISet` procedure. A 10 by 4 region came back in a fraction of a second, and a message reached
the page as `e message`. The whole map, 12,000 `sim Tile` calls, takes 5.9 seconds in SimCity's
Tcl. That is fine for a region, and too slow to poll. The cheap way to the whole map is from
outside: SimCity's `Map` array is in its process's memory, so the page can read it as the
link's `peek` reads the kernel, given the array's address from the symbols of the `simcity`
binary [proposed].

The page's snapshot of SimCity on the site predates `simcitynet.tcl`'s dial, so SimCity there
does not call Titan until the snapshot is made again.

Next:
- a SimCity screen angel that reads the messages and the evaluation, and speaks or acts on them;
- Snap! blocks over `SimCityCity`;
- the map from memory.

## From the Mac's desktop: ports as sockets, a CLI, and a SimCity skill [partly built] (Don, 15 December 2026)

A language model in an editor (Claude or Copilot in VS Code, Claude Code, Cursor) should be able to talk
to the running game and to the machine's shells, the way a person at a terminal would.

What there is today:
- `sparc-recipe.mjs --live` keeps a machine running under Node after its steps.
- `sparc-live.mjs DIR 'steps'` drops a YAML file of steps into `DIR/live/`, waits for the run
  to play it, and prints done or failed, the log, and ttya's output since. `--psh` runs
  PostScript in psh with its output on ttya. It is one shot only, through files, and reaches
  ttya only.
- SimCity's protocol (`c` and `u` lines, above) runs on its connection to Titan's 7777, in the
  page and under Node: `sparc-recipe.mjs`'s `simcity` port and device, and the link's
  `simcity()`.

The plan:
1. **Ports as sockets.** The live run listens on a Unix socket for each serial port,
   `DIR/ports/ttya` and `DIR/ports/ttyb`, raw bytes both ways, for any number of clients.
   `nc -U DIR/ports/ttya` is then a terminal on the console from the Mac.
2. **`scn`, a CLI over SimCity's `u` protocol.**
   - `scn 'sim Funds'` is one shot: it prints the result lines, and exits 0 on `ok` and 1 on
     `error`. Each call takes a fresh ID, so several can be in flight.
   - `scn -f file.tcl` takes a file, and `scn -` takes stdin.
   - `scn` with no arguments is a Tcl console over `c` lines, with a prompt and `more` for an
     unfinished command, for a person.

   The state lives in SimCity's interpreter, so the CLI keeps none. An agent needs no
   persistent process: the procedures and globals it defines are still there on its next call.
3. **Shells the same way.**
   - `sparc-sh 'cmd'` runs a command on ttya's shell. The CLI sends the command followed by an
     echo of a unique end marker and `$?`, and reads up to the marker.
   - psh works as `sparc-live --psh` does, and csh like sh.
   - More shells than the two serial ports means telnet or rlogin into the guest over the
     virtual network, from a TCP client on the Node side of the switch. That comes later.
4. **Expect handlers that parse the console.** A watcher on a port runs the expect engine
   (`src/stream/expect.ts`). Its patterns have handlers that turn output into events:
   SimCity's messages, money and disasters, a shell's prompt, a login. The CLI (`--expect`),
   the live run's programs (`expect` with cases), and the page's watchers (above) share it.
5. **A skill first.** An agent in an editor runs commands and reads stdout, so a CLI with a
   skill beside it works in every one of them. The skill, `skills/simcitynet/SKILL.md`, comes
   once the CLI works. It covers starting a live run, one shot commands, the SimCity Tcl worth
   knowing (`sim`, tools, scenarios, disasters), the shells, and the expect handlers.
6. **The page too.** `SimCityTcl` already speaks the protocol in the browser. A localhost
   helper with a WebSocket to the page would let the same CLI drive a machine in a tab.

### One API, wherever the machine runs

A machine can be in this Node process, in a live run beside it, in a tab on this Mac, or in
someone else's page in a room. Everything that talks to one uses the same interface,
`MachineLink`. Where the machine is only decides how the link is carried.

```ts
interface MachineLink {
	ports(): string[];                                   // ttya, ttyb, a pty
	open(port: string): Line;                            // a live line: text in, text out
	tcl(code: string): Promise<Reply>;                   // SimCity's u protocol
	shell(cmd: string, port?: string): Promise<Reply>;   // with its exit status
	play(steps: Step[]): Promise<Reply>;                 // program steps (src/stream/program.ts)
	expect(port: string, patterns: Pattern[], seconds: number): Promise<Matched | null>;
	shot(screen?: number): Promise<Uint8Array>;          // a PNG
	send(device: string, kind: string, ...args: Arg[]): void;  // a device event, in its dialect
	watch(port: string, handlers: Handler[]): () => void;      // expect handlers on the output
}
```

How a link is carried:
- **In process.** The emulator runs in the same Node process, as `sparc-recipe.mjs` runs it.
  The link calls the machine adapter (`src/stream/machine.ts`) directly.
- **Local.** A live run listens on a Unix socket. A CLI on the Mac connects to it.
- **Tab.** A localhost helper and a WebSocket reach a machine in this Mac's browser.
- **Room.** A WebRTC data channel reaches a machine in someone's page, through the room server
  ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)). A Node CLI joins the room as a peer, with
  `node-datachannel` or `werift` for WebRTC, in a role the room gives it. The role decides
  which methods it may call: a viewer may `shot`, a player may `send`, only the owner may
  `shell`. The red team tests that boundary
  ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#claude-as-the-red-team-proposed-don-15-december-2026)).

Every carrier uses the same messages, JSON with an ID: a request
`{id, op, ...args}`; partial answers `{id, more: ...}` while it runs (console lines, a shell's
output); and a last `{id, ok, ...}` or `{id, error}`. Only the framing differs between a
socket, a WebSocket and a data channel.

**Generated content has a URL.** A screen, a transcript, a city's map or a memory dump is a
resource, as MCP has them. The link names it with a URL and serves it when asked, rather than
putting the bytes into every answer:

- `machine://player1/screen/1.png`, and `machine://player1/screen/1.png?rect=0,0,400,300`
- `machine://player1/port/ttya.txt` (the whole transcript), `machine://player1/port/ttya.txt?since=MARK`
- `machine://player1/simcity/map.json`, `.../simcity/budget.json`, `.../simcity/evaluation.json`
- `machine://player1/shot/NAME.png` for what a program's `shot` wrote

`shot()` and `play()` return such URLs. The MCP server lists them as resources and reads them.
The CLI prints them, and `--save DIR` fetches them to files. The page shows them.

**The work goes where it is cheap.** The guest's interpreters, Tcl 6 in SimCity, PostScript in
NeWS, sh, do only what is easy and fast for them. The TypeScript side, which has the time and
the libraries, does everything else. This is how the DataHand adapter fits a modern hand to an
18-bit PDP-7.

- **The guest sends its raw data in its own simplest form.** For SimCity's map, that means rows
  of tile numbers, as hex or as plain words in a Tcl list. SimCity's Tcl `sim` commands read
  its settings and one tile at a time, and SimCity hands its date, money, demand and evaluation
  to Tcl procedures it calls (`UISetDate`, `UISetEvaluation`), so the guest adds little code of
  its own ([SimCity as a service](#simcity-as-a-service-built), below).
- **The TypeScript side does the rest.** It parses the data, gives it names, makes JSON and
  PNGs from it, compares two of them, and keeps history.
- **JSON can go to the guest where that is simpler** for its side, behind a PostScript or Tcl
  front: data the guest reads with a short parser, or a request already expanded by
  TypeScript, so the guest only evaluates.
- **Nothing is built on the guest that TypeScript could do instead.** That rules out JSON
  writers in Tcl, image encoders in PostScript, and loops over every tile in Tcl where one
  bulk command returns the whole map. SimCity has no such command, so the whole map is
  cheapest read from its memory, below.

Front ends, each a thin layer over `MachineLink`:
- **CLI**: `scn`, `sparc-sh`, `sparc-live`, each with `--to` naming the machine: `local:DIR`,
  `tab:NAME`, `room:ROOM/player1`, or none for a machine of its own in process.
- **MCP server**: one tool for each method (`tcl`, `shell`, `play`, `shot`, `expect`, `send`),
  for clients without a shell, and for images and streaming the CLI cannot give an agent.
- **Skill**: says how to use the CLI and the MCP tools, and what SimCity's Tcl and the shells
  can do.
- **The page and Snap!**: the same calls, in the browser, on the page's own machine or a
  room's.

### `mx`, the machine x-ray CLI

Its tools that need no running machine, and the plan for one list behind the CLI, MCP and the page:
[TOOLS.md](TOOLS.md).

Don, 15 December 2026: "the cli that will let us auth and [connect] into any running emulator in
any web browser or node server and do anything we want like reading and writing from serial
ports, sending keystrokes and mouse clicks, taking screen snapshots, snapshotting the running
processes and system stats". And: "we already have 'ps aux' implemented in typescript against
emulator memory! [...] expose in the emulator cli in both traditional 'human readable' but also
json and yaml. find a process, browse its open files and network connections and stdins and
stdouts, read and inject data on any of them, super duper expect scripts!"

`mx` is one command with subcommands, each a `MachineLink` call. It's how Korz Prime acts
([KORZ-PRIME.md](KORZ-PRIME.md#12-the-model-at-the-controls-a-cli-overrides-and-a-skill-proposed)).
Every listing prints as a person reads it, the way `ps` and `netstat` would. With `--json` or
`--yaml` it prints the same records as data.

Built in [scripts/mx.mjs](scripts/mx.mjs), on [src/link/link.ts](src/link/link.ts), served by
`sparc-recipe.mjs --live` on `DIR/link.sock`
([sparc-link.mjs](scripts/sparc-link.mjs)):

| Command | What it does |
| --- | --- |
| `mx ls` | The machines this link can reach, their ports and screens, and what each can do |
| `mx ps [NAME\|PID]` | Processes, read from kernel memory ([sunos.ts](src/sparc/sunos.ts)), with users from the disk's `/etc/passwd` and terminals from its `/dev` |
| `mx stat` | Host name, uptime, load, memory, CPU split, rates, disk transfers (`vmstat`) |
| `mx files PID\|NAME` | A process's open files: path, device, socket or terminal, mode, offset |
| `mx net` | Every socket with the processes holding it: protocol, addresses, state, queued bytes (`netstat`, `fstat`) |
| `mx queued SOCKET [rcv\|snd]` | The bytes waiting in a socket, read from its mbuf chain |
| `mx read PORT [--since MARK]`, `mx write PORT TEXT` | A port's transcript and its mark; characters to a port |
| `mx port PORT [--raw]` | A serial port as a terminal: lines go with Return, or every key with `--raw`; `^]` quits |
| `mx type TEXT`, `mx click X,Y [--screen N] [--button B]` | Keys and the mouse |
| `mx shot [SCREEN] [--rect X,Y,W,H]` | A PNG per screen, saved; the file names printed |
| `mx expect PORT PATTERN… [--re\|--glob] [--timeout S] [--since MARK]` | Waits for the first pattern, as `expect` does; prints which, the match and its groups; exit 1 on timeout |
| `mx play FILE.yml` | Program steps, with expect cases ([src/stream/program.ts](src/stream/program.ts)) |
| `mx peek ADDR [COUNT]` | Words of memory through the MMU |
| `mx truss [PID\|NAME…] [--calls …] [--fd …]` | System calls as they return, with paths, buffers, results and error names: `truss` from outside ([truss.ts](src/sparc/truss.ts)) |
| `mx tap PID\|NAME FD` | The bytes a process reads and writes on one descriptor, raw |
| `mx watch` | Events from slots: stops, emits, errors |
| `mx break ADDR [--ctx N]` | Stops the machine before the instruction at an address |
| `mx slot add FILE\|JSON`, `mx slot ls`, `mx slot rm BY` | Korz slots as data ([slots.ts](src/sparc/slots.ts)) |
| `mx resume` | Lets a stopped machine run on |
| `mx get URL [-o FILE] [-i]`, `mx head URL` | A page or file over HTTP/1.0 from the machine's Titan: `http://titan/` is Titan's own web, `http://tumtum/` (or the machine's room name) the guest's Apache; a bare `/PATH` is Titan's. Binary-safe; exit 1 for a status of 400 or more |
| `mx put URL FILE\|-`, `mx post URL FILE\|- [--type T]`, `mx delete URL` | A body up: `put http://titan/files/NAME` is a file Titan keeps |
| `mx http METHOD URL [FILE\|-] [-H 'Name: value']…` | Any method, WebDAV's included, for the servers that speak it |
| `mx sh CMD [--sh]` | A command at the console's shell; its output through `/dev/ttya`, and its exit status as `mx`'s |
| `mx rsh CMD\|- [--host H]` | A script run by `/bin/sh` as root on the guest (`tumtum` by default), by Titan's rsh: no keyboard, so the window with the focus keeps it. The owner's alone |
| `mx save NAME` | A snapshot of the running machine |
| `mx raw JSON` | One request as JSON, every reply printed |

Streams (`port`, `truss`, `tap`, `watch`) end with ^C, after `--count N` items, or after
`--for S` seconds. A trace or a watch lasts as long as its connection; slots added with `slot
add` or `break` stay until removed.

Proposed:

| Command | What it does |
| --- | --- |
| `mx inject PID FD TEXT` | Input to a process's terminal or socket |
| `mx send DEV KIND ARGS…` | Any device event |
| `mx tcl CODE` | SimCity's Tcl, on its line to Titan |
| `mx poke ADDR WORD…` | Memory, through the MMU or physical |
| `mx watch ADDR` on data | A read or write watchpoint, once the SPARC has `read` and `write` slots |

A pattern matches as soon as the text it needs has arrived, as in Tcl's `expect`: `([0-9]+)`
can match the `4` of `42` before the `2` comes. Say where the match ends, as in `([0-9]+)\r`.

`--to` names the machine, as in the list above: `local:DIR`, `tab:NAME`,
`room:ROOM/player1`. Joining a room needs a token for a role, given by the room's owner. The
role limits which commands work, and the red team tests that limit.

**Following a process to its files.** SunOS 4.1 keeps a process's open files in its u area,
an array of `struct file` pointers. Each file is one of two kinds:
- a vnode: a file on disk, with its inode, or a device, with its major and minor numbers;
- a socket: its protocol control block has the addresses and ports, and its two socket buffers
  hold the bytes queued each way.

Terminals in SunOS 4.1 are STREAMS: a stream head, then `ldterm` and `ttcompat`, then the
driver. Pipes are pairs of AF_UNIX sockets, so `net` shows them with the processes at both
ends. The offsets come from the disk's own headers, `<sys/user.h>`, `<sys/file.h>`,
`<sys/vnode.h>`, `<ufs/inode.h>`, `<sys/socketvar.h>`, `<netinet/in_pcb.h>`, `<sys/unpcb.h>`
and `<sys/dnlc.h>`, as the `struct proc` offsets came from `<sys/proc.h>`.

**Naming a file.** A vnode carries no name. The kernel's name cache (`ncache`, the DNLC) maps a
directory's vnode and a name to the vnode inside it, so walking it backwards from a file to
`rootdir` gives the path, crossing each mount from a file system's root vnode (`VROOT`) to the
directory it covers. When the cache has forgotten a file, the host finds it on the disk: the
inode's device gives the partition, the disk's `/etc/fstab` gives where it's mounted, and a
walk of that partition gives the path to the inode.

**What it showed on tumtum** (SunOS 4.1.4, the news-workstation snapshot, 15 December 2026):
`ps` listed 27 processes; `files 92` found the console's `sh` reading `/etc/rc.local` at
offset 6223; `files httpd` found `tcp *.80 LISTEN` on descriptor 16 and Apache's logs under
`/usr/local/apache/logs/`. `mx type` typed a command at the console that wrote `hostname` and
`expr 6 \* 7` to `/dev/ttya`, and `mx expect ttya` caught `MX-HELLO tumtum 42` there.

A swapped-out process's u area is on the swap partition, not in memory, so `files` can't read
it yet and `net` misses its sockets. Reading u areas from swap (`sd0b`) closes that gap.

**Reading and injecting, in three ways:**
1. **Through the device the line is on.** For a serial port, the port itself; for a socket
   from outside the guest, the virtual network's switch. This costs nothing and the guest sees
   what it would see from real hardware.
2. **Through the guest's own calls.** `TIOCSTI` pushes characters into any terminal's input,
   and SunOS 4.1 has it. A small helper on the disk, started by `mx sh`, pushes input into a
   window's pty in cmdtool, shelltool or xterm.
3. **Through a slot.** A trace slot on the system call trap (`ta 0`, `%g1` the call number)
   sees every `read` and `write` of a chosen process and descriptor. It copies the buffer
   through the MMU into an event, and the guest never knows. This is `truss` from outside, and
   it needs the SPARC's slots at an address
   ([SPARCSTATION.md](SPARCSTATION.md#overrides-at-an-address-don-12-december-2026-not-yet)).

## Order of work

0. The machine link and `mx`:
   - every emulator's consoles as `Tty`s on lines, registered as named ports;
   - `MachineLink` over a Unix socket from the live run, with `mx ls`, `ps`, `stat`, `port`,
     `type`, `shot` and `expect`, in text, JSON and YAML **[built]**;
   - `files` and `net` from the disk's headers **[built]**; u areas from swap;
   - the skill, [skills/mx/SKILL.md](../../skills/mx/SKILL.md) **[built]**;
   - `mx sh` **[built]**, then `mx tcl`;
   - `truss`, `tap`, `watch`, `break` and `slot` on the SPARC's slots **[built]**; data
     watchpoints and `inject`;
   - the tab and room carriers, with tokens for roles.
1. The PDP-7 teletype's discipline onto `Ksr33`; event journaling of `TtyEvent`.
2. `Screen` at the bottom of `Paper`; xterm's scrollback rules; edit mode around a live screen.
3. Termcap and terminfo parsing and compiling; tested on `dumb`, `tty33` and `vt52`.
4. Hand-written VT100 and xterm, checked with vttest; then VT52 and H19.
5. The speech protocol (Emacspeak's commands) with `TtyVoice` as its first server.
6. Watchers: marks, speech, a model, a map; first on an interactive fiction game, then SimCity's
   console as a Tcl IDE.
7. The Apple II's serial card on a SPARCstation port; WebSerial.
8. Hayes modems and tiny-mabell; the Apple II BBS cartridge.
