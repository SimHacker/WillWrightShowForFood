---
title: Arranging Views
synonyms:
  - views
  - window layouts
  - zoomable views
  - view blending
definition: "Four windows on a screen, saved in four layouts: reading, comparing, debugging, overview. Drag a window's corner and the whole screen moves toward the layouts that make that window that size."
---

Grab a corner of a window.

```ecg
title: Four windows, four layouts
include:
  - data/views/reading.yml
  - data/views/comparing.yml
  - data/views/debugging.yml
  - data/views/overview.yml
  - data/views/drawing.yml
```

Four windows (yellow article, green source, pink memory, blue map) and four layouts, one file each. A window a layout hides is four copies of one point parked on the edge of the screen, so blending toward that layout shrinks it away.

- [reading.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/views/reading.yml): article big, source and map beside it
- [comparing.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/views/comparing.yml): article and source side by side
- [debugging.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/views/debugging.yml): source, memory, and map
- [overview.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/views/overview.yml): all four tiled
- [drawing.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/views/drawing.yml): the colors, and the one tetrahedron that holds all four

[walk](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walk.ts) finds the blend of layouts that puts the corner you grabbed where your cursor is. The other windows move because they were in those layouts. The map draws the tetrahedron from three sides.

The same lists of numbers can be a camera over a map, or which panels are open, or how far each article is scrolled. [VIEW-BLENDING.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/VIEW-BLENDING.md) is that design, written for this reader. [worlds.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/worlds.py) is where these four layouts are written down.
