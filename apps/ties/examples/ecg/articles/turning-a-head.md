---
title: Turning a Head
synonyms:
  - 3d
  - head turn
  - three dimensions
definition: "A wireframe head drawn from 3D points, posed five ways: ahead, left, right, up, down. Grab the nose and turn it."
---

Grab the tip of the nose.

```ecg
title: A head you turn by the nose
include:
  - data/head/ahead.yml
  - data/head/left.yml
  - data/head/up.yml
  - data/head/right.yml
  - data/head/down.yml
  - data/head/drawing.yml
```

Five poses, one file each, so you can look at a turn on its own. Comments in the files name the parts: midline, equator, eyes, brows, nose, mouth.

- [ahead.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/ahead.yml), [left.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/left.yml), [up.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/up.yml), [right.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/right.yml), [down.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/down.yml)
- [drawing.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/drawing.yml) says which points connect, and which four triangles of poses you can be in

[worlds.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/worlds.py) puts the points on a sphere and turns them. The camera looks straight on, so a point on the screen is a linear function of the 3D point, and blending the poses and then projecting is the same picture as projecting and then blending. That's why [drive](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/drive.ts) can run on the flat points and the head still turns.

Up and to the right is the triangle ahead, up, right. The map says which triangle you're in.

Turn it all the way and watch the eyes. They sit a little closer together than a real turn would put them, because [register](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/transforms.ts) places each pose once when you enter a zone and after that the blend is a straight line, so a corner cuts the chord of the arc. Same shrink as the rolling box in ~Tumbling~. Poses at 25° would make the chords shorter.
