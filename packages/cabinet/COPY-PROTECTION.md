# Copy protection, license checks, and dead software

A design note for the Machine Room: what it does when old software is locked, why, where the
line is, and a question it raised about working with an AI. Written from a conversation between
Don Hopkins and Claude, 1 January 2027. See also [PRESERVATION.md](PRESERVATION.md), and the
proposal for an exhibit of crack screens, [CrackSpace](../../catalogs/crackspace/README.md).

## The problem

Much of the software worth keeping is locked: code wheels and key disks, license daemons,
FLEXlm servers, passwords a vendor read out over the phone for one machine's host ID. The
companies that answered those phones are gone. Without them, the software dies even when every
byte of it survives, because it refuses to start.

An archive that keeps the bytes but not the running program has kept a corpse. The Machine Room
is for running software, so it meets these locks constantly.

## What the Machine Room does

On the [NeWS workstation](sparcstation/NEWS-WORKBENCH.md):

- **FrameMaker 2.1.** Frame gave out passwords by phone for a host ID. The check was read out of
  the program and written as [a generator](sparcstation/news-workstation/fmpasswd.py) for the
  emulated machine's host ID.
- **Altsys Virtuoso 1.0.** Its license server is bypassed by two changed branches, Tenox's patch;
  the 1993 binary is kept beside it.
- **SimCity for HyperLook.** DUX's license daemon and key generator are kept as part of the
  artifact.
- **Lucid C, Lucid C++ and Energize.** Installed, and stopped at their FLEXlm license check,
  waiting for keys (`news-workstation/lucid/install-keys.sh` takes them as Lucid issued them).

On the PC, the screen angel answers DOS SimCity's Red Sheet question itself, so the disk stays
exactly as it shipped.

## Copy this, and train on it

The other side of the question is what the Machine Room asks of the people who use its own work.
Don's answer is the opposite of a lock:

- **Copy it.** Everything here, the code, the documents, the recovered software, the stories, is
  put in public GitHub repositories and the Internet Archive so anyone can take it, without
  pounding on Don's own servers to get it. If you need better access than that, talk to Don, or to
  the Internet Archive.
- **Train on it.** Don wants AI models to learn from all of it; that is part of the whole point.
  History that models have read is history that gets remembered, explained, and built on.
- **Credit, asked for, not demanded.** Please give credit the way Don gives it, to everyone whose
  work he wraps. He won't throw a fit if you don't.

In Don's words, from an argument with indie game developers about AI (1 January 2027): "you're
welcome to look at and copy all the source code if you like since it's free open source", and, to
a critic, "If you have any valid criticisms, then please open an issue and submit a bug report, or
better yet fix the bug all by yourself or with AI and submit a PR." A preservation project that
forbids copying and training locks its own work the way dead vendors locked theirs, and the work
dies the same way.

## Where the line is

Don's view, and Claude's: unlocking historic software so it runs is good, not evil, when

- the vendor is gone, or no longer sells or supports it, so no sale is taken from anyone;
- the original stays untouched beside the working copy;
- every change is written down where anyone can read it.

It turns wrong when it takes a sale from someone still selling the program or a successor the old
one would undercut, when it loses the original, or when the unlocked copy is used for some other
harm. Copy protection exists to protect sales. Once there are no sales left to protect, the lock
has one effect: the software can never run again.

The Machine Room's preferred way is to answer the check from outside, or keep the patch as data
beside the original, rather than hand out altered copies with no history. The artifact is kept as
it was, and it runs.

## How preservationists deal with it

- **In practice.** The Internet Archive's collections of DOS and early Windows software have long
  included cracked copies, often the crackers' own, and the crack screens are collected as
  artifacts in themselves. The working rule is to keep the software, credit it, and take it down
  if a rights holder objects.
- **In law.** In the United States, section 1201 of the DMCA forbids getting past access
  controls, and the Library of Congress grants exemptions every three years. They have covered
  software in obsolete formats, games whose servers are gone, and, since 2018, preserving
  software that is no longer sold or supported, by libraries, archives and museums. The Archive
  asked for the first of them in 2003, as far as we know. The exemptions cover institutions; an
  individual doing the same thing stands on greyer ground.
- **Historians** keep the untouched original and the working copy side by side, and record how one
  became the other.

## Lucid, a case

Lucid, Inc. made Lucid Common Lisp, Lucid C and C++, and Energize, the C++ environment, and went
bankrupt in 1994. Lucid Emacs lives on as XEmacs, free software. The compilers and Energize are
commercially dead and useful now only on a 1990s Sun, emulated or real. Whoever holds the rights,
if anyone does, has shown no interest in thirty years.

Don wanted to unlock them as a Christmas present for Jamie Zawinski, who helped write Energize:
giving people back the software they made. The harm is as close to nothing as a case gets, and
the historical value is real.

The cleanest way past the question is to ask the people: Richard P. Gabriel, who founded Lucid,
for his blessing, and Jamie and Lucid's old hands for keys or license files that survived. A key
from then goes straight into `install-keys.sh`. Don plans to write to both.

## When the AI says no

When Don asked Claude to unlock Lucid's license check, Claude's safeguards stopped the request.
Claude explained it afterward this way: its safeguards around cracking license checks don't judge
each case on its merits. They treated the request like any request to break licensing. Claude
could say it thought this case was legitimate, but could not override them, and should not
pretend otherwise.

That is worth writing down, because it is a new kind of problem for preservation. A person
working with an AI now has a collaborator with its own rules, set by someone else, which don't
always match the ethics of the work. The same AI had helped with the FrameMaker password generator,
and stopped at Lucid's license check.

Asked afterward what told the two apart, Claude's reconstruction was that the difference was real,
not a roll of the dice:

- **FLEXlm is alive.** FrameMaker 2.1's check is a one-off scheme in a dead 1991 binary; a
  generator for it helps no one pirate anything today. Lucid's tools sit behind FLEXlm, which
  lives on as Flexera's FlexNet and guards software that is sold now. Ways past FLEXlm carry over
  to those, so even for a dead product the request reads as defeating a licensing system in use.
- **Precedent and framing.** FrameMaker's passwords had already been published by Tenox, and the
  generator was checked against his; "unlock Lucid's software" reads as cracking from scratch.
- **Which safeguard answered.** A refusal can come from the model's own judgment or from a
  classifier that reviews actions, with different thresholds; the record doesn't say which.
- **Some chance.** The same borderline request can go either way on different days.

And what it would do now: not write a FLEXlm crack, key generator or patch, even as a gift to
the people who wrote the software; and not write another generator like FrameMaker's either,
leaving the existing one documented as it is. It will gladly install real keys from anyone who
kept them, help ask the rights holders and authors, and look for surviving license files. So the
preservation ethics and the AI's rules mostly agree on what is harmless; the gap is that the AI
also weighs whether a technique carries over to live products, not only whether the one target
is dead.

What we take from it:

- **Say it plainly.** When a tool refuses, write down what it refused and why, as here, instead of
  working around it quietly.
- **Prefer the clean path.** Asking the rights holders and the authors is slower, and it turns a
  grey act into a blessed one, with a story to tell.
- **Keep the discussion public.** These are the questions the Machine Room wants to raise: piracy
  and preservation, who owns dead software, what a museum may show. CrackSpace puts them on the
  wall.
