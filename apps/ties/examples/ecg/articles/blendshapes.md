---
title: Blendshapes
synonyms:
  - arkit
  - faceit
  - blend shapes
  - shape keys
  - morph targets
definition: "A face rigged with fifteen of ARKit's blendshape coefficients. Drag the face. The coefficients are the bars."
---

Drag a mouth corner, an eyelid, or a brow.

```ecg
title: Seven faces, fifteen coefficients
include:
  - data/blendshapes/neutral.yml
  - data/blendshapes/smile.yml
  - data/blendshapes/wink.yml
  - data/blendshapes/skeptical.yml
  - data/blendshapes/surprise.yml
  - data/blendshapes/kiss.yml
  - data/blendshapes/sad.yml
  - data/blendshapes/angry.yml
  - data/blendshapes/drawing.yml
  - data/blendshapes/coefficients.yml
```

Each expression is its own file. A point is on its own line, with the part named in a comment: brow, eye, pupil, mouth.

- [neutral.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/neutral.yml) and then [smile.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/smile.yml), [wink.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/wink.yml), [skeptical.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/skeptical.yml), [surprise.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/surprise.yml), [kiss.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/kiss.yml), [sad.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/sad.yml), [angry.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/angry.yml)
- [coefficients.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/coefficients.yml) holds the fifteen numbers each face is supposed to produce. The bars under the weights are these, blended.
- [drawing.yml](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/data/blendshapes/drawing.yml) holds the strokes, and which faces share a triangle

| Face | Coefficients |
|------|--------------|
| smile | `mouthSmileLeft` 1, `mouthSmileRight` 1, `browOuterUpLeft` 0.2, `browOuterUpRight` 0.2 |
| wink | `eyeBlinkLeft` 1, `mouthSmileLeft` 0.8, `mouthSmileRight` 0.3, `browDownLeft` 0.3 |
| skeptical | `browOuterUpRight` 1, `browDownLeft` 0.7, `mouthSmileRight` 0.4, `mouthFrownLeft` 0.3 |
| surprise | `jawOpen` 0.7, `browInnerUp` 1, `browOuterUpLeft` 1, `browOuterUpRight` 1, `eyeWideLeft` 1, `eyeWideRight` 1 |
| kiss | `mouthPucker` 1, `eyeBlinkLeft` 0.6, `eyeBlinkRight` 0.6, `browInnerUp` 0.3 |
| sad | `mouthFrownLeft` 1, `mouthFrownRight` 1, `browInnerUp` 1, `eyeBlinkLeft` 0.25, `eyeBlinkRight` 0.25 |
| angry | `browDownLeft` 1, `browDownRight` 1, `mouthFrownLeft` 0.6, `mouthFrownRight` 0.6, `eyeWideLeft` 0.4, `eyeWideRight` 0.4 |

A film face is a neutral mesh plus one sculpted offset per control. A coefficient from 0 to 1 mixes that offset in. These fifteen names are part of Apple's ARKit set. Blender calls the same offsets shape keys. The rig is linear: the neutral mesh, plus each offset times its coefficient. Blend the coefficients and then move the mesh, or blend the points. You get the same picture, so [drive](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/drive.ts) uses one set of weights for both.

[tugOnce](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/tug.ts) runs the other way. You pull the face, and the coefficients come out. J.P. Lewis and Ken Anjyo did that for production rigs in *Direct Manipulation Blendshapes* (2010). The zones in [complex.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/complex.ts) say which of these faces may blend. Smile and angry are not in one triangle. You go from one to the other through neutral.

[worlds.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/worlds.py) builds the points from the neutral face plus the offsets.
