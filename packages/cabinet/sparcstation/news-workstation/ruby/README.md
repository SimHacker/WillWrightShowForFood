# Fake Fish and Raster Rap

Two NeWS demos from Sun's Ruby project of 1990, a port of the HyperCard clone PLUS to NeWS and
TNT, which Don Hopkins joined Sun to work on. The history and the originals are in
WillWrightShowForFood, characters/don-hopkins/ruby/.

- `psh fakefish.ps`: Fake Fish (Don Hopkins, 1991), the image composition designed for Ruby:
  fish swim over Hokusai's wave, double buffered, each over and under the others and the
  sliders. POINT (left) moves a fish or a slider, ADJUST (middle) stretches it; each has a menu.
- `sh rubyrap`: Raster Rap (1990), Don's prototype of the Ruby design in Sun's image demo:
  scaling, rotating, skewing and clipping pictures, double buffered. Pick a mode on the left and a
  picture on the right, then draw in the middle; the Buffers button shows the buffers behind it.

The copies here are adapted for OpenWindows 3 and TNT 3: their pictures come from this
directory, not Sun's 1990 file servers, and what they put in systemdict, read only in
OpenWindows 3, goes in userdict. Raster Rap activates its window before placing it, as Fake Fish
does; in its 1990 order the window never appeared on OpenWindows 3. The pictures are OpenWindows' own demo images (images/) and
the fish of its realxfishdb demo (fish/), with masks made from their transparent pixels.
