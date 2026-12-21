# The ARPANET of May 1986

Mike Brescia mailed Don a table of every ARPANET line on 30 May 1986. At the time he was at BBN
(`brescia@bbnccv.arpa`) and Don was at Maryland (`don@brillig.umd.edu`). Mike's covering note:
"It lists the line number (arbitrary identifier) and then the imp at each end, along with the
modem port number at each imp." He asked for a bitmap of the map in return. (An IMP, or Interface Message Processor, was one of
the ARPANET's packet switches.)

Earlier, Mike was in MIT's Dynamic Modeling group. By Jack Haverty's account (internet-history
list, 30 July 2025), when ARPA required passwords on ITS, Mike wrote the code for MIT-DM.

## Files

| File | What |
|---|---|
| `brescia-1986-05-30.txt` | The email as received: 47 IMPs and 63 lines, with each line's number, its two ends as `NAME(imp, modem port)`, the medium (`land` or `in-house`) and the speed in kbps (50, 56, or 19.2 on one line). |
| `arpa-noc` | From the same NeWS directory: the 47 IMP names in alphabetical order, numbered 4642 to 4688. What those numbers were for is not recorded. |
| `HOSTS.TXT.19860505` | The DoD Internet Host Table of 5 May 1986, version 536, from SRI-NIC, via [ttkzw/hosts.txt](https://github.com/ttkzw/hosts.txt/blob/master/pub/hosts/19860505/HOSTS.TXT). ARPANET (net 10): the same 47 IMPs, 218 hosts and gateways. MILNET (net 26): 123 IMPs numbered up to 195, 482 hosts and gateways. |
| `web/` | Don's ARPANET Psiber Space pages, from the Wayback Machine's captures of `donhopkins.com/home/catalog/arpanet/`. Each IMP has `NAME.gif` (the IMP with its neighbours around it, and theirs around them), `NAME-i.gif`, and pages `-large`, `-small` and `-text`, plus the `index-*` pages. The pages say they were "woven by the ScriptX language and class library from Kaleida Labs". |
| `arpanet-1986.json` | The table as an arpanet-zoo network description (`networks/` format). arpanet-zoo is a simulator of the early ARPANET. It is made by `scripts/arpanet-1986.mjs`; don't edit it by hand. |

## What Don made from it

- NeWS and PSIBER. NeWS was Sun's window system, programmed in PostScript, and PSIBER
  was Don's visual debugger for it. Don ran the table through Emacs to make `arpa.map`: one
  PostScript dictionary per IMP, keyed by its neighbours' names. PSIBER replaces each neighbour's name with
  that neighbour's dictionary, so the map becomes one network of objects. The Pseudo Scientific
  Visualizer drew it as Figure 10 of the PSIBER paper, "two views of a map of the ARPAnet".
  Sources are in `PieMenus/NeWS/arpa.map`, `arpa-map.ps` and `PSIBER/*/arpa.map`.
- Web pages: ARPANET Psiber Space. There was one page per IMP, made with ScriptX: a picture
  of the IMP with its neighbours (`NAME.gif`), an image-map picture (`NAME-i.gif`), and large,
  small and text pages linking each IMP to its neighbours. They were at
  `www.art.net/~hopkins/Don/arpanet/index-large.html` and later at
  `donhopkins.com/home/catalog/arpanet/`. All 239 files are kept in `web/`.
- The cabinet. Today `characters/don-hopkins/code/psiber/maps/arpanet.yml` holds the
  adjacency from `arpa.map`, and `packages/pixie/src/psiber.ts` draws it. That import has no
  line numbers, modem ports, media or speeds; this table has all four.

This table is the example in [Files, souls and machines](https://github.com/SimHacker/moollm/blob/main/designs/DIGITAL-TOPOLOGY-REPLY.md): a plain text file that still parses forty years on.

## Why arpanet-zoo needs renumbering, and we don't

arpanet-zoo models the ARPANET of 1972–75: the logical maps of September 1973 and October 1975.
It runs BBN's IMP program 3050 of that time, whose leaders give the IMP number 6 bits, so IMPs
0–63, each with four interfaces shared between modem lines and hosts. By 1986 the IMPs were
mostly C/30s running later software, with numbers up to 126 on the ARPANET and 195 on MILNET, and
up to 15 hosts on one IMP. So in arpanet-zoo, 16 of the 47 IMPs must be renumbered, and the 1986
hosts can't all be attached. Our high-level IMPs ([ARPA-GATEWAY.md](../../ARPA-GATEWAY.md#imps-at-two-levels))
keep the real numbers and every host.

## Maryland and MILNET

MIMSY.UMD.EDU, Maryland's computer science VAX-11/785, is `26.2.0.57, 128.8.128.8`: host 2 on
MILNET IMP 57, and UMD's own network beside it. IMP 57 also served DOCKMASTER (NSA's Multics),
COINS-GATEWAY and MARYLAND-GW. The seven ARPANET-MILNET mailbridges are listed in
[ARPA-GATEWAY.md](../../ARPA-GATEWAY.md#1986-arpanet-milnet-and-the-mailbridges). MILNET's lines
are not in these sources. They need a MILNET logical map of the time.

## As an arpanet-zoo network

`node scripts/arpanet-1986.mjs` writes `arpanet-1986.json`. arpanet-zoo runs BBN's IMP 3050
program on simulated Honeywell 316s. That program allows IMP numbers 0 to 63 and five modem
lines per IMP, and numbers each IMP's lines in the order of the description's `lines` list. The
1986 network was mostly C/30 IMPs, with IMP numbers up to 126 and modem ports 0 to 6. The
converter does this:

- IMP numbers. The 31 IMPs numbered 63 or less keep their numbers. The other 16 get the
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
- Lines. Lines are listed in order of their 1986 line numbers. Each keeps the 1986 line
  number, both modem ports, the medium and the speed in `history`.
- Fit. No IMP has more than five lines. SRI2 has exactly five, which leaves room for two
  hosts.
- Live by default. The default live set is the 8 IMPs between MIT and BBN: MIT6, MIT44,
  MIT77, CCA, RCC5, BBN63, BBN82 and HARV. The other IMPs stay dark until a profile lights them.
- No hosts. `HOSTS.TXT.19860505` has them, but 15 of the 47 IMPs use more host
  ports than the IMP program has.

Checked against arpanet-zoo at `934065a`, using a copy in a scratch directory. With
`ARPA_NETWORK` naming this file, `arpa list --all` shows the 47 IMPs. `arpa gen` writes the H316
configs for the live set, and for all 47 when an overlay lights every IMP. No IMPs were run here,
because arpanet-zoo runs on Linux only.

What doesn't carry over: the speeds (the IMP times its lines at 56 kbps), the C/30's own modem
port numbers, and the in-house lines, which run like any other line.
