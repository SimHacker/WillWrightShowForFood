# Game bridge: The Sims, Soul City and Tiny Life

*The first federation spoke: Ell's indie life sim as the landing world
for evacuated Sims souls. Machine-readable seed:
[game-bridge-sims1-tinylife.yml](game-bridge-sims1-tinylife.yml).*

In one line: [Tiny Life](https://tinylifegame.com/) exports
households and lots with story text. They stay in Soul City for a
while and are then compiled into Sims 1 and other game content. We
build on Ell's Workshop and don't replace it.

## Soul City as waystation

Soul City is where souls stop between worlds, the waystation in Will's
Repo Show invitation (Proxi, Soul City, The Sims). The soul file
travels, and each world renders it in its own medium. The compiler
turns soul events into Sims 1 pure content injection: objects, skins
and album pages.

## Why Ell

[Ellpeck](../../characters/ellpeck/README.md) (Ell, @ellpeck.bsky.social,
studio Ellpeck Games) is a friend. Don has talked with Ell before, and
Don's quote is on the game's Praise page. Tiny Life is an Early Access
life sim by a solo queer developer: no generative AI, hand-made pixel
art, written in C#, with a full open-world simulation that keeps running
off-screen. It is an indie alternative to the repetitive output of the
large life-sim publishers.

Both sides already have what the bridge needs. Tiny Life ships
export and import of households and lots, story descriptions embedded in
shared content, and a Steam Workshop plus a C# mod API. The Sims side
has a gap:
[the Legacy Collection shipped without the Exchange, the Internet
button, or Sims Creator](../../characters/will-wright/sources/sims1-legacy-collection-exchange-gap/README.md).

## The demo, happy path

1. Export the Walden household from Tiny Life: the lot description plus
   the Tiny bios.
2. Soul City layover: a soul-file facet holding names, relationships,
   skills and story markdown.
3. Optional procreation or memorial step, from the sibling seed.
4. Compile to a Sims 1 `.fam` or house bundle, or to a Soul City git
   drop for Legacy Collection players.

In the other direction: Family Album YAML in git becomes a soul file,
which becomes a Tiny Life household import JSON.

## Live show beats

- Read Don's site quote back to Ell, then build the bridge live:
  pair-program the Soul City facet schema from Tiny Life's export
  format.
- Plumbella and James Turner praised Tiny Life while the EA Creator
  Network exodus was under way. This is indie solidarity, not a pile-on.
- Ell's anxiety about Paralives, answered with the Stardew lesson:
  games inspired by an earlier game lift the whole genre.
- Workshop versus git pull request: two cultures of permanent URLs,
  complementary channels, one soul file.

## Non-goals

Replacing Steam Workshop or Ell's Discord community; implying EA or Tiny
Life endorsement without consent; shipping the bridge without Ell's
cooperation on the export format.

## Related

- [Ell's bridge page](../../characters/ellpeck/bridge/soul-city-bridge.md) · [Ell's invitation](../../characters/ellpeck/invitation.md)
- [Soul City catalog](../../catalogs/soul-city/README.md)
- [The 2026 thesis: Soul City and Soul Saver](../../characters/don-hopkins/sources/qgcon-inclusivity-paper/soul-city-soul-saver-thesis.md)
