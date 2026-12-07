---
title: Two Pictures
synonyms:
  - blend two pictures
definition: "Two examples of a mouth. Every in-between is a blend: so much frown, so much smile."
---

Two drawings of a mouth, the same three points in each. One is a frown. One is a smile. Mix them with two **weights** that add up to 1. Each point on the screen sits at the weighted average of its two places.

Click **frown** or **smile** in the panel. That drives the blend to that drawing. Then grab a corner and pull it up or down. The solver picks the weights that put that corner nearest your cursor. The other two points follow.

The two drawings are the ends of a line of blends. Pull past either end and the mouth stops. A full smile is as far as the blend goes.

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

The readout says **J is 2×1, tall**. You asked for the corner's x and y. The only free number is how much smile. The solver cannot always hit both coordinates, so it gets as close as it can.
