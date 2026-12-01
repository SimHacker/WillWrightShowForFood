# The SPARCstation reference: MAME's SS1 running SunOS 4.1.3

The reference machine for the SPARCstation CPU ([SPARCSTATION.md](../SPARCSTATION.md)): MAME's
`sun4_60`, a SPARCstation 1, installed with SunOS 4.1.3 and OpenWindows 3 and run as the oracle
for lockstep. Like the ITS and TOPS-10 packs, the big files stay out of git. They live in a work
directory, `~/GroundUp/git/sparcstation`, and go to the VM's data disk for the web app; the
scripts that fetch, build and upload them are in the repo.

In progress. Built: the downloads with their sha1s, MAME 0.289 checking the PROMs, a blank disk,
and the serial console driven over a socket. Not yet: the install, OpenWindows, the upload.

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
```

MAME 0.289 from Homebrew has no `chdman`, and MAME reads raw `.hd` images, so the disk is raw:
`truncate -s 2147483648 disks/sunos413.hd`. A raw disk is also what our own emulator and the
upload read, with nothing to extract.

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

## The install, as reported for MAME's SS1

From a 2025 report of SunOS 4.1.2 on `sun4_60`: `b cdrom`, install the miniroot; `format` with
type 10 (Sun 1.3GB), partition table SUN1.3G_PREINSTALL, label; boot the miniroot; `suninstall`.
It said OpenWindows and networking did not work. A sun-managers answer of 1993 for `openwin`
failing on SunOS 4.1.3 is `ldconfig` with the SunView_Users package installed. Both are to be
tried here.

## To check

- **The first boot stops after "Starting real time clock...".** With a fresh NVRAM OpenBoot says it
  set `diag-switch?` to true, and prints nothing after that, on both runs so far. Next: let it run
  longer (diagnostics test all of memory), then try a keyboard and a frame buffer to see whether it
  is waiting for one.
- Whether `suninstall` runs on the serial console, or the install has to be done by hand from the
  miniroot's shell (newfs, then the CD's tar files), which a script can also do.
- OpenWindows on the bwtwo, with and without the `ldconfig` fix.

## Serving

`bash packages/cabinet/scripts/sparc-packs-upload.sh [workdir]` puts `disks/sunos413.hd` and the
SS1 PROM in `/data/releases/hyperties/packs/sparcstation/` on the VM, as the ITS and TOPS-10 scripts
do, so every release serves them at `/packs/sparcstation/`. The dev server gets a `SPARC_PACKS`
entry in `apps/ties/vite.config.js` when a page reads them; none does yet.
