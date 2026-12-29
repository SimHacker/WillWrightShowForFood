# The SPARCstation reference: MAME's SS1 running SunOS 4.1.3

The reference machine for the SPARCstation CPU ([SPARCSTATION.md](../SPARCSTATION.md)): MAME's
`sun4_60`, a SPARCstation 1, installed with SunOS 4.1.3 and OpenWindows 3 and run as the oracle
for lockstep. Like the ITS and TOPS-10 packs, the big files stay out of git. They live in a work
directory, `~/GroundUp/git/sparcstation`, and go to the VM's data disk for the web app; the
scripts that fetch, build and upload them are in the repo.

For a map of the whole SPARC and NeWS work, from the emulator to the deploy, start with
[WORK-CONTEXT.md](WORK-CONTEXT.md). For the history of NeWS itself, the people and the
ideas, [NEWS-HISTORY.md](NEWS-HISTORY.md); for X11 and window managers, owm among them,
[X11-AND-WINDOW-MANAGERS.md](X11-AND-WINDOW-MANAGERS.md).

In progress. Built: the downloads with their sha1s, a MAME build with fixes to the SS1's floppy
controller and the cgthree's color map, and the serial console driven over a socket. SunOS 4.1.3
is installed on the disk and boots multi-user, and OpenWindows 3 runs on a bwtwo and, in color,
on a cgthree. SimCity's HyperLook Edition runs on it in demo mode. Solaris 2.1 is installed on a
second disk, boots multi-user, and runs OpenWindows 3.1 on the cgthree. Not yet: OpenWindows on the TurboGX, a script for the SunOS install. The
upload is `sparc-packs-upload.sh` (Serving, below).

## Downloads

`bash packages/cabinet/scripts/sparc-fetch.sh [workdir]` fetches these, checks each sha1, and
keeps what is already there and correct.

| File | From | Bytes | sha1 |
|---|---|---|---|
| `dl/SunOS-4.1.3-SPARC.iso`, the SunOS 4.1.3 (Solaris 1.1) install CD | https://dogemicrosystems.ca/pub/Sun/SunOS/SunOS%204.1.3%20SPARC%20(CD)/ | 325,693,440 | `5210fdafde1ddd8f7ab5611653e96703ee3bb7a0` |
| `dl/ss1_v2.9.tar.gz`, SS1 OpenBoot 2.9 | Craig Dewick's SunShack archive, https://archive.org/details/sunshack_bootroms | 116,842 | `a45c90b8e0f8f55c049adc20f21d289111b2fe9b` |
| `dl/ss2_v2.9.tar.gz`, SS2 OpenBoot 2.9 | the same | 108,324 | `69344dd5ea9e5e0e2e87773f9974d5297fbaeac2` |
| `roms/bwtwo.zip`, the bwtwo frame buffer's FCode PROM | https://archive.org/download/roms-0.230_202104/bwtwo.zip | 2,396 | `1226f7e8b677085a708d07623063b6315877f4fd` |
| `roms/cgthree.zip`, the cgthree's | https://archive.org/download/roms-0.230_202104/cgthree.zip | 1,224 | `7006f63af13f19addc82001f9b36dc298368955e` |
| `roms/turbogx.zip`, the TurboGX's (a cgsix) | https://archive.org/download/roms-0.230_202104/turbogx.zip | 11,121 | `28cebbed9554d0d3809a0649ba451c1ab79a24e6` |
| `dl/Solaris-2.1-SPARC-704-3176-10.iso`, Solaris 2.1 (SunOS 5.1), with OpenWindows 3.1 | https://ftp.zx.net.nz/pub/Media/Sun/704-3176-10.iso | 298,168,320 | `f38ca8a6871d1bbd203baff3ec3d4e4e5a6fe65c` |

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
            sunos413-installed.hd, a clone of it just after the install
nvram/      the SS1's NVRAM as MAME saves it
mame-src/   MAME's source and the build, mame-src/sun
snap/       screenshots from sunconsole.py snap
control.cmd what control.lua reads, written by stop and snap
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
[`mame-sun4c.patch`](mame-sun4c.patch) and
[`mame-cgthree-cmap.patch`](mame-cgthree-cmap.patch), and builds only the Sun-4 driver, as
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

