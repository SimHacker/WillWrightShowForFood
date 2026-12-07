---
title: More Handles Than You Can Satisfy
synonyms:
  - more than one handle
  - pins
definition: "A face with seven points and four expressions. Hold two points, or pin some, and the solver compromises."
---

The face has three mouth points and two points on each brow. Four expressions share one tetrahedron.

Pull a mouth corner up. The face smiles, and the brows lift with it, because they moved with the mouth in these examples. Push a brow down. The face frowns.

```ecg
title: A face, four expressions
examples:
  - id: neutral
    points: { ml: [-16, -18], mm: [0, -18], mr: [16, -18], lo: [-24, 20], li: [-8, 20], ri: [8, 20], ro: [24, 20] }
  - id: smile
    points: { ml: [-22, -11], mm: [0, -25], mr: [22, -11], lo: [-24, 22], li: [-8, 23], ri: [8, 23], ro: [24, 22] }
  - id: surprise
    points: { ml: [-7, -20], mm: [0, -30], mr: [7, -20], lo: [-24, 27], li: [-8, 30], ri: [8, 30], ro: [24, 27] }
  - id: frown
    points: { ml: [-17, -25], mm: [0, -16], mr: [17, -25], lo: [-24, 22], li: [-8, 16], ri: [8, 16], ro: [24, 22] }
strokes: [[ml, mm, mr], [lo, li], [ri, ro]]
decor:
  - { circle: [0, 0, 40] }
  - { circle: [-14, 8, 3.5] }
  - { circle: [14, 8, 3.5] }
view: [-46, -46, 92, 92]
ghosts: none
```

**Shift-click** both inner brow points. That pins them. Pull the mouth again. Each pin adds two rows to J. With three handles, **J is 6×3, tall**, and the solver splits the difference. A big smile with the brows held low is a face that matches none of the four examples.

On a touch screen, two fingers can drag two points at once. The rows stack the same way.
