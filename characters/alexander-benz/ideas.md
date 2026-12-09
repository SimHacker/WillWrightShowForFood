# Ideas to explore with Alexander Benz 🏡🍐

*A design session, not a puff piece. Not quotes, and not claims about what Alexander thinks until he
says it himself. Everything about Goodies here is from [goodiesgame.com](https://goodiesgame.com/)
and its [Game Log](https://goodiesgame.com/devlog), including the
[October 2026 Q&A](https://goodiesgame.com/devlog/your-top-20-goodies-questions/), as of 9 December
2026.*

## The bridge: Sims 1 ⇔ Soul City ⇔ Goodies

Goodies already have what the bridge carries. A first pass at the facet map, to tear apart with
him:

| Facet | The Sims 1 | The Sims 2 | Goodies | Soul City |
|---|---|---|---|---|
| Personality | Five traits (neat, outgoing, active, playful, nice), zodiac sign derived from them | Personality points plus aspiration | Five traits from a growing list, likes, dislikes, star sign | The integers, plus narrative traits and a mind mirror |
| Drive | Motives | Aspirations, wants and fears | Life aspiration, wants, a specific fear, a planned lifelong want | Goals that survive the crossing |
| Memory | What the save fields hold | Memories | Short-term (a week) and long-term (for life) | Everything, across crossings |
| Relationships | Daily and lifetime scores | Same, plus memories of each other | Relationship cards (Fond of Leo), trust, promises | "Rivals since the kitchen fire" |
| Their own words | None | None | A journal of each Goodie's day | The soul's own voice |
| Album | Family Album | Storytelling mode | Scrapbook-style HUD | [Soul Album](../../catalogs/soul-city/soul-angel.md#the-soul-album-engine) |

Specs to start from: [Soul Angel](../../catalogs/soul-city/soul-angel.md) ·
[the Soul Bridge SDK](https://github.com/SimHacker/MicropolisCore/blob/main/apps/screen-angel/modules/soul-angel/SOUL-BRIDGE-SDK.yml) ·
[SOUL-MODEL.md](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/SOUL-MODEL.md) ·
[the Tiny Life bridge, as a sibling](../../repo-shows/will-wright-premiere/game-bridge-sims1-tinylife.yml).

## Engine-room segments

1. **The evening everyone starved.** In Game Log #1 his household starved beside six cooked meals,
   because the game was looking for one particular stove and counter. The Sims solved the same
   problem by turning it inside out: objects advertise what they offer, so any stove a player buys
   works. Walk through SimAntics advertisements with the person who asked Don about SimAntics in
   2013.
2. **The simulation lab.** He runs households for whole in-game weeks with no graphics, to see
   whether a family makes it to Friday. That's a headless simulator, which is what a bridge needs
   to test a soul arriving from another game. Could a lab run take a Sims 1 family as input?
3. **Promises and gossip with provenance.** Promises on a noticeboard, gossip that records who said
   it, and reputation that depends on who you ask. Compare notes with MOOLLM's character memory and
   Soul City's provenance on every story card.
4. **Characters who remember what you said.** Jeff Gomez's essay on Henry Jenkins's blog, 9 Dec
   2026, wishes for characters who remember what you said, weigh it against what they know about
   you, and decide for themselves; it cites Prom Week. Goodies is building that. Read the passage
   to him and ask what he'd add.
5. **Animation.** He's asking for animation help. [VitaMoo](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo)
   is The Sims' character animation system, rewritten in TypeScript, and the dancing-game idea is
   still open.
6. **Five traits and a star sign.** Where Goodies agrees with The Sims 1, where it breaks from it,
   and why.
7. **Jealousy, and who saw what.** In his
   [October 2026 Q&A](https://goodiesgame.com/devlog/your-top-20-goodies-questions/#rejecting-unwanted-flirting)
   ([video at 26:28](https://www.youtube.com/watch?v=NOzKa3Gy83Q&t=1588s)), Alexander describes
   fixing his jealousy and flirting systems so they track who started a flirt and whether it was
   turned down: a spouse who watches their partner reject someone feels more secure. Nobody reacts to
   a kiss they didn't
   [see or hear about](https://goodiesgame.com/devlog/your-top-20-goodies-questions/#witnesses-secrets-and-gossip).
   Put him together with [Patrick J. Barrett III](../patrick-j-barrett-iii/), who programmed The
   Sims 1's social interactions, to compare how each game decides who's jealous of whom, and why.
   The slap has history in The Sims: the 1998 prototype slapped
   [a woman who tried to kiss another woman](../patrick-j-barrett-iii/same-sex-relationships-the-record.md#the-short-version),
   a rule nobody wrote down that Patrick's rewrite replaced. Then play the
   [Slap Conga](../../bits/gag-slap-conga/gag-slap-conga.yml): see how many jilted ex-lovers you
   can get to line up and slap you one by one. Don did it once in The Sims 1. Would Goodies'
   witness rules let the line form, and would a rejected flirt in front of the queue shorten it?
   Then the sequel, [parallel slapping](../../bits/gag-slap-conga/gag-slap-conga.yml): jealousy as
   a group social activity, the consequence of too much time in the hot tub and heart bed with too
   many people. Bring in [Irk](../eric-hedman/), who designed the love bed and the hot tub.

8. **OpenTS2 and LazyDuchess.** A volunteer on Goodies, LazyDuchess, wrote
   [OpenTS2](https://github.com/LazyDuchess/OpenTS2), an open-source reimplementation of The Sims 2
   in Unity, the engine Goodies uses ([Q&A §9](sources/qa-2026-10.md)). With VitaMoo reading The
   Sims 1 and OpenTS2 reading The Sims 2, the bridge could reach both games Goodies takes after.
   Invite LazyDuchess too.
9. **SimPort was a Soul City prototype.** In 2011 he covered The Sims 3 Showtime's SimPort on The
   Sims Journal: a Sim visits a friend's game to perform, custom content stripped, and comes home
   with money, a stamp and experience, with reports on how the host treated them
   ([SimGoodie era](sources/simgoodie-era.md)). What worked, what EA dropped, and what a bridge
   should carry back.

10. **Plug-in objects in plain language, run as Korz.** The Zork plan applied to life sims
    ([case-life-sims.md](https://github.com/SimHacker/moollm/blob/main/designs/korz/case-life-sims.md)):
    every Goodies system he has added (who started a flirt, who witnessed it, promises, the drama
    setting) is a new dispatch dimension. Objects written in plain language, compiled by an LLM
    into JavaScript, assembled by the Korz module into a sea of slots, and run inside Unity.
    Don's [bridge](https://github.com/SimHacker/bridge) (the current UnityJS) exposes the game's
    objects, components and data to JavaScript by reflection; an in-process engine such as PuerTS
    would be one more transport. Don offers it to Alexander freely, with his help. Thought bubbles
    are Korz's `why`.

## Fun beats

- **Channel None.** Some old televisions in Goodhaven still pick up Channel None after midnight;
  the station is defunct. The Soul City Broadcast Network could revive it.
- **The Golden Pear.** "Hand-finished. Please stop asking." A Golden Pear award for the best Soul
  City crossing?
- **Indie life-sim roundtable.** Alexander and [Ell](../ellpeck/) (Tiny Life): two solo developers,
  two takes on what Will's games left on the table, one bridge.

## Only if he wants to

- Accessibility, and his Game Log post on how living with chronic pain informs the game.
- Language models in the game: his call entirely. Don't assume he wants them, or doesn't.

## Ethics

- His game, his roadmap, his design calls. The bridge offers to carry his characters; it doesn't
  ask him to change them.
- From our private messages, only work topics appear here, mostly Don's side of them. Nothing
  personal. He can ask for anything to be changed or removed.
- He edits this portrayal in [`CHARACTER.yml`](CHARACTER.yml) anytime.

Each of these has a fuller write-up with questions for him: [topics](README.md#topics-to-talk-about).

↑ [`README.md`](README.md) · [`invitation.md`](invitation.md) · [`sources/`](sources/README.md)
