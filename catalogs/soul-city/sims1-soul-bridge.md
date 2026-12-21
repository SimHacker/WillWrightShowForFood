# The sims1 Soul Bridge

*The Sims-1-specific module of [SoulAngel](soul-angel.md), built from
[TMog modules](portals-and-modules.md): save bridge, Family Album
round trip, graveyard manager, Simplifier, catalog crawl.
Machine-readable spec: [sims1-soul-bridge.yml](sims1-soul-bridge.yml).
Naming history: this spec was previously titled MicropolisAngel; see
"The name, and how the product changed" in [soul-angel.md](soul-angel.md).*

In one line: the part of SoulAngel that runs alongside you while you
play The Sims 1. It provides a catalog, accessibility features,
machinima, streaming and a replacement for the Exchange, to help with
storytelling without replacing the game.

What it is not: an Electron shell around the Soul City website; a
product with implied EA endorsement or Plumbob branding; a cheat bot.
SoulAngel itself ships on Windows and Mac (it applies to all games). The
features that run while you play sims1 run where the game runs, which for
the Legacy Collection is Windows. Mac players get everything else, plus
catalogs and albums on Soul City in the browser.

## Why now: 2000 versus 2026

In 2000, machinima storytelling, real-time video compression,
screencasting and community catalog federation weren't practical at
consumer scale. The plan is the one Don prototyped in the SimFreaks
catalog (Laszlo and Python): compose 2D playset scenes, share object
collections, and publish the way the Exchange did
([the 2005 SimFreaks catalog bundle](../../characters/will-wright/sources/2005-09-18-simfreaks-content-catalog-laszlo/README.md),
[the 2004 Sims Exchange bundle](../../characters/will-wright/sources/2004-01-12-sims-exchange/README.md)).
It now adds the Simplifier (screen reading, text-to-speech and guided
browsing) and the modern streaming stack. SoulAngel is the desktop
gateway to Soul City, and the sims1 Soul Bridge brings back the
function of EA's web services, which have expired.

## What it does

- **While you play:** an assistant that plays fair and doesn't cheat.
  It provides a screen reader and accessibility bridge for the legacy
  UI, catalog capture from the live game window, install helpers, and a
  personal catalog of favorites, notes and object guides.
- **Simplifier showcase:** speech synthesis for the catalog. It reads
  object titles and descriptions aloud, clicks through the UI to browse
  and showcase objects, and lets you build and share favorites lists that
  others can play back as guided tours.
- **Catalogs and sharing:** search, browse, favorite and share. Soul City
  is the source of truth for published lists and the Angel is the
  in-game client.
