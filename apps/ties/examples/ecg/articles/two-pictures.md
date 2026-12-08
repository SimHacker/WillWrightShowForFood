---
title: Two Pictures
synonyms:
  - blend two pictures
definition: "Two examples of a mouth. Every in-between is a blend: so much frown, so much smile."
---

Two drawings of a mouth, the same three points in each, a frown and a smile. Any mix of the two is still a mouth. The mix is two **weights** that add up to 1, and the drawing is each point sitting at the weighted average of its two places.

Click **frown** or **smile** in the panel when you want the blend driven all the way to that drawing. Then grab a corner and pull it up or down: the solver finds the weights that put that corner nearest your cursor, and the other two points come along because they're in the same blend.

Two examples make a line segment of blends. Pull past either end and the mouth stops, since there's no blend past a 100% smile.

```ecg
title: A mouth, two ways
examples:
  - id: frown
    points: { left: [-20, -8], middle: [0, 2], right: [20, -8] }
  - id: smile
    points: { left: [-22, 6], middle: [0, -8], right: [22, 6] }
strokes: [[left, middle, right]]
decor:
  - { circle: [0, 0, 34] }
  - { circle: [-12, 14, 3] }
  - { circle: [12, 14, 3] }
view: [-40, -40, 80, 80]
ghosts: all
```

The readout says **J is 2×1, tall**: you asked for two numbers (the corner's x and y) and there's one free number (how much smile), so you can't always get both and the solver gets as close as it can.
