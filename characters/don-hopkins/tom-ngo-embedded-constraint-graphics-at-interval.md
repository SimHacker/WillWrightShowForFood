---
title: Tom Ngo's Embedded Constraint Graphics (ECG) at Interval
author: Don Hopkins
era: interval-research
character_id: don-hopkins
tags:
  - embedded-constraint-graphics
  - ecg
  - tom-ngo
  - golan-levin
  - interval-research
  - direct-manipulation
  - simplicial-complex
  - barycentric-coordinates
  - patent
patent:
  number: US5933150
  filed: 1996-08-06
  expired: ~2016-08
related:
  - interval-research-pluggers-and-mediaflow.md
  - breakfast-simplex-barycentric-direct-manipulation.md
  - pie-menus-chi-88-and-beyond.md
  - ../golan-levin/README.md
  - ../../process/trails/direct-manipulation.md
hn_sources:
  - url: https://news.ycombinator.com/item?id=12572696
    thread: "Show HN: G9.js – Automatically Interactive Differentiable Graphics (2016)"
---

# Tom Ngo's Embedded Constraint Graphics (ECG) at Interval

**Embedded Constraint Graphics (ECG)** — Tom Ngo's constraint-based animation system at **Interval Research Corporation**. Example images at the **vertices** of a **simplicial complex**; drag a feature on screen and the system maps your motion into **barycentric blend weights** in the state space. Patent filed **6 August 1996**; expired roughly **twenty years later** (Don noticed when commenting on **G9.js** in September 2016).

> *Gluing high-dimensional simplices at their edges and faces is an extremely general way to represent blending manifolds — in the same way that gluing polygons together has done us so much good in 3D modeling.* — **Tom Ngo** (to Don, after the patent expired)

**In this repo:** Interval overview · [Dark Breakfast / breakfast simplex](breakfast-simplex-barycentric-direct-manipulation.md) · [MediaFlow](mediaflow-design-comments.md) · [Golan Levin](../golan-levin/README.md) · [Direct manipulation trail](../../process/trails/direct-manipulation.md)

---

## What ECG does

ECG builds **directly manipulable interactive graphics from target examples**:

1. **Example states** live at **vertices** of a geometric shape (triangle, tetrahedron, higher simplex).
2. **Compatible subsets** of examples span **simplices** (*zones*).
3. All zones glued along shared faces form a **simplicial complex** — the full **state space**.
4. A point **inside** a simplex is a **barycentric blend** of the corner examples (weights sum to 1, all positive in the standard formulation).
5. When you **drag** eyes, mouth, or limbs on screen, the system maps **direction and amount** of drag at that location into movement in the **n-dimensional interpolation space** — typically via the **Moore–Penrose pseudoinverse** of a **Jacobian** (same linear algebra family as **inverse kinematics**).

You do not twiddle abstract sliders for blend weights. You manipulate **concrete outcomes**; the solver recovers coordinates.

Patent abstract (condensed): examples grouped into subsets that interpolate; animations as sequences of blended states; **clip motion**, **clip character**, **clip art** as composable components; automatic registration so frames do not drift unnaturally as the animation proceeds.

