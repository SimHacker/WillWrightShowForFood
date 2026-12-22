# Sketchpad

Ivan Sutherland wrote Sketchpad at MIT for his 1963 thesis, on the TX-2 at Lincoln Laboratory. You
drew on the screen with a light pen, told the drawing what should be true of it, and the computer
made it true: these lines are equal, this one is level, this point is on that line. You could draw
a thing once and use it many times, and changing the original changed every copy.

The one on this page is Alex Warth's, written from scratch so that people can use Sketchpad again
instead of only watching films of it. The program is his, unchanged. The panel beside it, which
reads its memory while you draw, is Machine Room's.

## Your first drawing

Point at the black drawing area first, so your keys go to it.

1. **Draw a triangle.** Hold ⌘ (the Windows key on a PC) and click three corners, then the first one again.
2. **Make a side level.** Point at the side nearest to level and press `H`.
3. **Solve.** Hold the space bar. The side levels itself and the rest follows. In Live Data, the
   constraint's error falls to 0.
4. **Pull it about.** Drag a corner, then hold the space bar again.
5. **Use it as a master.** Press `2` for an empty drawing, then Shift-`1` to put your triangle in it. Do
   it a few more times, with the pointer in different places.
6. **Change them all.** Press `1`, drag a corner, and press `2` to see every triangle changed.

| To | Do this |
|---|---|
| Draw lines | hold ⌘ or the Windows key, and click |
| Draw an arc | hold `A`, and click the centre, then the two ends |
| Move something | drag it |
| Delete something | point at it and press Backspace |
| Make a line level or upright | point at it and press `H` |
| Make lines equal | hold `E` and click each one |
| Fix a length or a position | point at the line or the point and press `.` |
| Solve | hold the space bar; Shift-`S` keeps it solving |
| Change drawings | press a digit |
| Put one drawing in another | hold Shift and press its digit |
| Turn or size an instance | point at it, hold Shift and scroll |
| Make a point an attacher | point at it and press Shift-`A` |
| Break an instance into its parts | point at it and press Shift-`D` |

There is more, and how it works on an iPad with a pencil, in
[Alex's own instructions](https://github.com/alexwarth/sutherland#readme).

## Live data

Beside the drawing is what the program has in its memory: every point, line, arc, instance and
constraint, and a map of what refers to what. Point at something in the list or the map and it
lights up in the drawing. Click a point to see its coordinates, and type new ones. **Export** saves
every drawing to a file, and **Import** opens one. **Live Data** in the toolbar puts the panel away.

## Pie menus

Press the **right** button on a point, a line, an arc or an instance, move toward what you want, and
let go. It works on the thing in the drawing, in the map, and in the lists beside it, and the menu is
the same in all three. In the lists, the Menu key opens it too. The left button and the keys do what
they do in Alex's Sketchpad; the menus are ours, and each choice runs one of his commands.

- **Up** selects a thing. Select several and a command on one of them acts on all of its kind.
- **Down** deletes it, except for a point, which goes when its lines do.
- **Left** shows its numbers and what refers to it.
- **Members**, down and to the left on lines, arcs and instances, has three pairs of opposites:
  - **Remember** makes what is selected one thing: the master in an empty drawing you choose, with an
    instance of it left in its place. **Dismember**, Alex's own command, takes an instance apart.
  - **Copy To** puts a copy in another drawing, beside what is there. **Copy From** brings a whole
    drawing here as plain lines and points.
  - **Misremember** knocks a thing a little out of place. **Recollect** solves until its constraints
    are true again.
- The other directions add constraints: on a line, **Level**, **Equal** and **Fix Length**; on a
  point, **Fix Place** and **Weight**; on an instance, **Full Size**.

Ted Nelson says the Macintosh changed cut and paste to mean "[hide and plug](https://web.archive.org/web/20061205020749/almaden.ibm.com/almaden/npuc97/1996/tnelson.htm)":
you can't see what is on the clipboard, and anything you put there destroys what was there before.
Here the other eight drawings are the clipboard. You can look at any of them, and Copy To adds. A
copy forgets where it came from. An instance doesn't: change its master and it changes too.

A right press on the background opens the drawing's own menu: solve, go to another drawing, insert
one drawing in another, copy and paste. The rest of the page has pies as well: press 🥧 in the
toolbar, or the handle at the left of any row below.

## The videos

Alex's series, *A Guided Tour of Sketchpad*, is in **Videos** below. It rebuilds Sutherland's
demonstrations one at a time and explains how each works. Keep the drawing in reach and try each
part as you go.

## Who made it

- **Ivan Sutherland** designed and wrote Sketchpad. His thesis is
  [Sketchpad: A man-machine graphical communication system](https://www.cl.cam.ac.uk/techreports/UCAM-CL-TR-574.pdf),
  in the 2003 edition with a preface by Alan Blackwell and Kerry Rodden.
- **Wesley Clark** designed the TX-2, at MIT's Lincoln Laboratory.
- **[Alex Warth](https://alexwarth.github.io/)** wrote this Sketchpad at
  [Ink & Switch](https://www.inkandswitch.com/project/sketchpad/), starting in 2023, and made the videos.
  [His source](https://github.com/alexwarth/sutherland) is under the MIT licence.
- **Patrick Dubroy** and **Yoshiki Ohshima** also contributed code to it.
- Alex thanks **Alan Borning, Vanessa Freudenberg, Dan Ingalls, Ted Kaehler, Alan Kay** and
  **Yoshiki Ohshima** for their help.
- **Don Hopkins** made the live data panel and this page, with Claude.

## See also

- [PIXIE](/machine/applications/pixie-symelec/), a drawing program of 1969 for the PDP-7 and its
  light pen, with a ring of symbols around the pen.
- [The TX-2 project](https://github.com/TX-2/TX-2-simulator), which is building an emulator of
  Sutherland's machine, and has [transcribed his Sketchpad](https://github.com/TX-2/Sketchpad) from
  the Computer History Museum's listing.
- [What we plan to do next](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/SKETCHPAD.md).
