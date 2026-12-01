# The SPARCstation reference: MAME's SS1 running SunOS 4.1.3

The reference machine for the SPARCstation CPU ([SPARCSTATION.md](../SPARCSTATION.md)): MAME's
`sun4_60`, a SPARCstation 1, installed with SunOS 4.1.3 and OpenWindows 3 and run as the oracle
for lockstep. Like the ITS and TOPS-10 packs, the big files stay out of git. They live in a work
directory, `~/GroundUp/git/sparcstation`, and go to the VM's data disk for the web app; the
scripts that fetch, build and upload them are in the repo.

In progress. Built: the downloads with their sha1s, a MAME build with a fix to the SS1's floppy
controller, a blank disk, and the serial console driven over a socket. The SS1 boots the CD,
the disk is labeled, and the miniroot is installed on it and boots to a shell. Not yet: the
install of SunOS itself, OpenWindows, the upload.

## Downloads

`bash packages/cabinet/scripts/sparc-fetch.sh [workdir]` fetches these, checks each sha1, and
keeps what is already there and correct.

| File | From | Bytes | sha1 |
|---|---|---|---|
| `dl/SunOS-4.1.3-SPARC.iso`, the SunOS 4.1.3 (Solaris 1.1) install CD | https://dogemicrosystems.ca/pub/Sun/SunOS/SunOS%204.1.3%20SPARC%20(CD)/ | 325,693,440 | `5210fdafde1ddd8f7ab5611653e96703ee3bb7a0` |
| `dl/ss1_v2.9.tar.gz`, SS1 OpenBoot 2.9 | Craig Dewick's SunShack archive, https://archive.org/details/sunshack_bootroms | 116,842 | `a45c90b8e0f8f55c049adc20f21d289111b2fe9b` |
| `dl/ss2_v2.9.tar.gz`, SS2 OpenBoot 2.9 | the same | 108,324 | `69344dd5ea9e5e0e2e87773f9974d5297fbaeac2` |
| `roms/bwtwo.zip`, the bwtwo frame buffer's FCode PROM | https://archive.org/download/roms-0.230_202104/bwtwo.zip | 2,396 | `1226f7e8b677085a708d07623063b6315877f4fd` |

The PROMs are unpacked to `roms/sun4_300/ss1v29.rom` and `ss2-29.rom`, the names and sha1s MAME
0.289 declares in `src/mame/sun/sun4.cpp` (`5e95835f…` and `ef26afaf…`). `sun4_60` and `sun4_75`
are clones of `sun4_300`, so MAME looks for them under that name. `mame -verifyroms sun4_60`
says the set is good. The SS2 set also lists OpenBoot 2.2 (`525-1107-06.rom`), which SunShack
lacks, so the SS2 runs with `-bios v29`.

The install manual, *Solaris 1.1.1: SunOS 4.1.3_U1 and OpenWindows 3.0_U1 System Installation*
(801-5127-10, 1993), is at https://dogemicrosystems.ca/pub/Sun/docs/.

## The work directory

```
dl/         the CD and the PROM tarballs
roms/       what MAME's -rompath reads
disks/      sunos413.hd, the raw 2 GiB disk; sparse, so a blank one takes no space
nvram/      the SS1's NVRAM as MAME saves it
console.log everything ttya printed, appended
console.in  a FIFO: what is written to it is typed at ttya
mame.ini    window 1, maximize 0
```

MAME on macOS starts full screen on a Space of its own and takes the keyboard, even with
`-video none`. MAME reads `mame.ini` from the directory it runs in, so the one in the work dir
keeps every run started there in a window. `sunconsole.py` also passes `-window -nomaximize`,
and for a run with no frame buffer it adds `-keyboardprovider none -mouseprovider none`.

MAME 0.289 from Homebrew has no `chdman`, and MAME reads raw `.hd` images, so the disk is raw:
`truncate -s 2147483648 disks/sunos413.hd`. A raw disk is also what our own emulator and the
upload read, with nothing to extract.

## MAME, built with a fix

`bash packages/cabinet/scripts/sparc-build-mame.sh [workdir]` clones MAME into
`<workdir>/mame-src` (1.1 GB, shallow), checks out master as of 2026-11-30 (`0082875b`), applies
[`mame-sun4c-82072.patch`](mame-sun4c-82072.patch), and builds only the Sun-4 driver, as
`mame-src/sun` (77 MB, about a minute and a half on this Mac). `sunconsole.py` runs that binary
when it exists, `SPARC_MAME` if set, and `mame` from the PATH otherwise.

