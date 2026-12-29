# Lucid on the NeWS workstation

The NeWS workstation is the emulated SPARCstation 2 running SunOS 4.1.4 in the Machine Room
([NEWS-WORKBENCH.md](../../NEWS-WORKBENCH.md)). This folder holds what puts the software of
Lucid, Inc. on it, from the
[Lucid Demo Pack CD](https://archive.org/details/lucid_demo_pack_cdrom) of 16 February 1994,
which jwz put on the Internet Archive.

The CD holds Lucid Emacs 19.9, Lucid C 3.1, Lucid C++ 3.1, Energize 2.5, and Lucid Common Lisp
4.1.1 with LEP and XLT. Lucid Emacs is free software and runs. The compilers and Energize
are installed and wait for license keys. Lucid Common Lisp, LEP and XLT are on the CD only
for Solaris 2, so they are not on this SunOS machine.

## What is on the machine

| Where | What | State |
|---|---|---|
| `/usr/local/lib/lemacs-19.9` | Lucid Emacs 19.9: the source, the Lisp library and the SunOS 4.1 executable | runs: `lemacs file &`, or Lucid Emacs 19 in the root pie's Emacs pie |
| `/usr/local/lucid/lucid-c-sun4-3.1` | Lucid C 3.1, ANSI and K&R C | installed with a placeholder key: `lucid-c` |
| `/usr/local/lucid/lucid-c-sun4-3.1p1` | Lucid C++ 3.1p1, which compiles C too | installed with a placeholder key: `lcc` |
| `/usr/local/lucid/docs` | the compilers' manuals, PostScript | |
| `/home/lucid/energize` | Energize 2.5, with ObjectStore 2.0.1, FlexLM 2.4c and its own Lucid Emacs | installed with placeholder keys; ObjectStore's database made and its servers tested |
| `/home/lucid/cd` | the CD's README, its password request form, and its Energize folder: the kit, the manuals and the video demos | |
| `/home/lucid/README.txt` | [README.txt](README.txt): what is here and how to put keys in | |
| `/home/lucid/install-keys.sh` | [install-keys.sh](install-keys.sh): asks for the keys, writes the license files, starts ObjectStore and the license manager, tries the compilers | run as root: `su`, `cd /home/lucid`, `sh install-keys.sh` |

## How it is built

- [build.sh](../build.sh) `lemacs` unpacks the CD's source distribution and SunOS 4.1
  executable into one directory, as its `README.executables` says. Nothing is built on the
  machine. [bin/lemacs](../bin/lemacs) runs it.
- [build.sh](../build.sh) `lucid` puts the compiler kits in `/usr/local/lucid` and the CD's
  Energize folder in `/home/lucid/cd`.
- [make-lucid.sh](make-lucid.sh), run on the machine as root, installs both compilers.
  `INSTALL-lcc` unpacks each kit, then `config/lcc.build` links the driver with Sun's `cc` and
  writes `lib/license.dat`. It asks for the password, a site name and an expiration date.
  It takes any value, and the driver checks the key each time it runs.
- [make-energize.sh](make-energize.sh), run on the machine as root, runs Energize's
  `install_unbundled` with its answers on standard input. It makes a new ObjectStore, names
  this machine as the license server, and gives placeholder keys ending in `xxxx`, the
  installer's own override for a key it cannot check. Energize's installer then loads the
  files, configures them, makes the ObjectStore database and loads Energize's schema into it;
  ObjectStore's own server password came in the kit. Its last step, a compile with its own
  `lcc`, stops at the license check.
- [install-keys.sh](install-keys.sh), for whoever has keys, writes each license file in
  the form below, starts ObjectStore's servers and `lmgrd`, and compiles hello world with
  each `lcc`. It leaves `/etc/rc.local` alone, so the machine does not start Lucid's servers
  at every boot.
- The Lucid Emacs room ([lemacs](../../../machine-room/05-systems/news-workstation/lemacs/ROOM.yml),
  recipe [lemacs.yml](../../recipes/news-workstation/lemacs.yml)) resumes with Lucid Emacs
  visiting its own NEWS. The Lucid room
  ([lucid](../../../machine-room/05-systems/news-workstation/lucid/ROOM.yml), recipe
  [lucid.yml](../../recipes/news-workstation/lucid.yml)) resumes with a shell in `/home/lucid`
  and this README on the screen.

## Keys and licensing

Everything Lucid licensed uses FLEXlm 2.4c from Highland Software. A key is 20 hex digits
that Lucid made from the feature name, the version, the expiration date, the user count and
the host ID.

**Lucid C and C++.** Each `lib/license.dat` has one line, with no license server:

    FEATURE lucid-c none 3.999 <expires> 0 <key> "<site>" any

`any` means the key is not tied to a host. `3.999` covers every 3.x release. The placeholder
line reads `FEATURE lucid-c none 3.999 0 0 NOKEY "tumtum" any`, and `lcc` stops with
`lcc license manager: bad date in license file`.

Lucid shipped working keys for both compilers inside the Energize kit, in
`lcc.new/lib/license.dat`, signed `"Lucid Inc."`, for any host. They expired on
1 January 1996:

    FEATURE lucid-c++ none 3.999 1-jan-96 0 FBA6B00165374C14AE66 "Lucid Inc." ANY
    FEATURE lucid-c none 3.999 1-jan-96 0 DB6600D1B80AAD6C6CC6 "Lucid Inc." ANY

**Energize.** The license server is `lmgrd`, with Lucid's vendor daemon `lucidd`. The
installer's FlexLM step (`flexlm/install/customize`) writes `flexlm/etc/license.dat`:

    SERVER tumtum 55000001 1787
    DAEMON lucidd /home/lucid/energize/flexlm/etc/lucidd
    FEATURE Energize lucidd 2.999 <expires> <users> <key> ""
    FEATURE lucid-c++ lucidd 3.999 <expires> 0 <key> "55000001" ANY

The 30-day trial password Lucid read out over the phone was 24 hex digits: the 20-digit key
followed by a 4-digit check. The installer computes that check with `sum` over the host ID,
the expiration date, the user count and the key, to catch typing errors. Evaluation copies
used `DEMO` for the host ID and user count, so they were not tied to a machine. This CD's
`energize.info` makes it a full product, which ties its key to the server's host ID.

**The host ID.** SunOS takes it from the IDPROM in the NVRAM chip. In the Machine Room that
chip is a file, `nvram/sun4_75/timekpr` in the work directory, and its IDPROM gives every copy of
the machine host ID `55000001` (machine type 55, a SPARCstation 2, serial 1) and Ethernet
address `8:0:20:0:0:1`. A key Lucid issued for any other host ID can run here once the IDPROM
holds that ID, with its checksum fixed.

**Who holds what.** Lucid, Inc. closed in 1994. Harlequin bought Lucid Common Lisp in 1995.
It passed to Global Graphics, then Xanalys, and LispWorks Ltd sells it today as Liquid Common
Lisp. Who owns Energize and the C and C++ compilers is not on record. One unconfirmed account
says Tartan. Lucid Emacs is GPL and went on as XEmacs.

**Source.** The Internet Archive item
[archiveteam-lucid-collection](https://archive.org/details/archiveteam-lucid-collection)
(2012) is one 3.9 GB `lucid.tar`, now access-restricted. By its description it holds Lucid
Common Lisp's source, Energize's source ("incomplete"), and Lucid Emacs 19.0 to 19.10.

This project does not crack keys, write key generators, patch the license checks out of
Lucid's programs, or wind the clock back to run expired keys. A key has to come from
someone who can issue or give one.

## To do

- A key for Energize and the compilers: from someone with an old `license.dat`, or from
  whoever owns Energize now. Then finish as [README.txt](README.txt) says, and make an
  Energize snapshot.
- Lucid Common Lisp 4.1.1, LEP and XLT on the Solaris 2.1 machine. The CD's README says they
  run "under Solaris", so 2.1 may be too early for them.
- The rest of the Lucid Emacs releases (19.0 to 19.10) and Energize's source, if the Archive
  Team tar opens up, so Energize can be studied and built.
