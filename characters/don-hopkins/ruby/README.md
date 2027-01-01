# Ruby: HyperCard on NeWS at Sun, 1990

Ruby was the internal name of a Sun Microsystems project in 1990 to port a HyperCard clone to NeWS, Sun's PostScript window system, on top of TNT, The NeWS Toolkit. Don Hopkins joined Sun in 1990 to work on TNT and on using it for Ruby.

The clone was PLUS, from Format Software GmbH, the German company Sun co-developed Ruby with. PLUS was one of the big HyperCard-style systems of the time, made to run on several platforms (it was later sold as Spinnaker Plus). Don's mail from 1990 names Format as Sun's partner, and shows Format's people visiting Sun that September.

## Why HyperLook won

Then HyperNeWS came along: Arthur van Hoff's HyperCard for NeWS, from the Turing Institute, which became [HyperLook](../hyperlook-news-postscript-simcity.md). In Don's words, it was so much better than anything Ruby could have done:

- Ruby was an external application with its own scripting language and pixel graphics, drawing into NeWS from outside.
- HyperNeWS was built in: its code, graphics and data were PostScript running locally in the window server, the way web pages later ran JavaScript in the browser ("Ajaxian" before AJAX).
- It could make network connections and talk to external clients and applications: SimCity, the CAM-6, Lisp.

Don went on to build SimCity, the CAM-6 and much else in HyperLook, not Ruby.

## The files

- [ruby-design.txt](ruby-design.txt) (December 1990): Don's design note, "Image Composition for Ruby". It composes complicated images off screen for smooth, double-buffered animation of an arbitrarily shaped, layered object among the card's other objects. The card's panel is normally transparent and unretained; for animation it is unmapped, made opaque and retained, and painted off screen. An underlay holds everything below the moving object, an overlay with a one-bit mask holds everything above it, and each frame is background, object, overlay, then copied to the screen. When the animation ends the panel goes back as if nothing happened.
- [fakefish3.ps](fakefish3.ps) (February 1991): "fakefish.ps, Image Composition Demo, Don Hopkins", the working demo of that design for OpenWindows with TNT: ClassFakeCanvas, ClassFakePanel, the underlay and overlay canvases, and the overlay's clipping path made from its mask with `imagepath`.
- [rubyrap](rubyrap) (November 1990): "Raster Rap", Sun's demo of NeWS image manipulation (scaling, rotation, skewing, clipping) with double buffering to make updates smooth, version 1.4 of 22 August 1990. It is a shell script that feeds its PostScript to `psh`. A "Show Buffers" button opens windows on the buffer canvases, so you can see the double buffering behind the scenes.

## What the Ruby team needed

Don's mail folder for Ruby, from July to September 1990, is kept privately. What it shows about the work:

- **The things PLUS could do that NeWS had to learn:** PLUS's "contour" paint option, tracing the edges of a selection; a HyperTalk-style `ANIMATE` command that cycles colors in the colormap; reading and writing single pixels of a canvas; a painting engine.
- **Don's answer:** you can't trace edges without touching the bits, so build a raster engine, the most general solution, designed to work through shared memory and still work, slower, on a NeWS terminal without it. The same idea later let C code and PostScript share SimCity's and the CAM-6's pixels in HyperLook.
- **TNT itself was young:** menu items that couldn't yet be disabled, mouse tracking only while a button was down. Don's own note to himself: track motion as soon as the cursor enters a canvas.
- **Text editing:** Format had reimplemented the Mac's text interface, and Sun wanted to show them JOT, TNT's text editor, toward a higher-level, machine-independent interface.

## Where they came from

These files are from Don's NeWS archive, published in [PieMenus/NeWS/site-archive](https://github.com/SimHacker/PieMenus/tree/master/NeWS/site-archive). `rubyrap` carries Sun's 1990 notice, which permits copying and modifying with the notice kept.
