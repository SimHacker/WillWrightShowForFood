# NeWS: what it was, why it lost, and what it left

NeWS, the Network extensible Window System, was Sun's window system of the late 1980s. It ran
PostScript as a programming language in the window server: clients sent it programs, not
requests, and the user interface itself was PostScript code running there. Don Hopkins worked on
it at Sun and wrote much of the software that ran on it, from pie menus and PSIBER to SimCity for
HyperLook. Since 2017 he has told its story on Hacker News, in long comments full of primary
sources. This page gathers them, organized and brought together, with links to the originals and
to the archive on donhopkins.com.

The machine they describe runs again in the Machine Room: an emulated SPARCstation with all three
NeWS servers on its disk ([NEWS-HACKERS.md](NEWS-HACKERS.md), [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md)).

## The people

- **[James Gosling](../../../characters/james-gosling/README.md)** designed and wrote NeWS (first
  called SunDew), and later Java. ([Wikipedia](https://en.wikipedia.org/wiki/James_Gosling))
- **[Owen Densmore](../../../characters/owen-densmore/README.md)** worked with Bill Atkinson at
  Apple on the Macintosh printing routines, with John Warnock at Adobe on the LaserWriter, and at
  Sun on NeWS, where he wrote its object-oriented PostScript.
- **[John Warnock](../../../characters/john-warnock/README.md)** created PostScript at Adobe with
  Charles Geschke. ([Wikipedia](https://en.wikipedia.org/wiki/John_Warnock))
- **[Arthur van Hoff](../../../characters/arthur-van-hoff/README.md)** wrote HyperLook and the PdB
  compiler at the Turing Institute in Glasgow, then the Java compiler in Java at Sun.
- **[Glenn Reid](../../../characters/glenn-reid/README.md)** at Adobe wrote the "Green Book" on
  PostScript program design, and the Distillery.
- **[Warren Teitelman](../../../characters/warren-teitelman/README.md)**, of Interlisp and Cedar,
  was at Sun and spoke up for SunDew in 1985.
- **[Mitch Bradley](../../../characters/mitch-bradley/README.md)**, Sun's Forth guru, author of
  Open Firmware, was Don's boss as a summer intern before he joined the NeWS group.

## Before SunDew: send a program, not a data structure

[Alan Kay](../../../characters/alan-kay/README.md) told the idea's origin at Xerox PARC, in a 2021
Quora discussion with Don. When Gary Starkweather's laser printer came to the networked Altos, PARC's
graphics people designed a printing standard, a data structure the printer parsed. Within weeks new
documents needed more than it could say: "a sad realization that sending a data structure to a
server is a terrible idea if the degrees of freedom needed on the sending side are large", and then
"a happy realization, that sending a program to a server is a very good idea".

John Warnock and Martin Newell were experimenting with JAM, for "John And Martin", a small language
for resolution-independent images. Sending JAM programs to the printer, run in a protected space
with access to a bit buffer, matched any application to any printer without either knowing the
other. JAM led through Interpress at PARC to PostScript at Adobe. Alan's key point: "sending a
program, not a data structure" is a very big idea, and it scales.

- [Alan Kay and Don on NeWS, HyperCard and HyperLook (Medium)](https://donhopkins.medium.com/alan-kay-on-should-web-browsers-have-stuck-to-being-document-viewers-and-a-discussion-of-news-5cb92c7b3445)
- [Martin Newell](https://en.wikipedia.org/wiki/Martin_Newell_(computer_scientist)), [Interpress](https://en.wikipedia.org/wiki/Interpress)

## 1985: SunDew, programs instead of messages

Gosling presented SunDew at the Alvey workshop on window management at Cosener's House, Abingdon,
in April 1985, published by Springer in 1986 as *Methodology of Window Management*. The idea: a
message between programs is a program in a very simple language. Make that language
Turing-complete, PostScript, and programs communicate by sending programs, which the receiver
runs. Warnock and Geschke did that to talk to printers; SunDew did it to talk to windows.

The transcript of the discussion after the talk is the best part. A standards man asks why not
the CGI graphics standard; Teitelman says the innovation isn't PostScript but lightweight
processes in one address space, which Unix didn't have. Gosling's summary: "There is really
nothing new here. It's just putting it together in a different way."

- [SunDew, by James Gosling, with the discussion](http://www.chilton-computing.org.uk/inf/literature/books/wm/p005.htm)
- [Ten Years of Window Systems, by Warren Teitelman](http://www.chilton-computing.org.uk/inf/literature/books/wm/p004.htm)
- [The whole book](http://www.chilton-computing.org.uk/inf/literature/books/wm/overview.htm)

## A linguistic motherboard

Owen Densmore recounted asking Warnock, over lunch during the LaserWriter work, what he planned
after it. Warnock's answer: PostScript is a linguistic motherboard with slots for cards. The first
card was graphics; others could be network services, such as a file server. A programmable network
was the goal, and printing only the first component.

Densmore's memo "Swiss Army NeWS" takes NeWS in that light, as a programmable network facility
rather than a window system: device-independent graphics, a host-independent interpreter, sockets,
lightweight processes, garbage collection, programmable events and error handling. Formally,
`xnews` is just a Unix command that runs PostScript: `xnews "1 1 add ="` prints 2. The NeWS
server itself is a PostScript program; the first version was ten lines.

- [Densmore on the linguistic motherboard, and "Swiss Army NeWS"](https://donhopkins.com/home/archive/NeWS/linguistic-motherboard-owen.txt)
- [NeFS: Sun's proposal to put a PostScript interpreter in the NFS server](https://news.ycombinator.com/item?id=17077721)

## Far beyond Adobe's PostScript

NeWS was a clean-room dialect of PostScript that went far beyond Adobe's: lightweight processes
and process groups, monitors and strong synchronization guarantees, events with interest templates,
arbitrarily shaped canvases, packages, networking, magic dictionaries that expose native objects
(canvases, processes, events) as PostScript dictionaries, reflection and debugging, and
reference-counted garbage collection in place of a printer's save and restore.

Display PostScript, which came later, was not concerned with networking, extensibility, or
downloading code to cut round trips, which is what we now call Ajax. As Don puts it, Display
PostScript is "Fake NeWS".

- [The NeWS Book (1989), whole](https://donhopkins.com/home/The_NeWS_Book_1989.pdf)
- [NeWS on Wikipedia](https://en.wikipedia.org/wiki/NeWS)

## PostScript, not Forth: a Lisp in disguise

PostScript is often called Forth-like, but it is much higher level and much more like Lisp:
polymorphic arrays that can be code, dictionaries that can be objects, strings, floating point,
and named local variables, where Forth keeps everything unnamed on the stack and has no standard
dynamic memory. PostScript is homoiconic: code is data, so functions can make and transform other
functions, like Lisp macros. What it lacks next to Forth is an extensible compiler; its scanner
does no preprocessing, the way Forth's immediate words do.

In October 1986, before he had seen NeWS, Don used PostScript on a LaserWriter to draw pie menus,
invented a small object system like Lisp Machine Flavors to do it, and wrote to Mitch Bradley
comparing the two languages.

- [Don to Mitch Bradley, Forth and PostScript (1986)](https://donhopkins.com/home/archive/forth/forth-postscript.txt)
- [Homoiconicity](https://en.wikipedia.org/wiki/Homoiconicity)

## Objects in dictionaries

Densmore built NeWS's object system on PostScript's dictionary stack, with ideas from Smalltalk
that Tom Stambaugh helped him with, scribbling on napkins at a poolside table at the Hyatt Palo
Alto. Because it used only the dictionary stack, it also ran on Adobe's PostScript. It was dynamic,
like Smalltalk: multiple inheritance, and prototypes, with methods and instance variables promoted
from classes to instances. Generations of NeWS toolkits were built on it.

- [Densmore, "Object Oriented Programming in NeWS" (Monterey, 1986)](https://archive.org/details/pdfy-1U9Ry1_Qj0LPSR6e)
- [Tom Stambaugh's recollection](https://news.ycombinator.com/item?id=18696116)
- [The class.ps precedent in MOOLLM](https://github.com/SimHacker/moollm/blob/main/designs/DIRECTORY-AS-IUNKNOWN.md#the-classps-precedent-a-structured-object-system-on-a-general-mechanism)

## PostScript in PostScript: ps.ps and PSIBER

Like Lisp, PostScript can interpret itself in a few pages. Don's ps.ps is a metacircular
PostScript interpreter, for tracing and single-stepping, animating algorithms, and trying out
language extensions, among other reasons listed in its header, "to have something nerdish to talk
about at parties". It became part of PSIBER, the visual PostScript programming environment and
debugger Don wrote for NeWS in 1989, which runs in the Machine Room
([NEWS-HACKERS.md](NEWS-HACKERS.md#psiber-on-openwindows-3-14-december-2026)).

- [ps.ps](https://www.donhopkins.com/home/code/ps.ps.txt)
- [The Shape of PSIBER Space (1989)](https://medium.com/@donhopkins/the-shape-of-psiber-space-october-1989-19e2dfa4d91e)

## Toolkits, packages, and other languages

NeWS could load several toolkits at once, kept apart in packages, so each client asked for the
versions it needed and compatible clients shared the same code. Every X11/NeWS program began with
`findpackage` and `beginpackage`. Other syntaxes compiled to it: David Singer and Rafael Bracho at
Schlumberger wrote LispScript, a Lisp to PostScript compiler, and Arthur van Hoff wrote PdB, an
object-oriented C to PostScript compiler, whose classes and PostScript's could subclass each other.

- [LispScript and NeScheme](https://donhopkins.com/home/archive/NeWS/NeScheme.txt)

## TNT 1.0 to TNT 2.0, as Don lived it

The NeWS Toolkit went through three versions, and Don worked on two of them. At the University of
Maryland he was a beta tester of OpenWindows 1.0, and made tabbed windows and pie menus for TNT
1.0, a monstrosity that nonetheless made TNT 2.0 possible, and TNT 2.0 delivered on its promise of
"half the size and twice the speed". He joined Sun in 1990 still in the NeWS 1.1 mindset, worked on
TNT 2.0 himself, and wrote the TNT 2.0 tab windows and pie menus again, much better for it. One
version of them works with both TNT 2.0 and TNT 3.0, the `winit.ps` set the NeWS workstation
loads ([NEWS-WORKBENCH.md](NEWS-WORKBENCH.md)). The TNT 1.0 work he did at Maryland he left behind
when he graduated. (Don, 1 January 2027.)

## HyperLook, and SimCity on it

HyperLook, written in PdB, was HyperCard in PostScript for NeWS, with a difference: its own
dialogs, editors and property sheets were editable HyperLook stacks, and its editor was a separate
component that could be removed or replaced. Strip the editors and a stack is a runtime product.
SimCity for HyperLook shipped with the free runtime and its drawing editor, so each promoted the
other: a free playable demo, unlocked by buying a license over the phone, in 1992.

- [The HyperLook announcement](https://donhopkins.com/home/catalog/hyperlook/HyperLook.README)
- [The SimCity for HyperLook announcement](https://donhopkins.com/home/catalog/hyperlook/SimCity.README)
- [HyperLook's Funtime, running in the Machine Room](news-workstation/hyperlook-funtime/README.md)
- [Alan Kay and Don on HyperCard, NeWS and HyperLook](https://donhopkins.medium.com/alan-kay-on-should-web-browsers-have-stuck-to-being-document-viewers-and-a-discussion-of-news-5cb92c7b3445)

## Alan Kay on NeWS and HyperLook

Asked about NeWS in that discussion, Alan said he "liked NEWS as far as it went". The PostScript
imaging model was a good thing to use, as Gosling had in the Andrew system at Carnegie Mellon, but
PostScript "was not well set up to be a general programming language", and Sun, tied to university
Unix and C, didn't make NeWS's high level high-level enough. What Sun should have tried: a
Smalltalk from the "Blue Book", with the PostScript imaging model as the next step after BitBlt. And
Sun missed the significance of HyperCard.

When Don described HyperLook, its message delegation from button to card to background to stack and
then over the network to the client, and PdB and class.ps, Alan answered: "This work is so good --
for any time -- and especially for its time". His one regret was that the group "missed the
significance for personal computing of the design of Hypertalk in Hypercard", the best example ever
given to millions of end users of a system where they "could see their own faces".

Don's reading of Alan's point: use PostScript as the bytecode under a higher-level, user-friendly
scripting language. Leigh Klotz at Xerox, who licensed and extended PdB, later noted that its author,
Arthur van Hoff, went to First Person and wrote "a very similar language syntax for something called
Oak, and it compiled to bytecodes instead of PostScript. Oak got renamed Java."

- [The whole discussion (Medium)](https://donhopkins.medium.com/alan-kay-on-should-web-browsers-have-stuck-to-being-document-viewers-and-a-discussion-of-news-5cb92c7b3445)
- [Alan Kay](https://en.wikipedia.org/wiki/Alan_Kay)

## Why it lost

Sun kept NeWS proprietary while X was free. On 13 November 1990 Sun announced OpenWindows source
"free of charge (cost of media only -- $995)": a tape nobody could put on an FTP server. Don's
answer at the time was that the point was never the money but the right to change the source and
give it to anyone. Inside Sun, management wanted NeWS applications inside X windows managed by
OLWM, the upside-down arrangement, rather than owm, the X11 window manager written in NeWS
PostScript that managed X windows better than X did.

Don left Sun because, as he wrote to a customer, the company was telling customers it would keep
supporting NeWS while acting to the contrary.

- [The "free for $1000" flame (1990)](https://www.donhopkins.com/home/archive/NeWS/flame.txt)
- [Don's explanation to a customer](https://www.donhopkins.com/home/archive/NeWS/Explanation.txt)
- [owm.ps, the X11 window manager in NeWS](https://donhopkins.com/home/archive/NeWS/owm.ps.txt)
- [The whole thread, with the inside story](https://news.ycombinator.com/item?id=22457490)

## After NeWS: doing it again

By 1990 the NeWS hackers were discussing how to do it all again from scratch: the linguistic
motherboard with Scheme in place of PostScript, built on Xerox PARC's Portable Common Runtime, a
"non-proprietary bus" with vendor cards, extending over the net, sending code and not just data.

- [Notes from February 1990, with Cedar and PCR](https://news.ycombinator.com/item?id=22456720)

## What it left

- **Java.** NeWS's lightweight processes led to Java's green threads; its reference-counting
  garbage collector was the negative example for Java's; and its synchronization was where NeWS
  shone against X. Gosling's earlier Emacs, MockLisp and all, taught lessons about licensing too.
- **Canvas 2D.** The browser's canvas is "basically the PostScript imaging model grown up", and
  PostScript's optimization advice applies to it. Glenn Reid's "grandfather clock": an interpreter
  does one operation per swing of the pendulum, so let the built-in code do as much as possible
  per call. His Distillery partially evaluated PostScript programs into faster ones.
- **The web.** Downloading code to the display to cut round trips is Ajax, and JavaScript in the
  browser is the extensible server NeWS was.

- **Another lap of the wheel.** Myer and Sutherland's wheel of reincarnation, from 1968: put more
  intelligence near the display and it becomes a computer of its own. X stopped the wheel low, with
  a simple server and the smarts in clients; NeWS turned it up, a programmable PostScript server
  beside the screen. The browser and the GPU are the next turns
  ([X11-AND-WINDOW-MANAGERS.md](X11-AND-WINDOW-MANAGERS.md#x11-against-news-as-a-turn-of-the-wheel)).

- [The Distillery](https://www.donhopkins.com/home/archive/news-tape/utilities/distillery/still.ps)
- [Canvas 2D and PostScript](https://news.ycombinator.com/item?id=30558915)

## The originals on Hacker News

| Date | Thread | Comment |
|---|---|---|
| 3 March 2017 | The Unix-Haters Handbook | [NeWS before NeXT; SunDew and the Alvey workshop](https://news.ycombinator.com/item?id=13783967) |
| 16 December 2018 | Java's Forgotten Forebear | [What NeWS added to PostScript, and what Java took](https://news.ycombinator.com/item?id=18695275) |
| 1 March 2020 | Sun's NeWS was a mistake | [PostScript vs Forth, objects, ps.ps, packages, PdB](https://news.ycombinator.com/item?id=22456471) |
| 1 March 2020 | Sun's NeWS was a mistake | [The linguistic motherboard and Swiss Army NeWS](https://news.ycombinator.com/item?id=22456710) |
| 1 March 2020 | Sun's NeWS was a mistake | [Making NeWS free, and why Don left Sun](https://news.ycombinator.com/item?id=22457490) |
| 1 March 2020 | Sun's NeWS was a mistake | [Doing it again: Scheme, PCR and the motherboard](https://news.ycombinator.com/item?id=22456720) |
| 4 March 2022 | It's always been you, Canvas2D | [Canvas as PostScript grown up; the grandfather clock](https://news.ycombinator.com/item?id=30558915) |
| 2 December 2022 | PostScript: A Digital Printing Press | [Owen Densmore, Atkinson, Warnock](https://news.ycombinator.com/item?id=33827923) |
| 9 January 2023 | Alan Kay on web browsers, NeWS and HyperCard | [The SunDew discussion](https://news.ycombinator.com/item?id=34305868) |
| 20 February 2026 | Breadboard, a modern HyperCard | [HyperLook's removable editor and free runtime](https://news.ycombinator.com/item?id=47091992) |

↑ [SPARCSTATION.md](../SPARCSTATION.md) · [X11-AND-WINDOW-MANAGERS.md](X11-AND-WINDOW-MANAGERS.md) · [NEWS-HACKERS.md](NEWS-HACKERS.md) · [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md)
