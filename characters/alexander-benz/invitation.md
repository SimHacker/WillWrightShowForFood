---
status: draft
character_id: alexander-benz
public: true
consent: not_asked
channel: facebook-messenger
warm_contact: true
show_seed: repo-shows/will-wright-premiere/game-bridge-sims1-tinylife.yml
format: async_friendly
working_title: "Goodies ⇔ Soul City: characters who keep the receipts"
---

# Invitation — Alexander Benz · Goodies × Soul City

*Draft, not sent. Alexander may edit, decline, or ignore.*
[Portrayal standards](https://github.com/SimHacker/WillWrightShowForFood/blob/main/schemas/portrayal-standards.md)

Alexander,

In 2013 you asked me about SimAntics, and I passed on something Will told me: hang on to your big
dreams even when they aren't possible yet, because later they become possible. You learn more, you
meet more people, and the technology catches up. Goodies is what that looks like. I'm really happy
to see it.

You asked for people with experience in simulation, character AI, social interactions and
animation. I'd love to help, and I think there's a project we'd both enjoy.

**What I'm working on.** I'm reimplementing The Sims 1 content-creation tools in TypeScript so they
run in the browser: [VitaMoo](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo)
reads the game's archives, objects, skeletons, meshes and animations, and
[VitaMooSpace](https://github.com/SimHacker/MicropolisCore/tree/main/apps/vitamoospace) puts Sims on
stage in the browser with WebGPU. That's the tip of the iceberg.

In his [1996 Stanford talk](https://www.youtube.com/watch?v=nsxoZXaYJSk&t=4195s), asked what he was
working on next, Will said: "I want the games to actually be able to have persistent data that can
move from one game to another." Then he showed the first public preview of the game that became The
Sims. ([Transcript](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/will-wright/sources/1996-04-26-winograd-interfacing-to-microworlds/transcript.md#data-portability) ·
[my article about the talk](https://donhopkins.medium.com/designing-user-interfaces-to-simulation-games-bd7a9d81e62d).)
Moving data, especially characters, between games is what we're building:

- **[Soul City](https://github.com/SimHacker/WillWrightShowForFood/tree/main/catalogs/soul-city)**
  is a liminal waystation where a character's soul lays over between worlds, and each game
  re-renders it in its own style. The model is in
  [MOOLLM's Soul City skill](https://github.com/SimHacker/moollm/tree/main/skills/soul-city):
  [what a soul is made of](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/SOUL-MODEL.md),
  [how it crosses through a save file](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/SOUL-BRIDGES.md),
  [characters as guests in other games](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/PORTABLE-NPCS.md),
  and [one Sims crossing told as a story](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/THE-UPLIFT.md).
  The product design is in
  [MicropolisCore](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/soul-city.md).
- **[Soul Angel](https://github.com/SimHacker/WillWrightShowForFood/blob/main/catalogs/soul-city/soul-angel.md)**
  is a guardian angel for your games: a DVR, a cross-game family album, and per-game **Soul
  Bridges** that read and write a game's own saves, characters and albums. The Sims 1 is
  [the first bridge](https://github.com/SimHacker/WillWrightShowForFood/blob/main/catalogs/soul-city/sims1-soul-bridge.md),
  and the [Soul Bridge SDK](https://github.com/SimHacker/MicropolisCore/blob/main/apps/screen-angel/modules/soul-angel/SOUL-BRIDGE-SDK.yml)
  is how a game like Goodies would get one.

**Why Goodies.** Your Goodies already have what I mean by souls. Five traits and a star sign, as The
Sims 1 had. Aspirations, wants and fears, from The Sims 2. Memories that last, promises on a
noticeboard, gossip that remembers who said it, and a journal in their own words. Those are
exactly the things that should travel with a character. I'd love to design a **Sims 1 ⇔ Soul City
⇔ Goodies** bridge with you, so a family from 2000 could move into Goodhaven, and a Goodie could
visit other worlds and come home with the memories.

**What I can bring.** I worked on The Sims at Maxis with Will Wright, including the character
animation system, which I've since rewritten in TypeScript as
[VitaMoo](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo). I've spent
years on character memory and personality in [MOOLLM](https://github.com/SimHacker/moollm). And
your "evening everyone starved" bug is the exact problem The Sims solved by having objects
advertise what they offer. Will describes it [in the same talk](https://www.youtube.com/watch?v=nsxoZXaYJSk&t=4382s):
"If you're hungry, eat me!" I'd enjoy walking through how SimAntics did it.

**The show.** I'm making a Repo Show called **Will Wright Show For Food**. Will is doing the
[premiere](https://github.com/SimHacker/WillWrightShowForFood/blob/main/repo-shows/will-wright-premiere/README.md).
I'd love an episode with you, as a design session rather than a puff piece: Goodies, the
simulation lab, and the bridge, maybe with [Ell](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/ellpeck/README.md),
who makes Tiny Life, the other indie life sim on the bridge. Record whenever you like, async is
fine, and live works too.

**Your room.** This directory is a portrayal of you, built from goodiesgame.com and the Game Log.
Correct it, add to it, or delete it, any time:
[your room](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/README.md) ·
[ideas](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/ideas.md).

**Things I'd love to talk about**, one topic per file, each ending with questions for you:
[plug-in objects compiled to Korz](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/PLUG-IN-OBJECTS-IN-PLAIN-LANGUAGE-COMPILED-TO-KORZ.md) ·
[my Unity bridge, free for Goodies](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/THE-UNITY-BRIDGE-FREE-TO-USE-IN-GOODIES.md) ·
[ECG, and a C# port](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/ECG-A-BLEND-YOU-CAN-PUSH-AND-A-CSHARP-PORT.md) ·
[advertisements](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/ADVERTISEMENTS-AND-THE-EVENING-EVERYONE-STARVED.md) ·
[jealousy and the Slap Conga](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/JEALOUSY-WITNESSES-AND-THE-SLAP-CONGA.md) ·
[characters that travel](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/CHARACTERS-THAT-TRAVEL-BETWEEN-GAMES.md) ·
[animation help](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/ANIMATION-HELP-VITAMOO-AND-PERSONALITY-LAYERS.md) ·
[behavior as data](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/BEHAVIOR-AS-DATA-AND-LITTLE-LANGUAGES.md) ·
[big dreams](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/BIG-DREAMS-AND-A-FOOT-IN-TWO-WORLDS.md).

No pressure, and any answer is fine. Your game, your roadmap.

— Don

*P.S. The repo is in quiet mode while invitations go out, so please don't share the links publicly
yet.*

↑ [README](README.md) · [ideas](ideas.md) · [CHARACTER.yml](CHARACTER.yml)
