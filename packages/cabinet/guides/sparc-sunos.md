# SunOS 4.1.3

SunOS 4.1.3, which Sun also called Solaris 1.1, on a SPARCstation 1 with 16 MB and a cgthree color screen. The disk is the one this machine boots. Log in as `root`. There is no password.

Click the screen first so the keyboard and the mouse reach the machine. The first click also opens the speaker. `/dev/audio` is the AMD 79C30, and the page plays it.

## OpenWindows

Once the login prompt is up:

```
/usr/openwin/bin/openwin
```

The console is on the serial port until OpenWindows takes the screen. **Serial port A** in the outline shows what it prints. The desktop page opens with OpenWindows already up.

Then, in the `cmdtool`:

```
xset m 1 1
```

OpenWindows speeds the cursor up when the mouse moves in small steps, and the page's moves come in small steps. `xset m 1 1` makes it a pixel for a pixel, so the Sun cursor lands under yours. The saved desktop has it set.

## The NeWS psh executive

**NeWS psh executive** in Places opens a PostScript console on the NeWS server. Press **Connect to
NeWS**: Titan connects to the server's port 2000, where every connection is a PostScript process of
its own, as a `psh`'s is, and the page starts an executive there with OpenWindows' NeWS package
and its debugger begun
([console.ps](../sparcstation/news-workstation/hyperlook-funtime/machine-room/console.ps)). An
error prints NeWS's whole report: the operand, execution and dictionary stacks. The blocks below
run there.

```news
3 4 add ==
framebuffer ==
currentcursorlocation exch == ==
```

The debugger: `dbghelp` lists its topics, and `/process dbgtopic` explains one. `dbgstart` makes
this process the debugger, and then `dbgps` lists every process on the server: its listeners,
event managers and clients.

```news
dbgstart
dbgps
```

## The pointer

The **Pointer lock** button turns pointer lock on, and Escape lets go; with "A click locks the pointer" checked, a click on the screen does. With pointer lock off, the Sun cursor goes where your cursor is over the screen, and once the page sees it following, your cursor is hidden there. Open Look sets the cursor position on its own, onto menus and default buttons. When it does, the **Pointer lock** button lights up for a few seconds, and your next move brings the cursor back. With pointer lock on, the pointer stays in the screen and moves the Sun mouse, and those jumps stay. Escape lets go.

**L1-A** is Stop and A, back to the boot PROM.

## Source

- SunOS 4's source is not public. How this machine is built is: [sparcstation/news-workstation](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/cabinet/sparcstation/news-workstation).
