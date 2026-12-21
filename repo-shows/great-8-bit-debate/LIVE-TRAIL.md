# The live trail: using the Machine Room together during a broadcast

Status: design. Builds on the Machine Room's snapshots, its catalog, and the room server
(`apps/rooms`), which today only introduces browsers to one another for multi-player machines.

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
- **Loading a snapshot by link**: `?snapshot=sha1:<hash>` on a machine page fetches the snapshot
  from the store, checks its hash, and loads it once the machine runs, as `?snapshot=` loads one
  from the visitor's own shelf today.
- **No accounts for viewers.** Following needs nothing; suggesting a stop asks for a name to show
  the hosts, and nothing more.

## Open questions

- How the host key is issued and kept: per show, set by Don, stored on the server.
- Whether viewers' suggestions should be visible to other viewers once accepted, with their
  names.
- How long uploaded snapshots are kept when they are not on any committed trail.
