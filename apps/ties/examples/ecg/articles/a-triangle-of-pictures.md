---
title: A Triangle of Pictures
synonyms:
  - three pictures and a triangle
  - hitting walls
  - walls
definition: "One point in three examples. Inside the triangle it follows the cursor exactly; past an edge it slides along the wall."
---

One point. It sits in a different place in examples A, B, and C. Those three places draw a triangle, and every blend of the three examples lands inside it.

Drag the point. Inside the triangle it sits on the cursor. **J is 2×2, square**, so there is one exact answer. The weights are the cursor's barycentric coordinates.

```ecg
title: One point, three examples
examples:
  - { id: A, points: [[0, 0]] }
  - { id: B, points: [[10, 0]] }
  - { id: C, points: [[0, 10]] }
```

Try: drag to (2, 3) and read the weights: 0.5, 0.2, 0.3.

Now drag past an edge. A weight would go below zero, which would mean less than none of B. The solver pins that weight at zero and the state **slides along the wall**. The crosshair stays where you asked. The point stops at the nearest blend. Drag past a corner and the state stops on that one example.
