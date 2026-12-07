---
title: More Examples Than You Need
synonyms:
  - many answers
  - tetrahedron
definition: "Four examples for one point. Many blends put it in the same place; the solver picks the smallest change."
---

Add a fourth example, D. Four examples make a tetrahedron. The point still lives on a flat screen, so several blends can put it in one place.

Drag it. **J is 2×3, wide**: you asked for two numbers, and three are free. The solver takes the answer that moves the weights the least. The state stays near where it was. Drag the same path from A, then from D. You get the same point and different weights.

```ecg
title: One point, four examples
examples:
  - { id: A, points: [[0, 0]] }
  - { id: B, points: [[10, 0]] }
  - { id: C, points: [[0, 10]] }
  - { id: D, points: [[10, 10]] }
```

The leftover freedom is the **null space**: weight changes that leave the point where it is. A later step uses them.
