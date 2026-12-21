# Source: Will Wright, "Interfacing to Microworlds" (Winograd seminar, 1996-04-26)

Summary files: [CARD.yml](CARD.yml) · [GLANCE.yml](GLANCE.yml)

This is the most important source document for Will Wright Show For Food. It comes from Terry
Winograd's open public user-interface seminar at Stanford, which the show counts among its
forebears: earlier work, done in public, that the show builds on (see
[design-in-public · forebears](../../../../process/vision-and-ambition.yml#forebears)).

This talk is the best-preserved item in the larger archive of Terry Winograd's CS547 seminar. That
archive has its own room in the repository,
[Terry Winograd media](../../../terry-winograd/media/), and the
[CS547 archive (md)](../../../terry-winograd/media/cs547-ARCHIVE.md) and
[CS547 archive (yml)](../../../terry-winograd/media/cs547-archive.yml) hold the full catalog of
339 talks: 15 with online scans, and 25 by people who are also characters in the show. The
speakers include Terry Winograd himself, Will Wright, James Gosling (Java, 1995),
S. Joy Mountford (1994), [Jef Raskin](../../../jef-raskin/README.md) 🕯️, Donald Norman, Alan Kay,
Ted Selker, Scott Kim and about 290 others. The show builds on their work.

## What this is

Will Wright's talk to Terry Winograd's CS547 user-interface class at Stanford on April 26, 1996:
postmortems of SimEarth, SimAnt and SimCity 2000, then an early public preview of Dollhouse,
which became The Sims (2000). Don was in the audience and asked Will questions on camera. He later
preserved the record: he uploaded the video to YouTube in January 2023, from Stanford Archives,
cleaned up the transcript, and wrote the Medium article. In that sense it was an early Repo Show
(the show's format: a public git repository that holds a show's videos, documents and code, so
people can read and take part before, during and after it).

This was the first of Will's CS547 talks, not the only one. He came back on 2003-05-02 with
"Games and Simulation" (CS547 Winograd 5). Both are catalogued in the
[CS547 archive](../../../terry-winograd/media/cs547-ARCHIVE.md). The show deliberately uses only
this 1996 talk as its centerpiece (see
[SHOW.yml · topic-less-by-design](../../../../repo-shows/will-wright-premiere/README.md#topic-less-by-design)).

- [transcript.md](transcript.md): Don's carefully corrected transcript, with a table of contents and section headers.
- [transcript-summary.md](transcript-summary.md): the same text in a plain layout, without navigation.
- [short-form-clips.yml](short-form-clips.yml) / [short-form-clips.md](short-form-clips.md): the Adorable Minutes list of short clips, with YouTube in and out points, for posting to Hacker News.
- [medium-article.md](medium-article.md): Don's Medium article, written around the video, with slides.
- Video: <https://www.youtube.com/watch?v=nsxoZXaYJSk>
- Stanford: <https://searchworks.stanford.edu/view/yj113jt5999>
- Medium: <https://donhopkins.medium.com/designing-user-interfaces-to-simulation-games-bd7a9d81e62d>
- Earlier art.net notes on the same Winograd talk, from before the Medium article: [designing-ui-to-simulation-games](../art-net-simcity-archive/designing-ui-to-simulation-games.md)
- Use and reproduction: Stanford Archives materials are open for research use and may be used freely for non-commercial purposes with attribution; the transcript is by Don.

## The question that led to the Dollhouse demo

Don singled out this moment. After the postmortems and the audience questions, a student asked what Will was working on now.
The answer turned out to be The Sims, a franchise that has since passed
[$5 billion in lifetime sales](https://www.gamesindustry.biz/the-sims-franchise-surpasses-usd5b-in-lifetime-sales).
Will was visibly taken aback (he stepped back and said "Oh, God…"), then started to answer and
went on into a long demo of Dollhouse. The exact exchange:

> **Student:** What projects are you working on now… what projects or models had you considered before that were kind of interesting that you didn't do?
>
> **Will Wright:** You mean like what systems have I considered modeling?
>
> **Student:** Right. And also what systems are you currently working on, if you can talk about them?
>
> **Will Wright:** Oh, God… Okay, well one thing we're working on, is a — we've been kind of interested in our company for a long time about the idea of **data portability**. Really, let me back up just a little bit here, and this might be a little bit more of an answer than you were looking for, but…

And then: *"This is a game I call Dollhouse. And if this looks familiar, it's because I've just loaded a SimCity file into here."* That was the first public showing of The Sims, given in answer to a student's question.

## Why this talk is the starting point for the first show

This is the talk that led Don to go to Maxis to work on The Sims. Doing the first Repo Show with
Will ([SHOW.yml](../../../../repo-shows/will-wright-premiere/README.md), a kickoff with no set
topic) returns to it about 30 years later. The kickoff can open by replaying this moment: the
question that led to The Sims.

The centerpiece is this one talk. The first show has no set agenda, but it starts with this one
video and article and keeps coming back to them. No other videos are needed; there is plenty
here. It is the common starting point for asking Will questions and making comments.

The arc: this show completes the shape of the 1996 talk. That talk looked back with three
postmortems, one game that was too easy, one too hard and one about right (SimAnt too easy,
SimEarth too complex, SimCity 2000 about right), and then turned to look forward and preview The
Sims. This show, about 26 years after The Sims 1 shipped in 2000, can finally be the postmortem on
The Sims 1 itself, with the same two people in the room. (See
[SHOW.yml · the-arc](../../../../repo-shows/will-wright-premiere/README.md#the-arc).)

## Show ideas from this talk

This one talk suggests several episodes:

- Anatomy of a simulation game. Will describes the tight coupling of simulation, game, interface
  and the user's mental model ("the computer model is just a compiler for the mental model"). A
  whole episode.
- The Simulator Effect, and story as a medium. Players describe chains of cause and effect that
  Will knows aren't in the code; "they're using it as a medium to tell stories" (Don's line, on
  camera). The game runs on two computers: the simple one on the desk, and the much more complex
  one in the player's head. People read patterns and meaning into what they see that were never
  coded (apophenia). Good design hides the machinery and leaves the rest of the simulation to the
  player's imagination, which fills in more detail than could ever be simulated. "Implication is
  more efficient than simulation" (see reverse-over-engineering below), and you never simulate
  more than one layer below what the player can observe. This is closely related to two ideas from
  Scott McCloud's *Understanding Comics*: masking (simple, iconic characters invite readers to
  project themselves into them) and closure (the reader's mind fills the gap between panels). In
  both, the medium supplies just enough and the audience completes it. The same idea explains why
  the Repo Show works: it is a medium for telling the stories of the people who made things.
- Toys, not games: the possibility space. Will designs open-ended software toys with no imposed
  way to win. He shapes the possibility space, the range of what players can do, and the goals
  and meaning come from the player. Complex behavior comes from simple rules that players can
  understand. In Spore this became the Long Zoom across scales, from cell to creature to city to
  galaxy.
- The Julie doll, and why ambiguity works better than literal speech (a failure that led to
  Simlish). Will tells this story on camera. Worlds of Wonder's Julie doll cost $250 and used
  voice recognition ("the only doll I've ever seen that appealed to grown men — a hacker's doll").
  In focus groups, girls played with it for a while, then took the batteries out and kept
  playing. The doll's clear, literal speech was meant to support their fantasy, but it dictated
  it instead, "telling them what the fantasy was, conflicting with what the girls were saying,
  interfering with their play." Will's fix was to keep characters at the level of a simple state
  machine, like Braitenberg's vehicles (angry, hungry, sleepy), and to keep their speech
  ambiguous, like the adults' "mwa mwa mwa" in Peanuts, so you read the emotion and fill in the
  words yourself. This led directly to Simlish, a language deliberately not understandable as
  English, so the player's imagination supplies the meaning. Will had reasoned this out years
  before The Sims shipped it. It is the same idea that runs through the whole talk: abstraction
  and masking (less detail invites more projection), the Simulator Effect (the complex computer
  is the one in the player's head), and reverse-over-engineering (players invent the story that
  explains the system). Leave gaps, and the player fills them.
- Objects that advertise (SimAntics). Will in 1996 describes objects "advertising": *"If you're
  angry, pick up me and throw me!", "If you're hungry, eat me!"* Behavior lives in the objects
  in the environment, is driven by data, can be extended by users, and can be posted to the net.
  This is the mechanism the Repo Show uses for audience questions, which advertise themselves
  (MOOLLM's `advertisement` skill). It is also the mechanism behind the bridge between The Sims
  and Stardew Valley and behind characters-as-hydrogen (objects and characters moving between
  games). One talk leads to several of the project's threads.
- Reverse-over-engineering SimCity. Will: "implication is more efficient than simulation". Chaim
  Gingold's reverse diagrams of SimCity fit with this. It pairs with the show with Chaim and with
  design by accretion (Will says SimEarth "grew through accretion").
- Failure modes and the Calvin Syndrome. Children fail happily, and adults are afraid of failing.
  Players poke at the city with a bulldozer to test whether it's real. An episode on designing
  for learning (constructionism).
- One vision, not a committee. Will: "I've never seen a product design through a committee that
  came out well." This connects to the show's themes of solo developers and auteurs.
- Data portability, and games as a hobby like model trains: persistent data moving between games.
  This leads directly to the bridges, to the MSPO RPG (massively single-player online RPG, Will's
  term from Spore) and to the idea of a character that can go into any game.

## Image gallery

Summary files: [GLANCE.yml](GLANCE.yml) · Don's Medium:
[designing-user-interfaces-to-simulation-games](https://donhopkins.medium.com/designing-user-interfaces-to-simulation-games-bd7a9d81e62d)

There are 167 figures. These are good places to start; every figure is in
[images/](images/README.md), in the order of the article.

| Theme | Start here | Also |
|-------|------------|------|
| Opening | [Will + Terry at Stanford](images/003-will-wright-and-terry-winograd-at-stanford.png) | [monkey mocap suit](images/004-will-wright-wearing-a-monkey-motion-capture-suit.jpeg) |
| Chaim reverse diagrams | [Simulate](images/016-chaim-gingold-s-simcity-reverse-diagrams-simulate.png) | [maps](images/018-chaim-gingold-s-simcity-reverse-diagrams-maps.png) · [Chaim CARD](../../../chaim-gingold/CARD.yml) |
| Post-mortems | [SimEarth / SimAnt / SC2K](images/044-simearth-simant-and-simcity-2000.gif) | [SC2K snapshots](images/076-lots-of-cool-simcity-2000-screen-snapshots.png) |
| Dollhouse to The Sims | [Loading a world](images/078-loading-a-world-into-dollhouse.png) | [zoom levels](images/084-dollhouse-zoom-levels.png) · [puppet control](images/088-you-can-control-a-little-puppet.png) · [closing frame](images/167-maxis-released-dollhouse-as-the-sims-in-2000.jpeg) |
| User-created content tools | [Transmogrifier tutorial](images/133-the-sims-transmogrifier-turial-making-a-green-flamingo.jpeg) | [RugOMatic](images/137-the-sims-rugomatic-creating-picture-storytelling-rugs.jpeg) · [SimFreaks Laszlo mockup](images/138-unreleased-simfreaks-web-app-prototype-by-don-hopkins-using.jpeg) |
| Procedural rhetoric | [Crowd Sitter](images/164-the-sims-crowd-sitter.jpeg) | [Dumbold machine](images/160-dumbold-voting-machine-for-the-sims-1.jpeg) · [wedding playset](images/147-simprov-wedding-playset-skins-and-objects-created-by-simbabe.jpeg) |
| The Sims Online stories | [Will's secret home](images/153-casual-nudity-at-will-wright-s-secret-home-in-the-sims-onlin.jpeg) | [UFO lab](images/156-ufological-research-labs-in-the-sims-online.jpeg) |
| Steering committee | [Kissing behavior tree](images/157-early-simantics-behavior-tree-for-kissing-from-the-sims-stee.png) | [1998 demo source](../1998-06-04-sims-steering-committee-demo/README.md) |

More portraits of Will: [Will media hub](../../media/README.md). The Soviet hardware: [Russian Space Junk](../../media/russian-space-junk.md).

## Provenance and ethics

This is a faithful record of Will's own words. The show's rule is to cite sources and not to
paraphrase them. Use is non-commercial, with attribution to Stanford Archives and to Don's
transcript. Using it in a show falls under the show's consent process
([invitation](../../invitation.md)).

How it was preserved. The talk survived as a DVD in Stanford Library's archive of Terry
Winograd's CS547 collection, listed in the catalog but not yet scanned. At the start of COVID, Don
emailed Terry about it; once the library reopened, the archivists scanned the DVD and posted it to
SearchWorks, where Don found it. He mirrored it to YouTube with attributions, proofread the
machine-generated transcript, and included the transcript and screen snapshots here. The
[medium-article.md](medium-article.md) combines Don's notes taken during the talk, one layer of
them written just after The Sims shipped, which he expanded over the years into the published
article.

An earlier published version: the [2004 Winograd essay](../2004-01-12-winograd-ui-simulation-games/README.md),
from before the Medium article and without figures; compare the two to see how the write-up
changed. The earliest version is missing: the raw `.txt` notes from about 1996, which Don emailed
to Will for review (see the TODO in that README).

---

## Navigation

↑ [sources](../README.md) · [show](../../../../repo-shows/will-wright-premiere/README.md) · [portrayal](../../../README.md) · [GLANCE.yml](GLANCE.yml)

| Sibling | Link |
|---------|---|
| Reply to Orion Reed | [DIGITAL-TOPOLOGY-REPLY](https://github.com/SimHacker/moollm/blob/main/designs/DIGITAL-TOPOLOGY-REPLY.md): this talk's case for data portability, set against companies locking players' data in |
| Soul of The Sims | [2008-02-10-soul-of-the-sims](../2008-02-10-soul-of-the-sims/README.md) |
| Open-source saga | [simcity-open-source-saga](../simcity-open-source-saga/README.md) |
| Terry Winograd | [terry-winograd](../../../terry-winograd/README.md) · [CS547 archive](../../../terry-winograd/media/cs547-ARCHIVE.md) |

Raw directory: [browse files in this folder](./)
