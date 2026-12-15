---
name: mx
description: >-
  Look inside and drive a running emulated SPARCstation (SunOS 4.1.4) from a shell with the mx
  CLI: processes, open files, sockets, serial ports, keys and clicks, screen shots, expect,
  system call traces from outside the guest (truss without a tracer), breakpoints, and Korz slots
  given as data. Use when asked to inspect, debug, script, test or play with a machine started
  by sparc-recipe.mjs --live, or to find out what a process in it is doing.
license: MIT
tags: [emulator, sparc, sunos, debugging, truss, expect, korz]
related: [korz-prime, simcitynet]
---

# mx: the machine x-ray CLI

`mx` talks to a running machine over its link, a Unix socket the live run serves. It reads
SunOS's own kernel structures out of emulated memory, so it sees every process, file and socket
without running anything in the guest. It types, clicks and reads serial ports as a person at
the machine would. And it installs Korz slots in the CPU interpreter, which watch, trace or stop
the machine and cost nothing until one is installed.

This is Korz Prime applied: the model at the controls, with the machine's state in view and
overrides at hand (`packages/cabinet/KORZ-PRIME.md`, section 12).

All paths below are relative to `packages/cabinet/` in the WillWrightShowForFood repo.

## Start a machine

```sh
node scripts/sparc-recipe.mjs sparcstation/recipes/news-workstation/live-mx.yml --live --quiet > /tmp/live-mx.log 2>&1 &
```

That resumes a snapshot of SunOS 4.1.4 (host `tumtum`, user `don` logged in on the console) and
keeps it running. The log says `link /tmp/sparc-recipe/live-mx/link.sock` when it is ready. `mx`
finds the newest link by itself; `--to local:DIR` or `$MX_TO` picks another.

Build first if the TypeScript changed: `npx tsc -p tsconfig.json`.

## Commands

`node scripts/mx.mjs COMMAND ...`. Every listing is human-readable by default; `--json` or
`--yaml` prints the same records as data. Errors go to stderr with exit 1.

| Question | Command |
| --- | --- |
| What machines, ports, screens? Is it stopped? | `mx ls` |
| What's running? | `mx ps [NAME\|PID]` |
| How busy is it? | `mx stat` |
| What does a process have open? | `mx files PID\|NAME` |
| Who is talking to whom? Pipes too | `mx net` |
| What bytes wait in a socket? | `mx queued SOCKET [rcv\|snd]` (SOCKET from `net`) |
| What did a serial port print? | `mx read ttya [--since MARK]` |
| Send characters to a port | `mx write ttya 'text\r'` (`\r \n \t \xHH` work) |
| A terminal on a port, for a person | `mx port ttya [--raw]` |
| Run a shell command, get output and status | `mx sh 'CMD'` (`--sh` for Bourne syntax) |
| Type at the console keyboard | `mx type 'ls -l\n'` |
| Click | `mx click X,Y [--screen N] [--button 1\|2\|3]` |
| See the screens | `mx shot [SCREEN]` (prints PNG paths; read them as images) |
| Wait for output | `mx expect ttya --re 'PATTERN' [--timeout S]` |
| Run recorded steps | `mx play FILE.yml` |
| Read memory | `mx peek ADDR [WORDS]` (hex, through the MMU) |
| Trace system calls | `mx truss [PID\|NAME...] [--calls read,write] [--fd 0,1] [--bytes N]` |
| Watch one descriptor's bytes | `mx tap PID FD` |
| Stop at an address | `mx break ADDR [--ctx N]`, then `mx resume` |
| Slots as data | `mx slot add FILE\|JSON`, `mx slot ls`, `mx slot rm BY` |
| Slot events | `mx watch` |
| Save the machine | `mx save NAME` |

Streams (`port`, `truss`, `tap`, `watch`) run until ^C, `--count N` items, or `--for S`
seconds. Use `--for` or `--count` from a tool call, or the call never returns.

## Reading what comes back

- `ps`: a process whose u area is swapped out shows `<swapped>` and stat `SW`. Its name, files
  and sockets aren't in memory. `files` on it fails; `net` misses its sockets. It swaps in when it
  wakes, for instance when its terminal gets a key.
- `files`: names come from the kernel's name cache, crossing mount points, and otherwise from the
  disk by inode. A name that starts with `…` is a path the cache only partly knew.
- `net`: `PROCESSES` is `pid/command:fd` for each holder. SunOS 4 pipes are AF_UNIX socket
  pairs, so a pipe shows as `unix -> pid/command:fd`.
- `truss` lines read as truss's do: `146 csh: write(1, "hello\n", 6) = 6`, `Err#ENOENT` on an
  error. A call that was already in progress when the trace started (a shell sleeping in
  `read`) isn't shown; the next one is.
- `expect` prints the index of the pattern that matched, the match, its groups and a mark.

## Recipes

**Run a shell command and get its output.** `mx sh 'ls -l /etc'` prints the output and exits
with the command's status. The status is SunOS's: its `ls` exits 0 even for a missing file.

