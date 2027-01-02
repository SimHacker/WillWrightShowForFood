# Bill Atkinson at Carnegie Mellon, 4 February 2019: the transcript

Bill Atkinson's guest lecture to Brad Myers's Interaction Techniques class (05-440/05-640) at
Carnegie Mellon University, about the Lisa, the Macintosh, MacPaint and HyperCard. He showed his
polaroids of the Lisa's screen as it was designed, and answered the students' questions.

Proofread from YouTube's automatic captions ([youtube-auto.txt](youtube-auto.txt)), reading them
for sense; not yet checked by ear against the video. Bill's words are kept; the ums, the
false starts and the repeated words are taken out, and names are spelled right. A time opens the
video at that moment. Where a word could not be made out it is marked [unclear].

- Video: [YouTube](https://www.youtube.com/watch?v=tjjyTjIU5QQ), and
  [the original at CMU](https://www.cs.cmu.edu/~bam/uicourse/05440inter2019/Bill-Atkinson-2019-Feb-04_default.mp4)
- The polaroids he shows: [AtkinsonSpace](https://hyperties.org/machine/applications/lisa-polaroids/),
  each with what he says about it ([POLAROIDS.yml](../../polaroids/POLAROIDS.yml))

## Introduction

<a id="t-10"></a>[0:00:10](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=10s) **Brad Myers:** So, I'm delighted to introduce our first guest speaker, Bill Atkinson.
He is widely known as an amazing implementer, who managed to get all the Macintosh code actually
to work on the tiny machines they had at the time, and for implementing MacPaint and other
fundamental original Lisa and Macintosh systems and applications. He's also well known as the
inventor of HyperCard.

But I don't think he gets enough credit as a really amazing designer and interaction technique
inventor. He invented the menu bar, tear-off menus, and many of the other interactions that were
on the original Lisa and Macintosh, and that, as you know, have pretty much taken over the world
and are the standard for what we use every day. So we're very lucky to have Bill tell us a bunch
of great stories. I already got a preview of some of these when we were testing out the system.
So, I'm delighted to welcome Bill Atkinson.

## Real users

<a id="t-87"></a>[0:01:27](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=87s) **Bill Atkinson:** Thank you. Well, so this is a class on user interaction, right?

**Brad Myers:** Yeah.

**Bill Atkinson:** I guess the first piece of wisdom that I would give you is that real-life user
testing is the only way to get it to work. When you design something, you have an idea how it's
supposed to work, but what you really find out is when you get real people to try to use your
software, and they don't quite see it the same way you do. And the mistakes that they make are
really what allow you to make it better.

If I have to give one strong piece of advice to any user interface designer, or any software
designer, it's: get some real users in there and try it. <a id="t-138"></a>[0:02:18](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=138s) It's kind of humbling, because
you'll find that your great ideas, people didn't see them the same way.

## The polaroids

To start with, I'm going to show you some Polaroids. I have a binder of Polaroids that I made when
we were working on the Lisa, which was the prototype that later became the Mac. I had a prototype
at my home, and in order to show the work I'd been doing, I'd have to take a picture and bring it
in to Apple and show it to my friends there. And so the Polaroids sort of accidentally ended up
documenting some of our blundering into the user interface.

<a id="t-183"></a>[0:03:03](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=183s) So you can see them a little better, I put them in a window here, and I can share this.

## A bitmap display

One of the first decisions that we made for the Lisa was to switch to using a bitmap display. On
the Apple II you could just put a byte into a location, and a character generator ROM would make
the character show up on the screen. So it was very easy, but it was limited. You could only do
characters. You couldn't really do graphics without sort of standing on your head.

And the other problem was that all the characters were the same width. An I was the same width as
a W, and that meant it was pretty awkward to look at. So with the Lisa, we decided to use a full
bitmap display, where each pixel on the display was represented by a bit in memory. And so, in
order to actually draw characters, you would have to set and clear a lot of pixels.

<a id="t-258"></a>[0:04:18](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=258s) This is an example of one of the first fonts that we used. I made this by hand. It's a
variable-width font, which was sort of new to us, compared to what we had before with the
character-oriented ROMs.

## Softkeys

<a id="t-291"></a>[0:04:51](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=291s) The first user interface on the Lisa had 25 lines of text, with softkeys at the bottom.
These things at the bottom of the screen here: there are ten little places where you can put a
label. They corresponded to unlabeled keys on the top of the keyboard, that sort of lined up with
the screen there. And you would press one of these softkeys to perform some function.

<a id="t-309"></a>[0:05:09](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=309s) We played around with this a while and found that it was very error-prone. In order to
do a real application, you would need more than just ten commands. And so when you touched one of
them, that would relabel the others. And people didn't stop to read the relabeling. They would
just go tap this, and tap that, and tap that. So it was very, very error-prone. A lot of times
people went, "Uh-oh, I just typed delete this file, yes, confirm." [laughter] So we didn't stay
with the softkeys for very long.

## A white background

Another issue: on the Apple II we always used a black background with white characters, or on
some of the monitors green, but basically a black background and white characters. <a id="t-362"></a>[0:06:02](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=362s) And
we wanted to do graphics on the Lisa. My argument was that it's okay to have text go negative,
because you're always going to print on white paper. Nobody's going to print on black paper with
white ink. So text could be displayed on the screen as white and then printed as black. But that
wouldn't work if you're going to do graphics, because you don't want photographs to go negative.

There was kind of a battle over this. The Lisa hardware team didn't want to use a white
background, because it would flicker more, and it would be hard on people's eyes. It would also
require a faster refresh of the screen, and a shorter-persistence phosphor so it wouldn't smear
as you scrolled. All of that was going to require faster RAM to display it, and it was going to
raise the cost of things.

<a id="t-425"></a>[0:07:05](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=425s) Ultimately, Steve Jobs made the call. He listened to my argument that you didn't want
photographs to go negative, so we ended up with a white background instead of a black one.

## Scan line pointers

The initial design had scan line pointers. We were worried about how slow scrolling was going to
be. So the memory for each scan line was read out indirectly, through a table. The table said,
where do you get the memory for the first line? Where do you get the memory for the next line?
That would allow us, simply by overwriting the scan line pointers, to scroll things up.
<a id="t-478"></a>[0:07:58](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=478s) But of course these were never used, because we went to windows.

## Windows

So, being able to organize things in windows. This is not real software. This is just a demo I
wrote, fixed code that just drew these windows, as an example of what windows and a gray
background would look like. This is before our visit to Xerox PARC, but it was definitely
influenced by some papers that Xerox had published about their Smalltalk system.

One thing you might notice here: there's one font that's a normal size, that I made myself, but
the other fonts are kind of stretched vertically. The pixels on the Lisa were actually half again
as tall as they were wide, which was a bad idea, but we didn't realize it at the time. We thought
this was a good way to have more resolution in X, and we didn't need quite as much in Y.
<a id="t-543"></a>[0:09:03](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=543s) But later we found that having the resolution the same, what we called square pixels,
was a better idea.

## Pop-up menus

Now, these windows didn't do anything, but they gave an example. And also from the Xerox papers
about the Smalltalk system, they had something called a pop-up menu. You can see this over here.
It says edit, font, save, cut, paste. But one of the problems, as we started thinking about using
something like this: a real application doesn't just have five commands.

<a id="t-580"></a>[0:09:40](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=580s) Here's a version where we tried to kind of merge the two. Here we've got windows, and
some softkeys at the bottom. These softkey titles would change. It took us a little while to let
go of the softkeys.

## Thing and place

<a id="t-598"></a>[0:09:58](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=598s) Here's an example of something we came up with, I think while we were working on the
Lisa applications: the notion of thing and place. Let's say you want to move some text from one
place to another. You would select a range of text, and up here is the thing, that's what's
selected. And over here, this arrow here, that's the place. You would click there, and then you
would choose a command saying move. Move the thing to the place.

<a id="t-634"></a>[0:10:34](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=634s) Well, then user testing came in. How we did user testing was with a half-silvered mirror
and spouses. Spouses of Apple employees were under non-disclosure, but they didn't know how the
software worked, so they were better naive testers. What we found is that people didn't get thing
and place.

There's something kinesthetic about being someplace in the document. When you scroll through a
document, you actually say, "I am at a certain place in the document. I want to be lower down in
the document." But you couldn't be two places at once. So thing and place clashed with the way
that people perceive their location in a document.

<a id="t-685"></a>[0:11:25](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=685s) We ended up giving up on that, and having just the selection, and you'd use cut and
paste instead of a move. Well, that was kind of bad, because right after the cut, the stuff is
gone. It's a little scary. Then you go to paste it, and it comes back. We thought maybe thing and
place would be more reassuring, but it just didn't match the way people thought about being
someplace in a document.

You notice across the bottom here, here's the edit menu. There's the title on the left, and then
delete, undo, remember, copy, move, find, point. These are commands, but they're along the bottom
of this window.

## The first scroll bar

<a id="t-733"></a>[0:12:13](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=733s) Here's our first scroll bar. We figured you have to be able to get up and down in a
document, to the later parts, when you can't see everything. And our first scroll bar looked like
this. I'll tell you more about scroll bars later. But notice we still have one menu across the
bottom. If you touched the edit part, the title of this menu, it would give you a choice of other
titles, and you could choose one of those. Instead of edit, it might be file.

## Folders and documents

<a id="t-775"></a>[0:12:55](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=775s) Here we went to a different kind of selection, that really blacked it out. <a id="t-785"></a>[0:13:05](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=785s) And
I might mention that these all have tabs at the top. We were kind of confused about the
difference between a folder and a document. Today we think of a document as having some words on
it, or numbers, or whatever; it's the paper equivalent. And a folder is a container that you don't
necessarily write a bunch of stuff on. You may put a label on it, but a folder is a container.

Well, we had those two kind of confused. So every document had a little folder tab here. It took
us a while to realize that folders were separate from documents.

## Selecting between characters

Notice that our cursor is an arrow. One of the problems we had: when you wanted to type some new
text, let's say insert some text between a couple of characters, did you select the character
that was after where you wanted to type, or the one before? <a id="t-844"></a>[0:14:04](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=844s) There was confusion about
that.

Selecting characters was sort of a natural fallout from the old character generator ROMs. On a
dumb terminal or on an Apple II, you could select a character, and that character would be drawn
in inverse video, or blinking. But we actually wanted to be able to select between characters.

## A proportional scroll bar, and the waste basket

<a id="t-868"></a>[0:14:28](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=868s) Here's text selection, and the scroll bar. Here we went to a scroll bar that was
proportional, where the thumb was proportional to the portion of the document that was showing.
In this case, about 70% of the document is visible, and there's only a little more down here, so
it showed like that.

<a id="t-894"></a>[0:14:54](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=894s) Our experiments with users were that they didn't get that it was an affordance you
could touch. It was just this empty space, and they would click over here, but they wouldn't have
any idea that this was something you could click on. We also added arrows, for moving a little up
or a little down, or a little left or a little right.

And we tried to deal with the hiddenness of cut and paste by having what we called the waste
basket. It's gone through a number of different names; I think it ended up being called the
clipboard eventually. When you cut something, it would go down into this little area where you
could still see it. "Oh, it hasn't disappeared, it's still here." Again, we still have the menus.
Here's the title, and then cut, paste, do, undo.

## The I-beam, and one button

<a id="t-943"></a>[0:15:43](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=943s) We went back, because people didn't see the scroll bars as an affordance, to a
non-proportional scroll box here. This is the thing you touch and drag if you want to scroll, and
it's no longer proportional to the portion of the text that's visible.

We even tried an I-beam cursor. I don't know if you can see this very well on the video, but the
cursor, instead of being an arrow that points at a character, is this I-beam shape that
encouraged people to point between characters. So if you want to do an insertion, you know where
to click to make the selection be between two characters. <a id="t-994"></a>[0:16:34](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=994s) So we called that an I-beam
cursor.

We had a lot of discussions about how many buttons should be on the mouse. One of the discussions
was about whether we'd have a mouse at all, or whether the mouse was optional. On the Apple II we
had game paddles, knobs you could turn, but not everybody had them, so you couldn't write software
that counted on them. I convinced Tom Whitney, who was one of the managers on the Lisa project,
that we needed to have a pointing device in the box, guaranteed, so that we could write software
that counted on it. We didn't want to have to write a graphics editor that might have to work
only with cursor keys.

<a id="t-1039"></a>[0:17:19](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1039s) So we committed to having a mouse. We checked out tablets, and we checked out touch, and
touch systems really didn't work at all at that time. They didn't have anything like we have on an
iPad now, with a very gentle touch. Back then you had to really press, and you couldn't drag. It
was not really usable. So we went with a mouse.

But we had to do a lot of discussion about how many buttons should be on it. Some of the mice that
we'd seen from Xerox PARC had three buttons. So we went through a little experiment: what if we
were to put labels on the buttons? What does this button mean? Well, obviously the first one would
be select. <a id="t-1084"></a>[0:18:04](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1084s) The next one, maybe option, and for the next one, every app had something
different it would do with it.

And then we tried user testing with this. What we found is that as long as you had more than one
button, people, beginners, spent a lot of time looking at the mouse before they would touch it.
When it was only one button, they stopped looking at the mouse entirely, and were just looking at
the cursor on the screen. So that's the main reason we went to one button, to simplify it.

We also had the argument that at a touch screen kiosk you'd only have one finger, and things like
that. But the main argument was to get them to stop looking at the mouse, and one button seemed to
be the better way to do it. Of course, that left us in situations like ending up with double
click, which is a bad design.

## The desktop, and menus at the top of the window

<a id="t-1139"></a>[0:18:59](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1139s) Here's an example of our first things on the desktop. These titles here, and the little
tab on the folder, or document, as we were confused about the difference. If you touched it, it
would zoom down to be just a little thing there, so you could open it and close it. Still the
menus across the bottom here.

<a id="t-1164"></a>[0:19:24](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1164s) Now we moved the menus up toward the top. And again, these now are titles of menus, and
these are the items. Whereas in the previous one, edit over here was the title, and each of these
was an item. <a id="t-1187"></a>[0:19:47](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1187s) I think of it as kind of like contextual pop-ups, that depended on where
you clicked. You click on find, you get these choices. You click on ruler, you get those choices.
Or you click on edit, you get some other choices. So this was the first drop-down menus.

## The grow icon by the title

Next to the title, there was a grow area here. The way this worked is you'd press in the grow
icon, stretch out a new window size, and let go, and the window would resize to that size. But in
our user testing we found this was really a bad idea. People new to it would kind of stutter a
little. They'd stab at this, pull it out just a little, and let go. And that would be interpreted
as: I want to make the window only this big, just this little corner.

So people would double click, or click and slash a little bit on this thing, and the window would
go away. <a id="t-1257"></a>[0:20:57](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1257s) And it felt to them like they'd broken it, because it looked like a television
used to look when you turned off the power, and it kind of zoomed down. So putting the grow icon
up there was kind of a bad idea. That didn't work so well.

## Pascal, and QuickDraw in assembly

**Student:** May I ask you a quick question?

**Bill Atkinson:** Yes, please.

**Student:** All these screens you're showing us, did you have to implement those in assembly
language?

**Bill Atkinson:** No, no. Most of these are implemented in Pascal, running on an Apple II that's
driving the Lisa display. The character drawing had to be done in assembly language to make it
efficient enough. Without optimized assembly language, we couldn't have afforded to do a graphical
user interface. It would be hundreds of times too slow. <a id="t-1316"></a>[0:21:56](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1316s) So that had to be done in
low-level code.

I wrote the QuickDraw graphics primitives, that drew proportionally spaced characters, drew lines,
drew areas filled with patterns, because our display was only a one-bit display. Each pixel was
just black or white, so we made up for that by using texture patterns. So the division was that
most of the code was written in Pascal, and the lower-level things, just the graphics primitives,
were written in assembly language.

**Student:** And to do these prototypes, you had to just write them on paper? You didn't have
anything to help prototype?

**Bill Atkinson:** You mean like prototyping software? <a id="t-1363"></a>[0:22:43](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1363s) No, those things didn't exist
back then.

**Student:** Right.

**Bill Atkinson:** Hardwired into the code was the content of this text here. I didn't even have a
text editor to put the text in with.

**Student:** Cool. Thanks.

**Bill Atkinson:** Good. I do like you interrupting for questions. I'd rather have this be a
conversation than a lecture, okay? So you come up with questions, keep interrupting.

## Where the ideas came from: Dolt

**Student:** Yes, one more. What inspires you to come up with new user interactions? And when you
come up with a new one, how do you tell your teammates that this might work?

**Bill Atkinson:** Did you hear?

<a id="t-1405"></a>[0:23:25](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1405s) **Brad Myers:** Something about, if you come up with a change, how would you tell your
teammates? And also, where did you get inspiration for your ideas?

**Bill Atkinson:** I just tried stuff. It wasn't rocket science. It was just, well, this isn't
working, let's try something else. I'll give you an example of that, okay? This is a little bit
later, when we had actual text editing and things like that. We had a place where we would put up
a dialog that would say "Do It" or "Cancel". And we'd give somebody a document and say, "Here,
edit this and save it." And they'd get to the point where they're supposed to choose Do It.
<a id="t-1456"></a>[0:24:16](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1456s) And they'd look a little miffed.

Maybe I'll switch back to me now. They'd look a little miffed, and then hit Cancel. And we saw
that several times, with different people. We had a video camera in the ceiling on the keyboard
and mouse, and another on the screen, with their face reflected in it. We synced those two up,
and we asked them to mutter under their breath a stream of consciousness: what are they thinking
about, what are they doing? Because it's actually more interesting to know why somebody did
something than just what they did.

When we saw people looking a little miffed and then hitting Cancel instead of Do It, we turned up
the volume, played it back, and what's this? "Dolt? I'm no dolt." So they hit Cancel.

<a id="t-1511"></a>[0:25:11](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1511s) We knew that it said D-O, uppercase I-T. They read it as D-O, lowercase L-T. We couldn't
possibly read it as dolt, because we already knew what it meant. It was Do It. To them, it read as
dolt. So what we had to do was change it to OK and Cancel. We didn't like OK, because it's an
abbreviation and a colloquialism.

So, you're asking where these ideas come from? User testing. When a user doesn't get it, you say,
okay, three different people interpreted that as dolt, so we can't use dolt. I thought about
putting a few more spaces between the Do and the It, but we ended up going with OK and Cancel.

Years later, I would say it would have been much better to write Save and Cancel. <a id="t-1562"></a>[0:26:02](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1562s) Right?
Have verbs that say what you want to do, not Do It and not OK. OK, what? The reason is that when
you have a dialog with some text there, and then a yes and a no kind of thing, they don't read
the text. It's small, they're in a hurry, they just want to go for the buttons. So the buttons
have to have the essence of the meaning in them. That's why Save and Cancel would have been much
better than OK and Cancel. But we didn't learn that at first.

So that's where some of these ideas come from: just brute force, trying different things and
seeing what works. I'm going to go back to sharing the Polaroids.

## Rounded folder tabs

<a id="t-1610"></a>[0:26:50](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1610s) We went to rounded corners on the folder tabs, to make them look more like folders. We
were still confused about the difference between a document and a folder. When you had folders
related to the one you were in, they would highlight also. And you could double click on a tab to
open or close it.

Now, instead of open and close going to little tabs over on the right, we had them close down to
the bottom of the screen, as though it was a little filing drawer, a filing cabinet. You could
double click, or later we made it so you could drag this down there, and it would position itself
there. <a id="t-1652"></a>[0:27:32](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1652s) You could click on a tab to open or close it. And we still had these drop-down
menus attached to the window, and the grow icon was here, and still a problem.

## Menus at the top of the screen

So this is the first time we moved the menus to the top of the whole screen. One of the problems
when you have menus attached to the window: if the window isn't wide enough, you don't get all the
menus. And if the window is near the bottom, how are you going to show all the items within each
menu?

Well, I tried moving the menus to the top of the screen, and everybody complained. They said, "Oh,
this is terrible, it's too far away. <a id="t-1699"></a>[0:28:19](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1699s) It'll be hard to reach. Your cursor is close to
where you're typing, and now you've got to reach all the way up to the top of the screen."

So to make that work, we introduced mouse scaling. The millimeters of movement on the table and
the millimeters of movement on the screen, instead of being in a fixed ratio, would be dynamic,
depending on how quickly you moved. If you moved quickly, it would move more millimeters on the
screen than it did on the table, to get up there. Well, people complained: "Oh, that'll be
terrible. The mouse will fall off the table. It'll get out of sync."

<a id="t-1741"></a>[0:29:01](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1741s) There's another thing we did. I believe the mouse cursor used to wrap. If you brought it
up to the top and kept going up, it would wrap around to the bottom, which was very computer geeky,
and not something people understood. I said we have to pin it at the top, so when it gets to the
top of the screen, more movement doesn't wrap it around, but just keeps it at the top.

Again the complaint was, "Now you've got movement on the table but no movement on the screen. The
mouse is going to get out of sync, and eventually it's going to fall off the table." And it's
true, every so often you do have to pick up a mouse and recenter it. That happens.

But with the menus at the top of the screen, we guaranteed the full width, and guaranteed the full
height for items. <a id="t-1789"></a>[0:29:49](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1789s) And another thing happened. There's a kinesthetic memory of where
something is. "Oh, the file menu is over here." Even before you really remember what command you're
looking for, you've started moving in that direction already. Your kinesthetic memory was
leveraged there, and that could really only be done by having the menus at the top of the whole
screen, in a fixed location.

We did want them to be discoverable. So we made it so that if you pressed down and swept through
them, they would flap, flap, flap, flap: one menu would disappear and another would show, and that
would be really fast. It allowed you to sweep through and see: what is my range of options? What
are the commands available to me? So they weren't hidden in some kind of hierarchical tree that I
would have to search every branch of before I could find out what my choices were.

## The grow icon to the corner, and both scroll bars

<a id="t-1853"></a>[0:30:53](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1853s) At the same time, we also moved the grow icon. Instead of being next to the folder tab,
we moved it down to the bottom right. Now if you made a little movement, it only made a little
change in the folder. No little movement would suddenly make the folder zip down to a teeny little
size.

But it also meant that we had to have both scroll bars. Many apps didn't feel like they needed a
horizontal scroll bar; most of them felt they needed a vertical one. But we required both, and if
it wasn't scrollable, we would just have it grayed out. Like this one: it doesn't have any scrolling
horizontally, so there's a little white box here, and the affordance for moving the scroll is
missing. <a id="t-1896"></a>[0:31:36](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1896s) But that gave us a place in the corner that was guaranteed, and that's where we
moved the grow icon to.

**Student:** That's why you moved it to the right side?

**Bill Atkinson:** Yes, we moved it to the right and bottom, so that if you pressed down in it,
dragged over a little bit, and let go, the window would only get resized by a little bit. Whereas
if it was at the top, next to the folder tab, and you did that, the window would suddenly jump
down to a smaller size. And people thought it was broken. They thought they had broken the
computer.

**Brad Myers:** I've heard all sorts of other stories of why the scroll bar was on the right
instead of the left, but that's interesting, that that was the real reason.

<a id="t-1946"></a>[0:32:26](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1946s) **Bill Atkinson:** The real reason is so we'd have a place to put the grow icon.
[laughter]

## Which way the arrows go

Now, there were issues about the direction of the scroll arrows. Let's say you're looking at a
document, and you want to see more of what's later in the document, more of what's down below.
There's an argument for pressing a down arrow, to move my point of view down. But as you do that,
the document has to slide up. So there's also an argument for pressing an up arrow, to make the
document move up. So we were curious which would be more obvious to users.

<a id="t-1991"></a>[0:33:11](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=1991s) Initially, these arrows were together. In this picture you're seeing an arrow at the
bottom and an arrow at the top, but they were right next to each other, because then if you
overshot a little, you could just reach back a little. We did some user testing with the
half-silvered mirror again. We asked people to show us what was later in the document, and we just
looked to see which arrow they went for. And it wasn't even 60/40. It was 50/50 whether they went
for the up arrow or the down arrow.

It wasn't until we moved the arrows apart from each other, this one down here and this one way up
here, that they never made a mistake. <a id="t-2037"></a>[0:33:57](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2037s) The location of the arrows mattered, not the
direction of the arrows.

This had some bearing on keys on the keyboard too, where an up or a down arrow does something. We
thought we got it right by moving them apart. We said, well, advanced users can move them back
together, for convenience, to be able to reach them more easily. But it wasn't really until much
later, when the iPad came out, where you are physically scrubbing the surface with your finger,
that it became obvious that seeing what's later in the document should be a push up, instead of
pointing down.

<a id="t-2082"></a>[0:34:42](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2082s) So even when you do user testing, you have to keep doing the user testing when the
conditions change. When you're working on a tablet, where you're stroking it with your finger,
stroking up and having the document move down was just backwards. It broke the tactile feel.

## The first dialog box

<a id="t-2105"></a>[0:35:05](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2105s) Here was the first dialog box, this thing across the whole width of the screen that pops
down there. A dialog box was for when you needed further parameters to something. I want to choose
a color for the text, say: <a id="t-2126"></a>[0:35:26](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2126s) you've got to show which color. Well, we don't have color on
this display, but something like that.

The Lisa had dialog boxes that went the full width. We made that a little more polished when it
went to the Mac, by making the dialog boxes occupy only a portion of the screen, so they didn't
feel like they were taking over. The original rationale for making the dialog box the full width
was that it felt like an extension of the menu bar: you had chosen a command, and that command had
further parameters to it. But it just looked ugly, compared to having a little sheet there with
the choices and some yes and no buttons.

## Rounded corners, and SketchPad

<a id="t-2175"></a>[0:36:15](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2175s) We tried putting rounded corners and shadows on the pull-down menus, and we ended up
backing off from that. One of the things that happened is when you had graphical menus. These are
texture patterns, and this is SketchPad, a prototype of what became MacPaint. You would choose one
of these texture patterns from one of the pull-down menus here, and we've got a problem: the
rounded corners are getting in the way there. So we decided it was too heavy. We wanted the menus
not to be so intrusive, so we backed off from the rounded corners.

## The tray

<a id="t-2226"></a>[0:37:06](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2226s) At one point we tried something called the tray. When you have multiple documents that
you're working with, how do you quickly get back and forth between them? In the title here, this
is SketchPad, and there's a little icon of a tray. You touch that, and it would minimize. This is
basically what later became minimize to the Dock.

It was available from this one little area here, the tray. Things that were out, currently open,
would show with a check mark on them. Those that weren't open, you could still pick: you want the
calendar, touch it, and the calendar would come up.

<a id="t-2272"></a>[0:37:52](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2272s) And here's one of the names the clipboard went through. The clipboard was the scrap for a
while. The wastebasket, the scrap: various names for this place to put the visible appearance of
the results of a cut or a copy. And we used the tray instead of having these tabs on the desktop.
It didn't last very long.

## No modes, and the tool palette

Now, very often dogma gets in the way of common sense, and I'll give you an example of that. Larry
Tesler had a license plate: "NO MODES". <a id="t-2320"></a>[0:38:40](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2320s) Well, generally that's a good idea. In a word
processor, it's better to just select some text and then say delete it, or make it bold, than to
get into a deletion mode and run over the text with a machine gun, where whatever you move your
cursor over is deleted. That would be a deletion mode. And we were trying to avoid modes.

But we kind of took it to an extreme. When Rod Perkins was working on the Lisa graphics editor, you
would stretch out a rectangle of selection, a marching ants rectangle, and then say put an oval in
it. But you wouldn't see the oval while you were stretching it out. Or you'd stretch out a
rectangle and say put a line in it, or put a rectangle in it.

So I came in one day and I said, you know, this is just brain dead. If you're drawing something,
you first pick up a crayon, or a Sharpie, or a pencil, or an eraser, and then you do a bunch of
stuff with that eraser. <a id="t-2384"></a>[0:39:44](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2384s) So you'd need to be in a mode. I thought the creation tool in
graphics editing needed to be in a mode. But we wanted that mode to be in front of your face, so it
wouldn't be confusing.

And that's where the first tool palette came from. This is a tool palette here, where you could dip
into horizontal lines, and now anything you did with the mouse would make a horizontal line. Or dip
into diagonal lines and make diagonal lines, or dip into rectangles, or dip in and make text.

I brought this in to the Lisa team, sat down in front of Rod Perkins, and had him just try some
stuff. Here, use this: dip and draw, dip and drag. <a id="t-2427"></a>[0:40:27](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2427s) While you were dragging out a
rectangle, you were seeing the rectangle. While you were dragging out a line, you were seeing the
line. It did require that you be in a mode, but that mode was made visible by the tool palette,
which highlighted the one you were in.

And the reaction was a lot of forehead slapping. Duh, of course, right? People gathered around;
maybe 20 people were gathered around looking at this. Yeah, of course. We realized that our dogma
about no modes was making us blind. We were letting the dogma of no modes keep us from designing in
a straightforward fashion. <a id="t-2489"></a>[0:41:29](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2489s) So being in a mode for the graphics creation stroke was the
right way to do it.

## The filer, and Rosing's Rascals

Now, the Lisa desktop manager: we called it the filer, and in the Macintosh we called it the
Finder. It didn't have icons on the desktop, and there was no drag and drop. And we were really
hustling to get out the door. This project was taking too long. At a certain point we were locked
down. We weren't supposed to make any changes to the software, no feature changes: just fix the
damn bugs and get it out the door.

<a id="t-2536"></a>[0:42:16](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2536s) And Dan Keller was working on the desktop manager. He came to me and said, "We have a
problem here. People don't understand this." What we had, we called the twenty questions filer. If
you wanted to move a document from one floppy to another, you'd have to go through this text-only
hierarchical list of choices.

Let me switch over to me for a minute here. Okay, can you see me now? So, you'd have to type in
what disk it was in, what folder it was in, and which document, and that would be the source. And
then you'd do the same thing for the destination. <a id="t-2582"></a>[0:43:02](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2582s) Where did you want to put it?

And Dan said, "We have to do something better than that, something people can understand more
easily." He came to me, and we started a skunkworks project. We got Wayne Rosing, who was the
engineering manager, to give us his blessing to do this even though we were in lockdown. He said,
"But I don't want to demotivate everybody else on the team. I don't want them starting to add new
features. So you guys have to do this at your houses. You still have to do the regular work you've
been doing at Apple, but on your own time, at home, you can do this." So a week and a half later
we came in with a drag-and-drop interface for moving files around.

## Filer ideas

<a id="t-2628"></a>[0:43:48](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2628s) Here were some of the original ideas about it. We said, well, what are the things we need
to deal with? We need to deal with file drawers, and the tray we had, and tools. That's what we
call applications now. I didn't like "application", because it sounded like an application of
paint. I would have called it a software tool, or a software program, but Larry Tesler got the say
on that, so they became apps. A diskette, a folder. Now we finally got the difference between
folder and document: a document was something you wrote on, and a folder was a container that you
put documents into.

## The exploded view

<a id="t-2670"></a>[0:44:30](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2670s) And then one of the first prototypes. This is just made in the graphics editor, so I
didn't write any code for this, but this is in the Lisa graphics editor, which now had a tool
palette. I drew one window here that showed one level of the hierarchy. When you selected this
folder that says Jef Raskin, it says exploded view of folder Jef Raskin. This one below is looking
at the contents of the one above.

It's kind of like what later became, what do they call it, column view? It's kind of one level of
the column view. If you touched something here, that would move to the top, and you'd see more of
what's in there. <a id="t-2718"></a>[0:45:18](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2718s) This was just sketched out in the graphics editor as an idea. I didn't
really make it.

## Icons on the desktop, and the trash can

Here's a graphical diskette directory. We tried, okay, let's put the damn icons on the desktop.
Now, remember this was a black and white display. There were no gray scales, so even the desktop
was a checkerboard of black and white. So it was a little tricky: icons, if they landed on an even
or an odd pixel, would draw differently. So we had to cheat a little and make the icons always go
to an even X plus Y [laughter] when you were dragging one, and actually grid it a little teeny bit,
so they wouldn't go weird when you dragged them around.

I had to add something to QuickDraw, a new primitive, which was an icon. An icon had one pixel map
that was the data, and another pixel map that was the mask, that says what's opaque and what's not
opaque: what's part of this, and what should show through.

<a id="t-2789"></a>[0:46:29](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2789s) And here was my first sketched trash can, which had junk lying on the side. When it had
stuff in it, the lid was ajar, and one version even had animated flies, but that was pretty quickly
sanitized out. We wanted people in an office to use this thing, so we were afraid of offending them
with the animated flies.

So this was the first graphical diskette directory, and the first use of drag and drop on the Lisa.
Everywhere else we hadn't really used drag and drop. So now you could drag a document into that
diskette, or you could shrink that diskette down and drag it somewhere else.

## Double click, and overlapping windows of icons

<a id="t-2838"></a>[0:47:18](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2838s) Here's an example of the hierarchy, and this is where we introduced the double click.
Double click on filer source, and a new window would come out that has the contents of that. And
now we're using overlapping windows here, and can go as deep as we want. We've got icons on the
desktop.

All of this work happened in less than two weeks. And when we brought it in to show, Wayne Rosing
had made t-shirts for each of us that said "Rosing's Rascals". The t-shirts were his way of saying:
I sanctioned this work; don't everybody else get ideas of making big user interface changes.
<a id="t-2885"></a>[0:48:05](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2885s) But we were allowed to make this change. This happened less than six months before the
Lisa shipped. It wasn't going to have drag-and-drop filing; that got added late.

It wasn't until years later that somebody told me, "Oh, by the way, the Xerox Star didn't do drag
and drop." Oh, I didn't know that. [laughter] Sometimes the things you don't know can be
empowering.

## Regions

When we visited Xerox PARC and saw a demo of the Smalltalk system, we saw overlapping windows.
<a id="t-2929"></a>[0:48:49](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2929s) And I think I didn't look carefully enough, because I thought I saw them drawing into a
non-rectangular area. When you have multiple overlapping windows, one window might occlude another,
leaving this part that needs to be drawn into. What they were actually doing was redrawing this
whole rectangle, and then redrawing this whole rectangle, so there was a lot of flickering going
on. But I didn't know that. I guess I didn't pay good enough attention. I thought they were
efficiently drawing into a non-rectangular area, this L-shape here.

<a id="t-2972"></a>[0:49:32](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=2972s) So I figured out how to do that, and it was a hundred times faster than what the SIGGRAPH
Core graphics system could do with polygon clipping. I worked out a new scheme called regions. And
of course there's a story about that: I was in a car accident, bumped my head and got retrograde
amnesia, and Steve Jobs came to the hospital, and the first thing I said was, "Don't worry, I still
remember how regions work."

I worked on the graphics primitives myself. I found I couldn't write code at Apple. There were
people buzzing around talking, and I needed focus. So I wrote my code at home and would bring it in
to show others. I met with other people, but I couldn't actually write code while people were
walking around.

<a id="t-3021"></a>[0:50:21](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3021s) So I was the only one who worked on QuickDraw. And in order to do the overlapping
windows, I ended up having to write the window manager, the event manager and the menu manager,
because the window manager has to work in tandem with the graphics to do the right clipping to
these L-shapes.

**Student:** So the original Lisa and Mac supported output to covered windows while they were
still covered?

**Bill Atkinson:** I can't quite hear your question.

**Student:** <a id="t-3064"></a>[0:51:04](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3064s) Drawing graphics in the windows while they were still covered.

**Bill Atkinson:** Yes, they did, and I did that using the region clipping. I made it so you could
draw into a window behind, that only had a piece of it showing. The apps didn't know about the
other windows, but the graphics primitives would keep the drawing within the visible region of
that window. Each window had what was called a vis region, as well as a clipping region that the
app could use for its own purposes. And QuickDraw would make sure that the app couldn't get out of
its window.

**Student:** <a id="t-3107"></a>[0:51:47](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3107s) Cool.

## Command keys, and Doug Engelbart

**Bill Atkinson:** What else do we have here? We're running out of time. Let me see.

**Brad Myers:** The accelerators. You were going to talk about the key assignments for the menus.

**Bill Atkinson:** Oh, yeah. How did we end up with cut, copy, paste? We have undo, cut, copy,
paste on Z, X, C, V. Initially, we were going to have cut, paste, copy, undo and redo keys on the
keyboard, hard keys. We ended up backing off from that, and we wanted to make them accessible.
<a id="t-3157"></a>[0:52:37](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3157s) At first, all the commands were available only from the pull-down menus.

And I went to visit Doug Engelbart, and he showed me his Augment system. This is a system designed
for professional knowledge workers, and it didn't matter that it took years to learn how to use it.
It gave them power. And he said, "As you're working on this user-friendly system, be careful, in
your desire to make it usable by somebody just walking up to it, to not lock out the power user.
When somebody gets proficient at using this thing, you don't want to slow them down."

As an example, he said, "Look how hard it is to learn to ride a bicycle. <a id="t-3207"></a>[0:53:27](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3207s) But it's worth
it." Bicycles are not beginner-friendly. You crash a lot, and eventually you learn how to keep it
balanced, but it's worth it, because it really amplifies your leg muscles, and you can go much
further than you could go walking.

So with that in mind, I went home, and that night I added the command keys onto the pull-down
menus. When you pulled down a menu, over on the right there were letters you could use. We put a
key on the keyboard, the command key: if you held command down and typed that letter, it would be a
shortcut for that menu item.

How we specifically ended up with ZXCV was that we wanted them on the left hand, because most people
are right-handed, and typically your right hand is on the mouse. <a id="t-3264"></a>[0:54:24](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3264s) Your left thumb could go
on the command key, and the keys that were easy to reach were the ones right next to it: Z, X, C, V.
C was a natural for copy. V looked like an editor's mark for insert here, so that was paste. X was
like a little exit out, that's cut. And command Z we used for undo; it didn't have a mnemonic. Those
four characters were just the easiest ones to reach.

## The command key's symbol

**Student:** Was the command key's glyph on the keyboard at the time?

<a id="t-3306"></a>[0:55:06](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3306s) **Brad Myers:** What was the picture on the keyboard?

**Bill Atkinson:** Yeah, we already had the command key on the keyboard, but it wasn't linked up to
the menus, and we weren't sure exactly how we were going to use it. It actually was an Apple logo.
Later, when we did the Mac, Steve Jobs hated abusing the Apple logo by using it for that function.
So he asked Susan Kare to come up with an icon for command, or feature.

The little cloverleaf, freeway-interchange symbol that she chose came from a Finnish map, where it
was a symbol for an outstanding feature, like maybe there's a statue here, or a park here, something
like that. So she used it for feature. And for a while the Lisa actually had both the Apple and the
cloverleaf on it. That symbol never really worked for me. <a id="t-3372"></a>[0:56:12](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3372s) [laughter]

Software before this would have commands in the text: you'd be typing, and some letter would perform
a function. Having a command key allowed us to separate those out. With the command key down,
whatever you type is trying to perform some function. So we already had the command key there, but
we hooked it up to the pull-down menus by putting the letters over on the right. That way it was in
front of you every time you chose a command by hand; you would see it, and you could learn, oh yeah,
we can use command C [sic] for undo.

## Pictures: QuickDraw recording itself

<a id="t-3423"></a>[0:57:03](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3423s) Let's see what else I have for you. Oh: QuickDraw could draw these different things, and
we didn't have PostScript or anything like that at the time. Today, when an application prints, it
generally images in a structured form to a PostScript file, and later another process reads the
PostScript file and sends it to a printer. We didn't have that.

So we made in QuickDraw a sort of journaling system called pictures. You could say open picture, do
a bunch of drawing, and close picture, and that would make a very compact, logical representation
of the things that were drawn in that picture.

<a id="t-3491"></a>[0:58:11](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3491s) And when an application was asleep, because the Lisa was really slow, and it wasn't really
multitasking like they said it was, it really couldn't draw. But you want to be able to move the
windows around. So each window had a picture associated with it, a structured representation of the
contents of the window, and that allowed us to redraw the contents of the window without waking up
the application. Our process swapping was really slow. If you were to drag a window around and it
didn't redraw for 10 or 15 seconds, that wasn't acceptable. So we had these pictures, and then we
used the pictures also for the printing architecture.

## The print manager, and the buddy system

<a id="t-3536"></a>[0:58:56](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3536s) Oh, here's a funny one. Let me stop sharing here. A little before the Lisa was about to
ship, the engineering manager, Wayne Rosing, got an error message that said "the Lisa print manager
has [unclear] up." He was really upset about that, because it almost went out the door, and he got a
big reprimand from Steve Jobs for that. It instigated a buddy system, where every piece of code had
to be walked through by two people and signed off.

<a id="t-3582"></a>[0:59:42](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3582s) And that was actually the first time that anybody else had really seen the QuickDraw, the
window manager, the event manager and the menu manager code. I had been writing them myself, and I
got somebody else to walk through it with me. I'm pleased to say that the event manager, window
manager and menu manager were handed off to Andy Hertzfeld for the Macintosh ROM, and he recoded
them in assembly, just for size; there were no performance issues there. And I'm very proud that he
didn't have to come back to me with any questions. My code was pretty well documented.

## Questions: testing with spouses

<a id="t-3627"></a>[1:00:27](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3627s) Okay, that's what I have for you on this. Questions? You're all writing software, right?
What kind of questions do you run into? Nobody?

**Student:** I have a question about the spouses. You said you tested on the spouses of the
employees. Did they go through every single version, and get the gist of it as they went through?
Were they the same people, or did you find another group of spouses?

**Bill Atkinson:** We used lots of testers. <a id="t-3678"></a>[1:01:18](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3678s) We'd bring in one subject, run a bunch of tests
on them, and then they were done, and we'd bring in somebody else. You can find out most of what
you're going to find out in the first five testers. You don't need fifty testers to find out that
something doesn't work, right? A lot of what you're going to find, you'll find in the first five.

But what you have to have is the humility to realize that it's not their problem, it's yours. You
wrote the software, and they don't understand it. It's not that they're stupid. It's that you have
misled them. <a id="t-3725"></a>[1:02:05](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3725s) And you have to figure out a way to not mislead them. So yes, we used a lot
of testers, and with each one we'd run different things through, and then let them go. And we tried
to have mostly beginning users, approaching this without a lot of previous experience.

## His biggest joy

**Student:** Sorry, and this is unrelated to the first question, but what was your biggest joy when
you were making those?

**Bill Atkinson:** I was pretty excited when I moved the menus to the top of the screen, and
suddenly it just clicked. Okay, we have the full width, the full height, there's this kinesthetic
reaching over to this place. The pull-down menus moving to the top of the screen: I thought, yeah,
this is going to work.

## Where HyperCard came from

<a id="t-3792"></a>[1:03:12](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3792s) **Student:** I have a question about HyperCard. What was the impetus for that, the
motivation to do that? Because it was kind of an odd thing at the time.

**Bill Atkinson:** <a id="t-3823"></a>[1:03:43](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3823s) How many of you guys have done a psychedelic?

[Four seconds of silence.]

"No hands." [Don remembers Brad Myers saying it; to check by ear.]

**Bill Atkinson:**

In 1985, I swallowed a teeny fleck of gelatin containing a medium dose of LSD. <a id="t-3839"></a>[1:03:59](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3839s) And I spent
most of the night sitting on a concrete park bench outside my home in Los Gatos, California. I gazed
up at a hundred billion galaxies, each with a hundred billion stars, and each star a giant
thermonuclear fusion reaction as powerful as our sun.

And for the first time in my life, I knew deep down inside that we're not alone. I knew that life on
planet Earth is not the only pocket of consciousness in the universe, and likely not the most
advanced. But we still have a role to play in the unfolding drama of creation. It seemed to me that
the universe is in a process of coming alive. Consciousness is blossoming and propagating to
colonize the universe. <a id="t-3882"></a>[1:04:42](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3882s) And life on Earth is one of many bright spots in the cosmic birth
of consciousness.

But the stars are separated by enormous distances of darkness and vacuum, which may hinder
communication between them. <a id="t-3895"></a>[1:04:55](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3895s) I lowered my gaze and saw the street lamps below glowing
brightly, each casting a pool of light, but surrounded by darkness before the next lamp. As above,
so below.

The street lamps reminded me of bodies of knowledge, gems of discovery and understanding, but
separated from each other by distance and different languages. Poets, artists, musicians,
physicists, chemists, biologists, mathematicians and economists all have separate pools of
knowledge, but are hindered from sharing and finding the deeper connections.

<a id="t-3928"></a>[1:05:28](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3928s) My vision distorted by thick eyeglasses, I witnessed the curvature of the Earth's
horizon, and I felt the pull of gravity toward its center, such that every one of us is standing at
the very apex. Each of us stands at the top of planet Earth, and each of us is a leader, or captain,
of the blue marble team.

How could I help? By focusing on the weak link. If I were captain of a soccer team, I'd look for the
weak link and work on it. If the goalie was letting too many through, I would spend extra practice
time with him, and the whole team would prosper. It occurred to me that the weak link for the blue
marble team is wisdom.

<a id="t-3972"></a>[1:06:12](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3972s) Humanity has achieved sufficient technological power to change the course of life and the
entire global ecosystem, but we seem to lack the perspective to choose wisely between alternative
futures. I was young, without much life experience or wisdom myself.

Knowledge, it seemed to me, consists of the how connections between pieces of information: the
cause and effect relationships. How does this action bring about that result? Science is a
systematic attempt to discover the how connections. Wisdom, it seemed to me, was a step further
removed: the bigger perspective of the why connections between pieces of knowledge. Why, for
reasons ethical and aesthetic, should we choose one future over another?

<a id="t-4017"></a>[1:06:57](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4017s) I thought if we could encourage sharing of ideas between different areas of knowledge,
perhaps more of the bigger picture would emerge, and eventually more wisdom might develop. Sort of a
trickle-up theory: information leading to knowledge, leading to wisdom.

<a id="t-4034"></a>[1:07:14](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4034s) This was the underlying inspiration for HyperCard, a multimedia authoring environment that
empowered non-programmers to share ideas, using new interactive media called HyperCard stacks. Each
card in a HyperCard stack included graphics, text, interactive buttons, and links that took you to
another card or stack. Built-in painting tools, drag-and-drop authoring with a library of prefab
buttons and fields, and simple event-based scripting made HyperCard flexible and easy to use.

<a id="t-4066"></a>[1:07:46](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4066s) It took a lot of hard work and a dedicated team to complete this mission. Apple shipped
HyperCard in August 1987 and included it free with every Mac, so any user could create and share
HyperCard stacks. Many creative people expressed their ideas and passions, and several million
interactive HyperCard stacks were created.

<a id="t-4088"></a>[1:08:08](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4088s) HyperCard was a precursor to the first web browser, except chained to a hard drive, before
the World Wide Web. Six years later, Mosaic was introduced, influenced by some of the ideas in
HyperCard, and indirectly by an inspiring LSD experience.

<a id="t-4106"></a>[1:08:26](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4106s) So, honestly, that's where the idea for HyperCard came from. I'm not advocating that every
software designer should go out and take LSD, but it worked for me.

## HyperTalk: readable, and event-based

**Student:** <a id="t-4124"></a>[1:08:44](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4124s) Can you talk about some of the interaction techniques in HyperCard, and the
HyperTalk language, why it was English-like, and pop-up menus?

**Bill Atkinson:** Well, the design goal of the HyperTalk language was to make it readable, not
necessarily writable, but readable to a non-programmer. It was all open source. You got a HyperCard
stack, you could open up a button and see it says "on mouseUp, go to next card." It was designed so
that somebody who wasn't a programmer could look at this, see how they could modify it for their own
needs, tweak it, and write their own.

People think it was object-oriented. I actually think of it as more event-based. <a id="t-4173"></a>[1:09:33](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4173s)
Programmers think if-then-else. But non-programmers think action, reaction. You poke it here, it
does this. You pet the cat, it purrs. You push the cat, it scratches you. [laughter] So instead of
having if-then-else things, we just have buttons that do something when you poke them.

I worked with Dan Winkler on the HyperTalk language. I did most of the specifying, and he did most of
the implementing, which was the harder part. But I wanted it to be so that you could look at it and
sort of get what it did, by looking at it.

## WildCard, and never losing work

<a id="t-4222"></a>[1:10:22](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4222s) HyperCard initially was called WildCard. It was supposed to be like an ace up your sleeve.
You could write software without having to be a programmer, without having to have a compiler,
linker, code generator, all that stuff. It had high-level structures that saved you a lot of work.

<a id="t-4242"></a>[1:10:42](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4242s) When you just dragged and dropped a field there, you could type into the field and close
the stack, and it would stay there. So all of that persistent memory stuff was handled for you. As a
programmer, you would otherwise have to read and write your state out to a disk or something.

In fact, one of the criteria I had is that you should be able to unplug the computer and lose no more
than a few seconds' worth of work. So what I did for that was to always trickle a journal out of
what's happening, and make it transaction-based. Here's the beginning of the transaction, and here's
the end. If you don't see the end, then the beginning didn't happen. So you'll always have a
consistent state. You never have half of an edit operation because the power plug got pulled.

<a id="t-4298"></a>[1:11:38](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4298s) This is partly because HyperCard stacks needed to be big. Somebody puts the Old and New
Testament into a HyperCard stack. Now, we're talking about a small computer that doesn't have that
much RAM; HyperCard did require the 1 MB Mac at that time. I figured out a way, with hint bits and
stuff like that, that you could start at Genesis and search for "Jesus wept", which doesn't occur
until John in the New Testament, and it would find it in 8 seconds on that slow computer.

One of the mistakes we made in the Lisa was opening a document, doing editing, hoping the computer
doesn't crash, and then saving the document. How many times have you heard somebody say, "Oh, I did
all this work and I forgot to save it"? That's just a mistake. It should not have been done that way.
It should have been done as a journal: as you make operations, it's trickling edits out to an edit
file. At some point you may want to consolidate, and say, well, call that a version.

This notion of opening a document into RAM, editing it there, and saving it out to disk later wasn't
practical for something that could be huge. HyperCard stacks had 32-bit addressing. They could have
been 4 GB big, and nobody had 4 GB of RAM back in those days.

## Why it's called HyperCard

<a id="t-4397"></a>[1:13:17](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4397s) HyperCard was intended to be called WildCard. But unfortunately, Apple was in a lawsuit
with a company that made a card that went into the Apple II and defeated copy protection. It did
nibble-to-nibble copying, and Apple really had to fight that, because all the software writers for
the Apple II wouldn't be able to sell their software: they'd sell one copy, and then somebody would
pirate it. So to get the name WildCard, they would have had to settle that lawsuit, and they were not
willing to. So Chris Espinosa named it HyperCard, because of the feature of linking from one card to
another, like Ted Nelson's hypertext.

## The whole screen, and Myst

<a id="t-4442"></a>[1:14:02](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4442s) What were your other questions?

**Student:** I just wanted to ask about the way it refills the same screen instead of popping up new
windows. So it was really useful for prototyping, or pretending to animate, things like that.

**Bill Atkinson:** I wanted the app to have full access to the whole screen. There were even visual
effects for transitions. You could say "visual effect", and then "go to this card", and it would image
the new screen off screen and then dissolve it on, if that was the effect, or venetian-blind it on;
there was a whole list of them.

So people used it for things that didn't look like programs. They used it also for prototyping. One
of my favorite stacks that came out fairly early was Myst, that Robyn and Rand Miller made using
HyperCard. It was an adventure game where you could travel around. And again, adventure is a matter
of: you click here, it goes there. You click there, it goes there.

## Tools to empower creative people

<a id="t-4515"></a>[1:15:15](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4515s) So I think HyperCard was successful in enabling passionate people to express themselves. I
always thought it was easier to give programming ability to someone with a passion than to take a
programmer and try to instill passion. Somebody's got a lifelong interest in classical music: if you
can empower them to express it in an interactive form, you'll get something bursting forth that that
person wasn't empowered to do before.

I would say that of the twelve years I spent at Apple Computer, what I did was make tools to empower
creative people. That's really a summary of what I was trying to do: empower creative people to
express themselves, <a id="t-4571"></a>[1:16:11](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4571s) whether it's MacPaint or HyperCard.

Now, many years later, I do PhotoCard. I print and mail custom postcards for people, so they can
express their relationship in a way that endures. The postcard on the fridge has an ongoing presence.

## Susan Kare

**Brad Myers:** One more question?

**Student:** I'm really interested in the first generation of Apple icons. How was your collaboration
with Susan Kare on creating the icons?

<a id="t-4615"></a>[1:16:55](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4615s) **Bill Atkinson:** Did you hear?

**Brad Myers:** Something about the first generation of icons, and about collaborating with Susan
Kare.

**Bill Atkinson:** Susan Kare was very gifted. It was a pleasure working with her. She could take a
little 32 by 32 pixel icon and actually express something in it. When I was working on MacPaint, she
was particularly valuable, because I would give her early versions and then just watch her work. Not
direct her, not ask her questions, but just watch and see how she used it. And I'd realize, oh, this
thing and this thing and this thing are really subsets of that. What she needs is FatBits.

So I liked working with her. She's a very creative person, and the Mac team was lucky to have her. I
like the icon of me that she made. I had a mustache back then, and a little more hair than I do now,
and she managed to make a little 32 by 32 pixel icon that is actually recognizable as me.

## A wooden iPhone, and General Magic

<a id="t-4690"></a>[1:18:10](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4690s) When the first iPhone came out, it was announced long before it was available. So I made a
little wooden prototype of it and carried it in my pocket all the time. I wanted the kinesthetic feel
of what it would be like to have the internet in my pocket. And that's actually what made me decide
I wanted to do PhotoCard, the postcard app.

Having the internet in your pocket: it's like the value of a phone isn't the receiver. <a id="t-4732"></a>[1:18:52](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4732s) It's
the network. It's the people on the other end that you can be in touch with.

With the iPhone, one of the things I felt was: finally, right? I left Apple after twelve years and
co-founded a company called General Magic. We wanted to make personal communicators, intimate devices
that would be with you all the time. Apple was making computers, and they weren't interested in
making consumer electronic devices. They wished us well and spun us out. We wanted to do something
smaller, that would be in your pocket and with you all the time.

And we failed. The components were too expensive. There wasn't good capacitive touch sensing, that
you could do a gentle swipe on. And the meteoric rise of the internet drew the attention away from
it; all our partners went to work on the internet, and they were right to do so. I think we were just
ahead of our time.

<a id="t-4797"></a>[1:19:57](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=4797s) I'm pleased to see that some of the ideas that we had bore fruit in the long run, and that's
really what I saw in the first iPhone: hey, somebody's finally done the personal communicator.

**Brad Myers:** Okay, we have to give up the room, because another class is coming. Thanks very much.

**Bill Atkinson:** Thank you. Bye-bye.

## Notes

- Dan Keller, who worked on the desktop manager and came to Bill with the filer problem, was then Dan
  Smith; the Lisa's credits list the Desktop Manager as Dan Smith, Frank Ludolph and Bill Atkinson
  ([Rosing's Rascals](https://guidebookgallery.org/articles/rosingsrascals)).
- "Command C for undo" at 0:56:12 is as he said it; he meant command Z.
- The Lisa's pixels, the command key's cloverleaf, and the other stories here are as Bill told them.
