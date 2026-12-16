# Security, by scenario

What each way of using hyperties.org needs, what is in place, and what is left. The plan for
accounts and storage is [ACCOUNTS-AND-LIBRARY.md](ACCOUNTS-AND-LIBRARY.md); the rooms and the
virtual network are [VIRTUAL-NETWORK.md](../packages/cabinet/VIRTUAL-NETWORK.md).

Markers: **[have]**, **[need]** (before showing it to people outside), **[later]**.

The one boundary that matters most: guests in the emulators can't reach the host. A SunOS
machine in a tab is JavaScript and wasm in a worker; the worst a hostile disk, snapshot or room
peer does to the person running it is hang or crash the tab. So the work is on the edges: the
server, files people upload, what the browser does with them, and what crosses the network.

| Scenario | Main risks | Section |
|---|---|---|
| Reading the public library, no sign-in | bandwidth abuse, tampered files | [1](#1-reading-the-public-library) |
| Signing in | stolen sessions, guessed passwords, CSRF | [2](#2-signing-in) |
| Uploading and syncing your own things | path tricks, zip bombs, quota abuse, others' files | [3](#3-uploading-and-syncing) |
| Serving what people uploaded | uploaded HTML or SVG running as hyperties.org | [4](#4-serving-uploaded-files) |
| Running someone else's cartridge | a tab hung, a cartridge acting for you | [5](#5-running-someone-elses-cartridge) |
| Rooms: SimCityNet over WebRTC | strangers in rooms, IP addresses shown, an open relay | [6](#6-rooms) |
| Rebuilding cartridges on the server | untrusted recordings using the server | [7](#7-rebuilding-on-the-server) |
| Running the site | secrets, logs, deletion, takedowns | [8](#8-running-the-site) |

## 1. Reading the public library

- **[have]** TLS from Caddy; static files served by Caddy, not the app.
- **[need]** `Access-Control-Allow-Origin: *` on GET and HEAD of `library/`, with range requests,
  so the Internet Archive, museums and other emulators can use the files directly. No cookies
  are read for these paths, so `*` is safe.
- **[need]** The page checks each file's sha1 against its record after fetching, so a bad copy
  on a promoted storage or a mirror is caught.
- **[later]** Per-address bandwidth limits. Caddy has none built in (the `caddy-ratelimit`
  module needs a custom build), so this waits for measured abuse; promotion to a CDN is the
  other answer.

## 2. Signing in

- **[have]** bcrypt passwords and sessions in Postgres (`auth.js`).
- **[need]** Session cookies `Secure`, `HttpOnly`, `SameSite=Lax`.
- **[need]** An Origin check on every request that changes something. SvelteKit's
  `csrf.checkOrigin` covers form posts only, not JSON, so the API checks Origin itself; Better
  Auth does it for its own routes from `trustedOrigins`.
- **[need]** Rate limits on sign-in and lockout after repeated failures; Better Auth has both.
- **[need]** A second factor for admins: a passkey or TOTP (Better Auth's `passkey` and
  `twoFactor` plugins).
- **[need]** API keys stored hashed, scoped to what they may do, listed and revocable on the
  account page.
- The unlisted sign-in path keeps the site clean. It is not a defense; the above are.

## 3. Uploading and syncing

- **[need]** Every write checks the session, the role and ownership on the server. The client
  never names a storage path: the server makes it from the user's id and a slug matching
  `^[a-z0-9][a-z0-9-]{0,63}$`.
- **[need]** Zips are checked before anything is written: no absolute paths, no `..`, no
  symlinks, a cap on the number of entries, the total unpacked size and the packing ratio (zip
  bombs).
- **[need]** Uploads go to `incoming/`, are checked (size, sha1, a snapshot's `SNAPSHOT.yml`
  parses and names disks that exist), then renamed into place in one step. Nothing is
  overwritten (files are never rewritten).
- **[need]** Quotas checked before writing; request body size capped in Caddy.
- **[need]** Sync moves only what the person picked, and only when they ask.

## 4. Serving uploaded files

A file served from hyperties.org that a browser renders as HTML, SVG or script runs as the site,
with the signed-in person's session. Uploads are the most likely way in.

- **[need]** Every response under `/storage/`: `X-Content-Type-Options: nosniff`,
  `Content-Security-Policy: sandbox; default-src 'none'`, the content type chosen by the server
  from an allowlist of extensions, and `Content-Disposition: attachment` for anything else.
- **[later]** Uploaded files on a separate registrable domain, as Google serves from
  googleusercontent.com, once anyone can upload. A subdomain of hyperties.org is the same site
  for `SameSite` cookies, so it is not enough on its own.
- **[need]** `users/` through Caddy's `forward_auth`: the container decides from the path after
  Caddy has normalized it, `..` and encoded forms refused, and `file_server` not following
  symlinks out of the storage root. A test tries each trick.
- **[later]** Sharing one private file by a signed URL that expires.

## 5. Running someone else's cartridge

- **[have]** Emulators in workers, with no host access; cartridge build steps and scripts are a
  fixed vocabulary, never `eval` (CARTRIDGES.md §2); articles are sanitized markdown.
- **[need]** Snapshots and disks checked for size before loading; a machine's memory capped by
  its model.
- **[need]** A cartridge can't act for the person running it: it can't sync, publish, upload or
  sign in. Only the person's own clicks do.
- **[need]** Titles, descriptions and tags from items and cartridges rendered as text, never as
  HTML.

## 6. Rooms

SimCityNet in a room is a virtual LAN between the players' machines, carried over WebRTC data
channels. Status, 15 December 2026: two tabs in one browser through the live room server, pings
and `rsh` across; two computers not yet.

- **[have]** The room server (`apps/rooms`): 64 KB messages, a token bucket per connection, caps
  on rooms and players. It only introduces players; no machine traffic goes through it.
- **[have]** Data channels are encrypted between the players by WebRTC (DTLS).
- **[have]** The switch drops any packet on player q's trunk not from `10.0.q.x`; a channel's
  queue over 1 MB drops packets.
- **[have]** Inside a room, how far the machines trust each other is the room's setting, from a
  1993 lab with `+` in `hosts.equiv` to campus rules (VIRTUAL-NETWORK.md). That is play, inside
  the guests, and can't touch the host.
- **[have]** The WebSocket upgrade refuses pages from other sites (`ROOMS_ORIGINS`,
  hyperties.org in compose; any in development) and caps connections per address at 64
  (`ROOMS_PER_ADDRESS`; a classroom shares one address). Behind Caddy the address is the last
  of `X-Forwarded-For` (`ROOMS_TRUST_PROXY`). Tested in `apps/rooms/rooms.test.mjs`.
- **[have]** A room's name is an Amsterdam bridge and eight random letters and digits, about
  40 bits, still short enough to read aloud. A join shows who is in a room, so the server allows
  an address 30 joins a minute: finding a room by trying names would take one address about a
  hundred thousand years. **[need]** Signed-in rooms: a grant for the room's game, with the
  player's role enforced by the room server and the page's switch; blocking and moderation by
  each group's admins. Public rooms and demos with no account stay, as a setting each site turns
  on or off
  ([groups, game roles and private servers](ACCOUNTS-AND-LIBRARY.md#groups-game-roles-and-private-servers-proposed-don-16-december-2026)).
- **[have]** A player sees the others' public addresses in the ICE candidates (browsers already
  hide local ones behind mDNS names). `relay=1` in a player's link sends that player's traffic
  only through TURN (`iceTransportPolicy: 'relay'`), so no one learns their address; without a
  TURN server it says so and connects no one. **[need]** Offer it on the page for rooms with
  strangers.
- **[have]** The room server makes TURN credentials per player that expire (coturn's
  `use-auth-secret`; `TURN_SECRET` and `TURN_URLS`, six hours by default) and hands them out in
  the welcome. **[have]** coturn, deployed 16 December 2026: the `turn` service in compose (a
  profile, so a plain `up` leaves it alone; `docker compose --profile turn up -d turn` starts
  it) with [`apps/rooms/deploy/turnserver.conf`](../apps/rooms/deploy/turnserver.conf), which
  denies relaying to 10/8, 172.16/12, 192.168/16, 100.64/10, 127/8 and 169.254/16 (the VM's
  network and the cloud metadata server) and caps bandwidth per person. The secret, the
  external address and the URLs are in `/data/secrets/rooms/turn.env` (root, 600), read by both
  coturn and the rooms container. 3478 (UDP and TCP) and 49152–49407/udp are open in ufw and in
  the GCP rule `allow-turn`, which applies to instances tagged `turn-server`.
- **[have]** The adapter's services at `.1` answer only what is listed and never route to the
  internet. **[need]** Keep it so: a guest that could reach the internet would be an open SunOS
  4 machine, sendmail and all, on our address.
- **[have]** The room server logs no offers, answers or candidates; it logs nothing per
  message.

## 7. Rebuilding on the server

Replaying recordings to rebuild branches (CARTRIDGES.md §3a) runs other people's input through
an emulator on our machine.

- **[need]** Its own container: no network, no secrets, storage mounted read-only except an
  output directory, limits on CPU, memory and time, and one job at a time per person.
- First only for cartridges Don runs; for everyone after it has run that way for a while.

## 8. Running the site

- **[have]** Secrets in `/data/secrets`, outside the repo; the door path among them.
- **[need]** Caddy's access logs, which hold addresses, kept 30 days; `library-stats.mjs` keeps
  only totals by path.
- **[need]** Deleting an account deletes its storage and rows; the daily disk snapshots age it
  out within 14 days, which the privacy note says. Export everything as a zip.
- **[need]** A way to report a file, and a notice-and-takedown process for uploads: a designated
  agent registered with the US Copyright Office for the DMCA's safe harbor (17 U.S.C. § 512(c)),
  and the EU Digital Services Act's notice and action for hosting services.
- **[need]** Admin actions logged: role changes, publishes, removals.

## Order, for a demo to people outside

1. Rooms between two computers: the Origin check, invite codes, TURN with expiring credentials
   and the denied ranges.
2. Accounts: cookies, Origin checks, rate limits, a second factor for admins.
3. Storage: the upload checks, the headers on `/storage/`, `forward_auth` and its tests.
4. The rest as the [later] items come due.
