# TECO, an unauthorized guide

[TECO](https://en.wikipedia.org/wiki/TECO_(text_editor)) is the editor Dan Murphy wrote for the
PDP-1 at MIT in 1962. Its name began as Tape Editor and Corrector, back when the text lived on
paper tape, and became Text Editor and Corrector once it didn't. It ran on most of DEC's machines
after that. On ITS, the MIT AI Lab's timesharing system, it grew into a programming language with
registers, loops, conditionals and macros, and in 1976 Richard Stallman and Guy Steele wrote
[EMACS](https://hyperties.org/machine/applications/its-emacs/) in it. Every Emacs since descends
from a pile of TECO macros.

The [TECO room](https://hyperties.org/machine/applications/its-teco/) runs ITS TECO 1213 on a KA10
PDP-10. Its snapshot opens with
[Marvin Minsky's Universal Turing Machine](../../../characters/marvin-minsky/sources/teco-utm/README.md)
already typed in, as he posted it to ITS in March 1981. This guide is enough TECO to read his
program, which is more TECO than anyone should know.

## The prompt, and how to finish a sentence

TECO's prompt is `&`. You type a command, and nothing happens. You type Return, and nothing
happens, because Return is just another character in the command. A command ends with two
Altmodes, the key later keyboards call Escape. TECO echoes Altmode as `$`, so commands are
written with dollar signs in them, and every TECO program looks like an accountant sneezed.

    &ihello$$

inserts `hello`. The `i` is the command, `hello` is its text, the first `$` ends the text and
the second ends the command. One Altmode ends an argument; two end your patience.

## The buffer and the point

All of TECO's editing happens in a buffer, with a pointer called the point, which sits between
two characters, never on one. The commands are single letters, and nearly all of them take a
number in front:

| | |
|---|---|
| `j` | jump to the start of the buffer |
| `c`, `5c`, `-2c` | move the point forward one character, five, or back two |
| `l` | move to the start of the next line |
| `d` | delete the character after the point |
| `sfoo$` | search for `foo` and leave the point after it |
| `ht` | type the whole buffer (`h` means everything) |
| `hk` | kill the whole buffer, with no question asked |
| `.=` | type where the point is, as a number |

There's no screen. TECO assumes you remember what is in the buffer, and types it when you ask,
the way a paper terminal would, because on a paper terminal that is all it could do.

## Numbers, and arithmetic you didn't ask for

`=` types a number. `2+2=` types 4. So does `2 2=`: in ITS TECO a space is a plus sign. So, in
effect, is nothing at all. A command that returns a value leaves it lying around, and the next
number picks it up. `%d` adds one to Q-register D and returns the new value, so

    &0ud%d$qd=$$
    2

stores 0 in D, adds one to it, and then types 2, because the 1 that `%d` returned walked
straight through the Altmode and added itself to `qd`. Minsky's program is careful about this.
Yours won't be.

## Q-registers

The Q-registers are named 0 to 9 and A to Z, and more with stranger names, and each holds a
number or some text.

| | |
|---|---|
| `5ua` | put 5 in A |
| `qa` | A's number |
| `%a` | add one to A, and return it, whether you wanted it or not |
| `xa` | copy the line after the point into A as text |
| `ma` | run the text in A as TECO commands |

`m` is the dangerous one. Text in a Q-register is a macro, and a macro can write other macros,
which is how EMACS was built and how Minsky's machine runs. Ask TECO to run a register that holds
a number, and it says:

    Attempted to macro a meaningless number?

Inside a string argument, Control-] followed by a register's name substitutes the register's
text. `ft` types its string, so `ft^]1$$` types register 1. Try it on register B in Minsky's
machine and TECO types the start of the dispatcher and then stops with
`Q-register not string or buffer?`, because the dispatcher has a Control-] of its own in it,
which tries to substitute register Q, which holds a number. Even its listing is a program.

## Control flow

| | |
|---|---|
| `<...>` | do it forever |
| `n<...>` | do it n times |
| `;` | inside a loop, after a search: leave the loop if the search failed |
| `n"e ... '` | do the part before the `'` if n equals zero |
| `1a` | the character after the point, as a number |
| `^^x` | the character code of x: Control-^ and then the character |

That is enough to write anything, and very little is easy to write. Alan Perlis had a name for
that: a [Turing tarpit](https://en.wikipedia.org/wiki/Turing_tarpit), "in which everything is
possible but nothing of interest is easy."

## Reading Minsky's machine

Minsky wrote, when he posted it: "When I wrote the following Universal Turing Machine, which
works, I actually understood it." He also advised against trying to understand it. Here it is,
as the snapshot typed it, with `$` for Altmode and `^^` and `^]` for the control characters:

    hki1Aul qq+^^0:iqm$29iiq
    y0L1 00L1 11L2 A1L1
    y0L1 0yR2 1AR2 AyR6
    yyL3 00L0 1AL3 A1L4
    yyL4 0yR5 11L7 A1L4
    yyR5 0yL3 1AR5 A1R5
    yyR6 0AL3 1AR6 A1R6
    y0R7 0yR6 11R7 A0R2
    $j<sR$;-d-2ciql-^^$ci"ed^^$cii$ciuq'$>
    j<sL$;-d-2ciql-^^$ci"ed^^$cii-2c$ciuq'$>jxblx1lx2lx3lx4lx5lx6lx7hk
    iyyAyyAyy$32<i0$>ji110101110000010011011$ 1uq$$

(`hk` at the front, to start from an empty buffer, is the snapshot's; the rest is Minsky's.)

**The table.** The middle seven lines are his machine from
[AI Memo 33](../../../characters/marvin-minsky/sources/papers/AIM-033-universality-tag-systems-utm-1962.md),
7 states and 4 symbols, one state a line. `0yR2` means: reading 0, write y, move right, go to
state 2. These are typed into the buffer as text, after a first line, the dispatcher, and an
inserted character 29, which is Control-]. Nobody types Control-] into a text editor on purpose;
`29i` inserts it by number.

**The compiler.** The two lines after the table compile it, by editing it. The first loop
searches for each R; deletes it; backs up two characters to the quadruple's start; and inserts
TECO around the pieces until `0yR2` has become, in effect, "if the character under the head is 0,
delete it and insert y, and put 2 in Q-register Q." The second loop does the same for each L,
with a `-2c` added to step the head left. The notation is rewritten into a program by the editor
it is written in. Type `ft^]1$$` to see state 1 after the rewrite:

    ql-^^y"ed^^0i-2c1uq' ql-^^0"ed^^0i-2c1uq' ql-^^1"ed^^1i-2c2uq' ql-^^A"ed^^1i-2c1uq'

Then `jxb` copies the dispatcher into register B, `lx1` through `lx7` copy each compiled state
into registers 1 to 7, and `hk` throws the evidence away.

**The tape.** The last line inserts the tape and puts the point in it. The point is the head,
between cells: the cell it reads is the one after it. `1uq` starts in state 1.

**The dispatcher.** Register B says `1Aul qq+^^0:iqm^]q`. It reads the character after the point
into register L; turns the state number in Q into a digit, and stores that one character as Q's
text; then runs `m^]q`, which substitutes Q's text into the command, so `m^]q` becomes `m3`, and
runs state 3. Computed dispatch, by macro substitution, in sixteen characters.

**The loop.** `<htmbqq=>` types the tape, runs the dispatcher, and types the new state,
forever. Minsky's machine halts by going to state 0, and state 0 has no register, so after
1,870 steps `m0` asks TECO to run a number, and TECO stops with its error. In TECO, halting is
an error message, which is fair.

## In the room

The panel's buttons type these for you. TECO echoes as it reads, and a line typed all at once
overflows ITS's input buffer, which rings the bell and drops keys, so the buttons type a key at
a time, as a careful person would have.

- `ht$$` types the tape, and `htmbqq=$$` takes one step.
- `<htmbqq=>$$` is Minsky's own loop, to the halt.
- `0uc<mb%c$>$$` runs it without typing anything, counting steps in C, and `qc=$$` says how
  many: 1870, the same count the Python simulator and the PDP-7's Turing engine get.
- The BUSY2, ADD and BCOUNT buttons type Minsky's program again with a different table and
  tape: three of the machines from
  [Christopher Cherniak's course disk](../../../characters/christopher-cherniak/sources/pcomp/README.md),
  in Minsky's notation. BUSY2 halts after 6 steps with four 1s, ADD adds 3 and 3 in 5, and BCOUNT
  counts in binary until you type Control-G.

To leave TECO, Control-Z goes back to DDT, and `:kill` throws TECO away.

The same machines run on the PDP-7's imaginary
[Turing engine](https://hyperties.org/machine/devices/turing-machine/), compiled by Forth instead
of by an editor ([TURING-ENGINE.md](../TURING-ENGINE.md)).
