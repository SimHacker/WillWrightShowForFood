# Solaris 2.1

Solaris 2.1, which is SunOS 5.1, on a SPARCstation 2 with 64 MB and a cgthree. The boot PROM fails its test of the CPU's cache, which the emulator does not have, and waits at `>`: type `b` to boot. Log in as `root`. There is no password.

Click the screen first. The keyboard is the Type 5, and the first click opens the speaker.

OpenWindows 3.1:

```
/usr/openwin/bin/openwin
```

The serial console keeps printing until the screen takes over. **Serial port A** in the outline is that console. Then `xset m 1 1` in a terminal, so the Sun cursor moves a pixel for a pixel and lands under yours.

This machine has its own disk and shares the NeWS workstation's NVRAM, with the SPARCstation 2 host id `55000001`. The clock is this computer's time.

**L1-A** aborts to the boot PROM. **Pointer lock** keeps the pointer in the screen. Leave it off and the Sun cursor goes where yours is. A program that sets the cursor position lights the button for a few seconds.
