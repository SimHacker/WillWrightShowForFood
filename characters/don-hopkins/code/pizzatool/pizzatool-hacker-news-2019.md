# PizzaTool on Hacker News, 2019

In October 2019 somebody posted a 1994 LA Times story, [On-Line Pizza Idea Is Clever but Only Half-Baked](https://www.latimes.com/archives/la-xpm-1994-08-25-fi-31168-story.html), to Hacker News, and [adrianmonk](https://news.ycombinator.com/item?id=21381226) replied that Sun had PizzaTool in 1990. Don joined in, with the transcript of a demo he'd given of it.

[The story](the-story-of-pizzatool.md) · [The mail](pizzatool-mail.md) · [The source](pizzatool.txt) · [Run PizzaTool in your browser](https://hyperties.org/machine/systems/news-workstation/pizzatool/)

## The demo at the Exploratorium

*[Don Hopkins](https://news.ycombinator.com/item?id=21383697), October 29, 2019*

PizzaTool (which I wrote in 1990 and shipped with Solaris 2.0) not only let you interactively design your own pizza, and create and name your own custom pizza styles, and order them via Sun's Email=>FAX server, but it also drew an image of the pizza (with PostScript), which you could then spin to "cook" it by repeatedly rotating the pixels to make it look like it cooked and melted the cheese.

The Story of Sun Microsystems PizzaTool:
How I accidentally ordered my first pizza over the internet.

https://medium.com/@donhopkins/the-story-of-sun-microsystems-pizzatool-2a7992b4c797

PostScript PizzaTool source code:

https://www.donhopkins.com/home/archive/NeWS/pizzatool.txt

You could also drag and drop images into your pizza! Here's a video and transcript of a demo I gave at the Exploratorium (which explains all the kids screaming in the background).

https://www.youtube.com/watch?v=avJnpDKHxPY&t=21m43s

https://medium.com/@donhopkins/hyperlook-simcity-demo-transcript-17f627eab14a#90b4

> So this is PizzaTool and RasterRap, and these are written in The NeWS Toolkit, not HyperLook. But HyperLook is layered on top of The NeWS Toolkit, or sort of on top and in between The NeWS Toolkit. But this is pure TNT.
>
> Now these are, umm. PizzaTool: I’ll do PizzaTool first.
>
> PizzaTool lets you order pizzas with a GUI. And we can select which pizza parlor. Tony & Alba’s is the nice one in Mountain View. They support ordering pizzas via FAX.
>
> Now you can write you name, and your phone, and all this, and you can have a “Take and Bake” or “Please Deliver”.
> You say Please Deliver: “They probably won’t deliver unless you make it worth their while by ordering lots of pizzas!”
> It gives you those “affordances”, I mean, *ahem*, right, I was trying to work that word in.
>
> So ok, hit Toppings, you get this lovely topping dialog. And you can pop up a menu of common pizza styles, pinning it in the Open Look tradition. And, you know, it sets up the check boxes for you. And then you can add other toppings.
>
> And then see, when you’ve added a bunch of things, it actually changes your category of pizza. I might get, like, it will flip to “Everything” pretty soon or something.
>
> Well anyway, yeah, let’s do “Cheese”, and then if I were to add all these crazy things, it will realize that it can actually get a better deal by upgrading me to an “All Meat Combo” with 10 extra toppings.
>
> It’s your little “pizza guide”, you know.
>
> And once you’ve selected all your toppings, and how big you want your pizza, you hit “Preview”, so that you can make sure that this is the pizza you really want.
>
> And then it just does this, makes a little window, see this is a neat window here. It’s cut out, so that your pizza is just floating within the frame.
>
> And now, whoop, ok. And then you can add more toppings, and it forks off a lightweight PostScript to sprinkle toppings. And it’s totally object oriented, I swear.
>
> Now that you have a preview, and you want to see what it’s like when you cook it, you can just use direct manipulation, and just sort of spin it around with the mouse, and then let it go.
>
> That actually has a pretty good effect of cooking the toppings, because you get all this nice noise from the rotation, you know. It’s just… It’s all written in PostScript.
>
> “Camera person is now laughing!”
>
> (Camera lurches around violently!)
>
> You know, and then you got your pizza right the way you want it, and then you can hit “Order”.
>
> It goes “Do you really want to order a pizza from Tony & Alba’s? This will cost real money and make you want to drink beer!” Then you say “Yes!”
>
> And then, you know, when you’re on the right network and everything, what it does, it faxes the order there, and…
> Oh! “Yer pizza is being held hostage until ya payz off yer tab, chump! Yer tab’s presently $1212.64.”
>
> I guess Sun hasn’t been paying off my account since I left. Oh well…
>
> Umm, yes, right. So, now, this has, PizzaTool has some other useful features. You can, go into pizza authoring mode, and edit your pizza toppings.
>
> Or, you know, say you have a favorite kind of pizza, you can just make a new style, “Don’s Fave”, and save, and say, “New Style”. It just adds it there, dynamically updates, so — this is basically a test that I made for the — you know, and it copies its state onto — you know, so, this is a test I made for the toolkit that used every bit of the toolkit that’s possible, and is as dynamic as it could be.
>
> Anyway, the other thing we had to test was drag and drop.
>
> Now there’s this other program here, it’s RasterRap, and it allows you to drag this image and drop it into that, or you can drag it from here and drop it into the other. So these guys will talk to each other through drag and drop, and give you the lovely feedback.
>
> And then you can also — PizzaTool also supports drag and drop. So BLOOP! You can put a little Mona Lisa in your pizza, and then spin her, and put some bell peppers down, and maybe some turkey.
>
> (Camera person laughs and shakes camera.)
>
> This is all in the name of progress! Ha ha ha!
>
> (Confused muttering in the background!)
>
> Oh, and if you make the pizza small, it goes really fast!
>
> So once you’re done doing all this crazy stuff, you can wash it out.
>
> By, see, we have this nice beautiful painting of a wave here, put the wave in there, and go whooooosh.
>
> What’s really neat is when you make it spin really fast, really really fast — we’ll put the butterfly in for that for that — you go BOOM! Well now, that’s not fast. Boom.
>
> Yeah, ok. Ahh, oh yeah, you get these really great —I can’t really explain it very easily, but let’s add some artichoke hearts. (chuckle)
>
> Yeah, so, yeah, mathematical imprecision, or something like that.
>
> This is just sort of a food processor.
>
> I left it spinning over Christmas to see what happens and it was really a mess when I came back.
>
> Ok, well any way, that’s just what PizzaTool does.

## The thread

### adrianmonk

[2019-10-28](https://news.ycombinator.com/item?id=21381226)

Sun Microsystems had pizzatool in 1990:

https://medium.com/@donhopkins/the-story-of-sun-microsystems-pizzatool-2a7992b4c797

### wil421

[2019-10-28](https://news.ycombinator.com/item?id=21381289)

Wow looks like a sys admin made that UI. I knew a brilliant sys admin who loved Solaris and still had it running under his desk. All the forms he designed were way too busy and all over the place. More options than anyone could possibly use.

### whatusername

[2019-10-28](https://news.ycombinator.com/item?id=21381398)

to be fair -- that UI is literally designed to be an example of all the different forms options that were possible.  So that was kindof the point.

"It’s a programming example for The NeWS Toolkit, and it tests out and shows how to use all the different widgets, dialogs, drag and drop, lightweight threading, and PostScript drawing."

### Don Hopkins

[2019-10-29](https://news.ycombinator.com/item?id=21383774)

That's right! Here's the source code, with meticulous comments explaining how it works, since it was meant to serve as a programming example to help people learn how to use TNT / OOP / NeWS / PostScript.

https://www.donhopkins.com/home/archive/NeWS/pizzatool.txt

I even wrote a manual entry (it shipped with Solaris 2.0, so documentation was required):

https://www.donhopkins.com/home/archive/NeWS/pizzatool.6.txt

I just posted more here:

https://news.ycombinator.com/item?id=21383697

PizzaTool was written in Sun's "NeWS" dialect of PostScript (which James Gosling made after Emacs but before Java), which it has all kinds of extensions for multiple drawing surfaces (canvases), events, light weight threads, networking, object oriented programming, etc.

So for example PizzaTool would fork off a light weight thread to handle spinning the pizza, and another one to draw toppings, and the user interface had its own thread of course. So the user interface would not freeze up while it drew toppings and spun the pizza, all at the same time!

https://en.wikipedia.org/wiki/NeWS

>NeWS was architecturally similar to what is now called AJAX, except that NeWS coherently:

> \- used PostScript code instead of JavaScript for programming.

> \- used PostScript graphics instead of DHTML and CSS for rendering.

> \- used PostScript data instead of XML and JSON for data representation.

### weare138

[2019-10-28](https://news.ycombinator.com/item?id=21381850)

To be fair, most software from that era looked like that. For added old school fun, most of them were terminal apps that didn't support a mouse.

### semiotagonal

[2019-10-28](https://news.ycombinator.com/item?id=21382811)

I don't know how anyone could maintain their appetite for what they were ordering while looking at that toothpaste-green and tomato-crème color scheme.

### Don Hopkins

[2019-10-29](https://news.ycombinator.com/item?id=21383906)

I thought of it as "minty fresh"!

At least it wasn't as bad as TCL/Tk's original default "Bisque" (aka "Ousterhour Beige" aka "Baby Diarrhea Gamut") color scheme. ;)

https://news.ycombinator.com/item?id=17173197

https://wiki.tcl-lang.org/page/tk_bisque

The "bisque is beautiful" slogan first appeared on a T-shirt
 in 1995.

http://www.nyx.net/~tpoindex/tcl-wear/bisque.html

### Don Hopkins

[2019-10-29](https://news.ycombinator.com/item?id=21383828)

If you thought PizzaTool looked like a 747 cockpit, you should have seen "XBugTool", which was originally an insanely complicated SunView application called "BugTool" that was run through an AWK script to convert it to XView, and the "monkey on the back of all Sun engineers" that we were required to use to report bugs.

It had dynamically reconfiguring scrolling sub-panels of widgets inside of other dynamically reconfiguring scrolling panels of widgets, that would dynamically reconfigure, flicker, and repaint the screen madly, whenever you picked items from menus or just looked at it funny!

Just don't DARE to use XBugTool to report a bug against itself, as I foolishly tried to do once, after I teased its scrolling lists, and it got angry and froze my mouse, stole my input focus, and would not give it back. I was trapped in XBugTool and could not get out, so I wrote a desperate cry for help as Sun Bug ID #1059974.

http://www.art.net/~hopkins/Don/unix-haters/x-windows/xbugtool.html

[Sun bug 1059974, in full](../../sources/xbugtool-bug-1059974.md)

### rini17

[2019-10-29](https://news.ycombinator.com/item?id=21385574)

Is there a screenshot of xbugtool (or video but that's prolly asking too much)? Google did not find anything.

### Don Hopkins

[2019-10-29](https://news.ycombinator.com/item?id=21386705)

I regret never making a screen snapshot myself, so probably not. I fear that Oracle is keeping XBugTool in reserve as kind of a doomsday weapon to deploy on unsuspecting customers they suspect of disloyalty, to prevent them from ever filing bugs against any Oracle software.

One thing I did keep a screen snapshot of was of how XCalc loses its shit after you resize it a bunch of times.

http://www.art.net/~hopkins/Don/unix-haters/x-windows/XCalc.gif

### kalleboo

[2019-10-29](https://news.ycombinator.com/item?id=21383475)

I remember there was a HyperCard stack that did this as well, that must have been the early 90's.

### glandium

[2019-10-29](https://news.ycombinator.com/item?id=21383833)

OT, but that got me on memory lane to Pizza Tycoon. https://archive.org/details/msdos_Pizza_Tycoon_1994

### tom_mellior

[2019-10-29](https://news.ycombinator.com/item?id=21385814)

That article really tries to drive home the message that the author ordered pizza over the Internet, but all I can see for the actual ordering process was *sending a fax*, which... is not the Internet.
