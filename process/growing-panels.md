# Growing panels: questions asked before anyone meets

A panel doesn't have to wait until everyone is in one room. It starts as a list of questions, each
addressed to one panelist, several, or all of them. Panelists answer when and how they like: live on a
group show, by email, in a pull request, in a video, or in a call. The panel fills in piece by piece.
Live shows are **sittings**: any combination of people, from one panelist alone to the full panel,
answering questions already asked and taking new ones from that audience. Every sitting leaves the
panel bigger than it found it.

Girder: [`growing-panels.yml`](growing-panels.yml) · question fields:
[`schemas/question-tree.yml`, panel section](../schemas/question-tree.yml) · first panel:
[Did The Sims Make You Gay?, the panel so far](../repo-shows/did-the-sims-make-you-gay/questions.md)

## How it works

1. **Ask before anyone meets.** Each show gets a `questions.yml` beside its seed. A question names who
   it is for (`to: [rictor-norton]`, `to: [rictor-norton, alexander-avila]`, or `to: all`), who asked
   it (the host, a panelist, or an audience member through a [TicketPR](ticket-pr.md)), and why we
   care. Questions about how something worked carry their premise and our confidence in it, as
   [Will's question files](../characters/will-wright/questions/README.md) do.
2. **Answer in any medium.** An answer records who gave it, when, how (live, email, pull request,
   video, audio, call, written) and where it is. One panelist's answer can prompt a follow-up to
   another (`follows:`), so panelists talk to each other across weeks without being in the same room.
3. **Sit when people can.** A sitting is one live show: a date, a roster, an audience. Before it, pick
   the questions addressed to the people present that are still open, or worth asking again in front
   of a new audience. During it, new questions from the audience join the file. After it, the
   answers are linked from the questions they answer.
4. **Read the panel at any time.** The readable page for a panel shows each question with whatever
   answers exist, and the open questions as empty chairs. It is already a panel when only one person
   has answered.

## Seats: invitations point into conversations already going

Each panelist has a seat: the anchor `#seat-<character-id>` in the panel's readable page, holding the
questions addressed to them and those for everyone. An invitation doesn't ask someone to start a
conversation from nothing. It links to their seats on every panel they're on, so they arrive with a
place kept, questions waiting, and what the others have already said in view.

```
python3 scripts/repo-shows/panel.py render did-the-sims-make-you-gay   # questions.yml to questions.md
python3 scripts/repo-shows/panel.py seats rictor-norton                # paste into the invitation
```

`seats` prints a markdown list with absolute GitHub links (invitations use absolute links) and only
the questions that person hasn't answered yet. Re-render after adding questions or answers.

## Why

- **Time zones and lives.** Most of the people we want are busy, far apart, or older. The
  [participation ladder](guest-participation-ladder.md) already makes solo and async the default;
  this lets a group show come out of solo answers.
- **Panelists answer each other.** Rictor Norton can answer Alexander Avila's argument by email in
  January, and Alexander can answer him on a live sitting in March.
- **Every audience adds to it.** The same panel can sit many times, with different people and
  audiences, and none of it is thrown away.
- **The questions are worth reading on their own.** A good question bank tells a newcomer what the
  argument is before anyone answers.

## Rules

- **Only the panelist answers for the panelist.** Nobody writes, paraphrases into, or simulates an
  answer for a real person. A question may say what we think their published work implies, labeled
  as ours, with the source.
- **Consent is per answer.** An answer is published when the panelist says so, in the form they
  agreed to ([portrayal standards](../schemas/portrayal-standards.md)). Off-the-record answers stay
  out of the repo.
- **Any question may go unanswered.** Declined, later and silence are all fine
  ([invitation workflow](../schemas/invitation-workflow.yml)). An unanswered question is not a
  mark against anyone.
- **Questions aren't traps.** Not leading, not gotchas; a question that contains its own answer is a
  statement in a costume.

## A sitting over running software

When the panel's subject is a program, a sitting can happen inside it:
[interviews over running software](live-software-interviews.md). The questions file then points at
the machine snapshot each question is about.

↑ [repo-show-format.md](repo-show-format.md) · [guest-participation-ladder.md](guest-participation-ladder.md) ·
[ticket-pr.md](ticket-pr.md)
