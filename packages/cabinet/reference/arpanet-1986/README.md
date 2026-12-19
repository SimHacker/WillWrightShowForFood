# The ARPANET of May 1986

Mike Brescia mailed Don a table of every ARPANET line on 30 May 1986. At the time he was at BBN
(`brescia@bbnccv.arpa`) and Don was at Maryland (`don@brillig.umd.edu`). Mike's covering note:
"It lists the line number (arbitrary identifier) and then the imp at each end, along with the
modem port number at each imp." He asked for a bitmap of the map in return.

Earlier, Mike was in MIT's Dynamic Modeling group. By Jack Haverty's account (internet-history
list, 30 July 2025), when ARPA required passwords on ITS, Mike wrote the code for MIT-DM.

## Files

| File | What |
|---|---|
| `brescia-1986-05-30.txt` | The email as received: 47 IMPs and 63 lines, with each line's number, its two ends as `NAME(imp, modem port)`, the medium (`land` or `in-house`) and the speed in kbps (50, 56, or 19.2 on one line). |
| `arpa-noc` | From the same NeWS directory: the 47 IMP names in alphabetical order, numbered 4642 to 4688. What those numbers were for is not recorded. |
| `arpanet-1986.json` | The table as an arpanet-zoo network description (`networks/` format). It is made by `scripts/arpanet-1986.mjs`; don't edit it by hand. |

## What Don made from it

- **NeWS and PSIBER.** Don ran the table through Emacs to make `arpa.map`: one PostScript
  dictionary per IMP, keyed by its neighbours' names. PSIBER replaces each neighbour's name with
  that neighbour's dictionary, so the map becomes one network of objects. The Pseudo Scientific
  Visualizer drew it as Figure 10 of the PSIBER paper, "two views of a map of the ARPAnet".
  Sources are in `PieMenus/NeWS/arpa.map`, `arpa-map.ps` and `PSIBER/*/arpa.map`.
- **Web pages.** There was one page per IMP: a picture (`NAME.gif`), an image-map picture
  (`NAME-i.gif`), and large, small and text pages. The pages were at
  `www.art.net/~hopkins/Don/arpanet/index-large.html` and later at
  `donhopkins.com/home/catalog/arpanet/`. The Wayback Machine has all 47 IMPs and the index. The
  image maps no longer work, but the text links do.
- **ScriptX.** The same pages were rendered in ScriptX.
- **The cabinet.** Today `characters/don-hopkins/code/psiber/maps/arpanet.yml` holds the
  adjacency from `arpa.map`, and `packages/pixie/src/psiber.ts` draws it. That import has no
  line numbers, modem ports, media or speeds; this table has all four.

## As an arpanet-zoo network

`node scripts/arpanet-1986.mjs` writes `arpanet-1986.json`. arpanet-zoo runs BBN's IMP 3050
program on simulated Honeywell 316s. That program allows IMP numbers 0 to 63 and five modem
lines per IMP, and numbers each IMP's lines in the order of the description's `lines` list. The
1986 network was mostly C/30 IMPs, with IMP numbers up to 126 and modem ports 0 to 6. The
converter does this:

- **IMP numbers.** The 31 IMPs numbered 63 or less keep their numbers. The other 16 get the
  lowest free numbers:

  | IMP | 1986 number | Number here |
  |---|---|---|
  | LBL2 | 68 | 8 |
  | MIT77 | 77 | 13 |
  | BERK | 78 | 16 |
  | DEC | 79 | 17 |
  | SAC | 80 | 18 |
  | BBN82 | 82 | 19 |
  | COLUM | 89 | 21 |
  | WASH | 91 | 24 |
  | WISC | 94 | 26 |
  | UDEL | 96 | 29 |
  | BRX25 | 99 | 30 |
  | SR107 | 107 | 33 |
  | MTR2 | 111 | 34 |
  | ARADC | 119 | 35 |
  | US121 | 121 | 36 |
  | NSA2 | 126 | 39 |

  Each IMP keeps its 1986 name and number in `history`.
- **Lines.** Lines are listed in order of their 1986 line numbers. Each keeps the 1986 line
  number, both modem ports, the medium and the speed in `history`.
- **Fit.** No IMP has more than five lines. SRI2 has exactly five, which leaves room for two
  hosts.
- **Live by default.** The default live set is the 8 IMPs between MIT and BBN: MIT6, MIT44,
  MIT77, CCA, RCC5, BBN63, BBN82 and HARV. The other IMPs stay dark until a profile lights them.
- **No hosts yet.** The 1986 hosts are not in this file; they would come from a HOSTS.TXT of the
  time.

Checked against arpanet-zoo at `934065a`, using a copy in a scratch directory. With
`ARPA_NETWORK` naming this file, `arpa list --all` shows the 47 IMPs. `arpa gen` writes the H316
configs for the live set, and for all 47 when an overlay lights every IMP. No IMPs were run here,
because arpanet-zoo runs on Linux only.

What doesn't carry over: the speeds (the IMP times its lines at 56 kbps), the C/30's own modem
port numbers, and the in-house lines, which run like any other line.
