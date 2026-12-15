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

One tree, `/data/library`, beside `/data/releases`. Releases stay code and articles; everything
people make or curate moves here, so a deploy never touches it and the daily disk snapshot
covers it.

```
/data/library/
  public/                     read by anyone
    packs/its/ tops10/ sparc/   the disk packs, moved from /data/releases/hyperties/packs
    catalogs/<name>/catalog.yml  catalog entries added without a rebuild
  users/<user-id>/            the owner and admins only
    snapshots/<cartridge>/<slug>.zip  + <slug>.yml (name, cartridge, made, from)
    exchange/                 Sims save files and albums before they are published
  exchange/                   published Soul City uploads, read by anyone
```

`/data/releases/hyperties/packs` becomes a link to `public/packs`, so every `/packs/` URL in old
catalogs and bookmarks keeps working.

### Serving from more than one place

A catalog names files relative to its library root, never by host. The page has a short list of
roots, each a base URL:

```yaml
roots:
  library: /library/                                    # Caddy, off /data/library/public
  artifacts: https://storage.googleapis.com/wwsff-artifacts/   # the bucket microM8 already uses
  laptop: http://localhost:5199/packs/                  # a dev server
```

Moving a tree to a bucket, a CDN or another server changes one line. Public files go out through
Caddy's `file_server`, as articles do, so they still serve when the container is down. Private
files go through Caddy too, behind `forward_auth` to the container: the container answers yes or
no for the path and the session, and Caddy sends the bytes.

The page builds its catalog from the compiled-in entries **and** from `/library/catalogs/index.json`,
which the container rewrites when something is published. If the fetch fails, the built-in
catalog is still there.

## Snapshot round trip [proposed]

**In the page.** Boot a machine or load a snapshot, work, then Save in the Snapshots panel as
now. Signed-in users with `snapshot:save` get one more button, **Keep on server**. It sends the
zip to `POST /api/library/snapshots`, which checks the role and the quota, writes it under
`users/<id>/snapshots/`, and lists it in that user's shelf on any browser they sign in from.
`?snapshot=server:<slug>` loads it. An admin's **Publish** copies it into `public/` and adds a
catalog entry, which is how a snapshot reaches everyone without a rebuild.

**From a laptop.** `sparc-recipe.mjs --live`, work with `sparc-live.mjs`, save the machine to a
zip, then `node scripts/library-upload.mjs <zip> --cartridge sparc-sunos413` with an API key
from the account page. That replaces `gcloud compute ssh` for anyone who is not an admin.
`sparc-packs-upload.sh` stays for disks and ROMs.

Snapshots already name their base disk by sha1, so a personal snapshot carries only what changed,
8 to 27 MB for the SPARCstation ones in `snaps/news-workstation`. The disks stay in `public/packs`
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
2. **The library.** `/data/library` on the disk, packs moved with the old path linked, Caddy
   serving `public/` and `forward_auth` for `users/`, the catalog index merged into the page's
   catalog.
3. **Snapshots to the server.** Keep on server and Publish in the Snapshots panel, quotas,
   `library-upload.mjs` with API keys.
4. **More ways in.** GitHub and passkeys, linked to existing users. Groups when there is a second
   circle of people to share with.
5. **The Soul City exchange.** Uploads of save files and family albums to `users/<id>/exchange`,
   published to `exchange/` by a moderator, with album pages.

## Open questions

- **[open]** Better Auth, or extend the hand-rolled tables.
- **[open]** The door path (Don picks it; it goes in the secret, not here).
- **[open]** Starting quota.
- **[open]** Whether published files move to the `wwsff-artifacts` bucket now or stay on the disk
  until traffic says otherwise.
