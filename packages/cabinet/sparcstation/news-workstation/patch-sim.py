#!/usr/bin/env python3
"""Multi Player SimCity for X11 2.17's res/sim, Tenox's binary that needs no key, fixed
(../../SIMCITYNET.md, ../UPCYCLING.md). The disk carries SimCity 5.0 now (build.sh simcity5),
which makes both fixes in its source; this is for running 2.17 itself:

  python3 patch-sim.py sim.tenox sim

- More than one X display. Tk's GetScreen opens a second display only when _MultiEnabled equals
  _YesYes, which DUX's Multi Player license set; Tenox's patch skips the license but leaves them
  unequal. The bne at 0x4cbec, after the cmp of the two, becomes a nop.
- The city's name. setAnyCityName (0x17100) keeps the pointer it is given as CityName, and that is
  often a Tcl argument, whose storage Tcl reuses as soon as the command returns: `sim CityName X`,
  the Chooser's name, and SaveCityAs, which copies the name and then passes the original. The
  name read later is whatever Tcl parsed there since. The store at 0x17108 becomes a call to a
  few instructions in the zeros at the end of the text segment, which keep a copy:
  strlen, malloc and strcpy, by their links in the binary's procedure linkage table, as LoadCity
  calls them at 0x12190. The old name is not freed: the first is a string constant. The OLPC
  release's source has the same fix (SimHacker/micropolis, micropolis-activity/src/sim/w_util.c).

The binary is a ZMAGIC a.out: address A is at file offset A - 0x2000.
"""
import struct
import sys

BASE = 0x2000


def at(d, addr, n=4):
    return d[addr - BASE:addr - BASE + n]


def put(d, addr, *words):
    for i, w in enumerate(words):
        d[addr - BASE + 4 * i:addr - BASE + 4 * i + 4] = struct.pack(">I", w)


def call(pc, target):
    return 0x40000000 | (((target - pc) >> 2) & 0x3FFFFFFF)


def expect(d, addr, *words):
    got = struct.unpack(">%dI" % len(words), at(d, addr, 4 * len(words)))
    assert got == words, "sim: at %x, %s and not %s" % (addr, " ".join("%08x" % w for w in got), " ".join("%08x" % w for w in words))


d = bytearray(open(sys.argv[1], "rb").read())

# More than one display: cmp %o0, %o1; bne; nop, and the bne becomes a nop.
expect(d, 0x4CBE8, 0x80A20009, 0x12800005, 0x01000000)
put(d, 0x4CBEC, 0x01000000)

# The city's name.
STRLEN, MALLOC, STRCPY = 0xF409C, 0xF40A8, 0xF40B4
expect(d, 0x12190, call(0x12190, STRLEN), 0x90100010, call(0x12198, MALLOC), 0x90022001, 0xA2100008, call(0x121A4, STRCPY))
expect(d, 0x17100, 0x9DE3BB90, 0x0300041E, 0xF0206108, 0xA007BBF0)  # save; sethi %hi(CityName); st %i0, [CityName]; add
CAVE = 0xF3D40
expect(d, CAVE - 8, *([0] * (14 + 2)))
put(d, CAVE,
    0x9DE3BF90,                   # save %sp, -112, %sp
    call(CAVE + 4, STRLEN),       # call strlen
    0x90100018,                   #  mov %i0, %o0
    call(CAVE + 12, MALLOC),      # call malloc
    0x90022001,                   #  add %o0, 1, %o0
    0x80900008,                   # tst %o0
    0x22800003,                   # be,a 1f: no memory, keep the name as given
    0x90100018,                   #  mov %i0, %o0
    call(CAVE + 32, STRCPY),      # call strcpy, which returns the copy
    0x92100018,                   # 1: mov %i0, %o1
    0x0300041E,                   # sethi %hi(0x107800), %g1
    0xD0206108,                   # st %o0, [%g1 + 0x108]: CityName
    0x81C7E008,                   # ret
    0x81E80000)                   #  restore
put(d, 0x17104,
    0x90100018,                   # mov %i0, %o0
    call(0x17108, CAVE))          # call the copy; the add after it is its delay slot

open(sys.argv[2], "wb").write(d)
