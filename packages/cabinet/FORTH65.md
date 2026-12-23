# Don's 6502 Forth: decompiler and metacompiler

[H19.SYSTEM](../../characters/don-hopkins/artifacts/Apple2Forth/README.md) is a ProDOS Forth with a
terminal in it, and its source is lost but for 48 blocks. `src/forth65` reads the system's bytes back
into Forth source and builds the system from that source, in TypeScript, with no Forth running.

- [`decompile.ts`](src/forth65/decompile.ts): headers, vocabularies and threads. Colon definitions get
  their `IF`, `LOOP` and `CASE` back. Code words come out in the Forth's own RPN assembler, with
  `BEGIN,` and `IF,`.
- [`meta.ts`](src/forth65/meta.ts): the metacompiler. It knows the header, the threads, the assembler
  and the defining words, and goes over the source until every address settles.
- [`h19.f`](../../characters/don-hopkins/artifacts/Apple2Forth/source/h19.f): the result, 833 words.
- [`h19.yml`](../../characters/don-hopkins/artifacts/Apple2Forth/source/h19.yml): names and other facts
  the bytes don't say.

```sh
F=../../characters/don-hopkins/artifacts/Apple2Forth
node scripts/mx.mjs disk get $F/forth.dsk H19.SYSTEM /tmp/H19.SYSTEM --raw
node scripts/mx.mjs forth see /tmp/H19.SYSTEM $F/source/h19.yml SHOW
node scripts/mx.mjs forth decompile /tmp/H19.SYSTEM $F/source/h19.yml > $F/source/h19.f
node scripts/mx.mjs forth build $F/source/h19.f /tmp/H19.SYSTEM
```

`h19.f` builds the same 29,707 bytes as the file on the disk. The tests also add a word at the bottom
of the part above `$4000`, so everything over it moves, boot the result on the cabinet's Apple, and
run the word. The kernel below `$2000` hasn't been moved yet.

## What the source has that ordinary Forth doesn't

Numbers are hex. In a definition, one or two digits compile `CLIT` and a byte; three or four compile
`LIT` and a cell.

| | |
| --- | --- |
| `4000 ORG` | what follows goes at `$4000` |
| `NAME::2` | the second word called NAME, where the plain name finds another |
| `USER: S0` | a word made by a defining word; its data follows |
| `C[ 0A 0D ]`, `W[ DUP 0000 ]`, `T" text"`, `0020 00 FILL,` | bytes; cells (a word's name is its code field); text; a run of one byte |
| `LABEL x`, `&x`, `02 LABEL+ x` | a label here, its address, a label two bytes on |
| `cfa:X` `pfa:X` `nfa:X` `latest:VOC` `END:` | addresses in a word; a vocabulary's last word; the end of the dictionary |
| `# lo:&x LDA,` | half an address |
| `[;]` | ends a definition that never returns, with no `EXIT` |
| `BRANCH> x` | a branch no structure explains. `.(` has the one that leaves its definition: it jumps into `."` to share its ending |
| `LINK` | the next header links there, not to the word before it |

A blank goes after a name when the code field would fall on a page's last byte, where the 6502's
`JMP (addr)` fails.

## Next

1. Options for the build: headers apart from bodies, headerless words (begun), a ROMable split, other
   threading.
2. Move the kernel, and find the addresses still written as numbers in it. The `C[ 00 ]` before `MOD`
   is the original assembler's page pad: take it out then, and the metacompiler pads where it's needed.
3. The same description of a Forth (header, threading, assembler) for Mitch's PDP-7 Forth.
4. In the page: `see` on the running Apple, and new definitions put into its memory.
