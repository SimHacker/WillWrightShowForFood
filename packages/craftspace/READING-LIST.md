# Your reading list, and the bouncer at the door

Any thing in any space can go onto your reading list, and the list feeds your own reading room. The
[Reading Room](../cabinet/guides/reading-room.md) is where the posts live as a CraftSpace; yours is
the same kind of space, holding what you've saved. None of this is built yet.

## Always with you

The reading list follows you around, like the inventory in an adventure game, so it's always there,
whatever space you're in. Throw anything interesting into it: a polaroid, a talk, a stack, a post, a
cat. It takes one move, from a thing's pie or by dropping the thing on the list.

The list is itself a thing, or a magnet, in whatever space you're in: drop something on it to keep
it, or let it pull what matches. Like any thing it can be moved, copied, given away, or put in a kit
([KITS.md](KITS.md#collectors-are-things-too)).

## Straight in, or wait in the hall

A thing you throw in can plop into your reading room right away, somewhere sensible, pulled by the
magnets it matches. Or it can queue up in the hallway outside, for you to curate: tell it to go away,
or let it in and tell it where to go. The hallway is a queue in the sense of
[SPIKES.md](SPIKES.md#spikes-as-logistics): an input spike outside the door, things waiting on it in
order.

## The bouncer

You can curate the hallway yourself, or have a bouncer do it: an agent that lets things in or turns
them away, and puts each where it belongs. It follows CraftSpace's rule, an interface to agency, not
interfaces instead of agents ([README.md](README.md#what-the-lineage-teaches-craftspace),
[An interface to agency](https://github.com/SimHacker/moollm/blob/main/designs/INTERFACE-TO-AGENCY.md)):

- Everything the bouncer does, you can do with the same commands, and everything you do it can learn
  from. You train it by doing the job yourself while it watches, the way a journal records a session.
- It works in the open. You see each thing it lets in or turns away, and where it puts it.
- You can take over at any time, undo what it did, and hand the door back when you like.

## What a saved thing remembers

A thing on your list is saved with the state you saw it in, the way a page of the family album holds
the whole setup of the space ([BLENDING.md](BLENDING.md#the-family-album)): where you were in it,
what was open, the magnets around it, what you'd popped up beside it. Open it from the list and you
are back where you were. So the list is your curated history of documents, each placed in the
interface state you found it in.

Sites made for deep reading, like [gwern.net](https://gwern.net/) with its popups of links inside
links, remember how you like to view them: dark or light, which features on. What they don't keep is
this: a reading list of your own, with each document where you left it and the trail of what you
opened from it. That is the piece this design adds, and it could serve sites like that one as well
as CraftSpace.

## Steps

1. A reading list that follows you between spaces, and a move to add any thing to it.
2. Your own reading room, with things placed by the magnets they match.
3. The hallway: a queue outside the door, and let in, send away, and put there.
4. A bouncer agent, trained from your own curating, working in the open, and yours to take over.

The other designs for CraftSpace are listed in [README.md](README.md#designs-for-what-comes-next).
