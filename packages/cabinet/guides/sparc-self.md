# Self

For David Ungar, with appreciation and respect, Christmas 2026.

Self is a programming language with objects and nothing else: no classes, no variables, no control structures. An object is a set of slots, and a slot holds an object. Sending a message to an object looks up a slot by name; if the object has no such slot, the lookup goes on through its parent slots. An object is made by copying another one, its prototype. David Ungar and Randall B. Smith designed it at Xerox PARC in 1986, and their paper "Self: The Power of Simplicity" (OOPSLA 1987) is still the best place to start.

This machine runs Self 4.0, the 1995 release from Sun Labs, on SunOS 4.1.4 with OpenWindows, on an emulated SPARCstation 2 with 64 MB. The page opens with it running on both color screens, one above the other. The `self` icon at the bottom left of the first is the `cmdtool` the VM talks through, with Self's prompt in it: double-click it to open it. Click a screen to lock the pointer to it; Escape lets go.

## One world, two screens

The two windows show the same world, so what you move in one moves in the other. Each window has a **hand** of its own, in its own color, which is how Self let several people work on the same objects at once: a window on each person's display, and a hand for each person.

Go off the right side of the first screen and you come in on the left of the second, and the page scrolls to it. Go off its left side to come back. The menu beside the screens' numbers on the toolbar shows them side by side or one at a time instead.

This is what opened the second window, typed at Self's prompt in the `cmdtool`:

```
desktop w alsoOpenOnDisplay: 'tumtum:0.1'
```

`tumtum` is this machine, and `0.1` is the second screen of its display. The "share screen with:" button in the welcome window does the same with the name you type beside it.

## One world, several people

**Copy invite**, above the screen, gives you a link to send. Whoever opens it gets a SPARCstation of their own in their browser, and your Self opens a window onto your world on its screen, over X11, with a hand for them in a color of its own. You both work on the same objects. When they close their page, their window and their hand go, and your world carries on. **open it here** opens the invitation in another tab, to try it by yourself.

Self 4.0 could do this in 1995. The page only types for you: when someone comes into the room it sends Self

```
desktop w alsoOpenOnDisplay: 'player1:0'
```

on a prompt of its own, from the socket server Sun left in Self but switched off in the release, "Commented out for release: this is a security loophole!" Here the network is your room and nothing else. You can type the same line yourself, or put `player1:0` in the "share screen with:" field.

## Running it


Self's windows need olwm, Open Look's window manager: under the workstation's own, `owm.ps`, the desktop says it is running but no window appears. So start OpenWindows from the console with

```
openwin-olwm -dev /dev/cgthree0 -dev /dev/cgthree1
```

and in a `cmdtool`, in the foreground (it reads the terminal, and csh stops it in the background):

```
self
```

`self` is `/usr/local/bin/self`, a script that starts the world in `/usr/local/self-4.0`. The VM prints its banner, starts the programming environment on the screen, and opens the tutorial. The middle button on the background gives the world menu; `quit` is in it.

The Self 4.0 README says a SPARCstation 1 or 2 is too slow for the environment to be usable and asks for an SS5, 10 or 20 with 48 MB. The emulated SS2 runs several times as fast as a real one, which puts it among the machines Sun recommended, and it has the memory.

The sources are on the source disk: the VM in `/src/self-4.0/vm` and the Self code of the world in `/src/self-4.0/objects`. The VM was built here from them with gcc 2.7.2.3 and libg++, which were also built here, from `/src/gnu`, by Sun's own C compiler. The result is `/usr/local/self-4.0/Self.built`, next to the VM from the release. It starts, but cannot read the 1995 world ("snapshot format error reading eden"); it needs a world built from `/src/self-4.0/objects` with it, which is still to do. `self` runs the release VM.

## Why it matters

Self asked how simple an object-oriented language could be and still be fast, and the answer changed how dynamic languages are built.

