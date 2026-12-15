# Stan Switzer on NeWS-makers, 1988–1990

His posts to NeWS-makers, the mailing list Don ran at the University of Maryland, gatewayed with
comp.windows.news. The archive is in the PieMenus repo:
[`NeWS/site-archive/news-makers/`](https://github.com/SimHacker/PieMenus/tree/master/NeWS/site-archive/news-makers).
Dates are the list's.

| Date | Subject |
|------|---------|
| 4 Apr 1988 | Re: currentfile does not work |
| 29 Sep 1988 | KeySee: A program to monitor and display your keyboard |
| 29 Sep 1988 | KeySee (Update!): Monitors AND simulates keyboard |
| 4 Oct 1988 | Kanji: Browse the kanji font · wbounce: drop everything (an animation) · RunIt: Run an icon sequence along bottom of your screen |
| 6 Oct 1988 | Iterated Function Sequence Fractal Generator |
| 23 Oct 1988 | getcolors: saves the current screen colors · LiteWindow patches to allow pretty colors · setcolor: change colors of various things |
| 29 Oct 1988 | KeySee 1.1: A few bug fixes, a few new features |
| 12 Jan 1989 | Re: retained canvases - application writers please read |
| 27 Jan 1989 | A silly animation · No class whatsoever |
| 30 Jan 1989 | A whimsical memorial |
| 11 Feb 1989 | Re: NeWS and Display PostScript |
| 27 Mar 1989 | nclock: Yet another NeWS clock program · blankscreen.ps: NeWS screensaver and lock program |
| 23–26 Apr 1989 | Windows in windows in windows (and "This one works") |
| 8 Jun 1989 | Client Toolkit mechanism for NeWS |
| 9 Aug 1989 | UUNET face-file display program |
| 14 Sep 1989 | A PostScript Quine |
| 26 Sep 1989 | HP's 3D UI style |
| 29 Sep 1989 | Blankscreen 1.1 |
| 16 Oct 1989 | A simple "graph" item |
| 25 Oct 1989 | Re: Help with double-click recognition |
| 27 Oct 1989 | NeWS protocol tracer (a socket example) |
| 21 Dec 1989 | Toolkits, toolkits, toolkits ... |
| 1 Mar 1990 | What is Sun doing? |

## KeySee

The first post, 27 September 1988 on comp.windows.news (the copy in
[`keysee.ps`](https://github.com/SimHacker/PieMenus/blob/master/NeWS/keysee.ps) keeps its header):

> One good hack deserves another. Ever since I got ahold of Don Hopkins's MouSee I have been toying
> with writing something that does for the Keyboard what MouSee does for the Mouse. This is the
> result.

The update two days later:

> After posting KeySee it occurred to me that it could just as well simulate input as monitor it.
> The following slightly modified version allows you to "type" using your mouse (of course you'll
> have to use "click-to-type" mode to make use of this feature). In order to make it possible to
> enter shifted keys, the left shift, the left meta and the control key are "sticky": one click is
> down, another is up.

KeySee 1.1 (29 October 1988) added a button to switch between cursor-follows-mouse and
click-to-type, and mapped the middle and right mouse buttons to Control and Shift.

## Input without missed events

On double-click detection, 25 October 1989:

> In NeWS, it's easy to do this kind of event processing. Just wait for whichever happens first:
> timeout, click, or for the mouse movement more than a jiggle. AND, if you are careful about how
> you use blockinputqueue/unblockinputqueue, you'll never miss an event.

## The user controls the program

"Client Toolkit mechanism for NeWS", 8 June 1989:

> Logically, in a modeless user interface, it is the user that controls the program, not the
> program controls the user. To effectively implement such an interface, the server-side code
> should be able to invoke generic (preferably extensible) facilities from the client side.

## Sun and NeWS

"What is Sun doing?", 1 March 1990:

> Yes, please. For heaven's sake, put us out of your misery.

He asked Sun either to commit to NeWS (NeWS-only products, fast servers, X11/NeWS as the default
window system, a more liberal license or a free sample implementation) or to give it up.

↑ [Stan Switzer](../README.md)
