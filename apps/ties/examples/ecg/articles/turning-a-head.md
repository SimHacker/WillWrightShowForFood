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

Five poses, one file each, so you can open a turn by itself. Comments in the files name the parts: midline, equator, eyes, brows, nose, mouth.

- [ahead.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/ahead.yml), [left.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/left.yml), [up.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/up.yml), [right.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/right.yml), [down.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/down.yml)
- [drawing.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/head/drawing.yml) says which points connect, and which four triangles of poses you can be in

[worlds.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/worlds.py) puts the points on a sphere and rotates them. The camera looks straight on, so a point on the screen is a linear function of the 3D point. Blend the poses and then project, or project and then blend. You get the same picture. That is why [drive](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/drive.ts) can run on the flat points and the head still turns.

Up and to the right is the triangle ahead, up, right. The map shows which triangle you are in.

Turn it all the way and watch the eyes. They sit closer together than a real turn would put them. [register](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/transforms.ts) places each pose once when you enter a zone. After that the blend is a straight line, so a corner cuts the chord of the arc. The rolling box in ~Tumbling~ shrinks for the same reason. Poses at 25° would shorten the chords.