**Patent:** [US5933150 — System for image manipulation and animation using embedded constraint graphics](https://patents.google.com/patent/US5933150). Inventors J. Thomas Ngo and Bruce Randall Donald; granted 3 August 1999; expired 6 August 2016.

**Simplicial complex:** [Wikipedia: Simplicial complex](https://en.wikipedia.org/wiki/Simplicial_complex) · **Barycentric coordinates:** [Wikipedia: Barycentric coordinate system](https://en.wikipedia.org/wiki/Barycentric_coordinate_system)

---

## Mouther — Golan Levin, Malcolm Slaney, Tom Ngo

**Golan Levin** used the ECG graphical editor to build the vector face cartoons for [**Mouther**](https://www.flong.com/archive/projects/mouther/) — drag eyes, mouth, and features on the drawing the way you naturally want to. Brilliant for cartoony direct-manipulation UI widgets.

Interval colleagues on the same Camelot floor as [MediaFlow](mediaflow-design-comments.md), [Bounce TV bots](interval-research-pluggers-and-mediaflow.md), and the [Pluggers](https://donhopkins.com/home/interval/pluggers) survey.

---

## Don's HN comment when the patent expired (2016)

Thread: [**Show HN: G9.js – Automatically Interactive Differentiable Graphics**](https://news.ycombinator.com/item?id=12572696) (September 2016)

Don's comment (abridged):

> That is a neat idea! It reminds me of another cool constraint based animation system called **Embedded Constraint Graphics** that Tom Ngo developed at Interval Research Corporation… So hey, didn't that patent just expire a month ago?
>
> Golan Levin used the ECG graphical editor to create the vector based face cartoons for his **Mouther** project, by simply dragging the eyes and mouth and other features around like you'd naturally want to be able to do.
>
> It's a really brilliant way to automatically create directly manipulatable interactive graphics from target examples, which you can interpolate between along multiple dimensions at once (**zones of a simplicial complex**), by dragging different parts of the graphics appropriately.

Don quoted the patent's explanation of two triangles **ABC** and **ABD** sharing edge **AB**, barycentric weights like `(0.6, 0.3, 0.1)` for a point inside triangle **ABC**, and motion along edges as smooth transitions between figure poses.

**Antimatter15** (Carbide / G9) replied that ECG is fascinating prior art; Don agreed about **Sketchpad** lineage and pointed to **James Gosling**'s CMU thesis *The Algebraic Manipulation of Constraints* ([CMU-CS-83-13](http://reports-archive.adm.cs.cmu.edu/anon/scan/CMU-CS-83-13.pdf)).

---

## Modern echoes

| System | Echo of ECG |
|--------|-------------|
| [**G9.js**](https://github.com/bijection/g9) / Carbide | Gradient descent on constraint cost while dragging shapes |
| **Apple ARKit** `ARFaceAnchor` blend shapes | Named facial coefficients (`mouthSmileLeft`, `jawOpen`, …) driving a mesh |
| **Blender FaceIt**, Unity `SkinnedMeshRenderer` | Blend-shape weights — often slider-driven; ECG asks: **drag the face, solve the weights** |
| **LLM embeddings** | High-dimensional weighted blends — implicit simplex geometry, learned not authored |

Don's later [**breakfast simplex**](breakfast-simplex-barycentric-direct-manipulation.md) essay applies the same machinery to moultano's *Dark Breakfast* triangle — and to [**pie menus**](pie-menus-chi-88-and-beyond.md) as radial simplex parameterization.

---

## Application — WigFabrik + Faceball (reimplementation targets)

Don's picks for what to build with a re-implemented ECG (patent's expired — it's free now):

### WigFabrik / Wig-M-Porium (Soul City craft shop) — public showcase

The [WigFabrik](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/the-computer-as-portal.md#6-wigfabrik--wigomatic-and-the-character-customization-studio)
(*wig factory* — Dutch-hybrid shop name; aka Wig-M-Porium; WigOMatic is the in-game wig-manager appliance the shop sells) is the **perfect shippable
demo** of ECG brought forward:

- **Multitarget mesh interpolation** — hair-cap / silhouette / volume exemplars at simplex vertices
- **Multitarget texture interpolation** — same (or linked) weights over SPR2 / UV atlases
- **AI image generation** — author *new* texture maps and hair patterns as ECG targets; optional
  mesh-target generation; weights still solved by drag (ECG), not by the LLM
- Compiles to Sims-1 head-skin IFF via Adventure Compiler → `Downloads/`

Camp on the outside (finger waves! powdered curls!), Interval math on the inside. Tom would be
thrilled to discuss it on a Repo Show — funny product, serious prior art, patent free.

### Faceball parameterized parts + puppet faces

- **Parameterized cartoon parts.** The [Faceball](../../apps/performance-space/faceball-construction-set.yml)
  soft-body parts — the componentized, Spore-count cartoon "ta-tas", dongs, and custom shapes — are
  exactly **example-based blend shapes**: draw a few example states, drag to interpolate. Don's words:
  *"reimplement Tom Ngo's ECG to animate parameterized boobie cartoons — perfect application."*
- **Facial expression interpolation** for the video puppets (the Mouther job, brought forward): drag
  the mouth/eyes on the drawing; solve the blend — feeding ARKit-style blend-shape coefficients or a
  **Blender FaceIt** rig instead of hand-tuned sliders.
- **The through-line:** same barycentric machinery as the [Bounce](interval-research-pluggers-and-mediaflow.md)
  scrub-puppets and the pie-menu-as-simplex UI — direct manipulation, no AI required (AI's a bonus
  for *authoring* targets; ECG still *solves* the weights).

*Status: design target in MicropolisCore portal + Soul City craft-shop specs. The engine runs, as a page you can play with: [Toward a blend you can push](https://hyperties.org/read/ecg/toward-a-blend-you-can-push/). Its source, lessons, design and patent reading are in [`packages/ecg/`](../../packages/ecg/README.md).*

## 2013 — ECG conscience at Syntertainment

October 2013, Will Wright's Syntertainment: Don pitched a **character designer** for small
multitouch screens — interpolating between multiple mesh deformations (artist-authored heads,
noses, hair, expressions), with inverse-kinematics-style solving that turns finger drags
(multitouch, arbitrary finger count) into blend-weight changes: touch Ernie's head, pull up,
get Bert. The math is explicitly **interpolating through a simplicial complex** — targets at
vertices, gateways between simplexes, guarded state machines, easter-egg mazes, springy
negative-weight squash-and-stretch, "melting" taggable mesh regions.

Then the load-bearing paragraph — Don proactively disclosed the related IP before anyone asked:

> One important issue I have to bring up, is that it's inspired by, but different than, a
> two-dimensional technique developed by Ton Ngo at Interval Research, which I learned about
> when I worked there. He has a patent on his technique for 2D graphics, called ECG…
> Another possibility would be licensing that patent… I am friends with Tom Ngo on facebook.
> He's a really nice guy, and very brilliant. I won't mention anything to him about it without
> hearing from you, but if you like we could discuss it with him.

Same conduct as the pie menu story, opposite side of the table: **find the prior art yourself,
name it, credit it, offer to bring its author in** — the anti-Alias. (Will's team went with a
genetic exploration approach for the prototype instead; the ECG patent expired ~2016, freeing
the technique for the Faceball plans above.)

Full thread receipts: Don's private correspondence archive.

## See also

| Link | Why |
|------|-----|
| [`@wwsff/ecg`](../../packages/ecg/README.md) | The reimplementation: [course](../../packages/ecg/COURSE.md), [design](../../packages/ecg/DESIGN.md), [patent notes](../../packages/ecg/PATENT-NOTES.md), [references](../../packages/ecg/REFERENCES.md), [view blending](../../packages/ecg/VIEW-BLENDING.md) |
| [Interval Research — Camelot](interval-research-pluggers-and-mediaflow.md) | Era context — Director plugins, Bounce, MediaFlow, visiting speakers |
| [Declarative Dragging and direct manipulation](declarative-dragging-and-direct-manipulation.md) | D2 (2026) compared with ECG: speculative views vs drawn examples, `vary` vs Jacobian pseudoinverse, single touch vs multi-handle |
| [Breakfast simplex & barycentric UI](breakfast-simplex-barycentric-direct-manipulation.md) | Don's 2025 HN essay — ECG applied to egg/milk/flour space |
| [Pie menus CHI'88](pie-menus-chi-88-and-beyond.md) | Direct manipulation in practice — radial menus as simplex UI |
| [Golan Levin](../golan-levin/README.md) | Mouther, computational media at Interval and CMU |
| [Tom Ngo](../tom-ngo/README.md) | Character room + invite |
| [Repo Show seed — Tom + Golan ECG/Mouther](../../repo-shows/tom-and-golan-ecg-mouther/) | Pair brainstorm (WigFabrik + SVG/Canvas/WebGPU); conversation not code |
| [WigFabrik / portal §6](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/the-computer-as-portal.md#6-wigfabrik--wigomatic-and-the-character-customization-studio) | Public ECG showcase craft shop |
| [Brainstorm heartbeat](../../process/brainstorm-heartbeat.md) | Guests talk designs; others implement |
| [Direct manipulation trail](../../process/trails/direct-manipulation.md) | Broader Repo Show thread |

*HN primary source:* [news.ycombinator.com/item?id=12572696](https://news.ycombinator.com/item?id=12572696)
