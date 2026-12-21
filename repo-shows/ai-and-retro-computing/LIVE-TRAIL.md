# The overlay and the live trail: a Repo Show alongside another show

Status: design. Builds on the Machine Room's snapshots, its catalog, and the room server
(`apps/rooms`), which today only introduces browsers to one another for multi-player machines.

## The show, as a class

1. **A week before.** The show's own cartridge is published with a base snapshot: the machine,
   the software, and the state the show starts from. It is announced with the show, so anyone can
   open it, play with it and come with questions.
2. **Show and tell.** During the show, a panelist starts from that base snapshot, sets something
   up in their emulator while everyone watches, and explains it.
3. **Hand it out.** The panelist publishes a snapshot of their machine as it is now. It goes to
   our snapshot store, and its link goes out on the show's channel and in the chat. Every viewer
   who has said yes loads it at once into the machine they are running; a link opened from the
   chat starts a new one in that state. The whole class has the same machine in front of them.
4. **Questions and answers**, about the machine everyone now has.
5. **Play.** Viewers try things on their own copies, and make something of their own.
6. **Everyone's show and tell.** A viewer publishes their own snapshot and shows it; the hosts
   can put it on the trail for everyone. Anyone can run a show of their own the same way.

**Trusted links, loaded only with consent.** A running machine loads a snapshot by itself only
when the viewer has turned that on, only from the show's channel, and only from the hosts (and,
later, people the hosts have granted it to). Links anyone else posts are links to click.
Loading one replaces what the viewer was doing, so the page keeps their current state as a
snapshot of their own first, to go back to.

**What is needed for it, and when.** The first show needs only the hosts to publish: the show's
cartridge in the catalog (which already holds snapshots fetched by hash), an upload to the
snapshot store with a host key, snapshot links any browser can open, the show channel in the room
server, and the consent switch. Viewers publishing their own snapshots needs sign-in and
storage ([../../server/ACCOUNTS-AND-LIBRARY.md](../../server/ACCOUNTS-AND-LIBRARY.md)), and
comes after.

## The overlay

A page on our site plays the other show's video in YouTube's own player (its embed and player
API, so the video is never copied and its views count as theirs), with the Machine Room beside it
and an event stream between them, like a chat column:

- **The video**: the live stream during a broadcast, the recording afterwards.
- **The event stream**: the trail's stops (below), each shown when the video reaches its time,
  with a link that loads the machine in that state. Seeking the video moves the stream with it;
  pausing the video pauses it.
- **The emulator**: beside the video. With **Open all** on (the default), each stop opens there
  as the video reaches it, so a viewer can just watch both; with it off, the stream is a list of
  links to click. Taking over a machine pauses nothing: the video plays on, and the next stop
  waits until the viewer has finished with this one, or opens in a new pane, as they choose.

The same stream is posted to the show's own chat as plain links, where the hosts allow it, so
people watching on YouTube see the links without leaving.

**By agreement.** A Repo Show runs alongside another show only with its hosts' agreement, asked
for and explained beforehand: what the overlay is, that it embeds their video rather than copying
it, what goes in their chat and who posts it. The page says whose show it is, links to it, and
says the overlay is ours.

## Watching from inside the Machine Room

The other way round: the show plays in a panel of the Machine Room, and the Machine Room answers
the show. A viewer opens a machine page, puts the live stream in the viewer panel (the viewer
already plays YouTube, `/live/` addresses included), and watches with sound and picture while the
machine beside it, or the machines it opens, follow what the show is talking about.

The panel listens for load events and acts on them: a stop arrives, and the machine it names
loads the state it names, in this page or in a new pane, as the viewer chooses (the same Open all
switch as the overlay). The events come on either of two channels:

- **Our own channel** (the room server's show channel, below): the primary one, fast and ours,
  with nothing to parse.
- **The show's YouTube chat**, where the hosts agree: a host posts a Machine Room link in the
  chat, and it becomes a stop. Our server reads the live chat once, through the YouTube Data API,
  and passes the stops on over our channel; viewers' pages never poll YouTube themselves (the API
  is metered per key, so one reader serves everyone). Only messages from the chat's owner and its
  moderators (the API marks both) become stops, so nobody else can make every viewer's machine
  load something; other people's links show as links to click, nothing more.

