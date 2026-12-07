---
title: Color
synonyms:
  - color
  - blending things that aren't points
  - oklab
definition: "A paint blob with three examples: a red square, a yellow diamond, a blue pillar. The same weights blend the shape and the color."
---

If you can add a quantity and scale it, it can ride the same weights as the points. Each example here has a shape and a color: a red square, a yellow diamond, a blue pillar. Drag a corner. Shape and color change together, because they share one blend.

```ecg
title: A paint blob
examples:
  - id: red
    points: [[-10, -10], [10, -10], [10, 10], [-10, 10]]
    fill: "#e63946"
  - id: yellow
    points: [[0, -15], [15, 0], [0, 15], [-15, 0]]
    fill: "#ffd23f"
  - id: blue
    points: [[-6, -17], [6, -17], [6, 17], [-6, 17]]
    fill: "#3a86ff"
strokes:
  - { path: [0, 1, 2, 3], fill: true }
view: [-24, -24, 48, 48]
```

Drag to the middle of red and blue. Switch **blend in** from OKLab to raw sRGB. Averaging raw sRGB goes dark in the middle. Perceived lightness is 0.61 at red and 0.64 at blue, and 0.57 halfway. In OKLab the halfway lightness is 0.63. Equal steps in sRGB are not equal steps for your eye. Björn Ottosson built OKLab (2020) so that they are. The weights and the simplex stay the same. Only the space the color numbers live in changes.