- **Storytelling:** picture-and-text Family Albums (replacing the
  Exchange's album sharing); a 2D playset composer with room-snapshot
  backgrounds and Sims as removable vinyl stickers; and published object
  collections that others install together. The workflow community
  research asked for is a tray watcher on `UserData/Houses` and Web Pages
  exports that uploads to Soul City automatically and puts the link on
  your clipboard. It replaces the alt-tab browser upload that the 2025
  Steam release never restored
  ([the Exchange gap](../../characters/will-wright/sources/sims1-legacy-collection-exchange-gap/README.md)).
- **Machinima and streaming:** capture, compression, screencasting and
  OBS, YouTube and Twitch integration. The Repo Show stream rig uses the
  same techniques.
- **Chatting with God:** capture the screen and telemetry, ask your
  chosen model, and hear the answer through text-to-speech. Players
  already do this by hand with screenshots; this makes it easy while you
  play. It is playful Sim religion: it takes the words Angel, Soul and
  God for gameplay, as "Queer" was taken back by the people it was aimed
  at. It is not theology, and it never has an AI impersonate a living
  host on a broadcast.
- **Graveyard manager:** it lists urns and tombstones by parsing the save
  file (not by scraping the screen) and guides resurrection, deliberate
  story kills and cloning. It always saves before changing anything and
  always asks the operator's consent. It serves accessibility and
  storytelling, and is not a grief bot.

## Tools as characters: Death (Don, 2026-08-29)

A tool can be a character. Death is the graveyard manager. The Grim
Reaper is already an NPC in sims1, and here he gets a pie menu for
graveyard tasks:

- **Resurrect** from tombstones and urns
- **Kill** people and leave tombstones and urns behind
- **Generate custom tombstones** (the Tombstone Generator, in character form)
- **Edit relationships** and the life-and-death-related objects
- **Sync** the Soul City representation of the departed

Death also creates life: he brings souls into existence, as many as you
want, placed straight into the save file. He can make many clones from
one tombstone, or characters from nothing; he can import a character or
generate one from a template. Character editing could be one of his
functions too. So one character with one pie menu fronts the whole
life-cycle toolchain, with a face you already know from the game. The
pattern generalizes: a tool with a face is an interface players already
know how to talk to, and Death is the first example. Its object-shaped
counterpart is the [AnythingOMatic appliance pattern](portals-and-modules.md).

### The web reaper and the reaping ceremony (Don, 2026-08-29)

Death's full form runs on the web site, not in the game. An in-game Grim
Soul Reaper can only do what the engine allows at runtime. The reaper
running in your browser has full read and write access to your save files
and characters, so it can do much more. (Both can exist; the browser one
has the real power.)

The ceremony: when you reap a character, the web reaper replaces them with
a custom tombstone that says anything you want, written as the character.
It is a sim's exit in the sim's own words: "I'm leaving The Sims, and here
is why." The virtual death of a Sim serves as testimony, and it is made
of fictional representations, which avoids personal-data problems (a
proper privacy policy covers the rest). Soul City keeps the tally of
exits. This is the [character petition](steam-app-strategy.md) in
ritual form. The death can always be undone: the same reaper resurrects
the character from the same tombstone whenever you want. Tombstones are
iconified souls.

### Every template gets an index page

Each object template has a page with stats and links to all public
objects created from it. You can install any of them into your catalog
and place them in any save file. So the page listing every
i-am-leaving-the-sims tombstone isn't a special campaign feature. It
comes from the generic object viewer and template instance browser, like
the tombstone index page Don made decades ago with the original
Tombstone Generator.

## The sims1 district (Don, 2026-08-29)

The bridge has two ends. The game end is the app described above. The
Soul City end is a place: the part of town relating to The Sims 1, with
shops and residencies. These include creator storefronts (SimFreaks,
SimSlice and others), TMog tool shops, album galleries and the graveyard.
The shop cluster has its own spec: [object-shops.md](object-shops.md),
where ordinary objects become containers players fill.

The district also expands, like a pie menu slide, into a large suburb
of featured home save files, the way The Sims Online presented
neighborhoods. Every featured lot is a real save file. You click a house
to load it and step inside. It is not a running simulation; it is a
frozen record you can read. You can explore it, edit it and see
everything inside: what each sim was doing, their action queue, motives,
relationships, inventory, and everything else the save holds, all
browsable and editable. The save inspector is the reading room. The
[Stat-U-Matic](stat-u-matic.md) scene-editor path (pre-rendered
z-buffered rooms, movable objects, pie menus, sound) is the same viewer
extended into the streets. You can walk through these frozen
neighborhoods and read them like albums, and every one is shared content,
free to download and load into your own game.

## Rollout rule

Web first, Angel second. Get the Soul City web hub working (create,
publish and share, with no install), promote it through
[Steam Community Guides](steam-community-guide.md), ModTheSims and YouTube,
and build the audience. Then announce the SoulAngel companion as the
upgrade for power users, creators and streamers.

## Related

- [SoulAngel, the universal engine this plugs into](soul-angel.md)
- [Portals and modules: TMog, the tools umbrella](portals-and-modules.md)
- [Browser ecosystem spec](browser-ecosystem.md) · [Steam guide strategy](steam-community-guide.md)
- [Sims 1 community landscape](../sims1-community-landscape.md)
- [SimFreaks catalog](../simfreaks/README.md)