The panel can also show the show's chat itself, beside the stream, in YouTube's own chat embed,
so a viewer can watch, listen, read the chat and run the machines without leaving the page.

## What it is for

During a live panel, the hosts show machines: a PDP-7 drawing on its 340, Little Computer People
on an Apple ][, SimCity on a NeWS workstation. Everyone watching can run the same machine in their
own browser, in the same state, at the same moment, and try it while the panel talks about it.
Afterwards, the trail of everything shown stays up as a page of links: each one opens that
machine in the state it was shown, and the recording at the moment it was shown.

Every viewer runs their own copy. What is shared is where to go and what state to start from, not
the screen, so a thousand viewers cost the server a thousand small messages, not a thousand video
streams, and every viewer can do what they like with their copy.

## A stop on the trail

Each machine shown is a stop:

```yaml
- at: 00:14:30          # time into the broadcast
  title: PIXIE draws a flip-flop
  open: /machine/applications/pixie-symelec/
  snapshot: sha1:3f2a…  # optional: the state to start from, in the snapshot store
  note: The light pen picks a part from the radial menu.
  by: Don Hopkins
```

`open` is any Machine Room page; `snapshot`, when there is one, is a saved state on our snapshot
store, addressed by its hash, so the link always opens exactly that state. A stop with no
snapshot opens the machine as it boots.

## During the broadcast

- **Viewers** open the show's page (`hyperties.org/shows/<show>/`, also given as a short link on
  screen and in the chat). It lists the stops so far, newest first, each with Open and Open
  beside. With **Follow** on, each new stop opens by itself in the viewer beside the page, so a
  viewer who is just watching keeps up without clicking.
- **Hosts** have a console on the same page, unlocked by a host key: put the current machine on
  the trail with one action. On a machine page, "Share to the show" saves a snapshot, uploads it
  to the snapshot store, and adds the stop, with the time filled in.
- **Viewers can suggest a stop**: a snapshot of something they found, sent to the hosts, who can
  put it on the trail or not. Nothing a viewer sends appears to others until a host accepts it.
- **Multi-player machines** (SimCity on two screens, the network of SPARCstations) already join
  through the room server; a stop can name a room, and Open joins it.

## After the broadcast

The trail is written to the show's `trail.yml` and committed, so it is part of the repository
like the rest of the show. Each stop's `at` is turned into a link into the recording
(`&t=870s`), and its page shows the recording and the machine side by side: watch the moment,
then run it.

## How it works

- **The snapshot store**: the same place the catalog's snapshots are kept (our own server and
  cloud storage, never a third-party archive). An upload is content-addressed (its SHA-1), so the
  same state uploaded twice is stored once, and a link can't be changed after it is given out.
  Only hosts upload; viewers' suggestions are held until accepted.
- **The broadcast channel**: the room server gains a channel per show. Hosts post stops; the
  server keeps the show's trail in memory (and in Postgres, so a restart keeps it) and sends each
  new stop to every page following the show. A page that joins late gets the trail so far.
- **Loading a snapshot by link** (built): `?snapshot=sha1:<hash>` on a machine page fetches the
  snapshot from the store, checks its hash, and loads it once the machine runs. Until hosts can
  upload from the page, `packages/cabinet/scripts/snapshot-share.mjs` puts one there and prints its
  link.
- **No accounts for viewers.** Following needs nothing; suggesting a stop asks for a name to show
  the hosts, and nothing more.

## Open questions

- Whether the hosts want stops posted in their chat, or only on our channel with one pinned link
  in the chat to the overlay.

- How the host key is issued and kept: per show, set by Don, stored on the server.
- Whether viewers' suggestions should be visible to other viewers once accepted, with their
  names.
- How long uploaded snapshots are kept when they are not on any committed trail.
