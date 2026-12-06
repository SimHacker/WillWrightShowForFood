# OpenBoot on a SPARCstation 1

This page stops at the boot PROM, ROM Rev. 2.9, with the SunOS disk attached and the screen up. The prompt is `ok`, which is OpenBoot's Forth. The machine is a SPARCstation 1, host id `51000001`, Ethernet `8:0:20:0:0:1`. The clock is this computer's time.

Click the screen first; that locks the pointer to it, and Escape lets go. Keys then go to the Type 5 keyboard.

If the screen says `>` and `Type b (boot), c (continue), or n (new command mode)`, type `n` and Return. That is the old command mode offering the new one. `ok` is the new one.

## Words

`words` lists the Forth words. `see` followed by a name shows how a word is defined. `banner` prints the machine. `printenv` prints the configuration in the NVRAM. `devalias` prints the short names for the devices.

`probe-scsi` asks the SCSI bus what is there. The disk is target 3.

`boot` starts SunOS from that disk. `boot disk` is the same path the PROM uses on its own: `/sbus/esp@0,800000/sd@3,0`.

## Stop-A

**L1-A** under the screen is Stop held with A. During a boot, or from SunOS, it returns to this monitor. From `>` type `n` again to get back to `ok`.
