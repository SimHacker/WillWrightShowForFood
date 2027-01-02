# Don Hopkins at Carnegie Mellon, 11 February 2019: the transcript

Don Hopkins's guest lecture, by Skype, to Brad Myers's Interaction Techniques class (05-440/05-640)
at Carnegie Mellon University, the week after Bill Atkinson's: a timeline of pie menus, from
Engelbart and PIXIE through X10, NeWS, HyperTIES, Emacs and SimCity to The Sims, with demos along
the way.

Proofread from YouTube's automatic captions ([youtube-auto.txt](youtube-auto.txt)), reading them
for sense; not yet checked by ear against the video. Don's words are kept; the ums, the false
starts and the repeated words are taken out, and names are spelled right. A time opens the video at
that moment. Where a word or a name could not be made out it is marked [unclear], and a name that
is a best guess has a question mark.

- Video: [YouTube](https://www.youtube.com/watch?v=c85i5SzHIpY), and
  [the original at CMU](https://www.cs.cmu.edu/~bam/uicourse/05440inter2019/Don-Hopkins-2019-Feb-11_default.mp4)
- The week before: [Bill Atkinson's talk to the same class](../../../bill-atkinson/talks/2019-02-04-cmu/transcript.md)

## Introduction

<a id="t-0"></a>[0:00:00](https://www.youtube.com/watch?v=c85i5SzHIpY&t=0s) **Brad Myers:** Okay. So, I'm delighted to introduce Don Hopkins, who was one of the
people who got pie menus to be popular and did a lot of the original research on them, and he has
lots of great stories. We'll hopefully be able to get most of them in, in the next 80 minutes.

**Don Hopkins:** Yeah. Okay. [laughter] Think of me as something to fast forward, or pop out of. I've
got this big text, and you can look at it later, with all the details in the links, but I'm going to
skim over it and summarize verbally. Please, if it's boring, say fast forward, or that you've
already covered it.

## Pies, slices and items

I'll just get two important things out of the way, and then go to the timeline. I wanted to find
some words. The words I've used have changed over time, but I've tried to make them more generic.
Basically a pie menu is a menu, but it has other properties as well. When I make a class definition
or something, I use the word pie for the whole thing that pops up on the screen, and the word slice
for a place in a direction, and then an item goes into a slice. So that's a three-layer thing.

<a id="t-80"></a>[0:01:20](https://www.youtube.com/watch?v=c85i5SzHIpY&t=80s) Originally I had a pie that contained items, and as you added items, it put them around
evenly. But think of how you build one: every time you add one, all the directions change. So it's
very unstable. And you can't have empty slices, and you can't have slices with several items.

So instead, first we decide how many slices we're going to have. Eight, or four, or maybe twelve are
good solid starting points. Then you add things, and you can have empty ones. If you had seven items
you wanted, it's better to have eight slices and just have an empty slice. So that's the three-level
model I finally found: pie, slice, item. <a id="t-126"></a>[0:02:06](https://www.youtube.com/watch?v=c85i5SzHIpY&t=126s) You could also put rings or something, which
makes it more complicated, but I tend to like to put several items in a slice, and pull out to select
them.

## Menu networks, and the memory palace

There's also an evolution of ideas, another type of menu. Instead of a menu tree, hierarchical with
submenus, you have a menu network, with links both ways. Computer old-timers think of that as an
adventure map. But there are other models too, like the method of loci, the memory palace, where you
have a map of rooms you go through. Your brain is programmed to remember places very well.

To take advantage of that, we can make a type of pie menu where, if you go north to get there, you
can always go south to get back. And there's a very easy way to edit those, by bumping them around:
you can kiss two up against each other to toggle whether they have a link between them. I've done
three iterations of that.

## Engelbart

So that's the big distinction. Let's go to the timeline. I asked Brad, and I'll ask him again: have
you looked at the Mother of All Demos, by Douglas Engelbart?

<a id="t-209"></a>[0:03:29](https://www.youtube.com/watch?v=c85i5SzHIpY&t=209s) **Brad Myers:** Yeah, we covered that.

**Don Hopkins:** Great. So I don't have to dive deep, but there are a couple of important points.
This whole website has his very important paper, *Augmenting Human Intellect*, which is good to look
at, and I've discussed it on Hacker News a lot, and tied a lot of other things in with it.

Now, I discovered he made a glove chord keyboard, in several iterations. There are some fascinating
interviews of Valerie Landau talking about it, and videos of him explaining how binary text input
works, and then using an iPhone app they developed called HandWriter, which has a glove.
<a id="t-257"></a>[0:04:17](https://www.youtube.com/watch?v=c85i5SzHIpY&t=257s) That was a few years ago. Valerie has some really amazing stuff up on her YouTube channel,
so look through a lot of that.

More modern, there's a device called the Tap wearable keyboard and mouse, which looks like the
refinement of the idea Engelbart was looking at. You can move a mouse just by moving your hand, and
tap out letters. I haven't used one, but I'd love to. I think it would be great to implement pie
menus with, especially because you could select different menus with different tap combinations,
and just tap and stroke. The mouse, ergonomically, doesn't exist: you just have it with you as this
little glove, and you can use it on your leg or wherever. It would be really great for mobile phones.

## PIXIE, 1969

That was 1968, when the Mother of All Demos happened. The next year must have been an amazing time.
Wiseman made PIXIE, and wrote a paper about PIXIE, a CAD system. <a id="t-329"></a>[0:05:29](https://www.youtube.com/watch?v=c85i5SzHIpY&t=329s) I don't know too much
about it. I haven't read the paper, except for some excerpts. I wrote about it in the history of pie
menus, for the 30-year anniversary of the CHI '88 paper, which has a section on it that shows the
drawings from his notes. It pops up, it has these letters, and it's a light pen interface.

I don't know the nitty-gritty of how the tracking worked, whether you actually have to point at the
box of the letter, or whether it lets you move out further. Presumably there's some movie of it, or
of a talk. It was covered in *Principles of Interactive Computer Graphics* too. So all these ideas
are coming together, but there are all these little nuances about what happens when you track, and
what model the user has of it.

## What people miss

It's been frustrating over the years that a lot of people have just seen pie menus on the surface.
Richard Stallman has the same thing about Emacs. There are imitation Emacses where they saw Emacs and
didn't realize the point of Emacs is having a scripting language in it, so it's extensible. That's
what the E is all about, some people will tell you. And then they make an imitation Emacs that misses
the main point.

So I've seen a lot of little Flash mockups, or even HyperCard stacks, that just put the labels in a
circle, and they're buttons, right? <a id="t-435"></a>[0:07:15](https://www.youtube.com/watch?v=c85i5SzHIpY&t=435s) But they don't pop up. So you don't start in the
middle, and you don't have the advantage of a big area. People see them, like a pie chart, and go,
"Oh, pie chart, yeah, that's pie menus." No: a pie chart is output, visualization. It's not an input
mechanism.

You have to think about the whole feedback loop the user has. The important thing about pie menus is
mouse-ahead: being able to eliminate the hand-eye feedback loop. A menu that requires a hand-eye
feedback loop grabs the user's attention and doesn't let them think about anything else while they're
selecting from it. Trying to hit a rectangle target does that, but moving to the left doesn't. That's
the main difference. I really don't know what PIXIE used.

## Hex menus, and gesture space

<a id="t-489"></a>[0:08:09](https://www.youtube.com/watch?v=c85i5SzHIpY&t=489s) I'm going to try to keep as few web tabs open as possible, so my computer doesn't choke. I
heard from Lynn Bartram [spelling to check] at the Waterloo Computer Graphics Lab that they had been
doing pie menus; I don't know what they called them. Hex menus: they made hexagonal ones, and she said
that was just a design choice. They did nice color menus with different options, and you could steer
by moving the cursor.

That's something about pie menus: they don't generally look at the path you took. You can make
extensions that do, but I try to take that degree of freedom and spend it on letting you change your
mind, reselect, or browse. Because if you try to do gesture recognition, then most gestures are syntax
errors, if you're doing letters, or just left, right, up and down gestures.

The thing about pie menus is that there's something called gesture space: every possible path between
when you touch the screen, move, and let up. Think of gesture space as having targets, little islands
you're trying to hit. If you're only looking for left and right gestures, then a left gesture that
suddenly wanders off somewhere else is a syntax error. And if you're trying to hit a target, even
fewer gestures count: you have to get there, and not move any further.

So think about the area of the target in gesture space, not just on the screen. Pie menus completely
saturate gesture space. Every single pie menu gesture is a valid thing, in a way the user can figure
out and know exactly instead of guess, because users can understand coordinate areas, but users can't
understand a neural net doing handwriting recognition. <a id="t-619"></a>[0:10:19](https://www.youtube.com/watch?v=c85i5SzHIpY&t=619s) You don't know what it's going to do.

## Theta menus, 1986

I keep getting off on tangents. So, in February '86 I joined Mark Weiser's group. Before that I was
on the systems staff, installing Sun workstations, and then I got a chance to do some research and
use one of the Sun workstations I had installed.

I was a Forth programmer on the Apple II. I did everything in Forth. Then I found out that this guy at
Sun, Mitch Bradley, had developed a Forth system for the Sun, which he put in the boot ROMs to test
Suns that didn't work very well. It ran under Unix too, and you could do a lot of things with it. So
I got a copy of that, and used it for things I'll describe later.

My friend Mike Gallagher worked at UniPress, on the "evil software hoarder" version of Emacs, the
one that cost money: the Emacs written by James Gosling at CMU. I think it was at CMU at the time,
wasn't it? Yeah. This was Gosling's Emacs, which UniPress developed, and we made a NeWS version of
it.

While Mike and I were talking about user interfaces, we jointly came up with this idea, and wrote it
down, and I described it to Mark Weiser, and he thought, "Oh, that's a neat idea." At first I called
them theta menus, because, I don't know, math. We changed the name to pie menus later. I wrote down
what applications you could use them for: a color palette, yes or no, scrolling, percentages, and
audio feedback.

Mark Weiser sent a copy of my mail to the HCIL group, and Mark [unclear] thought it was a good idea,
and that pop-up circles would be aesthetically pleasing.

## X10, and a window manager with pie menus

We were on X10 at the time. If you thought X11 was bad: the only great thing about X10 was that you
could print out the entire manual, take a nice leisurely bowel movement, and read it and know
everything about X10. Other than that, it was a really obnoxious window system.

So I made a menu prototype just to try it out. From the command line you give it a bunch of items,
it puts up a menu, and it prints out the item you chose. That worked. But I needed a way for users to
define their own menus, and for the menus to have some consequence in the real world, or at least on
the desktop.

The easiest thing was to modify an existing window manager. The uwm window manager let you define your
own menus, so I hijacked its menus, so you could have linear or pie menus, and nest them if you
wanted, and define items that actually do things. So I could make window management menus.

The cool thing is that window managers have a lot of spatial things, opposite things, directional
things that they do, and you use them all the time. So it's a very good application for pie menus.
At the time it was a Sun 2, so we were really concerned about not calling arctangent all the time,
and optimizing as much as possible. In retrospect maybe that was over-optimization. Now it doesn't
matter at all. Here, I'll show you the window manager.

<a id="t-848"></a>[0:14:08](https://www.youtube.com/watch?v=c85i5SzHIpY&t=848s) So this is that big X icon there. That's a submenu: I have a menu of all the hosts, and I
still think of those computers as being in those directions. All the host menus have the same client
menu. Left is that machine, and up is an xterm; right is the other machine, and up is an xterm. So
when I came in in the morning, I'd start up all my things. Oh my god, it was so slow back then.

<a id="t-891"></a>[0:14:51](https://www.youtube.com/watch?v=c85i5SzHIpY&t=891s) So: iconify, focus...

**Brad Myers:** X10 couldn't draw circles, so that's why you...

**Don Hopkins:** No, no way. Not even X11, without the shape extension. And the shape extension gave
you two different clipping regions; once you combine them with the other things that could happen,
there were like four different regions you had to worry about. The shape extension is insane.

Anyway, there's raise, lower, rotate the stacking order up or down: push left, right, up, down. I made
these great little directional menus, and mouse-ahead worked here. So I'm pushing down, pushing up.
There's a little nudge command, and there's push to the bottom, bring to the front. You learn those
pretty quick.

**Brad Myers:** How were you making the menus pop up? <a id="t-950"></a>[0:15:50](https://www.youtube.com/watch?v=c85i5SzHIpY&t=950s) Was it a mouse button?

**Don Hopkins:** Yeah. There were three mouse buttons, and the menu button was the right button. And
the cool thing about the icons is you could still see the text in them. That was amazing back in X10
days: they were live. [laughter]

What's great is that during this demo somebody tries to talk with me. Here: a message from Kevin.
Kevin, dude, I'm recording a demo. So I iconify his window and lower it to the bottom, to keep from
being distracted.

## The edge of the screen, and mouse-ahead

Here's the demo of screen edge handling, which is important. If you pop up the menu near the edge of
the screen, you don't want it to be sticking off in a direction already. So you have to warp the mouse
by the same offset you had to move the menu, to keep the cursor in the middle of the menu.

<a id="t-1010"></a>[0:16:50](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1010s) However, the cursor may have moved in the time between the real click and when you put the
menu up. See, I click and move, and then it pops up, and I've already moved. So you have to find out
where the mouse actually is now, and preserve the motion. You don't want to suck the user back into the
middle of the menu after they've moved.

That's fairly tricky on X10, because it's an asynchronous network protocol between really slow
computers, so that kind of stuff matters. X on a Sun 3/50, or any window system, would be really slow
and sluggish, and you'd get ahead of it. Mouse-ahead becomes really important when it's a slow,
sluggish computer: if you can just go, and then sit back and wait for it to catch up with you, that
means a lot.

<a id="t-1063"></a>[0:17:43](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1063s) X, and even NeWS, had synchronous event handling, which let you look at the time stamp and
see what happened, and not let any clicks slip through the cracks. Computers have gotten so fast that
people don't care about that anymore, because they're just polling the mouse. But things still slip
by if that's not done really fast, or your computer burps, and they burp all the time. So I think it's
important to use systems that have airtight synchronous event handling, and respect the order the
events come in. There's source code for that X10 window manager, in case you want to compile it.

## Methodology of Window Management

Now here I want to put in a plug for my favorite book. Maybe Brad will be the only other person on
Earth who likes it as much as I do: *Methodology of Window Management*. It was a really cool workshop
they had, with all these people getting together, before all these things were standardized: what is
an icon, what does it mean, is it a document, is it a task? <a id="t-1149"></a>[0:19:09](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1149s) All these people who had been
doing different systems got together and compared notes, and there are the discussions.

**Brad Myers:** I think I was one of the attendees.

**Don Hopkins:** Oh, yeah! There are the working groups, look at that. There's David Rosenthal, Bob
Hopgood. Were you in the architecture working group, maybe?

**Brad Myers:** Probably one of the UI ones.

**Don Hopkins:** Oh, UI, yeah. These are fascinating discussions, because everybody is bringing to the
table what they think is important. And here's the great group motto: "It depends." [laughter] I'd
really highly recommend looking at this. And there's another reference in here, to SunDew, which James
Gosling designed, and which turned into the NeWS window system.

**Brad Myers:** Everyone knows Jim Gosling is a CMU guy who invented Java.

<a id="t-1214"></a>[0:20:14](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1214s) **Don Hopkins:** Yeah. [laughter] Not only... oh my god. I feel like I've used so many things
he's made, and they've been so important. He made Gosling Emacs, which UniPress sold as UniPress
Emacs. It has a scripting language in it called MockLisp, which was really terrible, but it kind of
proved that even a terrible language is still really great to have.

After he did Emacs at CMU, I think he and David Rosenthal at CMU did the first port of X10 to the Sun,
and then they went on to Sun and did NeWS, which this paper is about. And then after NeWS, Java kind of
came from the ashes of NeWS, in a certain way. It's a lot different, but it learned from NeWS's
mistakes. Anyway, *Methodology of Window Management*, highly recommended. Maybe there's a copy in the
library: it has a silver cover, one of those Springer-Verlag books.

## SunDew, and NeWS

I first heard about Gosling's SunDew window system not from that book, but from some email somebody
sent around with a review. Also, I had contacted Mitch Bradley about Forth, and I was planning a trip
out to visit him, and he mentioned, "I haven't done much with X, because I've been doing some stuff
with Gosling's new PostScript-based SunDew. <a id="t-1300"></a>[0:21:40](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1300s) You'll see it when you get here. X pales in
comparison to SunDew."

This is my X11/NeWS t-shirt, from when Sun eventually merged X and NeWS. There's another t-shirt that
has the X11/NeWS Porsche and a wall, a brick wall, and the nice Porsche is smashed up against it. But
that's what happened eventually. Before that happened, we had a pretty good time.

So I went out to see SunDew. This is the *Methodology of Window Management* article about SunDew that I
just popped up. Here's a great way to explain NeWS to modern people: it was architecturally similar to
Ajax, but it used PostScript instead of JavaScript. It used PostScript instead of DHTML, CSS, canvas,
blah blah blah. It used PostScript instead of XML and JSON. <a id="t-1352"></a>[0:22:32](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1352s) James said he stepped back from the
whole problem and took a look. NeWS didn't really do anything new. It was just putting things together
in a different way: a scripting language that also did graphics, and was good enough to do full-blown
programming.

It's very Forth-like, but it's also more Lisp-like than it is Forth-like, in a neat way: it's
homoiconic. Lisp code is Lisp data, so Lisp code can make Lisp code, and so can PostScript. JavaScript
isn't like that: a JavaScript program is text. And then Mitch suggested the term pie menu, instead of
theta menus. That was a great idea.

## Pie menus in PostScript, before NeWS

I haven't found the printouts, so I'll skip over them. I didn't have NeWS yet, but after doing these
square windows on X10, I wanted to see what PostScript pie menus would look like. So I wrote my own
little thing, which turned out to be an object system, in PostScript, because PostScript is really good
for writing object systems: it has a dictionary stack that it looks names up on. I rolled my own, nested
and inherited, and drew pies with different rings, and many items going out in different ways, and
rotated text.

Unfortunately, at the time you couldn't really do rotated text on the screen. It was black and white,
with no anti-aliasing. NeWS had good fonts, but there was still no anti-aliasing, so rotated text was
pretty much out for user interfaces. So I made all these printouts, of what it would look like.

## A window manager in Forth

I was still waiting for NeWS, and I wanted as close to NeWS as I could get with X10. This Forth system
let you take a library, link it in, and call it, like embedding or extending Forth with C code. So I
cracked open uwm, took out the meat, stuck it into Forth, and rewrote the main event loop in Forth, so
that Forth got a crack at all the events first, and could call into the lower level of uwm. uwm already
did pie menus, but now I had a pie menu window manager that I could script.

Why would I want to do that? Because Emacs teaches us that you need to script everything. [laughter]
Forth has multitasking threads. So I could make a window that, when you grab it and throw it, forks off
a Forth thread that goes move, move, bounce, bounce, bounce. You could bounce windows around, and that
was very gratifying. <a id="t-1529"></a>[0:25:29](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1529s) It even worked on a Sun 3/50 running X10, the poor thing having to
refresh everything underneath. But Forth is very efficient, and very low level, so it wasn't something I'd
like to go on programming in for the rest of my life.

## The experiment

Now, Jack Callahan decided to perform an experiment with pie menus. He was taking Ben Shneiderman's
course and needed to do an interesting experiment. So I started programming the programmable window
manager with pie menus to perform the experiment: showing a command, "select up", then waiting and
timing, and writing out timing files, with a whole randomization thing. <a id="t-1579"></a>[0:26:19](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1579s) Jack just handed me a
spec, "make it do this", and I was able to script all of that in Forth, and when we did the experiment,
it wrote out all the data.

This is really boring, but we can look at it. There's a terminal window that says, pick this, and you pick
that, and it goes beep. Then it gives you a linear one, and then maybe you get a pie one. That's why you
should have a scripting language in your window manager. So we did the experiment, and here's all the data.
Then I was browsing around the engineering library, and that's when I found the PIXIE reference.

## Two ways to choose

Then I wrote some notes on how to track the pie menu. <a id="t-1631"></a>[0:27:11](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1631s) I had realized there are two ways. The
expert way is to press the button down, move, and release the button: that's a stroke. But you should be
able to browse it without the tension of holding the button down, or touching the screen. So down, up,
move, down, up is another, more leisurely way to select from a menu. You can support both, just by looking
to see whether you've moved or not, with no need for a timeout. There's an adjustable how far you can move,
and an adjustable how long you can wait, to say whether it's a click or not.

**Brad Myers:** Your original pie menu supported click, move, click?

<a id="t-1685"></a>[0:28:05](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1685s) **Don Hopkins:** Yeah, as well as press, move, release.

**Brad Myers:** Was that novel? Obviously all menus do that now, but at the time...

**Don Hopkins:** I think all the linear menus did that then. So I just naturally thought, well, it works
with pie menus.

## Mark Weiser's SDI

So, Mark Weiser made SDI, on SunView. I'm sorry for the compression here. There's the pie menu, and he had
a test program, and I think he broke them out so you could put them in all SunView things. He made a very
elaborate SDI program. When you back off, it had built-in source code browsing, in a game. [laughter]

Here's the really good scene: you get completely nuked. You can give any icon for the city's buildings.
<a id="t-1754"></a>[0:29:14](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1754s) So I made these linear menus, and they're getting nuked. I really hated linear menus at the time,
so this was very satisfying. It nukes all your linear menus, and then you get game over. Wait for it.
There: game over. That was a SunView game by Mark Weiser.

## Apple, and the patent

Then Ben Shneiderman was at Apple, and he told them about pie menus, "Apple pie à la modeless". They were
an interesting bunch of people, planning some intriguing products, but basically they said no, we do
linear menus. [laughter]

Then Mark talked to the university's patent people. <a id="t-1821"></a>[0:30:21](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1821s) There was the technology liaison, and I had a
talk with him myself. I was asking him where the money goes, and whether we could license them free to
people who don't use patents in a bad way, and charge money to companies that do. And he was like, "Shut
up, kid, you're bothering me." He didn't take me seriously, so I didn't take him seriously.

Mark asked me to delay sending an abstract to USENIX because of the patent application, and I decided to
send it anyway, the next month. We were required to fill out a patent disclosure form. We had written a
paper about pie menus, different from the CHI '88 paper, that we sent to the CACM. But that takes a long
time. I was thinking about it quite a lot.

<a id="t-1896"></a>[0:31:36](https://www.youtube.com/watch?v=c85i5SzHIpY&t=1896s) I decided not to patent pie menus, for a few reasons. I wanted to publish papers, and publish
the source code and share it, and give talks about them, instead of patenting them. And here's the
important thing, in a nutshell: most people are not going to be at the same university for the rest of
their lives. Not that there's anything wrong with it, Brad; in fact it's very respectable.

These days people change jobs pretty fast. If you patent something at one university or job and go to
another one and want to use it, you're stuck. If you're just Joe Random programmer and you say, "Hey,
I'd love to use these pie menus in my pizza ordering app," they say, "Can we license them?" "Yes, they
cost one penny a year." And they say no, because legal has to put 40 hours into it, at $800 an hour.

So if it's patented, just make sure you're not going to want to use it later. I was able to use pie
menus at Sun, at DUX for SimCity, and at Maxis for The Sims, with no problem. It would have been a no-go
at all of those places if they had to talk to the licensing people. And it was a scam anyway: a
third-party company in North Carolina got the lion's share. They were basically a patent troll for hire
that would send a few bars of silver to the University of Maryland computer science department. It
seemed like a real bad deal in that situation. In other situations it could make sense, but not mine.

## NeWS arrives

Then I finally got NeWS. I don't remember the exact date, but we got it, and I stayed up all night and
implemented pie menus. Jack came in and saw them. They drew with PostScript, they were round menus, and
one of the first things I used them for was window management.

The neat thing about NeWS is that the window manager is written in PostScript. It's like Smalltalk: it's
all one big system, sharing code. You can replace the default menu class with a subclass, or an
alternative that has the same API. It's like duck typing; if it quacks, it doesn't care. So I could make
pie menus be all the menus, but unfortunately most menus aren't designed to be presented that way, so
they're a little awkward. So I made a subclass of the window frames with menus nicely designed for
window management.

These are some goofy, artsy-fartsy videos I made. You can look at them later: they have music, and you
have to rock out to them. Then I made a work-in-progress presentation at USENIX, and met some neat
people there, and got a lot of good feedback. It's important to go to conferences like that, especially
little ones, with face-to-face interaction. SIGGRAPH is not like that anymore. Go to SIGGRAPH too, but
it's good to go to local little conferences.

## Terry Higgins, and click-ahead

I heard about Terry Higgins's [unclear] graphics software, which had pie menus. Speaking of SIGGRAPH, he
demonstrated it, in '87 or '86 or something. It ran on SGIs. <a id="t-2130"></a>[0:35:30](https://www.youtube.com/watch?v=c85i5SzHIpY&t=2130s) He wrote that "the click-ahead
technique on radial selection menus" was used in his production-level cel animation software: "Once you
use them, you never go back. Linear menus are just too much of a pain. I don't read the menus any more.
80% of my selections are done through muscle memory," especially with a scheme where you don't have to
click on a menu item to get to something. Clicking just slows you down, even with click-ahead. That's why
you want down, move, up, as well as down, up, move, down, up.

## Vaughan Pratt and the arctangent

I think this might have been from when I was visiting Sun. I met Vaughan Pratt, a graphics programmer at
Sun and a Stanford professor. He did the conics in NeWS, to draw curves really fast by decomposing them
into conics instead of flat segments. Being optimization-oriented (I don't know if this was
over-optimizing or not), he looked at my tracking. I didn't use arctangent, but I used the quadrant and
the slope: within each quadrant I compared the slope of the cursor to the slices', but I divided to get
it. He saw that and immediately said, "Oh no, don't divide! Pre-divide, and then multiply by a ratio."
That's a general-purpose programming technique. It doesn't matter if you're programming in JavaScript,
where arctangent is about as slow as adding: it's all overhead.

## Have any of you ever used HyperCard?

Oh, one thing I wanted to ask the class: have any of you ever used... HyperCard? Because in 1987 I saw
HyperCard and it blew my mind. I was visiting Mike Gallagher, and he showed it to me on the Mac. The
important thing was that it had a scripting language in it, right? But the really important thing is
that you can put it into edit mode, and edit and extend it while your program is running.

There's no design tool that generates code that gets compiled before you run your app, which is what
everybody else was doing at the time. I don't even know why people thought to have a design tool that
generates code and then compiles the code, when you should just have a design tool that makes data and
writes out the data, and then write code once that reads in the data and does the thing. Sun had an
obsession with Java: they wanted as much Java code in the world as possible, so they went through a phase
where everything generated code, to make more Java. Code generation is often a false optimization.

HyperCard keeps everything as data, and doesn't have a save button, because it's always saving. And the
ideas of message passing, delegation and scripting. And here's the other important thing: it had a
graphics editor integrated, and a universal graphics format that everything spoke. <a id="t-2333"></a>[0:38:53](https://www.youtube.com/watch?v=c85i5SzHIpY&t=2333s) It wasn't
just text. That's super important.

I talked to Owen Densmore about it at Sun. He did the object-oriented programming system in NeWS.
HyperCard universally blew the mind of everyone who ever touched it, even if they didn't know it, because
it changes how you think, in very subtle ways.

## The pie menu cookbook

I took a technical writing course, one of my favorite courses of all time, because you end up doing it
no matter what. So I wrote a pie menu cookbook, a gentle introduction to pie menus. A cookbook shows a
recipe, and here's an example of something you can make, and the big example was window management
menus.

This was the NeWS calculator, and the window management menu every NeWS program had. At first I just made
every menu into a pie menu, but that's not so great: top isn't toward the top, and bottom isn't toward the
bottom. So I designed my own. I had icons, a very limited set of them, and no art department. Here's up
and down, and paint, which is repaint, redraw. The eye is open, for iconify. <a id="t-2412"></a>[0:40:12](https://www.youtube.com/watch?v=c85i5SzHIpY&t=2412s) Reshape, and zap.
Zap's a question, because you have to confirm it: you don't want it to be too easy. And move... and
stretch... are submenus.

It's like making a flower bouquet that is pleasing to the user. I tried to make things balanced with
whatever graphics I had. The closed and open eye: when you close a window, the menu pops up with an open
eye, a visual pun. There's the painting hand. I got into anthropomorphism, using hands and human body parts
as icons. I'm not sure how far you could take that metaphor without having problems these days.

There's stretch, and constrained move: move... means move up and down, move left and right, move anywhere,
or move to an icon, which is iconify and place. Right, down, and then plop it where you want it to go is a
great way of saying, shut up and go over into that corner, to a window. <a id="t-2493"></a>[0:41:33](https://www.youtube.com/watch?v=c85i5SzHIpY&t=2493s) It was a really good
chained gesture. And here's the zap menu: most of the items are No, and Nuke is up. Zap is down and to the
right, and then Nuke is up, like a checkbox, a fail-safe.

## NeWS hyperized

Okay, this is great: NeWS, hyperized. Remember Java applets? We did this with James Gosling's previous
language. It's a browser, but not the web, because it's not networked. It has applets, so you can embed a
PostScript application that does anything. There was a PostScript scrolling text component, and I embedded
that, and made pie menus customized to select a font.

The first menu is which font: NeWS had all these great fonts, like the Hershey fonts, and outline fonts.
Then it pops up a submenu. I'm not proud of these. [laughter] As you pull out, it shows you the point size
right here. Had it been a much faster computer, it would have been better to show the point size by
changing the size of the text you're going to change, but we did what we could by drawing it in the menu.
We had an overlay plane, a quick place to draw things, erased with exclusive or, but it's better to just
redraw, especially with fonts.

So the direction is the style of the font crossed with the weight of the font, and the distance is the point
size. These were very satisfying, because you got the feedback.

## Design principles

That cookbook is in the design principles. I pale in comparison to the master of acronyms, but: practical,
intuitive and efficient, for PIE, right? <a id="t-2616"></a>[0:43:36](https://www.youtube.com/watch?v=c85i5SzHIpY&t=2616s) You should tell them your spreadsheet acronym joke
sometime. [laughter]

Visual representation of function: direction can be discrete or continuous, and distance can be discrete or
continuous, like layers. Learnability, kinesthetic feel. The goal to minimize the size of the menus, or put
things in submenus. Eight-item menus are ideal. And the conclusion, blah blah blah. That was from a technical
writing class.

## Tom Duff, and labels that find their own place

Then we had the fourth USENIX Computer Graphics Workshop, in Cambridge, and I met Tom Duff there. He mentioned
something during my talk about labeling pies. He was really talking about pie charts: labeling pie charts is an
NP-hard problem, which one of his colleagues found out. The whole general-purpose problem of finding space for
all those labels is very difficult.

So I've tried to come up with simple heuristics. If it's at the top or the bottom, you pin it at the center of
its bottom or top, so up and down look right; if it's to the left or the right, you pin it at the middle of its
right or left, so they go off in those directions. That degenerates as you get toward the top, and I've made
other fudgy things, but basically you want the menu designer to have control over it somehow, whether through a
tool or XML or JSON.

What I thought might be worth exploring is using dynamic, two-and-a-half-D physics and springs to solve the
general Mad Magazine problem. You've got all these little pop-up windows with anchors, telling about all the
different things in the picture, and some like to be up or down, or to the left or the right. So you've got
forces that make them go in their pie directions, and other forces that keep them from overlapping, and that
coordinate with anything else on the screen that wants you to see it. That would be a great thing for a window
manager to provide to all parts of the system, not just menus. "It would be nice for menus to have, but wait, I
want it everywhere" is a recurring thing.

## HyperTIES, at the HCIL

Our pie menu paper was accepted at SIGCHI. Then Mark Weiser went to Xerox PARC, and I joined the HCIL, Ben's lab.
The goal was to work on a new version of HyperTIES for NeWS. We had an old SunView version, but we wanted
PostScript, and to take advantage of the nice things a workstation can do.

Then I did another technical writing assignment: instructions to perform a process, the process of selecting from
a pie menu. It's just a walk-through, defining the cursor, the mouse, the mouse button, the click. Here's a pie
menu: there's an inactive region in the center, there's a slice, there are the target areas. And there are things
like canceling without making a selection, and making selections quickly and efficiently. And there's the nice
thing about rehearsal.

## Lead, follow, or get out of the way

<a id="t-2844"></a>[0:47:24](https://www.youtube.com/watch?v=c85i5SzHIpY&t=2844s) There are three stages you use them in. First, you don't know the directions. So: lead, follow, or get
out of the way. Leading is when you don't know it, and the menu leads you through by popping up. You might click,
or press and hold until it times out, and then you can see the directions, and you move in that direction, and
click or release to select. That's leading.

Following is when you think, okay, I remember up is bring to the front, but I don't quite trust it yet. So you
press down and move up, and wait for the menu to pop up to confirm that yes, you're in the top region and up is
selected, and then you release. That's following.

And getting out of the way is when you think, oh, it worked last time, let me do it quickly this time: press, move
up, release, without waiting. And then you don't display the menu at all.

## Direct Pac-Man manipulation, and Mousee

Later, giving demos of mouse-ahead to people, I found they didn't really get what I was doing. They didn't even
believe I was doing things; it was just effecting changes on the screen. So I came up with the idea (it's down here
a little) of direct Pac-Man manipulation. When you mouse ahead, instead of displaying the menu, it rewards you by
flashing a Pac-Man on the screen with his mouth in the direction you chose. So people watching demos of mouse-ahead
see these Pac-Men chomping all over, but at least they can see the Pac-Man chomp to the left, and the Pac-Man chomp to
the right.

And I made a program called Mousee that journals all that, and draws it over time. <a id="t-2958"></a>[0:49:18](https://www.youtube.com/watch?v=c85i5SzHIpY&t=2958s) I love this thing.

**Video:** This is a program called Mousee, used to display the actions of the mouse in the window. Three-button
mouse, optical mouse. This is the cursor that follows the movements of the mouse, and this is Mousee, the virtual
mouse. When I move the real mouse around, the virtual mouse leaves a line.

**Don Hopkins:** He has a little hole cut in him so you can see through to where he's drawing. This is great for
giving demos. Sorry about the compression, by the way. <a id="t-3004"></a>[0:50:04](https://www.youtube.com/watch?v=c85i5SzHIpY&t=3004s) We'll fast forward; it's pretty obvious what's going
on. When you move, it leaves a stroke. When you press down, it leaves half a circle, the down part, and when you let
up, the other half. So a click is a full circle, and a drag is a down half, a line, and an up half.

The other thing, which maybe it didn't show, is that when you pop up a menu, it draws the skeleton of the menu there.
So you can see, oh, he's going to be moving down to that target, and picked that; that's a pie menu, and he moved left
and picked that. You can see the regions of the menus.

## Engelbart's advice: make things modular

Then I made a work-in-progress summary, which sort of blew away the possibility of ever getting a patent: it just
published and described, for example, the pull-out menu, in ASCII. ASCII menus: when you pull out, it becomes bold, 18
point.

Oh, we forgot: somebody asked Engelbart, up above, what good advice he had for young software developers. And in a
nutshell (you can read it in detail) he said make things modular. Because everything you do isn't going to be perfect,
and you want to take the good parts and bring them along for later. That's great advice.

## HyperTIES in Forth and PostScript

Now I started work on the actual HyperTIES front end, in PostScript, and I used the Forth system. I made a library for
formatting that sent PostScript down to the NeWS server, but I needed to test it, so I stuck it into Forth, so I could call
it from the keyboard interactively. And that grew, from the ground up, into a markup language interpreter.

In Forth, you can say: if you don't know what a word is, do this; if you do, execute it. So I made a vocabulary that was
just the dot-paragraph formatting commands, and every other word was text, which it just sent to the formatter. Forth made
it very easy to prototype a markup language interpreter, and also a command processor. <a id="t-3151"></a>[0:52:31](https://www.youtube.com/watch?v=c85i5SzHIpY&t=3151s) When the user clicked a
button, it would send a command back up to the Forth interpreter, like "go to this link", and then it would execute all the
formatting commands that replaced the display and formatted a bunch of pages.

So we had a framework in which to test the formatter before we actually had the markup language interpreter. Bill Weiland
had designed a much nicer markup language, HyperTIES's markup language, than what I implemented in Forth, but at least we
could start doing things.

## The system should be good enough to do its own interface

The cool thing was that HyperTIES had control panels, but the control panels were just other HyperTIES documents with widgets
in them. So we had widgets, and could program them like applets. Your system should be good enough to do its own user
interface. That's the only criticism I have of HyperCard: not that it wasn't good enough, just that it wasn't used for that.

When you get the properties of some object, that property sheet should be another HyperCard stack, and you should be able to
make a new property sheet for an object: a simpler version, or an Art Deco version, whatever. I want to democratize user
interface design, and customizable interfaces.

Then I started NeatWindow, a window manager, trying to make a nice window manager with pie menus. Then I actually added the Forth
markup language interpreter. And we got these great Xerox Star workstations: Mark Weiser somehow talked Xerox into giving us a
bunch, with XDE and Interlisp. It was awesome.

## How HyperTIES was put together

This is the engine. A storyboard has a title, some synonyms, some definitions and contents. The neat thing is that when you click
on a link the first time, it shows you the definition of what that is, down below, and lets you decide if you want to go there:
double-click to go there, or click on the definition. Every HyperTIES article had a definition you could see without going there,
and that made browsing a lot less disruptive.

The storyboard interpreter was a Forth program, format.f, and then an index manager library, and the formatter library I developed,
with a layer that let you call PostScript from C. It loads in the master index of object ids, and the HyperTIES engine talks to the
NeWS server by remote procedure call. Not Sun RPC: it sends PostScript code. So you could have pictures and things. The NeWS server
had a library, and you'd make a window, one big window, or two, and the window had piles of subwindows that could have text,
buttons and pictures, and the pictures could have targets.

So we had embedded menus: somebody's head could be a target, and when you point at it, the head pops up and leaves a little drop
shadow behind. And the cool thing is that you could click on the background, and it would highlight every text link and embedded
menu item in the page at once. I gave a demo once where I took the mouse and blew into it, but secretly pushed the button, and the
screen responded, and they thought I had a pneumatic highlighting mouse or something. [laughter] But when you spin the mouse, it
doesn't work as well.

<a id="t-3410"></a>[0:56:50](https://www.youtube.com/watch?v=c85i5SzHIpY&t=3410s) You had a callback command, which sent a command back to the standard input of Forth. So these were visual things
controlling Forth, with arbitrary PostScript code to draw them, and arbitrary PostScript widgets when you clicked on them, which
could include pie menus.

## Pie menus in a browser

It was a very practical application of pie menus. We had paging left and right, strokes left and right. Down gave you the
definition, because the definition is down there, and up was back to the previous one, or maybe the index. And we had two windows,
so on a link you could go left or right to open it in the left or right window. That's great, because you don't have to leave your
window: you can just toss a link into the other one. That's less mouse movement than dragging the link into the other window. You're
still at the link, and you just go over there.

I think there are lots of opportunities for using them in all kinds of programs like that, but I have not yet seen a web browser with
decent pie menus. My god, come on. [laughter] There's an API for web browser extensions, more or less standardized, that lets you make
a pop-up window, but the pop-up window is positioned underneath a button. People design these APIs and bake them into the web browser
assuming all you'll want to do is a linear drop-down menu like everybody else does. Not that I haven't suggested pie menus for browsers
before, but there's a lack of imagination in a lot of this, and it's all politics. Try getting some extension into Chrome.

## OPEN LOOK, and CHI '88

HyperTIES was very flexible, and let us experiment with things. Then I published NeatWindows, on NeWS-makers, a mailing list I had
started for people who make stuff with NeWS, as opposed to fake news. That's where I published a lot of pie menu stuff.

Then CHI '88 came along, and we gave the demos and presented the paper. That was really great: I met a lot of people there and saw a
lot of really interesting talks.

Here's my further attempt to get pie menus into other people's systems. Shneiderman showed them to Apple and suggested they use them.
And Tony Hoeber at Sun had designed the OPEN LOOK user interface, and I advocated putting them into OPEN LOOK, and they said, "Well,
here's the OPEN LOOK spec; you can look at that." I got very familiar with the OPEN LOOK spec later, when I worked at Sun implementing
OPEN LOOK buttons, pinned-up menus, sliders and a lot of little widgets. But pie menus weren't a part of it, so it was falling on deaf
ears there, even though I worked there. So I just made my own that used the same drawing style, but weren't covered by the spec. I'll
show those in a little bit.

Jakob Nielsen had a nice trip report that summarized the important things: faster, and the disadvantage when you have many items.

## The Hubble Space Telescope, and UniPress Emacs

We got a neat Hubble Space Telescope demo running, where all the different parts of the telescope's diagram would pop up and you could
find out about them. The launch got delayed a really long time, so we had this great demo, but the telescope wasn't up yet. NCR was
sponsoring us, and they liked it, so they put a whole bunch of their stuff into it.

We had these text files, and a browser that browsed the text files and graphics, and we needed an authoring tool. So that summer I went
to UniPress, which made Emacs, and worked with Mike Gallagher. This version of Emacs finally had multiple windows, and we made a really
nice NeWS interface with pie menus.

One important thing is: how can users define their own pie menus? <a id="t-3698"></a>[1:01:38](https://www.youtube.com/watch?v=c85i5SzHIpY&t=3698s) Emacs had Info, a documentation and help system with
tree-like menus that were text. So I made a menu compiler: you make a tree of menus in Info, and it compiles them into two things,
PostScript, which it downloads to the server, and a bunch of virtual function key and key binding definitions that Emacs executes.

To Emacs, a pie menu is just a bunch of elaborately arranged function keys. It doesn't care. That's why it was so nice: you could make
a keyboard macro in Emacs, begin macro, pie menu this, pie menu that, keyboard this, keyboard that, end macro, and it would just play it
back. The way to get it integrated into Emacs nicely was as function keys, with the existing Info system to compile the menus. And you
could traverse the Info menus at the same time as the pie menus: <a id="t-3761"></a>[1:02:41](https://www.youtube.com/watch?v=c85i5SzHIpY&t=3761s) they did the same things. You could stuff strings, or call
PostScript functions, or do Emacs functions.

## 4Sight on the SGI

Then we ported it to the SGI Iris 4D. [unclear] had made a version of NeWS on their machine, 4Sight.

**Brad Myers:** Their machines had many overlay planes...

**Don Hopkins:** It had an overlay plane [laughter] you could draw color on, but only two bits of it, so you had black, white and one color,
the last color you drew. So I popped up my color pie menu, with its big color wheel, and all the colors were the same. [laughter]

<a id="t-3803"></a>[1:03:23](https://www.youtube.com/watch?v=c85i5SzHIpY&t=3803s) **Brad Myers:** Only about ten minutes left. I want to make sure you get to the...

**Don Hopkins:** Anyway, I'll go on. In 4Sight I had to override the overlay plane to keep the pie menu in the color plane, which was slower
to draw. That's the neat thing about NeWS: it's all running in there, and can be customized completely, with Smalltalk's kind of
malleability.

## Tabs

Now, while I was at UniPress working on Emacs, suddenly we had all these windows open on the screen, and it was impossible. So I made it
draw a tab sticking out of the edge of each window. Initially these Emacs tabs just had one tab, in the upper right corner. That really,
really helped. The tabs would line up, and they'd be like a linear menu to bring any window to the top. You could use the pie menu on a
tab without bringing the window to the top, or bring it to the top just by clicking. That's one of those things that, once you've gotten
used to it, you don't want to live without: multi-window Emacs with tabs. Then I factored out the tabs, so they were of use to any program
in NeWS.

<a id="t-3887"></a>[1:04:47](https://www.youtube.com/watch?v=c85i5SzHIpY&t=3887s) **Brad Myers:** You only have like...

**Don Hopkins:** I can't hear you, Brad.

**Brad Myers:** Can you hear me? Hold up a sign. [laughter]

**Don Hopkins:** I'll keep going until I hear something. Wait, now I can hear. Maybe I had mute on for that video.

**Brad Myers:** You only have like five minutes left, so I wanted the games.

## Multi Player SimCity

**Don Hopkins:** Oh, the games, yeah. First SimCity. I made the pie menus in SimCity, and I'd like to show this video, about Multi Player
SimCity. <a id="t-3965"></a>[1:06:05](https://www.youtube.com/watch?v=c85i5SzHIpY&t=3965s)

**Video:** This is Multi Player SimCity for X11, running on Linux.

**Don Hopkins:** I'll turn the volume down and skip over to the good part. See this totem-pole menu: that's the command palette, but I designed
the pie menus to replace it, with the same layout. In this multiplayer version, both players have to agree on changing the tax rate, or other
things like that, so it pauses the game until both players agree, or somebody cancels. Here I have two sets of windows on the same screen; it's
really great to have different views.

<a id="t-4016"></a>[1:06:56](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4016s) This is an homage to Ben's Dynamic HomeFinder. It's a set of filters, parameters, like what the land value is, between this and
that, and the pollution, between this and that. You can filter out things that don't qualify, if you're looking for a home to buy or a place
to live. It ANDs together all of the filters: I want a high rate of growth and a low population density to invest in, and then you see the
results. That's a really great technique, called dynamic queries. Ben was visiting us at CMU, in fact, so I put this in before he arrived.

<a id="t-4068"></a>[1:07:48](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4068s) And when you want a disaster, both people have to say "I guess so"; this guy sees that, and can say "No way". That's a unanimous
vote. And if you do, you get a monster. Here's the multiplayer voting.

**Brad Myers:** Can you get to the pie menus?

**Don Hopkins:** Oh, okay, yeah. Here we go. One person has plopped down a nuclear power plant. There's a gesture: you select the nuclear power
plant, click there, and you get a pending nuclear power plant. The higher it is, the more votes it needs, and as each person does the same thing,
by hitting yes, or by drawing the same thing at the same place, it lowers down until finally it's built. <a id="t-4138"></a>[1:08:58](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4138s) Everybody's voted for it,
so you get a real airport.

Here are the pie menus: you can just click Residential. I think it's a good thing to have things looking different, with different sizes and
aspect ratios, <a id="t-4194"></a>[1:09:54](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4194s) so you can pick them out easily. If it were just a uniform grid, the fifth one wouldn't be much different from the
sixth. But with this clumpy totem pole, it groups things together and gives it some visual texture. Now you can get rid of the palette and just
use the pie menus, and you get a lot more space.

For multiplayer, there's a chat, and a whiteboard, where you draw and then erase. And you can see other people's cursors flying around: oh, he's
going to draw something over there. Each cursor has a two-color code around it: black and white means road, black and brown means railroad. That's
the legend, and the pie menus reinforce it. So you can see, by the color and size and shape of people's cursors, what they're going to draw, and
that corresponds to the menus and the palette. I'm not saying you can get away with that kind of design all the time, but it's a nice thing to do,
to whatever extent you can: unify the visual language of as many parts of the user interface as you can, and give it recognizable features.

<a id="t-4286"></a>[1:11:26](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4286s) And you can nuke your city if you haven't paid for it. You get a few minutes, and then it melts it with a cellular automaton, and you
can still set the monster walking around the cellular automaton.

## The Sims

Let me just get to the very elaborate demo of The Sims's pie menus. It explains how the AI generates the menus, and shows the visual programming
language. There's only one item on this menu, so it puts it at the top.

What I wanted to show was which person you're controlling. You have one selected person, with the plumb bob over their head, so what I wanted was
to show their head in the center of the menu. <a id="t-4337"></a>[1:12:17](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4337s) But just doing that did not work well at all. If you have a room with two people, and a
head twice or three times the size of theirs, it looks like a giant head materialized in the middle of the kitchen, and the people are acting like
there's no giant head floating in the middle of the kitchen.

So you want to pop the head out into a user interface layer, a kind of fourth wall, but without a lot of lines and circles and hard edges. I used a
smooth gradient of desaturation and darkening: I lowered the contrast and darkened a shadow underneath, and tapered that effect off, so the head pops
against the background. Then it's like the Brady Bunch, the three-by-three tic-tac-toe with the head in the middle looking around, up, down, left,
right. That brought the head out of the kitchen and into the user interface layer.

That kind of stuff... we're making a game. All that matters is what the user sees when we ship; it doesn't matter how ugly the code is. I had to do some
really ugly stuff to get that to work. Putting pie menus into a game, you have to do all the user interface yourself, so you can do whatever you want,
because you're not beholden to some widget set. It's a good way to experiment. See how the shadow effect works.

<a id="t-4433"></a>[1:13:53](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4433s) Oh, and I did the censorship too. That was fun. That's just dynamically editing the pixels after you draw; I guess that's easy today.
[laughter] I had to arm-wrestle with DirectX to do that.

## Advertisements

The items on these menus are dynamically picked from what we call advertisements. Every object advertises a bunch of things you can do with it, and
those advertisements are scored dynamically, based on what your personality is, how close you are, and whether you're in love with someone or you hate
them. A person might have Kiss, but you're not going to get Kiss unless you're already pretty familiar with them. And there are little pieces of code, in
the visual programming language, that decide how to score it. <a id="t-4487"></a>[1:14:47](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4487s) That gives us a huge amount of flexibility.

The AI works with the advertisements too. There's an autonomy threshold: if you don't use the menus, they'll figure out something to do on their own, by
searching all the objects for the highest-scoring advertisement. Except that if we did only that, it would ruin the game, because they would always
figure out the best thing to do without you telling them, and anything you told them to do would probably make their lives more miserable. So they have to
have an element of whimsy, or stupidity, of not looking out for their own best interest. <a id="t-4540"></a>[1:15:40](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4540s)

So the AI, for a particular character, scores all the objects they can get to, and picks maybe one of the top five, or one of the top three. There's an
element of finding a good one, but not necessarily the best one. It's like a pinball machine with many balls in play at once: sometimes the balls hit each
other, and sometimes they hit objects. The user interface is very tightly coupled with those menus: you're just reaching down into the world and ordering
the AI to do something, instead of what it figures out.

**Brad Myers:** Don, the students have to start leaving. Can you wrap up in one minute?

## The future

<a id="t-4587"></a>[1:16:27](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4587s) **Don Hopkins:** Oh, sure. One minute. What's important? The future. Mobile, multi-device, ubiquitous computing is important. Gesture and
multi-touch are important. Tilt and shake are really great. Joysticks: Margaret Minsky did great stuff ages ago with force feedback joysticks, and also
vibration and sound. Pie menus for AR and VR.

Prefab: that's the whole idea of being able to dynamically rewrite the user interface you're seeing. I'll send you some links about that. And aQuery: think of
jQuery, a way of reaching down and manipulating the DOM. Mac and PC and even Linux have accessibility interfaces, which are a much more formal way of saying, I
have a bunch of buttons, and this is the label. <a id="t-4643"></a>[1:17:23](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4643s) It's what screen readers use, and what automation and testing systems use.

We need a JavaScript engine on top of the accessibility APIs, with a cross-platform compatibility layer. jQuery gives you compatibility across all browsers; we
need an accessibility library for JavaScript that gives you compatibility across all the accessibility libraries, but also screen scraping, pattern
recognition, and events when you see a pattern, like Richard Potter's work on programming by demonstration, from what you see on the screen and how to react.

You need one unified place that takes what you can do with accessibility and what you can do with screen scraping and event stuffing, which are two different
dimensions. Put both in, with a scripting language, and you have a completely general system that lets you take weird input devices and integrate them with
pre-existing programs that don't even realize they're being operated. That's the key to bringing existing desktop and mobile apps into VR and AR, or to mobile.
If you can reach down into Skype, get your list of friends, grab the video feed, stick it through some processing and face tracking, and drive music from it,
or whatever. aQuery would be a hub for integrating things, doing what Prefab does, combined with accessibility. That's the thing, in a nutshell. [laughter]

<a id="t-4752"></a>[1:19:12](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4752s) **Brad Myers:** Interesting talk. Sorry we had to cut you off, but there's another class coming into the room.

**Don Hopkins:** That's fine. The whole design of this was that you just go through it: if you search Medium for "pie menu timeline", you'll find it. The purpose
was not for it to be read, but for you to browse through whatever interests you later.

**Brad Myers:** We have a link to the article on the course website.

**Don Hopkins:** And definitely check out the videos: the Mother of All Demos, which I guess you've already seen, but all of these Engelbart videos are really
fascinating, and I don't think a lot of people have seen them yet. I just ran across them one day. [laughter]

**Brad Myers:** I think we've taught them in the class.

<a id="t-4796"></a>[1:19:56](https://www.youtube.com/watch?v=c85i5SzHIpY&t=4796s) **Don Hopkins:** Great. Great. Bye. Thanks a lot. Happy hacking.

## Notes

- Names marked [unclear] or "to check" need the video: the person at Waterloo with the hex menus, the second Mark who liked pop-up circles, Terry Higgins's
  software, and who made NeWS for the SGI Iris 4D before 4Sight.
- "Apple pie à la modeless" is as Don remembers it being pitched.
