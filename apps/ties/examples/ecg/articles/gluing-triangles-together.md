---
title: Gluing Triangles Together
synonyms:
  - complex
  - zones
  - via point
definition: "The same face, split into two triangles that share an edge. The state walks from one into the other without a bump."
---

Tom glues small simplices, **zones**, along shared faces. One big simplex mixes every expression with every other, and a frown mixed with a smile is mush. This face has two zones. They share the edge from neutral to surprise:

- neutral, smile, surprise
- neutral, surprise, frown

The shaded zone in the panel is the current one. Start at smile. Drag the middle of the mouth up into a frown. The state hits the boundary, steps across at the blend it has reached, and keeps going. Tom's **via point** is that crossing: the shared examples keep their proportions, and the new one starts at zero. The face stays continuous. No zone contains both smile and frown, so the path never mixes those two.

```ecg
title: Two zones
examples:
  - id: neutral
    points: { ml: [-16, -18], mm: [0, -18], mr: [16, -18], lo: [-24, 20], li: [-8, 20], ri: [8, 20], ro: [24, 20] }
  - id: smile
    points: { ml: [-22, -11], mm: [0, -25], mr: [22, -11], lo: [-24, 22], li: [-8, 23], ri: [8, 23], ro: [24, 22] }
  - id: surprise
    points: { ml: [-7, -20], mm: [0, -30], mr: [7, -20], lo: [-24, 27], li: [-8, 30], ri: [8, 30], ro: [24, 27] }
  - id: frown
    points: { ml: [-17, -25], mm: [0, -16], mr: [17, -25], lo: [-24, 22], li: [-8, 16], ri: [8, 16], ro: [24, 22] }
zones:
  - [neutral, smile, surprise]
  - [neutral, surprise, frown]
layout: { smile: [-1, 0], neutral: [0, -1], surprise: [0, 1], frown: [1, 0] }
start: smile
strokes: [[ml, mm, mr], [lo, li], [ri, ro]]
decor:
  - { circle: [0, 0, 40] }
  - { circle: [-14, 8, 3.5] }
  - { circle: [14, 8, 3.5] }
view: [-46, -46, 92, 92]
ghosts: none
```

The readout under the panel names each crossing: the zone it left, the zone it entered, and the face it crossed. Drag the middle of the mouth straight up and the crossing is neutral alone. A shared face can be a single example.
