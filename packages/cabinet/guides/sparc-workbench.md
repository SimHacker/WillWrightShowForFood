# The NeWS workbench: SunOS 4.1.4

Don's NeWS programming environment, being built up on SunOS 4.1.4 (Solaris 1.1.2, 1994), the
last SunOS 4. A SPARCstation 1 with 16 MB and a cgthree colour screen. Log in as `root`; there is
no password. The plan and the log of the work are in
[NEWS-WORKBENCH.md](../sparcstation/NEWS-WORKBENCH.md).

Click the screen first so the keyboard and the mouse reach the machine. OpenWindows gives the
keyboard to the window you click in.

## Starting

The workbench page opens with OpenWindows 3 already up: a console `jet` at the top and a `jet`
with a shell under it, no deskset. From a fresh boot, once the login prompt is up:

```
openwin
```

`/.openwin-init` starts the same two jets. A fresh boot reads the time from the clock, which
is today. The saved desktop's clock says 1 January 1970, the date it was saved under.

## What is on the disk

| Where | What |
|---|---|
| `/vmunix` | SunOS 4.1.4 GENERIC, sun4c, built 14 October 1994. `cc` is bundled |
| `/usr/openwin` | OpenWindows 3.0, with `xnews` (26 September 1991), `olwm`, `cmdtool`, `xterm` and the X11 clients |
| `/usr/local/bin/emacs` | NeMACS: UniPress Emacs V2.20 (11 September 1989), built on this machine against NeWS 1.1. `emacs file` runs it in the jet |
| `/usr/local/lib/emacs/emacs.ps` | Don's NeWS driver for it (`TabEmacsWindow`). `/.cshrc` points `PRESENTATION` at it |
| `/usr/local/news` | Don's TNT pie menus and tab windows, version 3.0.2 (`pie.ps`, `tab.ps`, `winit.ps`), which `/.user.ps` autoloads, and the older `tabframe.ps`, which `/.startup.ps` makes the default frame |
| `/usr/NeWS` | the NeWS 1.1 SPARC runtime: `news_server` (Don's August 1989 build), `news_server-sparc` (February 1988), `cps`, `psh`, `psterm`, fonts, `lib/NeWS`, `clientsrc` |
| `/usr/openwin2` | OpenWindows 2.0, from the SunOS 4.1.1 CD |
| `/usr/local/bin/mountsrc` | mounts the source disk on `/src`. The page has one disk, so here it says there is no such device |
| `/home` | empty |

Tried here: the shell, `ls` and `date` in the jet, and NeMACS editing `/.cshrc` in the jet.
Not tried yet: whether Emacs opens its own NeWS window through `emacs.ps`, the NeWS 1.1
server on 4.1.4, and OpenWindows 2.0 (`OPENWINHOME=/usr/openwin2 /usr/openwin2/bin/openwin`).
Each of the three servers takes the screen, so one runs at a time.

## Still to come

GoodNeWS, PSIBER, HyperNeWS, HyperLook and its stacks, both SimCitys, HyperTIES and Sun
Forth, and a `don` account. HyperLook SimCity runs today on the SunOS 4.1.3 page.

**L1-A** is Stop and A, back to the boot PROM.
