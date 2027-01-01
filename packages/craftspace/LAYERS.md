# Layers: a whole program behind the space

CraftSpace's stage can have background layers, behind the things, and a layer can hold a whole
program. The first is VitaMoo, the player for The Sims' characters, in its entirety: its stage of
dancing Sims behind the space's things, the things floating in front
([the VitaMoo guide](../cabinet/guides/vitamoo.md)). None of this is built yet.

## Its controls

A program in a layer still needs its controls. VitaMoo has sidebars, and there are two ways for them
to work inside a space:

- **Fold out in place.** The program folds out its own sidebars over its layer, to operate it, as
  long as nothing of the space's is in the way. The space moves its things aside, or the sidebars
  wait until the way is clear.
- **A placement protocol.** The program asks the space where its sidebars should go, and the space
  places them in its own overlay sidebar container, beside the space's own panels. This is the idea
  of OLE's menu merging, where an embedded document, activated in place, put its menus into its
  container's menu bar, the two sharing it while it was active.

With the protocol, the space's panels and the program's sit together, in one place, and fold, move
and close the same way, as tab windows do ([WEBTOP.md](../../apps/ties/WEBTOP.md#tab-windows-a-pie-menu-window-manager)).

## Layers and the rest

A layer takes part in the protocols it knows and ignores the rest, as every thing in a space does
([README.md](README.md#any-kind-of-thing-in-any-space)). VitaMoo in a layer can answer to the same
blends, journals and music as the space in front of it, so a production number and the things in
front of it can be performed together ([BLENDING.md](BLENDING.md)).

## Steps

1. A background layer behind the things, holding a page.
2. VitaMoo in a layer, whole.
3. Its sidebars folding out over its layer when the way is clear.
4. The placement protocol: a program's panels placed in the space's sidebar container.
5. A layer in the space's setups and journals, blended and performed with it.

The other designs for CraftSpace are listed in [README.md](README.md#designs-for-what-comes-next).