Without the patch, MAME 0.289 and master both stop the SS1 after "Starting real time clock...".
The PC stays at `ffea7d50`, a PROM loop that reads a byte at virtual `ffee8000` until bit 7 is
set. A Lua read tap on the `type1` bus showed the address is physical `07200000`, the floppy
controller's main status register, and bit 7 is RQM, ready for a command byte. MAME emulates the
SS1's Intel 82072 with its 82077AA model. The 82077 has a Digital Output Register, starts with it
0, which holds the chip in reset, and reads its status as 0 until bit 2 of the DOR is set. The
82072 has no DOR, so its PROM never writes one. The patch sets DOR bit 2 the first time the PROM
touches the 82072's registers (offsets 0 and 1), leaving the 82077 registers the SS2 uses alone.
With it the PROM probes the SBus and comes up. MAME 0.224 got past this point (MAME Testers report
07753), so this is a later regression in the floppy controller code.

The fix to SPARC's `ble` and `bg` conditions (`0883f740c5`, August 2026), which 0.289 lacks, was
the first suspect; master has it and stopped in the same place.

## The console

[`sunconsole.py`](sunconsole.py) runs the SS1 with no frame buffer and no keyboard, so OpenBoot
and SunOS use ttya. MAME's null modem carries ttya to a TCP socket the script listens on (MAME
connects to it), unthrottled: the first boot ran at 613% of a real SS1.

```
python3 sunconsole.py serve --cdrom &       # MAME with the CD on SCSI id 6
python3 sunconsole.py wait 'ok'             # until the log ends with the prompt
python3 sunconsole.py type 'boot cdrom'
python3 sunconsole.py tail 40
python3 sunconsole.py stop
```

`--fb` puts a bwtwo in slot 1 with a keyboard and a window, for OpenWindows. MAME without a
window can ignore SIGTERM; `stop` sends SIGKILL after three seconds.

The disk is on SCSI target 3, where an SS1's root disk is: SunOS calls it `sd0` and the PROM's
default boot device is `sd@3,0`. (MAME's default puts it on target 0, which SunOS calls `sd3`.)
SunOS runs ttya at 7 bits with even parity, so bit 7 of what it prints is the parity bit;
`console.log` keeps the bytes as they came and `tail` and `wait` drop bit 7.

## The install so far

With no keyboard, PROM 2.9 starts in the old monitor (`>`). `n` gives the `ok` prompt, and
`boot cdrom` boots `/sbus/esp@0,800000/sd@6,0:c` (the old `b sd(0,6,2)` form is refused). The
CD's MUNIX kernel asks "1 - install SunOS mini-root"; 1, then "1 - yes, run format", `type` 12
(`SUN2.1G`: 2733 cylinders and 2 alternates, 19 heads, 80 sectors, 4,157,200 blocks, which fits
in the 4,194,304-block disk), `partition`, `label`, `y`, `quit`, `quit`. Its stock table,
`SUN2.1G_PREINSTALL`:

| Partition | Cylinders | Blocks | For |
|---|---|---|---|
| a | 0 to 40 | 62,320 | root |
| b | 41 to 170 | 197,600 | swap, and the miniroot while installing |
| c | all | 4,154,160 | the whole disk |
| g | 171 to 1451 | 1,947,120 | /usr |
| h | 1452 to 2732 | 1,947,120 | /home |

The miniroot is copied from CD partition 2 to `sd0b`; choice 1 reboots into it, and it comes up
as "SunOS Release 4.1.3 (MINIROOT)" with `root on sd0b` and a `#` prompt. The whole run so far is
a few minutes of wall time.

## The install, as reported for MAME's SS1

From a 2025 report of SunOS 4.1.2 on `sun4_60`: `b cdrom`, install the miniroot; `format` with
type 10 (Sun 1.3GB), partition table SUN1.3G_PREINSTALL, label; boot the miniroot; `suninstall`.
It said OpenWindows and networking did not work. A sun-managers answer of 1993 for `openwin`
failing on SunOS 4.1.3 is `ldconfig` with the SunView_Users package installed. Both are to be
tried here.

## To check

- The IDPROM is blank (serial 16777215, Ethernet `ff:ff:ff:ff:ff:ff`, host ID `ffffffff`), and the
  PROM's Ethernet loopback test fails. A host ID may matter to licensed software; an IDPROM image
  can go in the NVRAM file.
- Whether `suninstall` runs on the serial console, or the install has to be done by hand from the
  miniroot's shell (newfs, then the CD's tar files), which a script can also do.
- OpenWindows on the bwtwo, with and without the `ldconfig` fix.

## Serving

`bash packages/cabinet/scripts/sparc-packs-upload.sh [workdir]` puts `disks/sunos413.hd` and the
SS1 PROM in `/data/releases/hyperties/packs/sparcstation/` on the VM, as the ITS and TOPS-10 scripts
do, so every release serves them at `/packs/sparcstation/`. The dev server gets a `SPARC_PACKS`
entry in `apps/ties/vite.config.js` when a page reads them; none does yet.