The same patch takes the 82077's registers at offsets 2 to 7 away from the machines with an
82072, which have none there. Solaris 2.1 tells the two chips apart by writing 0 and then `aa`
at offset 2 and reading it back. In MAME the 0 went to the 82077's DOR and put the chip in reset;
the next access at offset 0 took it out again, and the interrupt the chip raises after a reset
reached the CPU (level 11) before Solaris had a floppy driver. Solaris printed "level 11 iobus
interrupt not serviced" and panicked ("recursive mutex_enter"). With nothing at offsets 2 to 7 it
boots to the installer. The SS2, IPX and ELC configurations set `m_fdc_82077` and keep the
registers.

The fix to SPARC's `ble` and `bg` conditions (`0883f740c5`, August 2026), which 0.289 lacks, was
the first suspect; master has it and stopped in the same place.

On the cgthree, OpenWindows came up in the colors the PROM had left in the Bt458 RAMDAC (red
windows on a blue desktop). A trace of the RAMDAC writes found 48, all from the PROM at boot.
SunOS's cgthree driver loads the color map in the vertical retrace interrupt, which it turns on
through the board's fbcontrol registers at `0x400010` (control, with interrupt enable `0x80`) and
`0x400011` (status, with interrupt pending `0x80`, cleared by a write). MAME did not map them, so
the interrupt never came. With them mapped and the interrupt raised at vblank on SBus level 5,
the kernel writes the map, and its writes showed a second problem: it writes the color data a
32-bit word at a time, four bytes of the R, G, B sequence in one store, where MAME took only the
top byte. The patch splits each store into its bytes, most significant first, and OpenWindows has
its own colors (a teal workspace and grey windows).

## The console

[`sunconsole.py`](sunconsole.py) runs the SS1 with no frame buffer and no keyboard, so OpenBoot
and SunOS use ttya. MAME's null modem carries ttya to a TCP socket the script listens on (MAME
connects to it), unthrottled: the first boot ran at 613% of a real SS1.

```
python3 sunconsole.py serve --cdrom &       # MAME with the CD on SCSI id 6
python3 sunconsole.py wait 'ok'             # until the log ends with the prompt
python3 sunconsole.py type 'boot cdrom'
python3 sunconsole.py tail 40
python3 sunconsole.py run 'ls /'            # type a command, print its output up to '# '
python3 sunconsole.py stop
```

`screen` replays the log through `pyte` (`pip install pyte`) and prints the 80 by 24 screen a
VT100 would show, for full-screen programs. `serve --ram 32m` sets the RAM (4m to 64m, 16m if
not given), and `SPARC_LUA=<file>` has `control.lua` run one more Lua script, such as a tap.
`run` takes `--prompt` for other prompts (`ok`, `ss1# `). A line typed at SunOS can be at most
255 characters, so long loops go one command per `run`; `type` and `run` read `\n` and `\r` as
escapes.