- **Prototypes.** JavaScript's objects come from Self: an object with slots, delegating to a parent, made by copying or by extending another one. Brendan Eich named Self as one of its two parents, with Scheme.
- **Maps.** Self objects have no classes, so the VM finds the hidden shape objects share and keeps it once: the map. V8 calls them hidden classes, and every fast JavaScript engine has them.
- **Customization and inlining.** The compiler makes a version of each method for the kind of receiver it is called with, and inlines what it can prove. Craig Chambers' compiler showed that a pure message-passing language could run within a small factor of optimized C.
- **Polymorphic inline caches.** A call site remembers the few receiver maps it has seen and the code for each (Hölzle, Chambers and Ungar, ECOOP 1991). The cache is also a record of the types the program actually uses.
- **Adaptive optimization and type feedback.** Code is compiled fast and plainly first, and recompiled with inlining where it is hot, using the types the inline caches saw (Hölzle and Ungar, PLDI 1994).
- **Deoptimization.** Optimized code can be turned back into plain frames at any point, so the debugger shows the program as written (Hölzle, Chambers and Ungar, PLDI 1992).
- **Morphic.** The user interface of Self 4.0, by John Maloney and Randy Smith: everything on the screen is an object you can grab, take apart and change while it runs. It went on to Squeak, where Etoys and the first Scratch were built with it.

The people went on too. Urs Hölzle and Lars Bak worked on Self, then on Strongtalk at Animorphic, which Sun bought in 1997; its VM became Java's HotSpot. Lars Bak later led V8 at Google.

## Compilers all the way down

On this page Self runs on four layers, and three of them compile code while it runs.

1. **Self compiles Self to SPARC.** The VM's fast compiler (`vm/fast_compiler`) makes plain code for each method the first time it runs; the inlining compiler (`vm/sic`) recompiles the hot ones. The code goes into the VM's code zone (`vm/zone`), in the emulated machine's memory.
2. **The emulator runs SPARC.** The cabinet's SPARCstation interprets those instructions as a real SS2 would run them, with the MMU, the traps and the register windows. Its compiler turns SPARC code into JavaScript functions, with the same results as the interpreter checked in lockstep; it is off for now, because the first version was slower ([SPARCSTATION.md](../SPARCSTATION.md#compiling-sparc-code-first-try-built-off)). Self writes new code into memory all the time, so a store into a page of compiled code throws that page's JavaScript away.
3. **V8 compiles JavaScript to native code.** Ignition interprets the emulator, and Sparkplug, Maglev and TurboFan compile what is hot, using inline caches and hidden classes, which are Self's polymorphic inline caches and maps.
4. **The host's processor runs the native code**, whichever it is: V8 compiles for ARM64 and x86-64 alike, so the same page runs on a Mac, a Windows or Linux PC, a Chromebook or a phone.

So Self's ideas, carried to V8 by the people who had them, are what make the emulator fast enough to run Self. On the way down, a Self message send becomes a SPARC call, then JavaScript in a switch, then the host's own machine code.

## Where it came from

Self 4.0 came from Sun Microsystems Laboratories at `self.sunlabs.com`; the release's files are dated July 1995. The copies here were recovered from the Internet Archive's captures of that site from 1996: the SunOS release (`Self-4.0.sunos.tar.gz`, in uuencoded parts), the VM sources, the Self sources and the installer. The license allows copies that keep the copyright notice, the disclaimer and the list of authors; they are in `/src/self-4.0/LICENSE` and `/usr/local/self-4.0/LICENSE`.

Self 2.0.1 (1992) and Self 3.0 (1993) were on FTP servers at Stanford and Manchester that the Internet Archive did not keep. Self is still developed, for Linux and macOS, at [selflanguage.org](https://selflanguage.org).

## Source

- [russellallen/self](https://github.com/russellallen/self): Self's repository, the VM and the world, from the releases of the 1990s to today.
- The 4.0 sources this machine has are on its source disk, in `/src/self-4.0`.
- How this machine was built: [sparcstation/news-workstation](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/cabinet/sparcstation/news-workstation).
