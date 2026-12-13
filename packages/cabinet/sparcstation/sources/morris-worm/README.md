# The Morris worm, for the cabinet's network

Robert Morris's worm of 2 November 1988: the first worm to spread across the Internet, and the
one that put "worm" in the newspapers. It targeted exactly the machines this cabinet emulates,
the VAX running 4 BSD and the Sun-3 running SunOS, so it belongs on the sandboxed network
([VIRTUAL-NETWORK.md](../../../VIRTUAL-NETWORK.md)), where it can spread and do its damage with
nothing able to escape the browser. An anachronism to run on purpose, next to the
[crack-ollie MILNET shredder](../../NEWS-WORKBENCH.md) in the story.

## The source here

The original source was never released; Cornell sealed it, and Morris never published it. What
circulated after the 1990 trial is a set of **decompilations** worked back from the captured
binary. Gene Spafford, who held the real source, said of them: "Most of the decompilations are
close, but they don't have some of the `ifdef`'d code of the original, nor do they have the
comments" ([Bugtraq, 17 October 1994](https://seclists.org/bugtraq/1994/Oct/237)). So the C here
is a faithful reconstruction of what the worm *did*, not the bytes Morris typed; the function
addresses in the comments (`/* 0x20a0 */`) are its offsets in that binary.

These nine files are from [arialdomartini/morris-worm](https://github.com/arialdomartini/morris-worm),
pulled 13 December 2026:

| File | Role |
|------|------|
| `worm.c` | `main`, the main loop, the XOR string obfuscator `XS`, and `report_breakin`, which phones home to `128.32.137.13` (ernie.berkeley.edu) one time in fifteen |
| `worm.h` | the shared types and magic numbers, the host and object structures |
| `net.c` | finds the interfaces and netmasks, seeds the list of hosts to try from the routing table and `/etc/hosts` |
| `hs.c` | host selection, and the three ways in: `rsh`/`rexec`, the `fingerd` overflow, and the `sendmail` DEBUG command |
| `cracksome.c` | the local password attack, then following `.rhosts` and `.forward` trust to the next host |
| `wormdes.c` | a fast `crypt()` of its own, so password guessing did not call the slow library one |
| `stubs.c` | placeholder stubs for `crypt`, `h_addr2host`, `h_name2host` in this reconstructed tree |
| `x8113550.c` | the bootstrap loader `l1.c` (the "grappling hook"): a 99-line C program compiled on the victim that pulls the rest of the worm across |
| `makefile` | the build order: `worm.c`, `net.c`, `hs.c`, `cracksome.c`, `stubs.c` |

## How it spread, and which of our guests it bites

Three vectors, all of them bugs the cabinet's 1988-era guests can be made to have again:

- **`fingerd`** read its request with `gets()` into a 512-byte stack buffer with no bound. The
  worm sent 536 bytes whose tail overwrote the return address and ran a few instructions that
  `exec`'d a shell back down the connection. **The shellcode was VAX machine code**, so this one
  worked on the VAX only; against a Sun-3 or a SPARCstation it just crashed `fingerd`. This is
  the famous one.
- **`sendmail`** was commonly built with `DEBUG` left on, which let a remote sender give a
  command as the recipient. The worm used it to pipe a `sh` that built and ran the grappling
  hook. Architecture-independent, so it hit VAX and Sun alike.
- **`rsh` and `rexec`** with guessed passwords: once `cracksome` found a password or a trusting
  `.rhosts`, the worm walked to that host as that user. The reason it bothered to crack
  passwords at all.

So on our network the VAX is the worm's natural host and the first to fall; the Sun-3 falls to
`sendmail` and to password-guessing from an already-infected neighbour. Our **SPARCstation runs
SunOS on SPARC, which the 1988 worm never had a payload for** — its binary was m68k and VAX. To
infect the SPARCstation the worm would need recompiling for SunOS 4 on SPARC, or it stays a
thing that sweeps the VAX and Sun-3 while the SPARCstation watches (and runs the tools to clean
up, as the real defenders did).

## What it would take to run it

The spread rides on real exploitable bugs, so "unleash the worm" is first "make the guests
vulnerable again", then "give it somewhere to go":

1. **A vulnerable `fingerd` on the VAX**: the `gets()` build, and the stack laid out so the
   537-byte request lands its return address and VAX shellcode. The emulated VAX is the project
   that brings back mimsy, brillig and gyre anyway.
2. **`sendmail` with `DEBUG` on**, on both the VAX and the Sun. SunOS 4's `sendmail` is on the
   disk; a build or a config with the debug command live is the knob.
3. **Guessable passwords and `.rhosts` trust** across the hosts, which the screen angel can seed
   per player (NEWS-WORKBENCH item 11, "the angel deals the cards") the same way it seeds the
   mystery's hosts and passwords.
4. **At least two hosts on the network** for it to jump between: the switch and a second cabinet
   (VIRTUAL-NETWORK.md milestone 2), or a VAX and a Sun-3 in one tab. One host alone just
   reinfects itself and runs `checkother`.
5. **`report_breakin`** points at `128.32.137.13`; on our network that is a name the angel owns,
   so the "phone home" becomes a clue the player can watch for, or intercept.

The 1988 bugs are documented well enough to reproduce deliberately. The authoritative analyses,
both of which walk the program subroutine by subroutine:

- Eugene Spafford, *The Internet Worm Program: An Analysis* (Purdue TR-CSD-823, 1988).
- Mark Eichin and Jon Rochlis, *With Microscope and Tweezers: An Analysis of the Internet Virus
  of November 1988* (MIT, 1989), whose appendix is a routine-by-routine reading.
- Donn Seeley, *A Tour of the Worm* (1989).

They were mirrored at `ftp://coast.cs.purdue.edu/pub/doc/morris_worm`; the papers are easy to
find today.

## Not to be confused with

Don's own [crack-ollie.ops5](../../../../../characters/don-hopkins/sources/crack-ollie.ops5.txt), the
OPS5 break-in expert system he wrote for a Maryland class, which follows the same kind of
`.rhosts` and password trust by hand. The worm and the shredder share a world; this one is
history, that one is Don's.
