# Accounts and the library

Plan for two things the server does not do yet: people signing in with roles, and a library of
cartridges, snapshots and save files on the data disk that people can add to. It is the server
for the machine room demos now and for the Soul City community later, where Sims players publish
save files and family albums as The Sims Exchange let them.

Markers: **[decided]**, **[proposed]**, **[open]**.

## Where it stands

| Piece | Today |
|---|---|
| Sign-in | `apps/ties/src/lib/server/auth.js`: username and bcrypt password, sessions in the `hyperties` database (`db/init/001_auth.sql`). `/api/auth/login`, `logout`, `session`. No roles, no page links to it, no login page. |
| Disk packs | `/data/releases/hyperties/packs/{its,tops10,sparc}`, linked into every release, served by Caddy at `/packs/`. Put there from a laptop by `sparc-packs-upload.sh` over `gcloud compute ssh`. |
| Catalog | Compiled in: `apps/ties/src/lib/catalog.js` globs every `catalog.yml` under `packages/cabinet` at build time. A new snapshot on the server shows on the page only after a rebuild. |
| Snapshots in the page | `SnapshotsPanel.svelte`: save, load, rename, delete, download as a zip and load a zip, all in the browser's own storage (OPFS). Nothing goes to the server. |
| The disk | `wwsff-data`, 100 GB, daily GCP snapshots kept 14 days ([README.md](README.md#snapshots)). |

## The library on the data disk [proposed]

`/data` is the instance's data disk, and each service has its own directory there
(`/data/postgres`, `/data/caddy`, `/data/releases`, `/data/hyperties/cache`). The library is one
more: a **storage root**, `STORAGE_ROOT`, `/data/hyperties/storage` for hyperties.org. Another
site on the same disk has its own, under its own name. Nothing is written into `/data` itself.

The storage root holds everything that is content: every catalog, every disk, ROM, snapshot and
upload. It is the single source of truth, and the disk's daily snapshot backs it up. The app is
code only (the emulators, their wasm, the site's own pictures and sounds). A deploy never touches
the library, and adding a cartridge never needs a deploy.

What moves out of the app:

| Now | Moves to |
|---|---|
| The four `catalog.yml` under `packages/cabinet`, compiled in by `catalog.js` | `catalogs/` |
| `packages/cabinet/disks/apple2` (45 MB of disks and ROMs, bundled by Vite), `DISKS.yml`, `APPS.yml` | `apple2/`, `catalogs/apple2/` |
| `/data/releases/hyperties/packs/{its,tops10,sparc}` | `packs/` |
| Snapshots saved only in the browser | `users/<id>/snapshots/` |

```
$STORAGE_ROOT/                (/data/hyperties/storage)
  storages.yml                where content can be served from
  index.json                  generated: every catalog's entries and every file's record
  catalogs/                   a git repository on the disk, so catalogs keep their history
    cabinet/ sparcstation/ its/ tapes/ apple2/
  packs/its/ tops10/ sparc/   disk packs and their snapshots
  apple2/                     Apple II disks and ROMs
  exchange/                   published Soul City uploads
  users/<user-id>/            the owner and admins only
    snapshots/<cartridge>/<slug>.zip
    views/<cartridge>/<slug>.yml  saved view configurations (CARTRIDGES.md §6b)
    exchange/                 Sims save files and albums before they are published
```

Everything is readable by anyone except `users/` and `catalogs/.git`. The daily disk snapshot
keeps 14 days; the catalogs' git history keeps the rest of their past. The server commits
each publish. Don edits catalogs in a clone and pushes to a bare repository beside it
(`catalogs.git`), whose hook checks the push out into `catalogs/` and rewrites `index.json`.

`/data/releases/hyperties/packs` becomes a link to `packs/`, so old `/packs/` URLs keep working.

### Paths, storages and the storage field

**A path is the content's name.** Catalogs, records, snapshots and the database all name a file
by its path from the library's root: `packs/sparc/newsws/sd0.img`,
`users/42/snapshots/sparc-newsws/my-desk.zip`. Never a host, never a directory on the disk;
only the server knows `STORAGE_ROOT`, from its environment. A copy of that file
on any storage sits at the same path under that storage's base, so moving it means copying it
and changing one field.

**A storage is a base URL**, listed in `storages.yml`:

```yaml
library: { base: /library/ }                                   # Caddy, off $STORAGE_ROOT; always there
gcs:     { base: https://storage.googleapis.com/wwsff-library/ }
r2:      { base: https://library.hyperties.org/, enabled: false }   # a later host, for example
```

**Each file has a record** with its sha1, its size and its `storage`, the places it can be
fetched from, best first. `library` is the default, and is always kept.

```yaml
sd0.img:
  sha1: 3f1c...
  size: 1073741824
  storage: [gcs, library]
```

The records are YAML beside the files, a `FILES.yml` in each directory, written only by the
server, so the disk stays the truth. `index.json` gathers them for the page.

**Absolute URLs** work in both places:

- A catalog can name a file by URL, for content that is not ours: `snapshot:
  https://archive.org/download/<item>/<file>`. It is used as it is. A `sha1` beside it, if
  given, is checked.
- A record's `storage` list can hold a URL for a copy at another address, such as our own upload
  to the Internet Archive under its name there: `storage: [library,
  https://archive.org/download/<item>/sd0.img]`.

**One resolver** turns a reference into a URL, in the page and on the server:

1. An absolute URL is used as it is.
2. A path's record gives its `storage` list. The first storage that is enabled, plus the path,
   or the URL listed, is tried. If it fails, the next one is.
3. A path with no record is on `library`.

Every list ends at `library`, so a bucket that goes away costs speed, not files. The browser's
disk caches are keyed by path and sha1 already, so a promoted file is not fetched again.

**What every storage and URL must do**: answer with CORS headers for hyperties.org, and support
HTTP range requests, since the SPARCstation reads its disks by range. An outside URL is checked
for both before a catalog uses it. The Internet Archive redirects downloads to its data servers,
so its range and CORS behavior is checked before the first archive.org entry goes in.

**On a laptop** the dev server serves a mirror of the library (or the part being worked on) at
the same `/library/` base, pulled down by `library-pull.mjs`. Nothing else changes in dev.

### Serving

Public files go out through Caddy's `file_server`, as articles do, so they still serve when the
container is down. `users/` goes through Caddy too, behind `forward_auth` to the container: the
container answers yes or no for the path and the session, and Caddy sends the bytes.

The page fetches `/library/index.json` at start and builds its catalog from it. It keeps the
last good copy in the browser's storage and uses that if the fetch fails.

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
now. Signed-in users with `snapshot:save` get one more button, **Keep on server**. It sends the
zip to `POST /api/library/snapshots`, which checks the role and the quota, writes it under
`users/<id>/snapshots/`, and lists it in that user's shelf on any browser they sign in from.
`?snapshot=server:<slug>` loads it. An admin's **Publish** copies it into `packs/` and adds a
catalog entry, which is how a snapshot reaches everyone without a deploy.

**From a laptop.** `sparc-recipe.mjs --live`, work with `sparc-live.mjs`, save the machine to a
zip, then `node scripts/library-upload.mjs <zip> --cartridge sparc-sunos413` with an API key
from the account page. That replaces `gcloud compute ssh` for anyone who is not an admin.
An admin's key can upload disks and ROMs too, which retires `sparc-packs-upload.sh`.

Snapshots already name their base disk by sha1, so a personal snapshot carries only what changed,
8 to 27 MB for the SPARCstation ones in `snaps/news-workstation`. The disks stay in `packs/`
once.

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

The sign-in page lives at a path nothing links to, set by `HYPERTIES_DOOR` in
`/data/secrets/hyperties/door.env`, never in this public repo. Caddy routes it to the container by
the same variable. The page signs in, signs out, links more accounts and makes API keys. The
public site shows nothing different to a visitor; a signed-in user sees a small badge on the
machine pages with their name and the server shelf. The unlisted path keeps the site clean; the
sessions and roles are what protect anything.

The rooms container checks the same session cookie through `/api/auth/session` before letting
anyone host, join or rlogin.

## Milestones

1. **Accounts.** Better Auth in the hyperties container, username and password, the roles above,
   the unlisted sign-in page, Don as admin. Caddy routes the door path from the secret.
2. **The library.** The storage root, `/data/hyperties/storage`, with `STORAGE_ROOT` in the
   container's and Caddy's environment: the packs moved with the old path linked, the
   catalogs and Apple II disks moved out of the app, `FILES.yml` records, `storages.yml` with
   `library` only, `index.json`. The resolver in the page and the server, absolute URLs included;
   every `/packs/` and Vite-bundled disk URL goes through it. Caddy serving the tree and
   `forward_auth` for `users/`. The catalogs' git repository. `library-pull.mjs` for laptops.
3. **Promotion.** `library-stats.mjs` from Caddy's log, `library-promote.mjs` and
   `library-demote.mjs`, once something is popular enough to need it.
4. **Snapshots to the server.** Keep on server and Publish in the Snapshots panel, quotas,
   `library-upload.mjs` with API keys.
5. **More ways in.** GitHub and passkeys, linked to existing users. Groups when there is a second
   circle of people to share with.
6. **The Soul City exchange.** Uploads of save files and family albums to `users/<id>/exchange`,
   published to `exchange/` by a moderator, with album pages.

## Open questions

- **[open]** Better Auth, or extend the hand-rolled tables.
- **[open]** The door path (Don picks it; it goes in the secret, not here).
- **[open]** Starting quota.
- **[decided]** The library lives in a storage root under the data disk, `STORAGE_ROOT`
  (`/data/hyperties/storage`, the site's name varying), never in `/data` itself.
- **[decided]** Everything is served from the storage root until measured demand says otherwise; cloud
  storage is an optional copy of popular files, never the only one.
- **[open]** Whether the Apple II disks leave the repository once the library serves them, or a
  copy stays as a seed for a fresh library.
- **[open]** The promotion threshold, and the first storage to promote to (Cloud Storage with
  Cloud CDN, or R2).
