# SoulAngel: a companion app for your games

*A capture, album and broadcast companion that works with any game. The
machine-readable specification is [soul-angel.yml](soul-angel.yml).*

SoulAngel is a native desktop app that combines an always-on video
recorder (DVR), a family album that works across games, a machinima and
streaming studio, and per-game plugins called Soul Bridges. A Soul Bridge
reads and writes a game's own saved data (saves, albums, characters) from
a web overlay. The Sims 1 is the first bridge, not the whole product.

## The name, and how the product changed

The name went from SimAngel (working title) to MicropolisAngel (to
respect EA's trademark) to SoulAngel, because Micropolis is a licensed
name too; micropolis-home became Soul City for the same reason. "Soul" is
the family name: Soul City (the web hub), SoulAngel (the native app),
Soul Bridges (per-game plugins) and the Soul City Broadcast Network
(channels).

The product was first planned as a Sims 1 companion with streaming added
on. It is now planned as a general capture, album and broadcast engine
with game bridges as plugins. Album, DVR, narration and publishing work
with any game and need no integration. Deeper integration (reading and
writing saves, round trips with a game's own album) is a per-game plugin.
That makes a Mac version worthwhile (there is no Mac version of The Sims,
but there are many Mac games), makes the product useful for Steam games
in general, and means each new bridge is a content update rather than a
new app.

## Three tiers

1. **Universal** (needs nothing from the game): an always-on DVR ring
   buffer; instant replay, so you can pause the game and scrub back
   through the video; still capture from the live frame or any DVR
   timestamp; a family album of captioned story cards in order; voice
   narration; publishing to Soul City and remixing other people's
   albums; a Twitch, YouTube and OBS gateway for live performance.
2. **Soul Bridge** (per-game plugin): a TypeScript module in the web
   overlay that reads, writes, edits and generates save files, lists the
   characters (souls), and does round trips with the game's own album
   where it has one. The first bridge is [the sims1 Soul
   Bridge](sims1-soul-bridge.md).
3. **Broadcast** (needs a Soul City account): membership in the Soul City
   Broadcast Network, with scheduled shows, channels and syndication
   between federated servers.

## The Soul Album engine

Naming: **Soul Album** is our schema, which is the same across games;
**Family Album** is the name the Sims and its fans use for the game's
feature. The Sims 1 bridge imports and exports between the two. Bridges
translate a game's vocabulary into game-independent schemas; they don't
take over the game's names for their own use.

The Soul Album aims to do everything the built-in Sims Family Album does,
and add video, voice and the network. Each card carries an image (live
capture, DVR scrub or import), a caption (typed, voice-narrated, or
drafted by the assistant and edited by a person), optional narration
audio, and provenance: game id, save id, soul ids and DVR timestamp. So
each card records the moment it came from. This is the same approach as
MOOLLM's thoughtful-commitment skill, which stores the reasoning behind
an artifact along with it.

The Sims 1 round trip reads the game's real files rather than scraping
the screen. The game stores Family Album pages on disk as pairs of image
and caption files and rescans the directory when the album window opens.
SoulAngel can therefore read and write the album while the game runs, and
external edits appear the next time the album is opened, with no code
injected into the game.

### The Soul Album data model has precedents

The Soul Album data model has been implemented five times before:

- **StoryMaker** (Stupid Fun Club, 2011): a geo server and iPhone app
  with scene cards holding a photo, text, GPS position and links
  ([Don's 2011 provenance](../../process/storymaker-stories-and-scenes.md)).
- **Bar Karma**: a Current TV show whose writers' room used scene cards
  linked by the online community
  ([overview](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/bar-karma/overview.md)).
- **Urban Safari**: field capture with geolocation, now archived and no
  longer developed
  ([overview](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/urban-safari/overview.md)).
- **ShowMaker**: the [show graph](../../process/showmaker-network.md)
  kept in git, where a show is a walk through a graph of StoryMaker
  content.
- **Ebike Safari**: the [new FIT pipeline](../../apps/ebike-safari/README.md),
  which turns GPS tracks into sequences of scenes.

The Soul Album is the sixth implementation.

All six share the same four parts: scenes, sequences, links and story
graphs. A scene is a card with an image, caption and provenance; a
sequence is an ordered list of cards; links are typed connections
between cards; and a story graph can be walked, forked and broadcast.
What changes each time is where the data is stored (a hosted server,
then git), where the pictures come from (a phone camera, then a game's
DVR) and where it is shown (one cable show, then any game on the
computer). The Sims 1 Family Album, from 1999, is an early example of the
same idea: captioned picture cards in a directory that tell a story. The
round trip lets the Soul Album read and write it directly.

## Broadcast network: TV, radio, magazine

Soul City has a broadcast network with three outlets: **TV** (the live
gateway, machinima premieres, simulcasts of Repo Shows), **radio**
(narrated albums as podcast episodes, text-to-speech story readings) and
a **magazine** (published albums as web stories, a revival of the Sims
Exchange that works across games). Repo Shows are the programs, the Soul
City Broadcast Network (SCBN) is the station, and SoulAngel is the
recording equipment.

## Platforms and product

Windows first (WinUI 3 with WebView2, Windows.Graphics.Capture with
NVENC); Mac after version 1 (ScreenCaptureKit with VideoToolbox), which is
possible because the universal tier doesn't need The Sims. It will be a
paid listing in Steam's Software section. Bridges are free content
updates. An optional subscription pays for AI-assist API tokens and never
locks the core album and DVR. Fan bridges are made by fans and carry a
disclaimer; the engine is ours. Not endorsed by or affiliated with any
game publisher.

## Rollout

1. Soul City web hub live (still a prerequisite).
2. SoulAngel for Windows: the universal tier, with the Sims 1 bridge as
   the launch example.
3. Bridge SDK documentation, so third parties can write Soul Bridges for
   their favorite games.
4. Mac universal tier.
5. SCBN channels as audiences form.

## Related

- [The sims1 Soul Bridge module](sims1-soul-bridge.md)
- [StoryMaker stories and scenes](../../process/storymaker-stories-and-scenes.md) · [ShowMaker network](../../process/showmaker-network.md): earlier versions of the Soul Album's data model
- [Browser ecosystem spec](browser-ecosystem.md) · [GitHub distribution model](github-distribution-model.md)
- [Steam Community Guide strategy](steam-community-guide.md)
- [Soul City catalog](README.md)