MAME saves the NVRAM file (the PROM's settings and the clock) only when it exits cleanly, and
without a window it ignores SIGTERM. So `serve` loads [`control.lua`](control.lua), and `stop`
writes `exit` to `<workdir>/control.cmd`, which it reads; only if MAME is still running ten
seconds later does `stop` kill it, which loses the NVRAM. `snap` writes `snap`, which saves a
screenshot of the frame buffer in `<workdir>/snap`.

`--fb` puts a bwtwo in slot 1, or `--fb cgthree`, `--fb turbogx` or `--fb turbogxp` a color
card, with MAME's Sun Type 5 keyboard and mouse taking the Mac's keyboard and mouse while the
window has focus (`-mouse`). The Mac's left, right and middle buttons are the Sun's left, right
and middle: SELECT, MENU and ADJUST in OPEN LOOK. Without `-noui_mouse`, which `serve` passes,
MAME's own interface takes the left button and only the right one reaches the Sun. The PROM and
SunOS then use the screen
as the console, and ttya has its own login (turned on in `/etc/ttytab`), which `sunconsole.py`
still drives. In the window every key goes to the Sun; Forward Delete (Fn-Delete) is MAME's key
for getting its own controls back.

With `--fb` the machine runs at its real speed (`--fast` for as fast as the Mac can). Sun
keyboards do not repeat keys themselves; SunOS and Solaris repeat a held key on timeouts in
emulated time, so unthrottled, keys repeated several times too fast. The Mac's Delete key is
the Sun's BackSpace, ^H; Solaris's erase character is DEL until `stty erase '^H'`.

MAME shows "There are known problems with this system ... THIS SYSTEM DOESN'T WORK" at every
start and waits, paused, for a key in its window. A machine that does not work is a severe
warning, which `skip_warnings` does not skip. A start that prints nothing on ttya and leaves
MAME idle is waiting there.

`--hd2 FILE` puts a second disk on SCSI target 1. MAME then numbers the disks in target order, so
the one on target 3 is `-hard2`.

`--log` passes `-log`, which writes MAME's `error.log`. Never with the TurboGX: its driver logs
every register access, and the log reached 3.3 GB in a few minutes.

The disk is on SCSI target 3, where an SS1's root disk is: SunOS calls it `sd0` and the PROM's
default boot device is `sd@3,0`. (MAME's default puts it on target 0, which SunOS calls `sd3`.)
SunOS runs ttya at 7 bits with even parity, so bit 7 of what it prints is the parity bit;
`console.log` keeps the bytes as they came and `tail` and `wait` drop bit 7.

## The install

### The miniroot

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
as "SunOS Release 4.1.3 (MINIROOT)" with `root on sd0b` and a `#` prompt.

### SunOS, by hand from the miniroot

`suninstall` is a full-screen forms program, so the install was done from the miniroot's shell
instead, which `sunconsole.py run` can repeat. The CD's partition 0 is ISO 9660 (bsdtar on the Mac
lists it: `tar -tvf SunOS-4.1.3-SPARC.iso`), and each install category on it is a tar file, named
in `export/exec/kvm/sun4c_sunos_4_1_3/xdrtoc`. The root tar unpacks in `/`, `kvm` and `sys` in
`/usr/kvm`, and the rest in `/usr`. In the miniroot:

```
newfs /dev/rsd0a; newfs /dev/rsd0g; newfs /dev/rsd0h
mount /dev/sd0a /a; mkdir /a/usr; mount /dev/sd0g /a/usr
mkdir /cdrom; mount -r -t hsfs /dev/sr0 /cdrom
cd /a; tar xpf /cdrom/export/exec/proto_root_sunos_4_1_3
cd /a/usr; tar xpf /cdrom/export/exec/sun4_sunos_4_1_3/usr
mkdir /a/usr/kvm; cd /a/usr/kvm
tar xpf /cdrom/export/exec/kvm/sun4c_sunos_4_1_3/kvm
tar xpf /cdrom/export/exec/kvm/sun4c_sunos_4_1_3/sys
cd /a/usr; tar xpf /cdrom/export/exec/sun4_sunos_4_1_3/<category>    (each, below)
cd /a/usr; tar xpf /cdrom/export/share/sunos_4_1_3/manual
cd /a/usr; cp bin/hostname bin/sh etc/ifconfig etc/init etc/mount etc/intr etc/hostconfig /a/sbin
cp /a/usr/kvm/stand/vmunix /a/usr/kvm/stand/kadb /a; cp /a/usr/kvm/stand/boot.sun4c /a/boot
cd /a/dev; sh MAKEDEV std pty0 pty1 pty2 win0 win1 win2 sd0 sd1 sd2 sd3 sr0 st0 fd0 bwtwo0 cgthree0 cgsix0 audio
cd /a/usr/kvm/mdec; ./installboot -vlt /a/boot bootsd /dev/rsd0a
```

The categories: install, networking, shlib_custom, security, tli, uucp, system_v, text,
debugging, sunview_users, sunview_programmers, sunview_demo, openwindows_users,
openwindows_fonts, openwindows_demo, openwindows_programmers, graphics, demo and games; left out
are versatec, user_diag and rfs. The `/sbin` copies are the list in the installer's own
`/usr/etc/install/install.bin`. The root tar's `fstab` is a diskless client's, so it is replaced:

```
/dev/sd0a / 4.2 rw 1 1
/dev/sd0g /usr 4.2 rw 1 2
/dev/sd0h /home 4.2 rw 1 3
```

`/etc/hostname.le0` says `ss1` and `/etc/hosts` has `192.168.60.2 ss1`; with no hostname,
`rc.boot` retries network configuration forever. Root has no password. Then `umount`, `fsck -p`,
`reboot`, and at the PROM `setenv diag-switch? false`: with it true the PROM boots from the
network first.

The unpacking takes about two and a half minutes of wall time, and the whole install from a blank
disk about fifteen. SunOS comes up multi-user ("SunOS Release 4.1.3 (GENERIC) #3", `ss1 login:`)
with 3 MB used on `/` and 146 MB on `/usr`. `disks/sunos413-installed.hd` is a copy of the disk at
that point, made with `cp -c` (an APFS clone, which takes no space until one of them changes).

### OpenWindows

As root on ttya, with the bwtwo in (`serve --fb`): `ldconfig`, then
`setenv OPENWINHOME /usr/openwin; /usr/openwin/bin/openwin`. `xnews`, `olwm` and a `cmdtool` start,
about 20 seconds after the command, and nothing is printed. Whether the 1993 `ldconfig` fix was
needed is not known: `ldconfig` was run first. To start it from ttya and keep the shell,
`(/usr/openwin/bin/openwin >& /tmp/openwin.log &)`. The Workspace menu's Demos, the Help Viewer
and the TNT demos run, on the bwtwo and on the cgthree.

On the TurboGX, `xnews` starts and never draws: it loops reading and writing the cgsix's MISC
register. Not yet looked into.

### SimCity, HyperLook Edition

Unix SimCity HyperLook Edition 1.0 (DUX Software, 1992) needs SunOS 4.1, OpenWindows 3.0, an
8-bit color screen and System V shared memory, which the GENERIC kernel has (`ipcs` lists it).
It comes with the HyperLook 1.5 runtime. Don's copies on the Mac:

| File | Bytes | sha1 | |
|---|---|---|---|
| `~/GroundUp/Code/Micropolis/Private/SimCity.tar.Z` | 1,394,513 | `d5695f9701861a9cf05f36a52cb2b0916dd2dbc5` | good; the same as tenox's `SimCity.tar.lz` |
| `~/GroundUp/Code/Micropolis/Micropolis/notes/HyperLookSimCity/SimCity.tar.Z` | 1,394,513 | `795b1b063e7c61f4b547c959876c9abf783ec966` | damaged |
| `~/GroundUp/Code/Micropolis/Micropolis/notes/HyperLookSimCity/HyperLook-runtime.tar.Z` | 689,395 | `2ce9960079ed5366fd5587ac17e692c5fcbf17f9` | good |
| `~/GroundUp/Code/Turing ftp/SimCity.tar.Z` | 1,323,823 | | another build: 145 entries, not 164 |

The damaged copy is the one the Wayback Machine has from `catalog.com/hopkins/hyperlook/` (2000).
It differs from the good one in four bytes, 732,257 to 732,260, two 16-bit LZW codes; `zcat`
stops 1.4 MB in, inside `Resources/SimCity_elmd`, the Elan license daemon. Before the good copy
turned up, those codes were rebuilt from the daemon's code: the two words are
`ld [%fp-552],%o4` (the `st_mtime` of a `stat("/tmp")`) and `sethi %hi(0x93800),%l0`, and the
good copy agrees except for one byte of the constant, which the stream does not determine.
0x93a80 is 604,800 seconds: the daemon says "License denied" if `/tmp` was modified more than a
week after the time it read.

`dl/hyperlook-simcity/` keeps the three archives, and `dl/simcity-hyperlook.iso` is an ISO 9660
image (`hdiutil makehybrid -iso`) of the two tars, uncompressed, as `SIMCITY.TAR` and
`HLRT15.TAR`; SunOS's `hsfs` shows them as `simcity.tar` and `hlrt15.tar`. With the machine
served with `--cdrom simcity-hyperlook.iso`, as root on ttya:

```
mount -r -t hsfs /dev/sr0 /cdrom
cd /home; tar xf /cdrom/simcity.tar; tar xf /cdrom/hlrt15.tar
chown -R root.staff /home/SimCity /home/HyperLook1.5-runtime
cd /home/SimCity; (echo;echo;echo;echo;echo) | ./InstallSimCity
```

`InstallSimCity`'s five defaults fit: `/home/SimCity`, `/home/HyperLook1.5-runtime`,
`/home/SimCity/Resources/Keys`, `/tmp` for the shared memory images and `ss1` as the license
server. It writes `SimCity`, `GetKey`, `SimCity.NewCity`, `SimCity.GenerateCity` and the eight
`Scenario.*` scripts. With OpenWindows up, from ttya:

```
setenv DISPLAY unix:0; cd /home/SimCity; (./SimCity >& /tmp/simcity.log &)
```

`sim` writes its effects to `/dev/audio`, which is the AMD 79C30. The page plays that once the
screen has been clicked. The script starts `SimCity_elmd` and then `sim`, which says "Network license key missing.
Running in demo mode..." and opens the "Welcome To SimCity" window and the HyperLook Edition's
scenario chooser. Demo mode lasts five minutes and cannot save. A key is either node locked, ten
characters in `Resources/Passwords` for the `hostid` (`51000001`, the IDPROM the page writes), or a
floating license through `SimCity_elmadmin`. `~/GroundUp/Code/SimCityKeyGen` makes keys for the
later SimCity (from a type, host, name and email), not these.

The clock said 1 January 1970; `date 9212012200` set it to 1 December 1992, 22:00.

## Solaris 2.1

A second SS1 with its own work directory, `~/GroundUp/git/sparcstation/solaris21`, so it can run
beside the SunOS one: `roms`, `dl` and `mame-src` are links to the main work dir, and it has its
own `nvram/`, `disks/solaris21.hd` (raw, 2 GiB, blank) and `mame.ini`. `sunconsole.py` takes the
directory from `SPARC_WORK` and the port from `SPARC_PORT`:

```
export SPARC_WORK=~/GroundUp/git/sparcstation/solaris21 SPARC_PORT=2351
python3 sunconsole.py serve --cdrom Solaris-2.1-SPARC-704-3176-10.iso \
    --hd $SPARC_WORK/disks/solaris21.hd --ram 32m &
python3 sunconsole.py screen       # the installer is full screen; this shows it as a VT100 would
```

With 32 MB and the floppy fix, `boot cdrom` boots "SunOS Release 5.1 Version Generic [UNIX(R)
System V Release 4.0]" from the CD's partition 2, and its installer runs on ttya. The questions:
terminal type 3 (VT100); hostname `sol21`; no network; region Europe, time zone Middle Europe
(MET); the date it offers, 10 November 1992, 21:26. The lists move with Ctrl-N and Return, and
Return steps through the date's fields. The disk has to be labelled first: Quick Install on the
blank disk says there is not enough space. `d` at the main menu gives a shell, where `format`,
disk 0, type 12 (`SUN2.1G`), `label`, `y`, `quit`; then `suninstall`. Standalone Quick Install
then loads the End-User cluster: `/` 14 MB, swap 64 MB, `/opt` 9 MB, `/usr` 106 MB and
`/export/home` 1833 MB. [`solaris21-install.py`](solaris21-install.py) gives these answers from
the PROM's `>` to the start of the installation, in about a minute and a half.

