# Soul City

Summary files: [`CATALOG.yml`](CATALOG.yml) · [`../GLANCE.yml`](../GLANCE.yml) · [`../README.md`](../README.md)

MOOLLM: the place, [`skills/soul-city/`](https://github.com/SimHacker/moollm/tree/main/skills/soul-city) · souls, [`skills/soul/`](https://github.com/SimHacker/moollm/tree/main/skills/soul) · [SOUL-MODEL.md](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/SOUL-MODEL.md). Starting map: [`examples/adventure-4/`](https://github.com/SimHacker/moollm/tree/main/examples/adventure-4). Also [`mind`](https://github.com/SimHacker/moollm/tree/main/skills/mind) · [`character`](https://github.com/SimHacker/moollm/tree/main/skills/character). Ethics: [soul](https://github.com/SimHacker/moollm/blob/main/skills/soul/ETHICS.md) · [mind](https://github.com/SimHacker/moollm/blob/main/skills/mind/ETHICS.md) · [character](https://github.com/SimHacker/moollm/blob/main/skills/character/ETHICS.md) · [representation-ethics](https://github.com/SimHacker/moollm/tree/main/skills/representation-ethics). The adventure as a [method of loci](https://news.ycombinator.com/item?id=29330901). Product: [MicropolisCore soul-city](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/soul-city.md).

Soul City is where characters from different games live and travel between them. A character's
soul is the file that holds who she is, so she can move from one game to another. Soul City is
also the platform for creating, publishing and sharing Sims content, not one more catalog among
the others.

The name was `micropolis-home` until 2026-07-08. "Soul" is now the family name: it ties the
project less to Micropolis, which stays the city simulation, and the platform takes the name of
the city between games. Creating, publishing and sharing happen inside Soul City, in its
districts: Plaza (browse and make), Depot (upload and download), Station (bridges to other games)
and Terminal (where characters arrive).

## What it is

### Media pages as reusable authoring inputs

This is a design, not a shipped workflow. Pages can be imported from a game's album, captured
without a save parser where that is permitted, or created by the user. They use
[Dublin Core metadata](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/) plus
game-specific extensions. Pages form a graph; a linear album, slideshow or book is a bounded route
through it.

The planned object generators take pages and routes as input, with templates and build settings.
They keep source revisions and the object GUIDs they allocated, so a user can add recordings to a
jukebox or slides to a projector and update the same object. Where objects are placed in a house
save is tracked separately from the object definitions. See the
[shared model](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/SOUVENIRS.md), the
[StoryMaker plan](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/family-album-as-storymaker.md),
[object shops](object-shops.md) and the [GUID registry](guid-registry.md).

Soul City rebuilds the Sims 1 content-creation tools as a web platform, for families like the one of [the grandmother who learned Photoshop to make Sims furniture for her grandchildren](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/soul-city.md#the-grandmother-who-made-furniture-for-the-sims):

| Layer | Examples |
|-------|----------|
| Create | Transmogrifier, RugOMatic, WigFabrik (ECG multitarget mesh and texture, plus AI hair maps), SimShow preview, authoring with MOOLLM's help |
| Publish | Hosted CARD directories, git repositories, branching dialog objects, saves that can go out and come back |
| GitHub distribution | Metadata catalogs and free content in public repositories ([spec](github-distribution-model.md)); MOOLLM skills and Soul City in [moollm](https://github.com/SimHacker/moollm); a replacement for The Sims Resource and Sims File Share for work that lives in repositories |
| Share | Reviving the Sims Exchange, family albums, federated storefronts, Repo Show homefun (projects the audience builds after a show) |
| Browser ecosystem | Reading and writing saves, with no zip files or Explorer, and a replacement for the Share button ([spec](browser-ecosystem.md)) |

## Steam Community Guides

These are official player guides on the Community Hub of
[The Sims Legacy Collection](https://store.steampowered.com/app/3314070/The_Sims/), not a separate
Steam app. They are guides that link out to Soul City on the web and to Repo Shows (shows built
as public git repositories). Readers install nothing.

The guides do four jobs:

1. Create, publish and share: the web tools and federated user-created content described above.
2. A Repo Shows channel: finding and promoting Repo Show episodes ([the Will Wright show](../../repo-shows/will-wright-premiere/), the guest network, live and recorded, GitHub, and TicketPRs, the pull requests that get you a seat).
3. The Sims and bridges: an archive of shows about The Sims' history, and Soul City episodes about bridges to other games.
4. They require The Sims on Steam, which sells the Legacy Collection, and carry a fan-guide disclaimer written to be acceptable to EA.

Distribution, web first and then a native companion app:

| Phase | Surface |
|-------|---------|
| Now | The [Soul City](CATALOG.yml) web hub and the [Steam Community Guides](steam-community-guide.md) |
| Later | [SoulAngel](soul-angel.md), a Steam companion app for Windows and Mac (Simplifier, catalog, machinima and streaming), carrying [the sims1 Soul Bridge](sims1-soul-bridge.md) and its Transmogrifier modules. Announced once the web audience is established. |

Specs: [Steam guide strategy](steam-community-guide.md) · [Steam app strategy](steam-app-strategy.md) · [Portals and modules](portals-and-modules.md) · [Stat-U-Matic](stat-u-matic.md) · [GUID registry](guid-registry.md) · [Rendering and rights](rendering-and-rights.md) · [Object shops](object-shops.md) · [sims1 Soul Bridge](sims1-soul-bridge.md) · [Membership model](membership-model.md) · landscape: [`../sims1-community-landscape.md`](../sims1-community-landscape.md)

## Federated catalogs

Each catalog keeps its own brand and storefront; Soul City is the shared infrastructure they run on:

| Catalog | Link |
|---------|---|
| SimFreaks | [simfreaks/README.md](../simfreaks/README.md): Heather Castillo |
| SimSlice | [simslice/README.md](../simslice/README.md): Steve Alvey / SliceCity |
| SimProv | [simprov/README.md](../simprov/README.md): the wedding playset |
| Zombie Sims | [zombie-sims/README.md](../zombie-sims/README.md): the current major project |

## Why now

Don built an OpenLaszlo content system for SimFreaks out of enthusiasm, not for money, and life
got in the way before it shipped. The Sims 1 being back on Steam, the federation tools, and
Heather and Steve's permission to republish their work make this the time to finish it.

Two more things make the case stronger: EA being taken private (by Saudi Arabia's Public
Investment Fund, Silver Lake, and Jared Kushner's Affinity Partners; the sources are in
[roles-not-characters.md](../../characters/don-hopkins/roles-not-characters.md)), and the Legacy
Collection's removal of the Exchange, where players shared what they made. Soul Saver, the
feature in [SoulAngel](soul-angel.md) that saves characters out of the game, moves their souls
out of platforms owned by those investors into public infrastructure checked into git, with a
central hub and connections to other games. The first of those connections is
[Tiny Life](../../repo-shows/will-wright-premiere/game-bridge-sims1-tinylife.md). The academic
framing is Don's QGCon paper,
[How Inclusivity Saved The Sims](../../characters/don-hopkins/sources/qgcon-inclusivity-paper/abstract.md):
procedural rhetoric (arguments made through a game's rules) protected the franchise through its
rules, and Soul City applies the same approach to who may publish and how players can leave
([the thesis](../../characters/don-hopkins/sources/qgcon-inclusivity-paper/soul-city-soul-saver-thesis.md)).
The name comes from [Soul City, North Carolina](../../repo-shows/will-wright-premiere/soul-city-namesake.md)
(Floyd McKissick's town, backed by Nixon's HUD, and foreclosed after Senator Helms's attacks).

For why the souls live in files and git, and what problem that solves, see the
[reply to Orion Reed](https://github.com/SimHacker/moollm/blob/main/designs/DIGITAL-TOPOLOGY-REPLY.md).

See [INTRO-NARRATIVE.md](../../repo-shows/will-wright-premiere/INTRO-NARRATIVE.md) and the
[family manifesto](../../characters/will-wright/media/sims-series-family-manifesto.md).

The design idea behind bringing characters in is this: SimCity's characters exist around the
simulation as roles (mayor, treasurer, planner), multiplayer made those roles into voting seats,
and Soul City puts traveling characters and agents into them. It is argued against Ian Bogost's
2015 essay "Better Without Characters" in
[roles-not-characters.md](../../characters/don-hopkins/roles-not-characters.md).

## The attitude

Our model is Nina Hagen. In 1976 East Germany stripped Wolf Biermann of his citizenship for
singing the wrong songs. His stepdaughter Nina demanded to be allowed to follow him, left the
country, and went on singing, louder than before. She didn't petition the state or wait for it
to change. She left and took herself with her.

Soul Saver does the same thing for characters. When the platform's owner starts charging Moola,
the Legacy Collection's real-money currency, for your own memories, we don't lobby the owner. We move the souls to infrastructure that nobody can take them out of (plain files,
git, federation), and carry on. The owner keeps the game; the characters leave with their
players.

It matters who the owners are. EA's majority owner is the Saudi Public Investment Fund, chaired by
the crown prince who, U.S. intelligence concluded, approved the operation that murdered the
journalist Jamal Khashoggi: a fifteen-man team, a forensic doctor with a bone saw, and a body
carried out of the consulate in suitcases and never recovered
([UN inquiry](https://www.ohchr.org/en/press-releases/2019/06/khashoggi-killing-premeditated-state-killing-un-human-rights-expert-says),
[ODNI assessment](https://www.dni.gov/files/ODNI/documents/assessments/Assessment-Saudi-Gov-Role-in-JK-Death-20210226v2.pdf)).
Also among the owners is Jared Kushner's Affinity Partners, which the fund gave two billion
dollars over the objections of its own screening panel
([NYT](https://www.nytimes.com/2022/04/10/us/jared-kushner-saudi-investment-fund.html)); Kushner
had defended the crown prince and now takes his fund's money. The same fund owns LIV Golf and
Newcastle United, and The Sims is the newest asset in a portfolio used to improve its reputation.
Petitioning owners like these won't work. The full sources and argument are in
[roles-not-characters.md](../../characters/don-hopkins/roles-not-characters.md).

We call it an underground railroad. It isn't the nineteenth-century network, though the
comparison is deliberate. It works the same way: when the official routes are owned and rationed, you build
parallel routes the owners can't shut down. Soul files in public git. Federation connections to
Tiny Life, Stardew Valley and any independent game that still lets players share and tell
stories. People who help characters through instead of people who keep them in. The souls leave,
and the platform keeps an empty lot.

Leaving also means something beyond the practical benefit of saving the souls of Sims that
players have put years of time and care into. Leaving is a protest: voting with your feet. Albert
Hirschman wrote that dissatisfied customers choose between exit and voice; here exit is the
voice. Every family that leaves EA's walled garden (its closed platform) for the open public commons counts as a
signature EA can see, one save file at a time. It is not a support ticket or a forum post that
moderators can delete, but a public walk out of the gate with the souls. The convenience is real,
and so is the message.

### The turnstile

So the Sims bridge on the Soul City site makes the count visible:

- A free, voluntary petition. You and every one of your characters can sign and comment. Sims
  sign their own emancipation papers in their own words, published next to yours.
- A one-way turnstile. Walk through if you want to, and it counts you. There's no login process
  to get through and no design meant to keep you from leaving; it is the opposite of a checkout
  flow, an exit that is celebrated.
- A live counter on the front page, "OVER N SIMS SOULS SAVED", in the style of McDonald's
  "over N billion served" signs, going up in public.

Nobody has to be counted, sign or speak up. But if you do, it counts, and it will be shown and
published. The counting is opt-in, and the opt-ins are the data. There is a precedent in the
family: the
[Dumbold Voting Machine](../../characters/will-wright/sources/2018-04-24-dumbold-voting-machine/README.md)
has been counting Sims' votes since 2004.

Don, Heather and Steve can also build all of it inside The Sims itself, as custom objects, the
same team that made the Wedding Playset and the tombstone generator. A petition object your Sim
signs at her own dining table, with a comment. A turnstile she walks through in her own yard. A
counter on the lawn that syncs its count with the website. The protest happens inside the game
being left, which is procedural rhetoric: the exit is gameplay, and the last thing your Sim does
in EA's game is sign her name on the way out.

### The pool

The turnstile doesn't open onto a road. It opens onto a gated pool: just a pool with a diving
board and no ladder.

Every Sims player knows what that means: removing the pool ladder so a Sim can't get out and
drowns is the game's most famous way to kill a Sim. The protest turns it into a ceremony. Diving
into a pool with no ladder stands for the fact that there is no going back. It's safe to do,
because the soul is already out, exported, committed to public git and standing in Soul City, so
what dives off the board is the shell that EA's servers keep. Sign the petition, walk through the
turnstile, take the dive: leaving in three steps, done by the character herself.

Around the pool are urns and tombstones, engraved by the
[tombstone generator](../../characters/will-wright/sources/2005-09-22-halloween-tombstones-original-sims/article.md)
in its Halloween or Solemn style, and a lot of grass, because the lawn has to hold everyone. The
cemetery grows with the count, one grave per saved soul: the in-game version of the counter on
the website, and a counterpart to the
[Original Sims cemetery](../../characters/don-hopkins/original-sims-cemetery/README.md). The very
first stone in that 2006 capture reads "Here lies Kyle Smith, who fell asleep in the swimming
pool." Those Sims drowned by accident. These Sims dive on purpose, on the record, after their
souls have been saved.

## Proof it already worked

- [SimFreaks Laszlo CMS essay](../../characters/will-wright/sources/2005-09-18-simfreaks-content-catalog-laszlo/README.md)
- [Sims Exchange](../../characters/will-wright/sources/2004-01-12-sims-exchange/README.md)
- [ShowNTell ActiveX preview](../../characters/will-wright/sources/2004-01-08-showntell-activex-preview/README.md)
- [SliceCity](../../characters/will-wright/media/sims-simslice-README.md): a nested SimCity, shipped
- [Crowd Sitter](../../characters/will-wright/sources/2018-04-23-sims-crowd-sitter/README.md) · [Dumbold](../../characters/will-wright/sources/2018-04-24-dumbold-voting-machine/README.md)

## Status

Planted: the design and the catalog federation are indexed here; the playable modules follow MicropolisCore releases.

---

↑ [catalogs](../README.md) · [sources](../../characters/will-wright/sources/README.md)

Raw directory: [browse files in this folder](./)
