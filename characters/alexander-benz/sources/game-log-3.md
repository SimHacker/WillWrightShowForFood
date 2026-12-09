# Game Log #3: More of Goodhaven and a longer memory

| | |
|---|---|
| Date | 2026-10-26 |
| Post | [goodiesgame.com/devlog/more-of-goodhaven-and-a-longer-memory](https://goodiesgame.com/devlog/more-of-goodhaven-and-a-longer-memory/) |
| Video | [My life sim has a new name, and it got deeper \| Goodies Game Log #3](https://www.youtube.com/watch?v=_6UgO02cIok), 25:20 |

SimGoodie is renamed Goodies. Game Log #3 moves outward into more of Goodhaven (a park, the Hemlock
Bend cabins, streaming and graphics presets) and inward into the characters: relationship cards
that name who a feeling is about and what it changes, wants with long goals, a family tree with saved
relationships, meals with conversation, and the first promise type, which can be broken, noticed and
remembered for life. Autumn and winter now change the plants and houses. The post documents the
build-by-build changes and the problems still open. The video adds the reason for the rename, his
thanks to the people who brought new players in, and a fuller explanation of how feelings add up and
how gossip will connect to promises.

## What the post says

**The town.** Linden Rise is being connected to its surroundings: a park crossing with paths, a
stream, gardens and neighboring houses, and the Marin home's entrance with steps, planting, low stone
walls and a pear-banner lamp. He wants the people inside to be "at least as interesting as the
hydrangeas." Hemlock Bend has cabins among tall conifers, rough ground and more distance between
doors; its ground and approaches still need work. An early town blueprint shows districts and
elevation bands, with the coastline and district outlines marked provisional.

**Performance.** The latest build streams neighborhoods, shares drawing for repeated plants and
simplifies distant geometry, on the principle that a house across the district shouldn't cost as much
to draw as the one beside you. There are Low, Medium, High and Ultra presets, with controls for
shadows, plants and view distance. Open problems: rough distant houses, camera clipping, and grass that
doesn't always move.

**The Golden Pear.** An oversized gilded prize officially standing for prosperity, with an
unfortunate shape. Its catalog text: "Hand-finished. Please stop asking." He wants Goodhaven fond of
its ceremonies, slightly defensive about its decisions, and full of people who live with the results.
The wider civic story is still in development.

**Building.** Following up Game Log #2:

- Doors and windows had a boundary check that could refuse a new opening because of an unrelated
  object elsewhere on the lot. That is fixed, and placed doors and windows can now slide along walls.
- Wall paint has smaller panels. Curved foundation trim follows the bend as one continuous run.
- Columns, porch rails, fences and gates are in (seen in build 69), each with its own placement and
  saving work.
- Building on uneven ground is unsolved. A yard grid that follows the slope is planned.
- Halloween ("Little Haunts") objects: an Autumn Door Wreath that hangs on a door (build 68) and a
  Batwick Lantern that remembers whether it was left on (build 66).

**Family.** The family tree now has saved relationships behind it. Parent and partner links live with
the household and feed the close-family romance checks. Leo still uses a placeholder model; other life
stages and the character creator need more work.

**Dinner.** Seating everyone, bringing food to the table, holding a spoon and getting out of a chair
all needed work. "Cook feeds everyone" now has a working route to dinner, though a work shift can still
interrupt it: in the build 69 test, Ada leaves for work while Tomas and Leo stay at the table. A chat can
run alongside eating, or be queued to join a meal the Goodie is heading to.

**Feelings with a reason.** This round made wants and feelings affect choices and made the
explanations easier to read. A lonely Goodie has a stronger reason to seek company. Tomas's "Fond of
Leo" card names Leo and states the effects: Tomas seeks him out more, their chats go better, and their
friendship grows faster. A bookish want can become "Work through the bookshelf," with reading and skill
milestones that take longer than an afternoon. The latest playtest found feelings that don't add up,
such as hurt lingering despite positive current feelings. He says a card should agree with what the
simulation is doing.

**Promises.** Promises have an Ask flow, a visible card, badges, and a choice to make up after a
breach. The current example asks one Goodie to keep clear of a particular person for seven sim days.
When a breach is known, it can damage trust and closeness, cause a reaction and leave a long-term
memory. Making up is a player choice that repairs some of the relationship, and the history remains.
This is one promise type. Gossip and rumors come next, so that "the person who tells a story can
matter as much as what happened."

**Seasons.** Trees turn on different schedules, leaves fall and gather, and coastal planting changes
through stages. He is adding seasonal looks to the actual outdoor assets as well as the system that
picks them. Winter brings bare trees, ground frost, window ice and icicles that respond to
temperature, so a house can freeze overnight and thaw by day. No snow yet.

**Goal and thanks.** The test he is aiming for is sitting down to a rags-to-riches run or a legacy
challenge and playing for hours; he says Goodies isn't there yet. He thanks supporters, the YouTuber
Fantayzia for covering Goodies, and Diana for comments on Game Log #2. Longer community questions are
saved for a separate Q&A. He asks which small interaction makes a life-sim character feel alive.

The post gives video times for some images (Fond of Leo at 07:05, the family tree at 13:30, and both
the broken-promise memory and the icicles at 19:50). The 19:50 time matches the winter chapter, not the
promises chapter, so the broken-promise image time may refer to a different cut of the recording.

## What the video adds

[A new name, and thank you](https://www.youtube.com/watch?v=_6UgO02cIok&t=17s):

- He renamed SimGoodie to Goodies so the game has nothing to do with The Sims, to avoid trouble.
- He emailed Fantayzia (captions: "Fantasia") asking whether someone who covers life sims would talk
  about his game, and she made a video. He mentions her channel has about 300,000 subscribers and
  that many people joined the Discord afterward. That video
  ([SGJfgcUUy88](https://youtu.be/SGJfgcUUy88)) has since been made private.
- He thanks Diana, and his first Patreon supporters. The description names ChosenSquirrel, Gill Reid
  and Lenina Hastley.
- He calls Goodies a hobby he has been building for "the last 6 to 12 months" (captions unclear; Game
  Log #1 dates the start to July 31, 2026).
- He posts updates on Discord almost daily, and will answer Discord questions in a separate Q&A video.

[Depth first](https://www.youtube.com/watch?v=_6UgO02cIok&t=172s): The Sims 2 is his favorite game in
the series. He says he started his first Sims fan site, called SimGoodie, in 2007 at age 11, when he
was getting into programming and making websites, at the height of The Sims 2. He also loves The Sims
3's open world. Most of his development time goes into story progression, wants and fears, traits and
how Goodies interact.

[Goodhaven grows](https://www.youtube.com/watch?v=_6UgO02cIok&t=262s): the full Linden Rise with
neighboring lots, a park with a pond fed by a stream, and a playground with a swing and slide. He
points out the town hall, the bay, a planned island, and roads down to wealthier areas by the water.
Hemlock Bend, up the mountain, will be the spooky district, with more fog and "more kind of weird
people," and is the next neighborhood he is working on. Detail drops away as you zoom out. It was a
bit laggy on screen, and the grass wasn't moving yet.

[Feelings that add up](https://www.youtube.com/watch?v=_6UgO02cIok&t=373s):

- Responding to Discord comments that the game lacked buffs and moodlets, he shows that it has them,
  and says the amount of information in the UI is a challenge he wants feedback on.
- [Tomas's "Fond of Leo"](https://www.youtube.com/watch?v=_6UgO02cIok&t=425s) card shows who it is
  about and what it changes, and makes Tomas gravitate toward Leo to meet his social need. Leo is meant
  to be his son but uses a default model because there is no child mesh yet.
- Tomas also carries a feeling from being turned away by Leo, plus "glowing" and "walking on air." These conflict and sum to
  "hurt" at the moment, which he says he is still tuning.
- Ada is fond of Tomas but feels left out: she hasn't had a real talk in too long, and as a more social
  Goodie she feels it if nobody talks to her. Extra stacked feelings show as a "+2" badge.

[Wants, fears and goals](https://www.youtube.com/watch?v=_6UgO02cIok&t=532s): wants and fears are
"not exactly like how Sims 2 works," more a mix of the games with his own spin. There are four want
slots plus fears. A want can contain a goal, like "Work through the bookshelf," with sub-tasks; locking
it pins it above the fears and gives more aspiration points over a longer stretch. The relationship
panel now has avatars and shows short-term and long-term relationship, and icons over a Goodie show
which other Goodie a feeling is tied to. He says he is rewriting the whole wants and fears system.

[Promises](https://www.youtube.com/watch?v=_6UgO02cIok&t=625s): he wakes a napping Goodie (captions
say "Cleo"; likely Leo) to ask him to keep clear of Ada, and a promise is made, kept for seven days. He
plans a proper social interaction for asking, a choice of how many days, and other kinds, such as being
home for dinner. Breaking a promise brings jealousy and betrayal, lasting memories and feelings that
make the Goodie more hesitant with others and in new situations, and effects on work and skill
learning. He is looking at layered micro-animations to show that a Goodie is affected by a kept or
broken promise. Broken promises go into long-term memory.

[Family tree and dinner together](https://www.youtube.com/watch?v=_6UgO02cIok&t=795s): the family
tree has framed portraits and can be viewed from each person's perspective; Tomas and Ada are married
and Leo is their child. In the Goodie creator, not shown yet, you drag Polaroid photos onto each other
to form relationships, and those relationships decide who can flirt with whom and how they feel around
each other. Eating together with a chat running underneath is shown; he says it is still hard to
trigger, and he wants Goodies to prefer family meals. The underlying work is letting Goodies run
several interactions at once.

[Autumn](https://www.youtube.com/watch?v=_6UgO02cIok&t=931s): switched from the test panel. Trees turn
orange progressively, not all at once, and leaves fall (with some motion blur) and gather on the ground.

[Build and Buy: columns, fences and a pear](https://www.youtube.com/watch?v=_6UgO02cIok&t=1024s):
columns adapt to the lot height and can carry roofs and floors, to extend rooms. Fences include hedges
that change color with the season, a traditional fence with a gate Goodies can walk through, and a
Goodies-themed fence with a little pear on it, one of his favorite details. Pears are a running theme,
and he says players will learn why later.

[Winter frost and icicles](https://www.youtube.com/watch?v=_6UgO02cIok&t=1134s): trees go bare, frost
covers the ground, and icicles and window ice form overnight and melt by day, all driven by
temperature. The description gives the thresholds: icicles grow at 1°C and below and melt at 3°C and
above. Snow is postponed because it is hard to get right. He also mentions working on windows not
showing black when nobody is home.

[What comes next: gossip and rumors](https://www.youtube.com/watch?v=_6UgO02cIok&t=1247s):

- His example: Ada promises her husband to stay away from a certain coworker, talks to him anyway, a
  neighbor witnesses it, and the gossip travels through town back to Tomas, who feels betrayed at
  hearing it from someone else. Rumors spreading, feelings hurt by rumors, and a reputation in town are
  how he sees story progression working.
- Team: still only him, but "in talks with a couple of other Sims 2 and Sims 3 modders" to join on
  parts of the game. He describes himself as the person who likes the visual side, and asks for help
  with animation, where he says he is lacking, and with deeper programming of systems (captions
  unclear here). He also wants a community manager for the Discord.
- Patreon tiers get Game Logs 48 hours early, and playtesting is planned once the game is ready. He
  promises a video next week.

## For the show

- The "Fond of Leo" card is a feeling with a named target and stated effects on autonomy (seek him out
  more). That is object advertising turned toward people, and a clean record to carry over a Soul City
  bridge.
- His gossip example (a promise, a witness, news traveling back to the spouse) is the jealousy and
  witness question from The Sims 1, with provenance added. It fits the planned session with Patrick J.
  Barrett III.
- Promises as data: who asked, about whom, for how long, kept or broken, and whether making up
  happened. That maps directly onto a soul file's relationship history.
- Relationships set in the creator decide who may flirt with whom, the close-family romance checks.
  Any bridge has to carry family links, not only scores.
- He names animation as his gap, wants micro-animations for emotional states, and is talking with Sims
  2 and Sims 3 modders about collaborating.

↑ [Sources](README.md) · [Alexander Benz](../README.md)
