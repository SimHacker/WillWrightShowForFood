---
title: Tumbling
synonyms:
  - rotation
  - linearized configuration map
definition: "A box with three tilts, and an edge that sets it down one box-width along with its corners renamed. Push it and it rolls."
---

Same edge, used for a roll instead of a crawl. A box has three poses: sitting flat, tilted 30° up onto its bottom-right corner, and tilted 60°. Past 60° it lands flat again, one box-width along.

It lands on its side. The corner it pivoted on is now bottom-left, and the next roll pivots on the corner that was top-right. The edge from 60° back to flat carries a shift of one box-width **and a renaming of the corners**. Renaming points is a linear map, like a translation, so an edge can carry it. Walk that edge backwards and the names return.

Push a top corner to the right. The bottom-right corner is the pivot, so it cannot drive this roll. After the roll, a different corner is the pivot. Push left and it rolls back.

```ecg
title: A box that rolls
examples:
  - id: flat
    points: [[0, 0], [1, 0], [1, 1], [0, 1]]
  - id: tilt30
    label: "30°"
    points: [[0.134, 0.5], [1, 0], [1.5, 0.866], [0.634, 1.366]]
  - id: tilt60
    label: "60°"
    points: [[0.5, 0.866], [1, 0], [1.866, 0.5], [1.366, 1.366]]
zones:
  - [flat, tilt30]
  - [tilt30, tilt60]
  - [tilt60, flat]
edges:
  - { from: tilt60, to: flat, translate: [1, 0], permute: [3, 0, 1, 2] }
strokes:
  - { path: [0, 1, 2, 3], closed: true }
decor:
  - { line: [-2, 0, 9, 0] }
view: [-1.5, -0.6, 10, 4]
```

Watch the box in the middle of a roll. It shrinks a little. The solver places each pose once, when the state enters a zone, and then blends those placed poses in a straight line. A corner cuts the chord of its arc. That is Tom's **linearized configuration map**. You lose a little accuracy, and the drag stays a small linear solve. More poses shorten the chords.
