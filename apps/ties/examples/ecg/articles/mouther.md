---
title: Mouther
synonyms:
  - mouther face
  - talking face
definition: "A talking cartoon face with ten mouth shapes and twelve expressions, after Golan Levin's Mouther (1995). It says what you type, listens to your voice, pulls faces, and you can grab its lips and pull."
---

Golan Levin used the ECG editor to build the vector face for **Mouther** (Interval Research, 1995, with Malcolm Slaney and Tom Ngo), by dragging the eyes and the mouth around like you'd naturally want to. This one listens too: type something and press Say, press Listen and talk, or grab a lip.

```ecg
title: Mouther, after Golan Levin (1995)
include:
  - data/mouther/sounds.yml
  - data/mouther/faces.yml
  - data/mouther/map.yml
  - data/mouther/drawing.yml
  - data/mouther/speech.yml
  - data/mouther/eyes.yml
```

The file names under the face are the pieces. Open one.

- [sounds.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/sounds.yml) has ten mouths: M, then OO, R, OH, UH, L, AY, EE, F, S, from dark to bright. Each mouth is the same twenty points (lips, tongue, teeth, brows).
- [faces.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/faces.yml) has twelve more drawings of those points: smile, grin, laugh, surprise, yawn, kiss, raspberry, smirk, disgust, angry, cry, sad.
- [map.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/map.yml) says which three may blend. Every triangle includes M.
- [drawing.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/drawing.yml) says which points are lips, which are brows, and what color they are.
- [speech.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/speech.yml) maps letters to mouths. `th` is L. `ee` is EE.
- [eyes.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/eyes.yml) places the pupils.

[mouther.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/mouther.py) turns a few numbers per mouth (how wide, how open, how round) into those points, so change one and run it again.

M, lips pressed, sits in the middle of the map with the sounds in a ring around it. The faces are a second page of that same map, glued on at M, because both rings will not lie flat in one picture. At rest the dot shows on both pages and you can grab it on either. Say, Listen, and a drag all move that one dot: loudness opens the mouth, and how bright the sound is picks the shape.

The function under your finger is [walk](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walk.ts). How you get from two pictures to this face starts at ~Two Pictures~.
