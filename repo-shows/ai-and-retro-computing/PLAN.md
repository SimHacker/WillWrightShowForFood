# Plan: our Repo Show alongside the panel, public documents, demos and the live trail

This is our own Repo Show, to run in parallel with Asaf Saar's show if its hosts agree: their video in an
overlay with Don's demos and an event stream timed to it ([LIVE-TRAIL.md](LIVE-TRAIL.md)).

The working collection for this panel is private, in Don's own repository: an archive of the
public panel and a private group discussion, drafts of messages, notes on people, and offline
prototypes. A chat assistant made it from outside these repositories, so its accounts of the
Machine Room are guesses in places. What is published here is rewritten from the repositories
themselves, checked against what the Machine Room actually runs, and reviewed by Don before it
goes up.

## What becomes public, and what doesn't

| Private working document | Public form | Notes |
|---|---|---|
| The YouTube panel and its comments | A chapter guide to the recording, with times | The recording is public. Our own summary of each chapter; no commenters quoted by name. |
| The Facebook group discussion | None | Posts in a group, by people who did not publish them. Its arguments can inform the essays, unattributed, unless a writer agrees to be quoted. |
| Don's prompts and intent | An essay in Don's voice, written by Don | The reconstruction stays private; Don writes the public one. |
| People, arguments and panel strategy | None | Notes on people, for Don. |
| The Machine Room as a playable history | An essay, rewritten from the repositories | Without the private gift list. |
| Credit, compensation and release | An essay on credit and releasing old software | Without the private conversations about disk images and networks, or the notes for counsel. |
| Emulators, accessibility and exhibits | An essay, checked against the code | Speeds from the cabinet's benchmark tables, run by us. |
| The Ultimate Hand, Minsky's TECO, the drag race | A Machine Room guide, and a proposal for the drag race | The guide sits with the Ultimate Hand's page. |
| The brief, shooting notes, panel messages, reply to Jonathan, invitation to Asaf | None | Drafts and correspondence. Nothing has been sent. |

## Demos: into the Machine Room, not alongside it

The three offline pages in the collection were prototypes made outside the Machine Room. Their
ideas become Machine Room features, built on the real emulators, rather than copies published
beside them.

- **Pause the tour** (the PDP-7 roof): a narrated tour of a machine that a visitor can stop at
  any point, take over, try something, and resume. This becomes tours in the Machine Room: a
  sequence of steps on a running machine (keys, clicks, waits, narration), played like a
  recording, paused into a live machine, and resumed from where the visitor left it or from the
  tour's own state.
- **Four experiments**: reading a digit on an old display, how fast a menu can be used once
  learned, whether compiling helps, and what a perfect test score leaves out. Each becomes a
  short guide beside the machine it is about, with the measurement run on that machine.
- **The Ultimate Hand**: the Machine Room has the device already. The prototype's second act,
  Minsky's TECO tape, becomes part of its guide.
- **The two kits** (the Ultimate Hand rig and the TECO drag race) become rigs in [rigs/](../../rigs/),
  run against this repository rather than a copy of it.
- **PizzaTool**: a capture recipe for the NeWS workstation, run by us, so the snapshot it makes is
  one we can share.

## The live trail

[LIVE-TRAIL.md](LIVE-TRAIL.md): during a broadcast, the hosts put each machine they show on a
trail that every viewer's page follows; afterwards the trail is a page of links, each opening
that machine in the state shown and the recording at that moment.

## Order of work

1. This folder, the plan, and the design. Ask the hosts for their feedback, with
   [PROPOSAL.md](PROPOSAL.md), and explain the overlay, before it runs alongside their show.
2. The show's cartridge and its base snapshot, published and announced a week before (the show,
   as a class: [LIVE-TRAIL.md](LIVE-TRAIL.md#the-show-as-a-class)). Hosts' snapshots published
   during the show with a host key, loaded by consenting viewers from the show channel; viewers
   publishing their own waits for sign-in (step 10).
3. Snapshots that can be shared by link: a snapshot uploaded to our snapshot store gets an
   address any visitor can open, not only the browser that saved it.
4. The overlay page, from [trail.yml](trail.yml): their video in YouTube's player, the event
   stream timed to it, and the emulator beside it, opening each stop (or all of them) as the
   video reaches it. This works on a recording first, so it can be built and tried before any
   broadcast.
5. Live: the hosts' console, the broadcast channel in the room server, and following along.
6. The public documents, one at a time, each reviewed by Don.
7. Tours, starting with the PDP-7 roof.
8. The rigs.
9. Lockstep: every viewer's emulator started from the same snapshot and fed the host's inputs,
   once each machine's clock is shown to be deterministic. Passing the machine around the
   audience, a turn each, and snapshot volleyball:
   [PLAYING-TOGETHER.md](../../packages/cabinet/PLAYING-TOGETHER.md).
10. Sign-in, and sharing snapshots and floppies with their metadata, guides, documentation,
   history and Screen Angels: Machine Room cartridges
   ([CARTRIDGES.md](../../packages/cabinet/CARTRIDGES.md)).
11. A cartridge maker in the manner of HyperLook: build a cartridge by showing the machine what to
    do (programming by demonstration).
