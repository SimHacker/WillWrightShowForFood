# Which model? Essentialism, emergence, and a game that keeps people alive

A segment for [Did The Sims Make You Gay?](README.md), with
[Rictor Norton](../../characters/rictor-norton/), [Alexander Avila](../../characters/alexander-avila/),
[Patrick Barrett](../../characters/patrick-j-barrett-iii/), [Lumpinou](../../characters/lumpinou/)
and Don.

**The question.** Whether sexual orientation is innate or constructed is not settled for people.
A game still has to pick a model. If one of the game's purposes is to give people, young queer
people above all, a safe, happy, unjudging place to try things, and so to help keep them from
depression and suicide, which model serves that best?

The purpose is Don's, stated in his 1998 design review: "anyone offended by that needs to grow up
and get a life, and hopefully our game will help them in that quest"
([the record](../../characters/patrick-j-barrett-iii/same-sex-relationships-the-record.md)).
Will Wright's answer to theory questions is on record too. Asked by an architecture magazine which
urban paradigm shaped SimCity, he said, "I just kind of optimized for game play"
([Don's account](https://donhopkins.medium.com/designing-user-interfaces-to-simulation-games-bd7a9d81e62d),
[repo copy](../../characters/will-wright/sources/1996-04-26-winograd-interfacing-to-microworlds/medium-article.md)).

## The models on the table

| Model | Who | What it says about a Sim |
|-------|-----|--------------------------|
| Kiss, then slap | The 1998 prototype, by default | Everyone is straight, and the game punishes the attempt |
| Two numbers, 0 to 100 | Don, Draft 3 review, 7 Aug 1998 | Each Sim has a fixed likelihood of romantic interest in each sex, "partially influenced by random factors" |
| Behavior, not a property | Patrick, The Sims (2000) | Nothing. Any Sim can try romance with any Sim; preference forms from what they do |
| Settings with an "exploring" switch | EA, The Sims 4, July 2022 ([EA's explanation](https://www.ea.com/games/the-sims/the-sims-4/news/sexual-orientation-in-the-sims-4)) | Optional checkboxes for romantic attraction and WooHoo interest, and "exploring: yes/no". Left alone, a Sim keeps the old behavior: "no inherent attraction to a specific gender, their attraction can shift through gameplay" ([patch notes](https://www.ea.com/games/the-sims/the-sims-4/news/update-7-26-2022)) |
| Discovery as gameplay | Lumpinou's overhaul (2022) | Gender identity and orientation on separate axes; self-discovery and coming out played through interactions; a neighborhood populated by tunable percentages; all of it switchable |

## The positions, in their own words

**Rictor Norton** calls himself an essentialist: "I believe that homosexuals are born and not made."
His essentialism is narrower than its caricature. He holds that there is "a core of queer desire …
stable or fixed in its basic pattern", but he tries "not to confuse the constancy of the desire with
the variability of its expression", and says "Self-presentation can be carefully constructed even
though it is founded upon an innate self-conception." From the testimony he has collected, queerness
"dawns around the age of six or seven, or, if it comes later, it surfaces with the feeling that it is
something that has lain dormant in the personality, but was always there"
([Essentialism](https://rictornorton.co.uk/social03.htm), 2002, updated 2008).

**Alexander Avila** reads the first Sims through Judith Butler: "For The Sims, queerness is not
something that is essential or innate — but something that is performed." Of the 2022 update: "queerness
is no longer something performed. It is no longer a practice. It is an identity programmed by a set of
parameters." He also notes the cost of the alternative: once same-sex marriage arrived in The Sims 3
with no queer community, history or markers, he asks whether gay Sims "actually exist at all"
([MOOLLM summary of the essay](https://github.com/SimHacker/moollm/blob/main/designs/sims/sims-queer-identity-formation.md#evolution-of-sexual-orientation-mechanics)).

**Don** calls the debate a red herring for this purpose: "Humans have the right to choose who they
love regardless of whether it's predetermined or performative"
([MOOLLM essay](https://github.com/SimHacker/moollm/blob/main/designs/sims/sims-queer-identity-formation.md#the-nature-vs-nurture-debate-is-a-red-herring)).
He now says Patrick's design was better than his own two numbers.

**The players**, in Avila's comment section, say both things. Some found something already there;
some tried things on; some objected to the 2022 settings: "I cannot live in my pansexual dreamworld
anymore" ([comment themes](https://github.com/SimHacker/moollm/blob/main/designs/sims/sims-queer-identity-formation.md#theme-6-criticism-of-the-2022-sexual-orientation-update)).

## A proposed answer, for the panel to attack

**The orientation that matters is the player's, not the Sim's.** A Sim is a mask the player tries
on. Rictor's account and Avila's give the same instructions for that mask, for different reasons:
if desire is innate, the player needs room to find what "was always there"; if identity is
performed, the player needs room to perform it. Either way the game must not answer the question
for the player. So the game doesn't have to settle the theory. It has to avoid settling it on the
player's behalf.

That splits the design into three layers:

1. **What the player may do: anything, any time, undone at will.** Any Sim can try romance with any
   Sim. Nothing is gated, nothing is punished, and "quit without saving" stays a feature: players in
   the comments used it to hide their Sims from their parents. Every model above except the slap
   allows this.
2. **What the game says about a Sim: nothing, unless the player says it.** A label is the player's
   own statement, editable any time, never a hidden trait rolled at birth. This is where Don's 1998
   numbers fail as a default: random, hidden, binary, and the game decides who you are. As a dial the
   player sets, they are fine.
3. **How the other Sims behave.** Here a model is unavoidable, because autonomous Sims flirt. A
   player whose lesbian Sim keeps getting advances from men, or whose asexual Sim keeps getting
   advances from anyone, is being told who she is. Autonomy should respect what the player has
   declared, and otherwise follow the history of the relationship, which is Patrick's rule.

Patrick's model as the default, with player-written declarations and an "exploring" state on top,
is close to where EA landed in 2022, by keeping the old behavior unless the player opts in.
Lumpinou goes further in two directions the panel should weigh: coming out as something you play
through rather than a setting, and a neighborhood that isn't uniformly anything.

**What emergence alone loses.** Avila's point about The Sims 3 stands: a world where everyone is
everything has no community, no history and no one like you to find. The safety goal needs that
too. In The Trevor Project's 2024 survey of 18,663 LGBTQ+ people aged 13 to 24 in the US, those with
an affirming home reported attempting suicide in the past year at 9% against 13% without, and 68%
found affirming spaces online, more than anywhere else
([survey](https://www.thetrevorproject.org/survey-2024/); a cross-sectional survey, so an
association, not a measured effect of games). That argues for the community layer: shared stories,
named identities chosen by players, and a place to show your family to people who will cheer: the
Exchange that was, and [Soul City](../../characters/don-hopkins/sources/qgcon-inclusivity-paper/soul-city-soul-saver-thesis.md). The core mechanic should stay out of the way; the community around
it does the affirming.

**Where every theory agrees:** the slap. Under essentialism it punishes what someone is; under
performativity it punishes what someone does. It was the one model nobody chose.

## Questions

These now live on the panel, where each panelist has a seat and answers collect as they arrive:
[the panel so far](questions.md) ([`questions.yml`](questions.yml)). The first ones asked:

- **Rictor:** Is Patrick's model the anti-essentialist one, as the record says, or is it the model an
  essentialist should want, since it lets innate desire show itself instead of having a number
  assigned? Is a randomly rolled orientation more essentialist, or just more bureaucratic?
- **Alexander:** If the 2022 default still behaves like the 2000 game, is the parameter really the
  identity, or only a label the player may choose to write? Does Lumpinou's played coming-out restore
  queerness as a practice?
- **Patrick:** Did you think of it as a theory at all, or, like Will, did you optimize for game play?
- **Lumpinou:** Why make discovery and coming out gameplay instead of settings, and what did players
  tell you?
- **Don:** Two numbers in 1998 and the red-herring argument in 2026: what changed your mind?
- **Everyone:** What should an autonomous Sim do when it doesn't know?

↑ [Did The Sims Make You Gay?](README.md) · [Rictor Norton](../../characters/rictor-norton/) ·
[I'm Queer Therefore I Sim](../im-queer-therefore-i-sim/README.md)
