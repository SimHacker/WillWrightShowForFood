---
title: More Examples Than You Need
synonyms:
  - many answers
  - tetrahedron
definition: "Four examples for one point. Many blends put it in the same place; the solver picks the smallest change."
---

Add a fourth example, D. Four examples make a tetrahedron of blends, but the point still lives on a flat screen, so a lot of different blends put it in the same place.

Drag it. **J is 2×3, wide**: two numbers asked for, three free, and the solver picks the answer that changes the weights least, which keeps the state near where it was. Drag the same path once from A and once from D. Same point on screen, different blend.

```ecg
title: One point, four examples
examples:
  - { id: A, points: [[0, 0]] }
  - { id: B, points: [[10, 0]] }
  - { id: C, points: [[0, 10]] }
  - { id: D, points: [[10, 10]] }
```

The free choices left over are the **null space**, weight changes that don't move the point at all. A later step spends them on something useful.
