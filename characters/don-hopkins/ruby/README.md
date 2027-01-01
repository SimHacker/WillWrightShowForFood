# Ruby: HyperCard on NeWS at Sun, 1990

Ruby was the internal name of a Sun Microsystems project in 1990 to port a HyperCard clone to NeWS, Sun's PostScript window system, on top of TNT, The NeWS Toolkit. Don Hopkins joined Sun in 1990 to work on TNT and on using it for Ruby.

The clone was PLUS, from Format Software GmbH in Cologne, the German company Sun co-developed Ruby with. PLUS was one of the big HyperCard-style systems of the time, made to run on several platforms with one stack format. Don's mail from 1990 names Format as Sun's partner, and shows Format's people visiting Sun that September.

## What became of PLUS

- **1989:** PLUS came out for the Mac, for HyperCard power users. It ran HyperCard stacks directly, a little faster than HyperCard did.
- **Around 1990:** Spinnaker Software took it over as Spinnaker Plus and ported it to Windows and OS/2 Presentation Manager, with the same file format, so one stack ran on all of them. COMPUTE! reported a demo that moved a stack from a Mac to an OS/2 machine.
- **1994:** a new company, ObjectPlus, bought it, dropped the Mac and OS/2 versions, and sold the Windows one as WinPlus 3.0 and 3.1.
- **Oracle Media Objects,** built on the same code, was Oracle's HyperCard-style multimedia tool of the mid-1990s. It went nowhere and was gone by the end of the decade.

The Unix version Ruby aimed at never shipped.

Sources: [WinPlus on Wikipedia](https://en.wikipedia.org/wiki/WinPlus), [COMPUTE! 117, February 1990](https://www.atarimagazines.com/compute/issue117/p06_newsnotes1_HYPERWHERE.php).

## Why HyperLook won

Then HyperNeWS came along: Arthur van Hoff's HyperCard for NeWS, from the Turing Institute, which became [HyperLook](../hyperlook-news-postscript-simcity.md). In Don's words, it was so much better than anything Ruby could have done:

- Ruby was an external application with its own scripting language and pixel graphics, drawing into NeWS from outside.
- HyperNeWS was built in: its code, graphics and data were PostScript running locally in the window server, the way web pages later ran JavaScript in the browser ("Ajaxian" before AJAX).
- It could make network connections and talk to external clients and applications: SimCity, the CAM-6, Lisp.

Don went on to build SimCity, the CAM-6 and much else in HyperLook, not Ruby.

## The files

- [ruby-design.txt](ruby-design.txt) (December 1990): Don's design note, "Image Composition for Ruby". It composes complicated images off screen for smooth, double-buffered animation of an arbitrarily shaped, layered object among the card's other objects. The card's panel is normally transparent and unretained; for animation it is unmapped, made opaque and retained, and painted off screen. An underlay holds everything below the moving object, an overlay with a one-bit mask holds everything above it, and each frame is background, object, overlay, then copied to the screen. When the animation ends the panel goes back as if nothing happened.
- [fakefish3.ps](fakefish3.ps) (February 1991): "fakefish.ps, Image Composition Demo, Don Hopkins", the working demo of that design for OpenWindows with TNT: ClassFakeCanvas, ClassFakePanel, the underlay and overlay canvases, and the overlay's clipping path made from its mask with `imagepath`.
- [rubyrap](rubyrap) (November 1990): Don's prototype of the Ruby design in Raster Rap, Sun's demo of NeWS image manipulation (scaling, rotation, skewing, clipping) with double buffering to make updates smooth, version 1.4 of 22 August 1990. It is a shell script that feeds its PostScript to `psh`. A "Show Buffers" button opens windows on the buffer canvases, so you can see the double buffering behind the scenes.

## What it led to

The double buffering Don designed for Ruby, and prototyped for TNT and in Raster Rap, led to his fancy double-buffered stack editor for HyperLook. The editor is lost; these files are what survives of the idea.

## What the Ruby team needed

Don's mail folder for Ruby, from July to September 1990, is kept privately. What it shows about the work:

- **The things PLUS could do that NeWS had to learn:** PLUS's "contour" paint option, tracing the edges of a selection; a HyperTalk-style `ANIMATE` command that cycles colors in the colormap; reading and writing single pixels of a canvas; a painting engine.
- **Don's answer:** you can't trace edges without touching the bits, so build a raster engine, the most general solution, designed to work through shared memory and still work, slower, on a NeWS terminal without it. The same idea later let C code and PostScript share SimCity's and the CAM-6's pixels in HyperLook.
- **Where it went:** Don built that library. It joined C programs to NeWS through TNT's wire service and shared memory, so C code drew straight into 8-bit canvas memory the server also drew in. He used it for the CAM-6, for SimCity, and for a video app, now lost, for Sun's SBus video capture card (VideoPix, Sun X218A, part 501-1706), which captured raw video, converted it to RGB and dithered it to NeWS's 8-bit colormap.
- **Drawing from both sides:** the library had a locking protocol, so C and PostScript could draw on the same pixels without interfering. The best example is the CAM-6: its C code ran the cells in the shared canvas, and when you pasted any HyperLook drawing into the cells, NeWS locked the memory and drew the drawing into it with PostScript. The CAM's drawing tools worked the same way. Two-way drawing, from both sides, in real-time animation.
- **TNT itself was young:** menu items that couldn't yet be disabled, mouse tracking only while a button was down. Don's own note to himself: track motion as soon as the cursor enters a canvas.
- **Text editing:** Format had reimplemented the Mac's text interface, and Sun wanted to show them JOT, TNT's text editor, toward a higher-level, machine-independent interface.

## Where they came from

These files are from Don's NeWS archive, published in [PieMenus/NeWS/site-archive](https://github.com/SimHacker/PieMenus/tree/master/NeWS/site-archive). `rubyrap` carries Sun's 1990 notice, which permits copying and modifying with the notice kept.
