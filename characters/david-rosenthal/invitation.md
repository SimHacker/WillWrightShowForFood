---
status: invited
character_id: david-rosenthal
consent: not_asked
show_seed: repo-shows/pixie-pie-menus-pdp7.yml
---

# Repo Show invitation — David S. H. Rosenthal

David responded interested (July 2026). This letter was drafted for a group PIXIE episode with Heinz and Lars; logistics pointed us to async one-on-one recordings instead — [correspondence.md](correspondence.md) has the thread. Your PDP-7/Cambridge ~1970 segment stays on this show; NeWS, X11, and LOCKSS depth can wait for a solo episode later.

## What's new since I first wrote (January 2027)

David, a lot has happened since July, and much of it is on machines you built. Everything here
runs in a web browser, with no installing, at the [Machine Room](https://hyperties.org/machine/),
and every piece is public on GitHub.

### PIXIE runs again, tied to its own listing

Heinz's 128 pages of lineprinter listing, from February 1972, are transcribed, checked digit by
digit, and reassembled word for word. PIXIE and SYMELEC run unchanged on a PDP-7 and Type 340
written for the browser, with the mouse as the light pen and a stand-in for Titan at the far end of
the link ([live](https://hyperties.org/machine/symelec/),
[Restoring PIXIE](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/PIXIE-RESTORATION.md)).

Every word in core is linked to the line that assembled it, and every line to its place on Heinz's
scanned page, so stepping the machine lights the line on the scan. The 1972 ring structure
processor is also linked into Mitch Bradley's PDP-7 Forth, and PIXIE's rings go in and out as core,
Titan's wire format, JSON and YAML ([FILE-FORMATS.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/FILE-FORMATS.md)).
Heinz will show it at CARS 2027 in Berlin.

### The NeWS workstation, and your X11

A SPARCstation 2 running SunOS 4.1.4 and OpenWindows 3 boots in the page
([the NeWS workstation](https://hyperties.org/machine/systems/news-workstation/)). On it: NeWS 1.1
as well as OpenWindows' NeWS, the PSIBER Space Deck, HyperLook and SimCity in HyperLook, TNT's
PizzaTool, Gosling's Emacs and Lucid Emacs, FrameMaker, Mosaic and Netscape. Ruby's Fake Fish and
Raster Rap swim again on OpenWindows 3.

Multi Player SimCity for X11 plays between two people in two browsers: each SPARCstation is on a
virtual network, the browsers meeting through hyperties.org and then talking directly over WebRTC,
and SimCity opens a second player's window on the other one's X display, as it did in 1993
([Multi Player SimCity](https://hyperties.org/machine/systems/news-workstation/simcity-x11/),
[the network](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/VIRTUAL-NETWORK.md)). The network is wide open on purpose, and a
security person's eye on it would be a gift. TinyMUD and LambdaMOO run on the same machine.

### Selections that remember where they came from

Given your ICCCM work, one design you may enjoy arguing with: a clipboard shared by every emulated
machine, where a clip keeps all the forms its source can give and carries its source as a link,
the machine, program, address and moment, so a paste can be followed back, and where the receiver
can hold a link, it's a transclusion ([clips between every machine](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/TINY-TITAN.md#clips-between-every-machine-with-their-sources-kept-designed)).

### Preservation: lots of copies, on purpose

Everything the Machine Room makes and recovers goes into public repositories and the Internet
Archive, so it's copied from there, and I want AI models to train on all of it. A program is kept
as a cartridge, its media with provenance and checksums, independent of any emulator. I've written
the case to Jason Scott for the Archive to use this
([the case](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/jason-scott/machine-room-for-the-archive.md),
[copy protection, and copy this](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/COPY-PROTECTION.md)). You of all people would
know what I've got wrong.

### The show

The ask is the same, and smaller if you like: your Cambridge segment about the PDP-7, the 340 and
Titan, now with the machine running so you can point at it, and later the solo episode on NeWS,
X11 and LOCKSS if you're up for it.

---

[Portrayal standards](https://github.com/SimHacker/WillWrightShowForFood/blob/main/schemas/portrayal-standards.md) — correct, expand, replace, or remove your directory anytime, or take direct edit access; also covers the quiet-mode publication plan and easy onboarding.

**Will Wright is in — he's signed on to do the [premiere](https://github.com/SimHacker/WillWrightShowForFood/blob/main/repo-shows/will-wright-premiere/README.md) and more.**

**Today I'm sending three matching invitations** — yours, **Heinz Lemke's**, and **Lars Brinkhoff's** — for **one group episode**. Each letter is written for the person receiving it; all three describe the same show from different angles.

David —

You are one of the few people who can speak honestly about **both sides** of the window-system
wars — **NeWS** with Gosling *and* **X11** (ICCCM, X security) — because you helped build both.
You also carry something almost nobody else does: Cambridge ~1970 on the **same PDP-7/340 + Titan**
stack where **Heinz U. Lemke**, Neil Wiseman, and John Hiles had just made **PIXIE** — radial
menus on a graphics satellite, distributed CAD before we had a name for it. You met **Wiseman**,
saw demos from that era, and later ran **LOCKSS** at Stanford Libraries — so preservation of
films, papers, and runnable emulators is not abstract theory for you.

I'd like to invite you to a **Repo Show** — a friendly recorded conversation whose stage is a
public GitHub repo, recorded as a relaxed video call. **Show, don't tell** — evidence on screen,
working code in the repo, credited ideas in public.

**This invitation is for a group episode with Heinz and Lars** (details below). I still hope we
do a **longer solo show** with you on NeWS, X11, Andrew, Nvidia, and LOCKSS — seed at
[`repo-shows/david-rosenthal/`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/repo-shows/david-rosenthal/README.md). No pressure to
commit to both; this trio conversation is the ask for today.

**Proposed episode:** *PIXIE: Pie Menus on the PDP-7 (1969)* — Cambridge memory, distributed
graphics lineage, and making the iron runnable again.

---

## The trio — same episode, three roles

| Who | Role on the call |
| --- | --- |
| **Heinz U. Lemke** | PIXIE co-author — lived Cambridge, 1969 film, light pen, Titan link, Wiseman & Hiles, CARS arc |
| **You (DSHR)** | Same **PDP-7/340 + Titan** ~1970; met Wiseman; PIXIE → Andrew → NeWS → X11; **LOCKSS** preservation |
| **Lars Brinkhoff** | **Type 340** + light pen → SIMH/emulation — make radial menus **runnable on stream** again |

Heinz and Lars are getting their own invitations today — personalized to them, about this same
conversation. You don't need to coordinate with them; I will. If any of you prefers a shorter
segment or a follow-up call instead of one long session, that's fine.

**Suggested flow on air:** Heinz's history first → **your** same-machine segment → Lars on
emulation → Heinz's CARS bridge → open Q&A. We intercut Chapman's 1969 films, my Bumblebee edit,
and a live emulator window when Lars has iron booting.

(I still think you'd be the ideal person to interview Heinz for a **Computer History Museum**
oral history — if you're both willing — whether on this call or separately.)

---

## What I'd love to explore with you — your pick, any order, skip whatever tires you

### Your Cambridge ~1970 — same iron as PIXIE

- **PDP-7 + Type 340 + Titan** — what you actually used, who you worked with, what demos you saw.
- **Neil Wiseman** — from your perspective ~1970; how he comes across vs Heinz's memory from 1969.
- Lab culture, Rainbow group, distributed CAD — what felt normal then that looks revolutionary now.

### Heinz's segment — what only he can say

- The **1969 film** and paper — Heinz is *in* the footage; Chapman finally got it online in 2019.
- Wiseman and **John Hiles** as people, not citation headers.
- Heinz's US lab tour and the *Electronics* magazine photo — stories you may remember differently
  or complement.

### The lineage you uniquely bridge

- **PIXIE distributed GUI → Andrew → NeWS → X11/ICCCM** — not a lecture from me; your through-line.
- What carried from Cambridge satellite graphics into networked window systems?
- NeWS vs X11 — what you'd want historians to get right (you built both).
- **Alvey Workshop on Methodology of Window Management** (Cosener's House, Abingdon, April 1985) —
  you and Gosling **published and participated** — **Andrew** (*A Window Manager for Bitmapped
  Displays and Unix*); Gosling's **SunDew** (NeWS precursor); **Warren Teitelman's** *Ten Years
  of Window Systems — A Retrospective View* in the same room and proceedings. Working-group
  discussions (architecture, input, redraw) — not just papers on the shelf. Full arc:
  [`window-systems-lineage.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/window-systems-lineage.md).
- **Warren Teitelman** — invented **DWIM** (*Do What I Mean*) in Interlisp; Alvey retrospective;
  later managed Sun **NeWS Toolkit** (**my manager** there — pie menus, PizzaTool).
- Your **Alan Kay** window-prehistory synthesis (*History of Window Systems* on blog.dshr.org —
  Sketchpad, Flex, viewport vs window — Kay's long comment, your frame).
- Other public threads on **blog.dshr.org** — *X at 40*, *Pie Menus* (SIGGRAPH NeWS booth, I load
  the tape), *Recreational Bugs* (Alvey proceedings + Andrew paper link).

### Preservation — films, papers, emulators

- **LOCKSS** meets Chapman's film archive meets Lars booting emulators — one conversation.
- Lots of copies keep stuff safe — including 1969 telecine and Type 340 display lists.
- Runnable iron as preservation, not just PDFs and YouTube.

### Lars's segment — emulation you can react to

- **Type 340 Display Programming Manual** — vector refresh, display list, light-pen hits.
- What would *faithful* PDP-7/340 emulation need to demonstrate PIXIE-like interaction?
- Living hardware vs SIMH — what transfers, what's folklore.

### Optional later (separate episode)

- **Solo Repo Show** — NeWS reunion threads (Gosling, van Hoff, …), X11 architecture, Nvidia #4,
  Paul Evan Peters Award / LOCKSS deep dive. Seed: `repo-shows/david-rosenthal/`.

---

## Format

Remote is perfect — Menlo Park, Black Forest, Gothenburg, and Amsterdam are all real places on
the internet. **Heinz** and **Lars** join as co-guests on the **same call** (or short follow-ups
if that's easier — your call).

**Zero homework — as much *homefun* as you are up to.** Warm room, not gotcha-journalism.

---

## Three invitations — three views of the same episode

The **same group call** from three angles. Each letter is personalized to the person receiving it;
together they describe one episode with three roles. **Read any or all** before you reply — including
how **Heinz** and **Lars** see your contribution, and how they describe theirs.

| Guest | Invitation | Their angle on this show |
| --- | --- | --- |
| **Heinz U. Lemke** 🥧 | [invitation.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/invitation.md) · [GitHub](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/invitation.md) | Lived PIXIE, 1969 film, Wiseman & Hiles, CARS arc |
| **David S. H. Rosenthal** 🗄️ | [invitation.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/invitation.md) *(this letter)* · [GitHub](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/invitation.md) | Same PDP-7/340 + Titan ~1970; NeWS/X11 lineage; LOCKSS |
| **Lars Brinkhoff** 🖥️ | [invitation.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/invitation.md) · [GitHub](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/invitation.md) | Type 340 + light pen → SIMH; runnable radial menus on stream |

---

## Each guest's room — work and contributions on this show

What's already in the repo about **each person's role** on this episode (plus deeper rooms for
optional solo shows later).

### Heinz U. Lemke 🥧

| | |
| --- | --- |
| **On this episode** | PIXIE co-author; Chapman film recovery; light pen; Titan link; PIXIE → CARS |
| **Invitation** (his view) | [`../heinz-lemke/invitation.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/invitation.md) · [GitHub](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/invitation.md) |
| **Guest README** | [`../heinz-lemke/README.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/README.md) |
| **Conversation hooks** | [`../heinz-lemke/ideas.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/ideas.md) |
| **Portrait / sources** | [`../heinz-lemke/CHARACTER.yml`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/CHARACTER.yml) · [`../heinz-lemke/GLANCE.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/GLANCE.md) |
| **Evidence room** | [`../heinz-lemke/cambridge-films-flight-of-the-bumblebee.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/cambridge-films-flight-of-the-bumblebee.md) |
| **Correspondence digest** | [`../heinz-lemke/correspondence.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/correspondence.md) |
| **Pull-in gaps** | [`../heinz-lemke/pull-in-gaps.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/pull-in-gaps.md) |

### David S. H. Rosenthal 🗄️

| | |
| --- | --- |
| **On this episode** | Same stack ~1970; met Wiseman; PIXIE → Andrew → NeWS → X11; LOCKSS meets archive |
| **Invitation** (his view) | [`invitation.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/invitation.md) · [GitHub](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/invitation.md) |
| **Guest README** | [`README.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/README.md) |
| **Conversation hooks** | [`ideas.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/ideas.md) |
| **Portrait / sources** | [`CHARACTER.yml`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/CHARACTER.yml) · [`GLANCE.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/GLANCE.md) |
| **Card** | [`CARD.yml`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/david-rosenthal/CARD.yml) |
| **Solo show seed** (optional later) | [`repo-shows/david-rosenthal/`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/repo-shows/david-rosenthal/README.md) |

### Lars Brinkhoff 🖥️

| | |
| --- | --- |
| **On this episode** | PDP-7 + Type 340 emulation; Type 340 manual; SIMH; runnable radial menus on stream |
| **Invitation** (his view) | [`../lars-brinkhoff/invitation.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/invitation.md) · [GitHub](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/invitation.md) |
| **Guest README** | [`../lars-brinkhoff/README.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/README.md) |
| **Conversation hooks** | [`../lars-brinkhoff/ideas.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/ideas.md) |
| **Portrait / sources** | [`../lars-brinkhoff/CHARACTER.yml`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/CHARACTER.yml) · [`../lars-brinkhoff/GLANCE.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/GLANCE.md) |
| **Card** | [`../lars-brinkhoff/CARD.yml`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/lars-brinkhoff/CARD.yml) |
| **ITS show seed** (optional later) | [`repo-shows/lars-brinkhoff/`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/repo-shows/lars-brinkhoff/README.md) · [`SHOW.yml`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/repo-shows/lars-brinkhoff/README.md) |

---

## Shared episode materials

| If you're curious about… | Link |
| --- | --- |
| **Show seed** (full outline + `guest_roles`) | [`repo-shows/pixie-pie-menus-pdp7.yml`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/repo-shows/pixie-pie-menus-pdp7.yml) |
| **Evidence room** — Chapman → films → Bumblebee | [`../heinz-lemke/cambridge-films-flight-of-the-bumblebee.md`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/heinz-lemke/cambridge-films-flight-of-the-bumblebee.md) |
| ***Flight of the PIXIE*** (YouTube) | [youtube.com/watch?v=jDrqR9XssJI](https://www.youtube.com/watch?v=jDrqR9XssJI) |
| **PIXIE paper** (PDF) | [donhopkins.com — PIXIE](https://www.donhopkins.com/home/documents/PIXIE%20a%20new%20approach%20to%20man-machine%20communication.pdf) |
| **Type 340 manual** (bitsavers) | [7-13 Display Programming Manual](http://bitsavers.trailing-edge.com/pdf/dec/graphics/7-13_340_Display_Programming_Manual.pdf) |
| **The whole Repo Show project** | [WillWrightShowForFood](https://github.com/SimHacker/WillWrightShowForFood) |

Browse without a GitHub account — start at the [README](https://github.com/SimHacker/WillWrightShowForFood).

---

**Your response:** yes, later, too busy, or no — all honored gracefully.

It would be an honor to have the person who bridged Cambridge satellite graphics and both NeWS
*and* X11 in the room while **Heinz** tells PIXIE and **Lars** tries to boot it.

— Don Hopkins *(the User Interface Flower Child)* 🥧🌀

`🗄️ LOCKSS` · `🪟 NeWS + X11` · `🥧 PIXIE Cambridge stack` · `📽️ preservation + runnable iron` · `🖥️ Lars: emulate it`

*P.S. — If you'd rather do a short Cambridge segment on this call and save NeWS/X11/LOCKSS for the solo episode, say the word.*

*P.S. The repo is in quiet mode while invitations go out — please don't share links publicly just yet.*
