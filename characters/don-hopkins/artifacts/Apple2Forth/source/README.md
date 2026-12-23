# H19.SYSTEM as source

[`h19.s`](h19.s) is the whole Forth and terminal as 6502 assembler source, recovered from the
file on the disk. It assembles back to the same 29,707 bytes, with the cabinet's assembler and with
cc65's own `ca65` and `ld65`. [`h19.yml`](h19.yml) holds what a person knows about it: names,
comments, entry points.

    cd packages/cabinet && npm run build
    S=../../characters/don-hopkins/artifacts/Apple2Forth
    node scripts/a2disk.mjs get $S/forth.dsk H19.SYSTEM /tmp/H19.SYSTEM --raw
    node scripts/asm65.mjs dis /tmp/H19.SYSTEM --at 0x800:0x2000,0x4000 --forth --facts $S/source/h19.yml -o $S/source/h19.s
    node scripts/asm65.mjs check $S/source/h19.s /tmp/H19.SYSTEM

The dictionary has 848 words, 470 of them colon definitions, written as the words they are made of.
`n_NAME` is a word's header and `w_NAME` its code field. Three words have a blank added to their
names, which moves their code fields to the start of a page: `DEX,` at `$5000`, `EPTR` at `$6E00`
and `#SCREEN` at `$7B00`. On a 6502, `JMP (addr)` fails when `addr` is the last byte of a page. No code
field in the file is there.

Four words have something in them the reader doesn't follow yet and are bytes from that point:
`(WARM)`, `BLOCK`, `GET-TIME` and `?DOSERROR`. About 3,600 bytes are read as machine code so far.
