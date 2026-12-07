---
title: Mouther
synonyms:
  - mouther face
  - talking face
definition: "A talking cartoon face with ten mouth shapes and twelve expressions, after Golan Levin's Mouther (1995). It says what you type, listens to your voice, pulls faces, and you can grab its lips and pull."
---

Golan Levin's **Mouther** (Interval Research, 1995, with Malcolm Slaney and Tom Ngo) listened to you and moved a cartoon face. This one does too. Type something and press Say, press Listen and talk, or grab a lip.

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

Under the face, the file names are the pieces. Open one.

- [sounds.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/sounds.yml) — ten mouths. M, then OO, R, OH, UH, L, AY, EE, F, S, dark to bright. Each mouth is the same twenty points: lips, tongue, teeth, brows.
- [faces.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/faces.yml) — twelve more drawings of those points: smile, grin, laugh, surprise, yawn, kiss, raspberry, smirk, disgust, angry, cry, sad.
- [map.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/map.yml) — which three are allowed to blend. Every triangle includes M.
- [drawing.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/drawing.yml) — which points are lips, which are brows, the colors.
- [speech.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/speech.yml) — letters to mouths. `th` is L, `ee` is EE.
- [eyes.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/mouther/eyes.yml) — where the pupils sit.

[mouther.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/mouther.py) turns a few numbers per mouth (how wide, how open, how round) into those points. Change one and run it again.

M, lips pressed, sits in the middle of the map. The sounds ring around it. The faces are a second page of the same map, glued on at M, because both rings will not lie flat in one picture. When the face is at rest the dot shows on both pages, and you can grab it on either. Say, Listen, and a drag all move that one dot. Loudness opens the mouth. How bright the sound is picks the shape.

The function under your finger is [walk](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walk.ts). How it gets from two pictures to this face starts at ~Two Pictures~.
