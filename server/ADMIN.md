# The admin console [proposed] (Don, 15 December 2026)

Pages in the HyperTIES SvelteKit app, for users with the `admin` role, that show who is attached
to the server and how, what happened recently, and the state of every container. It can debug
and control the containers beside it, Caddy first.

## What there is now

- **Sign-in** in the hyperties container: sessions in the `hyperties` database, no roles yet
  ([ACCOUNTS-AND-LIBRARY.md](ACCOUNTS-AND-LIBRARY.md); Better Auth, with its admin plugin and
  roles, is decided and comes first). `hooks.server.js` puts the session's user in `locals`.
- **The rooms container** keeps its rooms in memory and answers `/rooms/health` with totals:
  rooms, players, joins, signals, refusals.
- **Caddy** is the ingress for every site. It has its admin API on `localhost:2019` inside its
  own container, and no access log.
- **coturn** runs on the host network, started by its compose profile (`turn`).

## The pages

`/admin`, behind the `admin` role, checked in `hooks.server.js` for every `/admin` path and
every `/admin/api` call. Each page is a view of a JSON endpoint under `/admin/api/`, so a CLI or
an agent with an admin's API key reads the same data. As with the machines
([LINES.md](../packages/cabinet/LINES.md)), a dump or a log is a resource with a URL.

- **People**: who is signed in. Each session's user, when it began, when it was last seen, its
  address and browser, and a button that ends it. The hook updates last seen at most once a
  minute.
- **Rooms**: every room, each player in it, their address, when they joined, their messages, and
  their last activity. It also shows refusals as they happen, and lets an admin remove a player
  or close a room.
- **Traffic**: recent requests from Caddy's access log, filtered by site, path, status, address
  or time. Errors and slow requests come first.
- **Containers**: each service's health, its release, how long it has been up, and Caddy's view
  of its upstreams: healthy or not, and requests in flight.
- **Errors**: the hyperties container's own recent server errors, from `handleError` into a ring
  buffer, with their requests.

## Reaching the other containers

The hyperties container talks to each one over the compose network, on ports Caddy does not
route, so nothing here is reachable from the internet.

- **Rooms**: a second listener, `ROOMS_ADMIN_PORT=3002`, reachable only on the internal
  network.
  - `GET /admin/rooms` lists the rooms with their players, as above.
  - `GET /admin/events` streams joins, leaves and refusals as server-sent events.
  - `POST /admin/rooms/ROOM/kick` takes a player out of a room.

  `createRooms` keeps the details it needs for this: each player's address, when they joined,
  their message counts and their last message.
- **Caddy**: its admin API, moved off localhost with `admin 0.0.0.0:2019` and
  `origins caddy:2019`, on a separate compose network, `admin`, that only Caddy and hyperties
  join. Without that network, an exploit in any other container on `internal` could reconfigure
  the ingress.
  - `GET /config/` returns the running configuration.
  - `GET /reverse_proxy/upstreams` gives the health of each upstream and its requests.
  - `GET /metrics` comes with the `metrics` global option.

  The Caddyfile in git stays the source of truth. The console shows the running configuration
  and reloads it, rather than changing it through the API, which a restart would undo. A
  reload is a host-side `docker compose exec caddy caddy reload`, or a `POST /load` of the
  adapted Caddyfile behind a confirmation.
- **Caddy's access log**: the `log` directive writes JSON lines to `/data/caddy/logs/`, rolled
  by size. Compose mounts `/data/caddy/logs` read-only into hyperties, and that directory
  only: never the certificates beside it.
- **Containers' status**: the Docker socket is never mounted into a container, since it is root
  on the host. A host-side timer writes `docker compose ps --format json` and each container's
  start time to `/data/admin/status.json` every 30 seconds. Hyperties mounts `/data/admin`
  read-only.
- **coturn**: its Prometheus exporter (`--prometheus`), reached from hyperties through the
  host gateway, shows allocations and traffic. coturn runs without it so far.

## Order of work

1. Better Auth with roles, Don as `admin` (ACCOUNTS-AND-LIBRARY.md, step 1).
2. The `/admin` gate in `hooks.server.js` and the People page.
3. The rooms admin listener and the Rooms page.
4. Caddy's `admin` network, access log, upstreams and metrics, and the Traffic and Containers pages.
5. The host status timer; the Errors page; coturn's exporter.
