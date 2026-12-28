# Accounts and the library

Plan for two things the server does not do yet: people signing in with roles, and storage on the
data disk holding a library of cartridges, snapshots and save files that people can browse,
check out and add to. It is the server
for the machine room demos now and for the Soul City community later, where Sims players publish
save files and family albums as The Sims Exchange let them.

Markers: **[decided]**, **[proposed]**, **[open]**.

## Principles [decided] (Don, 21 December 2026)

- **No sign-in for anything safe to do anonymously.** Browsing, reading, running any machine,
  playing, following a show, saving snapshots in your own browser, and downloading anything that
  is published (the library, a show's snapshots, your own snapshots from your browser) need no
  account. Published things are read-only to anyone who isn't their owner.
- **Your data is yours.** What you make is kept in your own browser until you choose to put it
  on the server, and on the server it belongs to you: you can download all of it, at any time,
  in plain files, and delete it. Nothing of yours is shared without your consent, and the site
  says plainly what is kept and who can see it.
- **Sign up at the moment you need to, without losing anything.** When you do something that
  needs an account (publishing a snapshot, joining a game that asks for one, keeping files on the
  server), the page offers sign-up or sign-in there and then, and what you were doing carries on
  afterwards: the snapshot you were about to publish is still there, now in your account.
- **Once signed in, capabilities are granted, not assumed.** A new account can keep and share its
  own things. Anything more (hosting rooms, publishing to a show, moderating) is a role or a
  grant, given deliberately, each one narrow, and visible to the person holding it.

## Where it stands

| Piece | Today |
|---|---|
| Sign-in | `apps/ties/src/lib/server/auth.js`: username and bcrypt password, sessions in the `hyperties` database (`db/init/001_auth.sql`). `/api/auth/login`, `logout`, `session`. No roles, no page links to it, no login page. |
| Disk packs | `/data/releases/hyperties/packs/{its,tops10,sparc}`, linked into every release, served by Caddy at `/packs/`. Put there from a laptop by `sparc-packs-upload.sh` over `gcloud compute ssh`. |
| Catalog | Compiled in: `apps/ties/src/lib/catalog.js` globs the catalog's tree of rooms, `packages/cabinet/machine-room/`, at build time. A new snapshot on the server shows on the page only after a rebuild. |
| Snapshots in the page | `SnapshotsPanel.svelte`: save, load, rename, delete, download as a zip and load a zip, all in the browser's own storage (OPFS). Nothing goes to the server. |
| The disk | `wwsff-data`, 100 GB, daily GCP snapshots kept 14 days ([README.md](README.md#snapshots)). |

## Storage, and the library in it [proposed]

`/data` is the instance's data disk, and each service has its own directory there
(`/data/postgres`, `/data/caddy`, `/data/releases`, `/data/hyperties/cache`). The site's is its
**storage root**, `STORAGE_ROOT`, `/data/hyperties/storage` for hyperties.org. Another site on
the same disk has its own, under its own name. Nothing is written into `/data` itself.

Storage is everything the site keeps that is not code: the single source of truth, backed up by
the disk's daily snapshot. The app is code only (the emulators, their wasm, the site's own
pictures and sounds), so a deploy never touches storage, and adding a cartridge never needs a
deploy.

**The library** is one directory in storage: what people browse and check out. It holds three
kinds of thing, each a flat set by unique id, referring to each other by id and never nested in
each other ([CARTRIDGES.md](../packages/cabinet/CARTRIDGES.md#3a-branching-from-a-running-machine-proposed)):

- **Cartridges**: what runs. A cartridge inherits from others by id, and its snapshots and
  recordings live inside it, since they only make sense on it.
- **Disk images**: what cartridges run on, shared by any number of them.
- **Lists**: what people browse. A category, a "top ten", a guide's tour. A list holds
  **items**, each a light reference to a cartridge that can give it a better title, description
  or tags for that list. One cartridge is in as many lists as point at it.

Checking a cartridge out means running it in the page, downloading it, or branching your own from
it. The rest of storage is what the site needs beside the library: people's own things, uploads
on their way in, things deleted and not yet gone.

```
$STORAGE_ROOT/                       (/data/hyperties/storage)
  storages.yml                       where storage can be served from
  library/                           read by anyone; a git repository
    index.json                       generated: every cartridge, disk, list and file record
    cartridges/<id>/
      cartridge.yml                  what it runs, its parents, its start
      FILES.yml                      its files' records
      snapshots/<slug>.zip           its own saved runs; a branch is seeded with one
      recordings/<slug>.yml          programs of steps, each with the snapshot it ran on (CARTRIDGES.md §3a)
      README.md  picture.png ...     its own files
    disks/<id>/
      disk.yml                       machine, size, what is installed, the disk it was made from
      FILES.yml
      sd0.img
    lists/machine/                   the Machine Room's lists, served at /machine/
      LIST.yml                       the root: title, description, featured items
      games/LIST.yml                 a category: its items, in order
      machines/sparcstation/LIST.yml a category that is a query on tags
    lists/soul-city/                 the Soul City exchange's lists
  users/<user-id>/                   the owner and admins only
    cartridges/<id>/                 their own branches, snapshots inside
    disks/<id>/                      their own disk images
    lists/                           their own lists: favorites, a tour to share
    views/<cartridge>/<slug>.yml     saved view configurations (CARTRIDGES.md §6b)
    exchange/                        Sims save files and albums before they are published
  incoming/                          uploads being written and checked, then moved into place
  trash/                             deleted files, kept 30 days
```

An item names its cartridge by id and its URL is the list's path plus the item's slug, so
`/machine/games/zork` is the item `zork` in `lists/machine/games/LIST.yml`, pointing at
`cartridges/its-zork`. A library id is unique across the library; a person's own are unique
under their name (`don/nemacs-pie-menus`), so publishing one into the library is a rename the
person agrees to. A new service that needs its own state gets its own directory beside `users/`.

A disk image a person makes is usually a copy-on-write layer over a shared one: the blocks they
wrote, over the library disk it was made from, as the page's write log is now
(`sparc-overlay.js`). It costs what they changed, not the whole disk.

**Files are never rewritten.** A snapshot, recording or disk image, once written, stays as it
is; saving again writes a new file and updates the `start` or version that names it. References
between cartridges and disks carry the sha1 they mean, so a reference to bytes that changed is
seen, not followed. The server keeps one copy of identical bytes (hard links within the storage
root, by sha1), so a cartridge holding its own copy of a snapshot costs no space for the copy.
Old versions are kept while anything names them, then go to `trash/`.

What moves out of the app and the releases:

| Now | Moves to |
|---|---|
| The rooms of `packages/cabinet/machine-room/`, compiled in by `catalog.js` | each split into a cartridge (`cartridges/<id>/`) and an item in the list at its path; `also:` becomes more items; `folders:` become lists |
| `packages/cabinet/disks/apple2` (45 MB of disks and ROMs, bundled by Vite), `DISKS.yml`, `APPS.yml` | each disk under `disks/<id>/`; each Apple app a cartridge naming its disks |
| `/data/releases/hyperties/packs/{its,tops10,sparc}` | each disk under `disks/<id>/`; each snapshot in its cartridge's `snapshots/` |
| `sparcstation/recipes/*.yml` that save snapshots | each a cartridge's recording, from its parent's snapshot |
| Snapshots saved only in the browser | the person's own cartridges, in the browser, and in `users/<id>/` when they sync |

The move writes a redirect for every old `/packs/` path to its new place, so old catalogs and
bookmarks keep working; entries already keep their old paths in `was`.

### Reading, writing and syncing [proposed]

- **Reading the library needs no sign-in.** Anyone can browse, run, download and branch.
- **Writing needs a sign-in**, and a role for what is written (`snapshot:save` for one's own
  cartridges and disks, `library:publish` for the library).
- **A person's own things start in their browser** (OPFS), as snapshots do now, and work with no
  account. Signed in, they choose what to sync up to their storage directory and down to
  another browser. Nothing goes to the server without their asking, and nothing of theirs is
  published, shared or moved into the library without their consent. They can delete what is
  on the server, and export all of it as a zip.
- **`users/<id>/` is read only by its owner and admins**, until groups and sharing come.

**History.** `library/` is a git repository that tracks its YAML and Markdown and ignores every
other file. The `FILES.yml` records it tracks hold each binary's sha1, so the history says
which bytes every cartridge and disk had, without the bytes in git. The daily disk snapshot keeps 14 days of
everything; git keeps the library's text forever. The server commits each publish. Don edits in
a clone, which is small since it has no binaries, and pushes to a bare repository beside it
(`library.git`), whose hook checks the push out into `library/` and rewrites `index.json`.

### Paths, storages and the storage field

**A path is the content's name.** Catalogs, records, snapshots and the database name a file by
its path from the storage root: `library/disks/newsws-sd0/sd0.img`,
`users/42/cartridges/my-desk/snapshots/start.zip`. Never a host, never a directory on the disk;
only the server knows `STORAGE_ROOT`, from its environment. Inside a cartridge or a disk, a file
can be named relative to its directory (`snapshot: snapshots/start.zip`), and another cartridge
or disk by its id (`disks: [newsws-sd0, newsws-sd1]`). A copy of a file on any
storage sits at the same path under that storage's base, so moving it means copying it and
changing one field.

**A storage is a base URL**, listed in `storages.yml`:

```yaml
local: { base: /storage/ }                                      # Caddy, off $STORAGE_ROOT; always there
gcs:   { base: https://storage.googleapis.com/wwsff-storage/ }
r2:    { base: https://storage.hyperties.org/, enabled: false }  # a later host, for example
```

**Each file has a record** in its directory's `FILES.yml`, with its sha1, its size and its
`storage`, the places it can be fetched from, best first. `local` is the default, and is always
kept.

```yaml
sd0.img:
  sha1: 3f1c...
  size: 1073741824
  storage: [gcs, local]
```

Only the server writes the records, so the disk stays the truth. `index.json` gathers them for
the page.

**Absolute URLs** work in both places:

- A cartridge can name a file by URL, for content that is not ours: `snapshot:
  https://archive.org/download/<item>/<file>`. It is used as it is. A `sha1` beside it, if
  given, is checked.
- A record's `storage` list can hold a URL for a copy at another address, such as our own upload
  to the Internet Archive under its name there: `storage: [local,
  https://archive.org/download/<item>/sd0.img]`.

**One resolver** turns a reference into a URL, in the page and on the server:

1. An absolute URL is used as it is.
2. A path's record gives its `storage` list. The first storage that is enabled, plus the path,
   or the URL listed, is tried. If it fails, the next one is.
3. A path with no record is on `local`.

Every list ends at `local`, so a bucket that goes away costs speed, not files. The browser's
disk caches are keyed by path and sha1 already, so a promoted file is not fetched again.

**What every storage and URL must do**: answer with CORS headers for hyperties.org, and support
HTTP range requests, since the SPARCstation reads its disks by range. An outside URL is checked
for both before a cartridge uses it. The Internet Archive redirects downloads to its data servers,
so its range and CORS behavior is checked before the first archive.org file goes in.

**On a laptop** the dev server serves a mirror of the library (or the part being worked on) at
the same `/storage/library/` base, pulled down by `library-pull.mjs`. Nothing else changes in dev.

### Serving

Caddy serves storage at `/storage/`. `library/` goes out through its `file_server`, as articles
do, so it still serves when the container is down; `library/.git` does not. `users/` goes
through Caddy too, behind `forward_auth` to the container: the container answers yes or no for
the path and the session, and Caddy sends the bytes. `incoming/` and `trash/` are not served.

The page fetches `/storage/library/index.json` at start and builds its catalog from it. It keeps
the last good copy in the browser's storage and uses that if the fetch fails.

### Promoting popular files [proposed]

Files live in the storage root until demand says otherwise. Caddy's JSON access log already records each
request; `library-stats.mjs` adds up requests and bytes by path by day. When a file crosses a
threshold, `library-promote.mjs <path> <storage>` copies it, checks its sha1 at the destination,
puts the storage first in its record and rewrites `index.json`. `library-demote.mjs` takes it out
again. Neither touches the copy in the storage root.

Cloud Storage's internet egress costs about what the VM's does, so a bucket alone takes load off
the VM without saving money. Cloud CDN in front of it, or a host with no egress charge such as
Cloudflare R2, saves money. Which one gets used is a line in `storages.yml`.

## Snapshot round trip [proposed]

**In the page.** Boot a machine or load a snapshot, work, then Save in the Snapshots panel as
now, which saves it in the browser, in the cartridge it was saved on: a branch of the library's
cartridge if it is the person's own. Signed-in users with `snapshot:save` get one more button,
**Keep on server**. It sends the cartridge, its snapshot and recording to
`POST /api/storage/cartridges`, which checks the role and the quota, writes it under
`users/<id>/cartridges/`, and lists it on any browser they sign in from.
`/machine/~<user>/<id>` opens it. **Publish**, by the owner, asks an admin to copy it into
`library/cartridges/` and put an item for it in a list, which is how a snapshot reaches everyone
without a deploy.

**From a laptop.** `sparc-recipe.mjs --live`, work with `sparc-live.mjs`, save the machine to a
zip, then `node scripts/library-upload.mjs <zip> --cartridge sparc-sunos413` with an API key
from the account page. That replaces `gcloud compute ssh` for anyone who is not an admin.
An admin's key can upload disks and ROMs too, which retires `sparc-packs-upload.sh`.

Snapshots already name their base disk by sha1, so a personal snapshot carries only what changed,
8 to 27 MB for the SPARCstation ones in `snaps/news-workstation`. The disks stay in
`library/disks/` once.

**Quotas.** Per user, in the database: 1 GB and 200 files to start, raised per person by an admin.
The upload is refused before it is written if it would go over.

## Identity and roles

### The model [proposed]

Plain role-based access control, with ownership for personal files. In IAM words, which
[MOOAM](https://github.com/SimHacker/moollm/blob/main/designs/MOOAM.md) also uses:

- **User**: one identity.
- **Account**: one way of signing in to it: password, GitHub, Google, passkey, emailed link.
  A user can have several, so the same person can sign in by whichever they have on hand.
- **Permission**: an action on a resource type, `snapshot:save`, `library:publish`.
- **Role**: a named set of permissions. A user has a list of roles.
- **Ownership**: `users/<id>/` belongs to that user. Read and write if you own it or are an admin.

Permissions say what kind of thing a user may do; ownership says on which files. That covers
everything above without per-file policy documents. Groups come later, as a third way to reach a
file (a group's folder, a file shared with a group).

### Roles

| Role | Permissions |
|---|---|
| `admin` | Everything, including managing users and roles. |
| `all` | Every service permission. Not user management. Computed as the union of the service roles, so a new service role is in `all` the day it is added. |
| `snapshots` | `snapshot:save` and its quota. |
| `demo` | `rooms:host`, `rooms:join`, `machine:rlogin`: share a network in a room and log in to each other's machines. |
| `exchange` | `exchange:upload` to the Soul City exchange. |
| `moderator` | `exchange:publish`, `exchange:remove`. |
| *(none)* | Signed in, nothing more. |

Don is `admin`. People trusted with demos get `all` or just `demo`.

### The library [proposed]

[Better Auth](https://better-auth.com/), in the existing hyperties container, on the existing
Postgres. Its admin plugin does roles as permission sets (`createAccessControl` with a statement of
resources and actions, `ac.newRole`) and gives a user several roles. Account linking, attaching
more sign-in methods to one user, is built in. It has plugins for usernames, passkeys, emailed
links, API keys and organizations (groups with their own member roles) for later. Auth.js is
maintained by the Better Auth team since September 2025, who recommend Better Auth for new work.
Lucia is deprecated, and its OAuth helper Arctic was deprecated in July 2026.

Each service declares its own statement (`snapshot`, `rooms`, `machine`, `exchange`) in its own
module, and the access controller is the merge of them. A plugin or a new API adds a statement
and a role and nothing else changes.

The alternative is to keep the current ~120 lines and add `accounts` and `user_roles` tables. That
is less code to read for password sign-in, but OAuth and passkeys would be written by hand, which
is the part no one should own.

The existing `users` table has one or two rows. Recreate them in the new schema rather than
migrate the hashes.

### Signing in [proposed]

Sign-up and sign-in are offered where they are needed, in the page, as the principles say: a
small dialog over what you are doing, which closes back into it. A visitor who never needs an
account never sees a sign-in form. A signed-in user sees a small badge on the machine pages with
their name, their server shelf, and a page of their own: their accounts (ways to sign in), their
roles and grants, their files, Download everything, and Delete my account.

Until public sign-up opens, the first accounts (Don's, as admin, and people trusted with demos)
use a sign-in page at a path nothing links to, set by `HYPERTIES_DOOR` in
`/data/secrets/hyperties/door.env`, never in this public repo, and routed by Caddy from the same
variable. It stays as the admin's door afterwards. The sessions and roles are what protect
anything; the unlisted path only keeps sign-up closed until it is ready.

The rooms container checks the same session cookie through `/api/auth/session` before letting
anyone host, join or rlogin.

## Groups, game roles and private servers [proposed] (Don, 16 December 2026)

The hyperties server (named for now after the site) manages all of it. Groups, memberships,
invitations, grants, blocks and reports are rows in its Postgres, beside Better Auth's users and
sessions. A group's files go in the storage root on the data disk, as a person's do:
`groups/<id>/` beside `users/<id>/`, read and written by its members as their roles allow,
through the same `forward_auth` check. A private server keeps both on its own persistent volume.

### Networking with and without a sign-in

Running machines alone stays open to anyone, with no account. Rooms come in two kinds:

- **Signed-in rooms.** Every player is a known person, not a typed name: a room's table shows who
  they are, a player can block someone, and a group's admins can moderate their own rooms.
  Grants and roles apply.
- **Public rooms and demos, no account needed.** Anyone with the link can join, with a typed
  name, as rooms work today. The table marks them as guests, and the room's preset decides what
  a guest may do (Lab 1993 by default, watcher only for a demo on a stage).

Each site turns public rooms on or off in its settings. hyperties.org keeps them on; a closed
family or school server would turn them off.

### Groups

A **group** is a family, a circle of friends, a club, a school or a class. It has members,
admins chosen from them, and invitations. Groups hold groups: a school holds its classes, a club
its teams, so a teacher runs a class without running the school. Each group's admins decide who
is in it, whom it trusts, and what each member may do. Nobody above them has to approve.

Better Auth's organization plugin covers most of this: organizations with members, invitations,
teams inside an organization, and roles defined per organization.

### Grants: who may join which game, as what

You manage whom you trust, and what they can do, down to a single game. A **grant** gives a
person or a group a role in one game, or in every game:

```yaml
- to: group:van-der-berg-family
  game: simcity-x11            # a cartridge id, or "*" for every game
  role: player
- to: user:42
  game: simcity-x11
  role: mayor
- to: group:class-4b
  game: its-zork
  role: watcher
```

With no grant for a game, you can't join its rooms. A group's admins grant within their group
and its subgroups; a room's host can grant in that one room for its length.

**Each game declares its own roles** in its cartridge, with what each may do, so a game brings
roles no one had to add to the server:

| Game | Roles it might declare |
|---|---|
| Multi Player SimCity | mayor (builds without a vote), player (builds, votes), adviser (talks, votes, can't build), watcher (sees the city) |
| A machine of one's own | root (log in, change anything), screen (open windows on my display, play sounds), talk |
| ITS | hacker (a login), tourist (a terminal, watches `:WHO`), watcher |
| MUD | player, wizard, watcher |

**Where a role takes effect**, outside the guests where nothing a player does can loosen it:

- **The room server** admits only players with a grant for the room's game, and tells every
  page each player's role.
- **The page's switch** passes each player's packets by role: X11 to a player's display only from
  players with `screen`, rlogin only from `root`, nothing at all from a watcher, who only sees.
  The room trust levels in
  [VIRTUAL-NETWORK.md](../packages/cabinet/VIRTUAL-NETWORK.md#tightening-it-for-production-work)
  (Lab 1993, Campus, Production) become presets of these grants.
- **The game**: SimCity's `simcitynet.tcl` already counts votes by person, so it can take each
  player's role from the page and give a mayor's build no vote, or an adviser no tools.

### Private servers, white label

The same software runs as a community's own server, with its name and look, its own users, and
its own admins:

- **A slice of hyperties.org**: a top-level group with its own address and branding, on Don's
  servers.
- **On their own machine**: the containers (site, rooms, TURN, Postgres) with Docker Compose on a
  school's or a family's computer, reachable only on their own network if they like.
- **In any cloud**: the same containers on any VM.

A server can be **closed**: no sign-up, only invitations, and its rooms only for its own users.
Its admins run it themselves: members, groups, grants, blocks and reports.

### Moderation

Blocking is the player's own: a person you block can't join your rooms or message you. A group's
admins can remove a player from a room, suspend a member, and act on reports. A server's admins
can act on anyone on the server.

### Open questions

- **[open]** Can players from two servers join one room? It would need the servers to trust each
  other's identities, which is federation.
- **[open]** What a room keeps for moderation: who joined and when, the Talk line, nothing?
- **[open]** Accounts for children: who can create one, and what a child's account can do by
  default.
- **[open]** Whether one install hosts many communities (slices), or each community gets its own
  install, or both.

## Milestones

1. **Accounts.** Better Auth in the hyperties container, username and password, the roles above,
   the unlisted sign-in page, Don as admin. Caddy routes the door path from the secret.
2. **Storage and the library.** The storage root, `/data/hyperties/storage`, with
   `STORAGE_ROOT` in the container's and Caddy's environment. The catalogs split into
   cartridges and lists, and the Apple II disks and the packs into disks, in `library/`, with
   redirects from the old `/packs/` paths. `FILES.yml` records, `storages.yml` with `local` only, `index.json`. The
   resolver in the page and the server, absolute URLs included; every `/packs/` and
   Vite-bundled disk URL goes through it. Caddy serving `/storage/`, with `forward_auth` for
   `users/`. The library's git repository. `library-pull.mjs` for laptops.
3. **Promotion.** `library-stats.mjs` from Caddy's log, `library-promote.mjs` and
   `library-demote.mjs`, once something is popular enough to need it.
4. **People's own, synced.** Branch here (CARTRIDGES.md §3a), cartridges and disks in the
   browser, Keep on server, sync down, Publish, quotas, `library-upload.mjs` with API keys.
5. **More ways in.** GitHub and passkeys, linked to existing users.
6. **Groups and grants.** Sign-in to host or join rooms, groups with subgroups, grants per game,
   game roles from cartridges, roles in the room server and the switch, blocking.
7. **Private servers.** White-label slices of hyperties.org, then the containers packaged to run
   anywhere, closed by invitation.
8. **Playing together.** Passing a running machine around a room, snapshot volleyball, players
   at once on one machine: [PLAYING-TOGETHER.md](../packages/cabinet/PLAYING-TOGETHER.md), on the
   groups and grants of milestone 6.
9. **The Soul City exchange.** Uploads of save files and family albums to `users/<id>/exchange`,
   published into `library/soul-city/` by a moderator, with album pages.

## Open questions

- **[decided]** Better Auth (15 December 2026).
- **[open]** The door path (Don picks it; it goes in the secret, not here).
- **[open]** Starting quota.
- **[decided]** Storage lives in a storage root under the data disk, `STORAGE_ROOT`
  (`/data/hyperties/storage`, the site's name varying), never in `/data` itself. The library,
  what people browse and check out, is its `library/` directory: cartridges, disks and lists,
  each a flat set by id, a directory each. Items in lists point at cartridges.
- **[decided]** Everything is served from the storage root until measured demand says otherwise; cloud
  storage is an optional copy of popular files, never the only one.
- **[open]** Whether the Apple II disks leave the repository once the library serves them, or a
  copy stays as a seed for a fresh library.
- **[decided]** Disk images are objects of their own, by id, shared by any number of
  cartridges. People make their own, in the browser, synced when they choose.
- **[decided]** Reading the library needs no sign-in; writing anything does. Nothing of a
  person's goes to the server, or from their storage to anyone, without their asking.
- **[decided]** Anonymous use of everything safe to do anonymously, downloads included; sign-up
  in context when needed, carrying on what you were doing; your data downloadable and deletable
  by you; roles and grants given deliberately and narrowly (Principles, 21 December 2026).
- **[open]** The promotion threshold, and the first storage to promote to (Cloud Storage with
  Cloud CDN, or R2).
