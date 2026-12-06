# OpenWindows 3

OpenWindows 3 is already on the screen: a `cmdtool`, the File Manager at `/`, the Help Viewer, and the wastebasket. This is SunOS 4.1.3. The host id is `51000001`.

Click the screen; the Sun cursor follows yours over it, and Escape is the Sun's. **Pointer lock** under the screen keeps the pointer in it, and Escape lets go. The first click opens the speaker. To hear it:

```
cat /usr/demo/SOUND/sounds/train.au > /dev/audio
```

## The pointer

With pointer lock off, the Sun cursor goes where yours is over the screen. OpenWindows draws it into the frame buffer itself, and once the page sees it following, your cursor is hidden over the screen, so there is one arrow. The desktop was saved after `xset m 1 1`, which makes the cursor move a pixel for a pixel. Without it OpenWindows speeds up small moves and the arrow runs ahead.

Open Look puts the pointer where it wants it: onto a menu, onto a notice's default button. That lights the **Pointer lock** button for a few seconds, and your next move brings the cursor back under yours. With pointer lock on, the pointer stays in the screen and moves the Sun mouse, so the jump stays. Escape lets go.

## NeWS

OpenWindows is a NeWS server with an X11 server in front of it. From a `cmdtool`:

```
psh
```

`psh` is the PostScript shell, talking to NeWS. `/usr/openwin/bin` holds `psh`, `xnews`, and the rest. The NeWS page is this same desktop, with that written out.