The installation first stopped after making the file systems. A tap on the ESP's command
register ([`debug/sctap.lua`](debug/sctap.lua), loaded with `SPARC_LUA`) and a print of each
command at the SCSI target showed every command, to the disk and to the CD, taking 60 seconds:
the target took it and the CPU got no interrupt until Solaris's timeout ran out. On the sun4c the
ESP's interrupt goes through the DMA chip, which passes it on while its INT_EN bit is set.
Solaris sets INT_EN with the ESP's interrupt already pending, and MAME's DMA control register
write did not look at the interrupt again; `mame-sun4c.patch` makes it. With that the 39
packages install in a few minutes, and the root password question comes after the first boot
from the disk (Return, twice, for none). Then "The system is ready" and `sol21 console login:`.
`uname -a` says `SunOS sol21 5.1 Generic sun4c sparc`; 9 MB of `/` and 82 MB of `/usr` are used.
`/usr/openwin/bin/xnews` is there (2.6 MB, 10 November 1992) with `/usr/openwin/etc/NeWS`.
`disks/solaris21-installed.hd` is an APFS clone of the disk at that point.

With a frame buffer (`--fb cgthree`) the console and its login are on the screen, and ttya has
no login: Solaris has no getty on it until one is added with `pmadm`. `sunconsole.py key 'text'`
types on the emulated keyboard instead, through `control.lua` and MAME's natural keyboard (Return
at the end unless `--raw`), and `snap` shows the result. Keys pressed in the MAME window at the
same time garble it.

