# NeWS

NeWS, the Network extensible Window System, is the PostScript window system under OpenWindows. This page is the OpenWindows 3 desktop on SunOS 4.1.3, which is where NeWS is running.

Click the screen first. From the `cmdtool`:

```
psh
```

That is the PostScript shell. What you type is PostScript, and the server runs it. A small window:

```
(NeWS) (Times-Roman) 24 /Times-Roman 24 selectfont
100 100 moveto show
```

`pstern` is a NeWS terminal, if you want a shell that is itself a PostScript program. The programs live in `/usr/openwin/bin`.

The X side of the same server is what `cmdtool`, the File Manager and the Help Viewer are using. Both are up at once.

The Sun cursor goes where yours is. **Pointer lock**, under the screen, keeps the pointer in the screen, and Escape lets go; with "A click locks the pointer" checked, a click on the screen locks it. Open Look moves the pointer on its own, and the button lights for a few seconds when that happens and the lock is off.