How it works, for when you need a variation: the console keyboard goes to Don's csh, whose
output goes to the screen, not a port. `mx sh` types the command with its output sent to ttya,
then an end marker with `$status`, and reads ttya up to the marker. By hand:

```sh
mx expect ttya --re 'RESULT (.*)\r' --timeout 30 &
mx type 'echo RESULT `uname -a` > /dev/ttya\n'
wait
```

Start `expect` first: by default it only counts text that arrives after it starts. Or read the
mark with `mx read ttya` first and give `--since MARK`.

**Say where a match ends.** A pattern matches as soon as the text it needs has arrived, as in
Tcl's expect. `([0-9]+)` can match the `4` of `42` before the `2` comes; `([0-9]+)\r` waits for
the line's end.

**Find what a process is doing.**

```sh
mx ps httpd                 # its pid, state, what it sleeps on (WCHAN)
mx files httpd              # its descriptors: tcp *.80 LISTEN, the logs
mx truss httpd --for 10     # what it calls, live
```

**Follow a command typed at the console.** Trace the shell by pid (`mx ps` shows don's shell;
by name only when it's in memory), then type:

```sh
mx truss 146 --for 8 > /tmp/t.out &
mx type 'echo hello from `hostname`\n'
sleep 8; cat /tmp/t.out
```

This shows the pipe, the fork for the backquotes, the child's output read back, `wait4`, and the
`write` of the result.

**Watch the bytes on a descriptor.** `mx tap PID 1 --for 10` prints what the process writes on
its stdout, raw, as it writes it. `mx tap PID 0` shows what it reads.

**Only some calls.** `mx truss --calls open,execve --for 30` shows every program started and
every file opened, machine-wide.

**Stop the machine.** `mx break f8004800` stops before SunOS's system call vector, at the next
system call of any process. `mx ls` and `mx slot ls` show where and in which MMU context. While
stopped, emulated time stands still for the whole run, and everything that reads (`ps`, `peek`,
`files`, `shot`) still works. `mx resume` runs on to the next stop. `mx slot rm mx/break` then
`mx resume` lets it go.

**Slots as data.** A slot is a Korz slot spec in JSON or YAML. `selector` is `exec` (guard on
`pc`, `ctx`, `s`) or `trap` (guard on `tt`, `g1`, `ctx`, `s`, `pc`); `do` is `stop`, `emit` or
`count`; `by` names the owner, for `slot rm`.

```sh
mx slot add '{"selector":"trap","guard":{"tt":128,"g1":5},"by":"me/opens","do":"count"}'
mx slot ls                  # COUNT climbs with every open(2)
mx slot add '{"selector":"exec","guard":{"pc":"0x2290","ctx":3},"by":"me/bp","do":"stop"}'
mx watch --count 1          # waits for the stop event
mx slot rm me/opens; mx slot rm me/bp; mx resume
```

Guard values can be numbers, `"0x…"` strings, lists, `{"mask":…,"match":…}` or
`{"start":…,"length":…}`. An `exec` guard's `pc` must name addresses (a number, a list or a
span). A trap with `tt` 128 (0x80) and `g1` N is SunOS system call N; `src/sparc/sunos.ts`
`SUNOS_CALLS` has the numbers (read 3, write 4, open 5, close 6, execve 59).

Slots that need code (`run`, `onReturn`) are TypeScript, installed in-process with `SparcSlots`
from `src/sparc/slots.ts`; `src/sparc/truss.ts` is the worked example. The link carries data only.

## Clean up

- A `truss`, `tap` or `watch` lasts as long as its connection.
- Slots from `slot add` and `break` stay until `slot rm`. Leave none behind: `mx slot ls` should
  be empty when you are done, and a stopped machine should be resumed.
- Stop the run with `pkill -f live-mx.yml` when finished.

## Roles

The local socket is the owner's, so everything works. Over a room, a viewer may look (`ls`,
`ps`, `files`, `net`, `read`, `expect`, `shot`, `slot ls`); a player may also type, click, write
ports, `truss` and `watch`; only the owner may `play`, `save`, `peek`, add and remove slots and
`resume`.

## Where things are

- `scripts/mx.mjs`: the CLI. `scripts/sparc-link.mjs`: the SPARCstation as a link machine.
- `src/link/link.ts`: the link protocol (lines of JSON) and roles.
- `src/sparc/sunos.ts`: SunOS 4.1.4 kernel structures, offsets from the disk's own headers.
- `src/sparc/slots.ts`, `src/sparc/truss.ts`: slots and the system call trace.
- `LINES.md` ("mx, the machine x-ray CLI"), `SPARCSTATION.md` ("Korz slots on the interpreter"),
  `KORZ-PRIME.md` (section 12): the designs.

## Part of MOOLLM

Written to MOOLLM's skill conventions: one self-contained SKILL.md. See the
[MOOLLM repository](https://github.com/SimHacker/moollm) and its
[skills index](https://github.com/SimHacker/moollm/tree/main/skills).
