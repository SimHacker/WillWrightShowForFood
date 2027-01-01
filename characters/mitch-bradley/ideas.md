# Mitch Bradley — conversation hooks

*Public hooks only. Not Mitch Bradley.*

## Firmware

- Sun Forth for hardware diagnostics, and OpenBoot for the SPARCstation 1 (about 1987).
- IEEE 1275: FCode drivers on the cards themselves, and the device tree that Linux still uses.
- The OLPC XO: Open Firmware replacing LinuxBIOS, and the Forth prompt behind a developer key.
- Forth as a glass box: firmware you can type at.

## Forth

- The Laxen and Perry F83 lineage, Forthmacs, and CForth's switch-based inner interpreter.
- Interactive control structures at the prompt, compiled into a temporary buffer, which went into
  OpenBoot.
- ANS Forth and X3J14.

## The PDP-7

- A Forth in a day with Claude Code: what the model did well and where it needed steering.
- Why the PDP-7 suits Forth; NEXT in three instructions with `xct`.
- What to build next in the cabinet: a metacompiler, a device tree for the cabinet's devices,
  PIXIE extensions in Forth.

## 1987

- CADroid, pie menus and Forth under NeWS; the name "pie menu."
- uwm with its main loop in Forth, used for the pie menu experiments.
- HyperTIES on Mitch's Forth; Don's allocator still in Open Firmware.

## To ask Mitch (Don, 1 January 2027)

- **Sun Forth, Forthmacs, for 68k and SPARC.** Don still needs to restore it. The NeWS workbench has only the 68k build, and HyperTIES needs the Unix-hosted SPARC one (`wrapper.c`, `clink.f`, `save-forth`) to build `fmt.exe` ([NEWS-WORKBENCH.md](../../packages/cabinet/sparcstation/NEWS-WORKBENCH.md)). Ask Mitch whether he has copies of either.
- **Patricia Benedetto's Forths.** [She](../patricia-benedetto/) wrote a Forth for CAM rules in HyperCard XFCNs in 1990, and its 68000 code words now run in her HC. Mitch would enjoy it.

Primary: [`CHARACTER.yml`](CHARACTER.yml) · Invitation: [`invitation.md`](invitation.md)
