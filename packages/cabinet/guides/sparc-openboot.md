# OpenBoot on the NeWS workstation

This page stops at the boot PROM of the NeWS workstation, a SPARCstation 2 with 64 MB, ROM Rev. 2.9, before it boots, with both disks attached. The prompt is `ok`, which is OpenBoot's Forth. It is on the monochrome console, the bwtwo; the color screen, the cgthree, is put away under Screens in 🥧 Places. The host id is `55000001`, Ethernet `8:0:20:0:0:1`. The clock is this computer's time.

Click the screen first. Keys then go to the Type 5 keyboard, and the Sun keys your keyboard lacks (Stop, Again, Props, Copy, Paste, Help and the rest) are in the toolbar and, all of them, in **The Sun keyboard**, which 🥧 Places brings out. Stop there stays down until the next key, so Stop, then A, is L1-A.

If the screen says `>` and `Type b (boot), c (continue), or n (new command mode)`, type `n` and Return. That is the old command mode offering the new one. `ok` is the new one.

## Words

`words` lists the Forth words. `see` followed by a name shows how a word is defined. `banner` prints the machine. `printenv` prints the configuration in the NVRAM. `devalias` prints the short names for the devices.

`probe-scsi` asks the SCSI bus what is there. The system disk is target 3, the source disk target 1.

`boot` starts SunOS 4.1.4 from the system disk, to the login on this screen; log in as `don`. `boot disk` is the same path the PROM uses on its own: `/sbus/esp@0,800000/sd@3,0`.

## Stop-A

**L1-A** under the screen is Stop held with A. During a boot, or from SunOS, it returns to this monitor. From `>` type `n` again to get back to `ok`.

## Source

- [MitchBradley/OpenFirmware](https://github.com/MitchBradley/OpenFirmware): Open Firmware, Mitch Bradley's Forth boot firmware that became IEEE 1275. It includes the core OpenBoot code, which Sun released under a variant of the BSD licence; most of the rest is under the MIT licence. The OpenBoot 2 in this SPARCstation 2's PROM is an earlier version of that code.
