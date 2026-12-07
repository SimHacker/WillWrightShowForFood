---
title: A Fork in the Complex
synonyms:
  - zone chooser
  - chooser
definition: "A kite and its tail, with three zones glued to one edge. When the state reaches the edge, which zone should it enter?"
---

A kite and its tail. A and B hold the kite low, one on each side. C flies it high. D and E dive, and the tail swings a different way in each. Three zones share the edge AB: ABC above, ABD and ABE below.

Start at C. Drag the kite straight down past AB. ABD and ABE can both put the kite on the cursor, so the solver has to choose. Tom suggested two rules. The chooser has both:

- **least state movement**: the zone whose weights change least on this drag
- **least movement of unheld points**: the zone where the points you are not holding move least (here, the tail)

Drag down. Press Reset. Switch the rule. Drag down again. The readout prints each candidate's score.

```ecg
title: A kite at a fork
examples:
  - { id: A, points: { kite: [0, 0], tail: [-2, -4] } }
  - { id: B, points: { kite: [10, 0], tail: [12, -4] } }
  - { id: C, points: { kite: [5, 10], tail: [5, 6] } }
  - { id: D, points: { kite: [5, -10], tail: [5, -8] } }
  - { id: E, points: { kite: [5, -20], tail: [15, -24] } }
zones:
  - [A, B, C]
  - [A, B, D]
  - [A, B, E]
layout: { A: [-1, 0], B: [1, 0], C: [0, 1], D: [0, -1], E: [0, -2] }
start: C
strokes: [[kite, tail]]
knobs: [chooser]
view: [-15.5, -28, 44, 44]
```

Neither rule wins every time. The knob is there so you can pick.