Installed with no frame buffer, Solaris has no `/dev/fb`, and `openwin` stops with "xnews:
Error: Illegal framebuffer name (/dev/fb)"; the `cgthree` driver is loaded but has no device node.
`init 0`, then `boot -r` at `ok`, reconfigures `/devices` and `/dev`, and `/dev/fb` links to
`/devices/sbus@1,f8000000/cgthree@1,0:cgthree0`. Then, as root (whose shell is `sh`):

```
OPENWINHOME=/usr/openwin; export OPENWINHOME; /usr/openwin/bin/openwin
```

OpenWindows 3.1 comes up in color: the console `cmdtool`, File Manager V3.1 and Help Viewer 1.1.
`xnews`'s usage message lists `-init "NeWS code"`, and it says it was "built by root@greendoor on:
Mon Nov 9 12:32:06 PST 1992".

[`debug/fdtap.lua`](debug/fdtap.lua) is the tap on the floppy controller that found the panic.

## The install, as reported for MAME's SS1

From a 2025 report of SunOS 4.1.2 on `sun4_60`: `b cdrom`, install the miniroot; `format` with
type 10 (Sun 1.3GB), partition table SUN1.3G_PREINSTALL, label; boot the miniroot; `suninstall`.
It said OpenWindows and networking did not work. A sun-managers answer of 1993 for `openwin`
failing on SunOS 4.1.3 is `ldconfig` with the SunView_Users package installed.

