# Tools: one set of operations, for shells, MCP and the page

Don, 23 December 2026: "before making an mcp server we need to make all these cli tools that are
wrappers around reusable typescript modules. then the llm can use and compose them in the shell with
other shell commands and tools. [...] the mcp tool is simply just another wrapper surface around the
essential typescript modules that also have cli wrappers around them."

## The shape

A tool ([`src/tools/tool.ts`](src/tools/tool.ts)) is a name, its arguments as data, a `run` that takes
values and returns a record, and a `text` that prints the record for a person. It touches files only
through a context, so the same tool runs under Node, in a server and in a tab. From the one list:

- **the command line**: `mx disk ls X.dsk`, with `--json` or `--yaml` for the record, `-` for the pipe,
  and an exit status;
- **MCP**: `disk_ls`, with its JSON Schema from the same arguments;
- **the page**: menus, scripts and Snap! blocks.

Nothing is written twice, so they can't disagree.

## What there is

| Group | Works on | State |
| --- | --- | --- |
| `disk` | files on DOS 3.3, ProDOS, Apple Pascal and (to read) Commodore 1541 images: `ls cat get put cp rm mv mkdir new check` | built |
| `forth` | Don's 6502 Forth: `see decompile words build` ([FORTH65.md](FORTH65.md)) | built |
| `mx ps`, `shot`, `type`, `peek`, `expect`... | a running machine, over the machine link ([LINES.md](LINES.md#one-api-wherever-the-machine-runs)) | built for the SPARCstation, as its own code in `mx.mjs` |
| `asm65.mjs` | 6502 assembler and disassembler | a script; to become `asm` |
| `sunos-ufs` | SunOS disks: `ls get put install check`... | its own command; to become `disk` on the same words |
| ITS, TOPS-10 and PDP-7 UNIX file systems | | no tools yet |
| tapes, snapshots, catalog, Zork's map, SimCity, Sketchpad, Snap!, SqueakJS | | in the page only, or as scripts |

## The bridge to a machine

The link's protocol is the same wherever the machine is: JSON requests and replies with an ID. Only
the carrier differs. `--to` says which.

| `--to` | Reaches | State |
| --- | --- | --- |
| `local:DIR` | a machine another Node process runs | built |
| `node:apple2` | one started for this command, or kept by a server | next |
| `tab:NAME` | a machine in a browser tab on this Mac: a helper on localhost that the page connects to by WebSocket | next |
| `room:ROOM/player1` | a machine in someone's page, through the room server | later |

The page asks before it lets a helper in, and the visitor picks the role: a viewer looks, a player
types, an owner reads and writes memory. A tab that isn't asked connects to nothing.

What each part of Machine Room offers is what it already has: an emulator has keys, screens, ports,
memory and disks; Micropolis has its city's calls; Sketchpad has its drawing and its recordings;
Snap! and SqueakJS have what our pages can reach in them. Each says what it can do, and `mx ls` lists
it.

## Order of work

1. `asm` and `disk` for SunOS as tools here; `asm65.mjs` and `a2disk.mjs` retire.
2. The Apple as a link machine, under Node: `type`, `shot`, `peek`, `poke`, `disk` on its drives.
3. The machine commands in `mx.mjs` as tools.
4. The `tab:` carrier, with the Apple first, then the PDP-10, PDP-7 and SPARCstation.
5. The MCP server over the finished list, with screens, transcripts and disks as resources.
6. The cities, drawings, Snap! and SqueakJS.
