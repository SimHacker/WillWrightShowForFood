# The Emacs Exploratorium

Every Emacs the Machine Room can run, each on the machine it was written for, and the stories
that connect them. (Don calls it the Emacsploratorium when nobody is listening.) The rooms:

- [EMACS 163 on ITS](https://hyperties.org/machine/applications/its-emacs/) (1976): Richard
  Stallman and Guy Steele's display editor, written in TECO macros on a PDP-10, opening in its
  own tutorial on a display console that behaves like a SUPDUP terminal.
- [UniPress Emacs 2.20 with Don Hopkins's NeWS driver](https://hyperties.org/machine/systems/news-workstation/nemacs/)
  (1988), called NeMACS here: James Gosling's Emacs, sold by UniPress, in its own NeWS windows,
  beside Gosling's paper on its redisplay algorithm.
- [GNU Emacs 18.57 with Don's TNT interface](https://hyperties.org/machine/systems/news-workstation/emacs18/)
  (1991), built from source on the SPARCstation.
- [Lucid Emacs 19.9](https://hyperties.org/machine/systems/news-workstation/lemacs/) (1994), the
  Emacs Lucid made for Energize, from Lucid's demo CD, which became XEmacs.
- [Emacs, the tabby Maine Coon](https://hyperties.org/machine/cats/emacs-the-cat/), named for the
  editor: the fifth generation.

## Gosling's Emacs, and its redisplay

James Gosling wrote an Emacs in C for Unix at Carnegie Mellon in 1981. On a slow terminal the
hard part of a screen editor is deciding what to send: the screen shows one thing, the buffer
says another, and the terminal can insert and delete lines and characters at different costs,
some of them so slow that the editor had to send padding while the terminal caught up. Gosling's
redisplay worked it out as a minimal-cost path through a matrix of edit operations, by dynamic
programming, the same kind of search a game uses to find a path through a maze. Each terminal
type set the costs from its own escape codes and delays. The code carried a skull and crossbones
in its comments, and Gosling published the algorithm as a paper, "A Redisplay Algorithm". The
NeMACS room shows it, scanned, in `pageview` beside the editor that uses it.
([Don on HN, 2025](https://news.ycombinator.com/item?id=44633225))

## UniPress, Stallman, and the Evil Software Hoarders

UniPress Software sold Gosling's Emacs as UniPress Emacs, with a source license costing around a
thousand dollars. Stallman's early GNU Emacs used Gosling's redisplay code; after UniPress told
him not to, he rewrote it from scratch, and he called UniPress's version "Evil Software Hoarder
Emacs". Don worked at UniPress on its NeWS display driver with Mike Gallaher, who ran Emacs
development there. That driver gave UniPress Emacs things GNU Emacs didn't have in 1988: several
windows at once, tabbed windows and pie menus, on NeWS, X11 and SunView as well as text
terminals, and a display you could disconnect and reconnect later without losing the session.
UniPress Emacs's vi mode turned `:q` into a shell window with the keys a vi user expected, and
typing `vi foo.c` there flipped back into the editor, so vi users never noticed they hadn't left.
([Don on HN, 2021](https://news.ycombinator.com/item?id=26113192);
[the redisplay rewrite](https://news.ycombinator.com/item?id=26114104);
[the vi mode](https://news.ycombinator.com/item?id=9398028))

## The house that burned down

At a science fiction convention in the 1980s, Mike Gallaher and Don ran into Stallman. Mike
said: "Hello, Richard. I heard a rumor that your house burned down. That's terrible! Is it
true?" Stallman answered right back: "Yes, it did. But where you work, you probably heard about
it in advance." Everybody laughed, Stallman included.
([Don on HN, 2021](https://news.ycombinator.com/item?id=26113192))

## MockLisp and Emacs Lisp

Gosling's Emacs was extended in MockLisp. Its 1981 release notes were candid: "The primary
(some would say only) resemblance between Mock Lisp and any real Lisp is the general syntax of a
program, which many feel is Lisp's weakest point. The differences include such things as the
lack of a cons function and a rather peculiar method of passing parameters." The peculiar method:
a function's arguments weren't evaluated when it was called, but when the called function asked
for them, and then in the called function's scope. Stallman's Emacs Lisp was dynamically scoped and
had no namespaces, and Don still counts it far better designed.
([Don on HN, 2014](https://news.ycombinator.com/item?id=8727085);
[Gosling's Unix Emacs manual, December 1981](https://archive.org/details/bitsavers_cmuGosling_4195808))

## From Emacs to NeWS to Java

Gosling went from Emacs to Sun, where he wrote NeWS, the window system whose server ran
PostScript, the system all of the SPARCstation's NeWS programs here run on. Then he led the
design of Oak, which became Java.
([Java's forgotten forebear, on HN](https://news.ycombinator.com/item?id=18695275))

## The Doctor, and Stallman

`M-x doctor` starts Emacs's Rogerian psychotherapist, an ELIZA. It knows about Stallman. Say
"Stallman" or "rms" and it asks whether you know Stallman, and after that it has things to say
about him. A comment in doctor.el records how that got there: "I did not add this -- rms. But
he might have removed it. I put it back. --roland" (Roland McGrath). Don once fed Stallman's
flame against birth announcements to the Doctor, and kept the session.
([doctor.el and Roland, on HN](https://news.ycombinator.com/item?id=49428008);
[RMS vs. the Doctor](https://news.ycombinator.com/item?id=29639974))

## The author of vi used Emacs on ITS

At Educom in October 1988, Don was giving rolling demos of NeWS, pie menus, UniPress Emacs and
HyperTIES, including a HyperTIES page of Sun's founders whose heads inflated when you blew into
the mouse. A scruffy visitor watched the whole loop, and when it came back round to Emacs he
said, "I used to use EMACS on ITS." Don asked his user name (Don's was A2DEH@AI). He said "WNJ":
Bill Joy, the author of vi, who had shaved his beard. Steve Jobs saw the same demos that day.
([Don on HN, 2026](https://news.ycombinator.com/item?id=49022357);
[and in 2021](https://news.ycombinator.com/item?id=29299131))

## More

- How the NeWS Emacses were brought back to OpenWindows 3: [NEWS-HACKERS.md](../sparcstation/NEWS-HACKERS.md).
- Lucid's software on the SPARCstation, and its license keys: [lucid/README.md](../sparcstation/news-workstation/lucid/README.md).
- ITS EMACS on the display console: [PDP10.md](../PDP10.md).
- HyperTIES, which UniPress Emacs authored: [hyperties-reincarnation.md](../../../characters/don-hopkins/hyperties-reincarnation.md).
- The Hacker News comments these stories come from: [hn-emacs-harvest.md](../../../characters/don-hopkins/sources/hn-emacs-harvest.md).