## To check

- The IDPROM in both NVRAM files, and any blank one the emulator is handed, is a SPARCstation 1:
  serial 1, Ethernet `8:0:20:0:0:1`, host id `51000001`. A snapshot saved before that still has
  the old bytes in its picture of the boot log. The PROM's Ethernet loopback test has not been
  re-run.
- The clock the PROM reads is the computer's current time, on the page and in `sparc-prom.mjs`.
  A running SunOS keeps the time it had when the snapshot was taken until something sets it.
  The benchmark stays on 1 January 1992 so its numbers stay comparable.
- A SimCity key for the HyperLook Edition: the node key check in `Resources/sim`, now for host id
  `51000001`. Without one it runs in demo mode.
- Networking beyond the router: `le0` comes up as `8:0:20:0:0:1`, `192.168.60.2`, and
  `ping 192.168.60.1` gets the cabinet's adapter, which answers nothing else yet
  ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)). An older snapshot still shows
  `0:0:0:0:0:0` in the boot text it already printed.
- A script that does the whole install with `sunconsole.py run`, from the steps above.
- OpenWindows on the TurboGX (the MISC register loop above).
- Whether OpenWindows 3.1's `xnews` on Solaris 2.1 runs NeWS programs (`psh`).
- `dl/solaris_2.2_sparc.iso`, Solaris 2.2 with OpenWindows 3.2, from an older collection; not yet
  in `sparc-fetch.sh`.

## Serving

`bash packages/cabinet/scripts/sparc-packs-upload.sh [workdir]` puts the files the page fetches
on the VM's data disk, in `/data/releases/hyperties/packs/sparc/`, as the ITS and TOPS-10 scripts
do. Every release links `packs`, so the site serves them at `/packs/sparc/` under the same
relative paths as the work directory: the SunOS and Solaris disks, the SS1 PROM, the bwtwo and
cgthree FCode, both NVRAM images, and the snapshots `snaps/sunos413-openwin.zip`,
`snaps/sunos413-desktop.zip`, `snaps/sunos413-shell.zip`, `snaps/openboot.zip` and
`snaps/simcity-hyperlook.zip`.
A file already there with the same sha1 is left alone. Each file gets a `.sha1` sidecar. In
`vite dev` the app serves the same paths from `SPARC_WORK` (default `~/GroundUp/git/sparcstation`).
The page requests a 64 KB range when the machine reads it, and keeps fetched bytes in the
browser so the next visit does not download them again.
