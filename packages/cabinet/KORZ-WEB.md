# Korz for web requests: routing by the most specific slot [designed]

Korz is a context-oriented programming model by David Ungar, Harold Ossher and Doug Kimelman
(*Korz: Simple, Symmetric, Subjective, Context-Oriented Programming*, Onward! 2014). Behavior lives
in **slots**, each with a **guard** that says in which contexts it applies. A context is a point
in several **dimensions** at once, and a message goes to the most specific slot whose guard
matches. When two slots match equally and neither is more specific, that is an error, reported
when it happens.

The Machine Room already uses Korz inside its emulators, to dispatch every memory access, opcode
and device register of the PDP-7 and the Apple ][ ([KORZ-DISPATCH.md](KORZ-DISPATCH.md)). There
the dimensions are bit fields: the address, read or write, who is asking.

A web request is a context too. Don Hopkins, 28 December 2026: route hyperties.org's requests
through a Korz dispatcher, with the logged-in user, the method and the URL as dimensions.

## The dimensions

| Dimension | Coordinates | Most specific |
|---|---|---|
| `path` | the URL's path, as a tree ordered by prefix | the longest matching prefix: `/titan/micropolis/0/` over `/titan/` |
| `method` | GET, POST, PUT, DELETE... | a named method over any |
| `user` | anyone, then signed in, then a named user or role: admin, member, a person | a named user over a role, a role over signed in, signed in over anyone. "Not logged in" is anyone with no more specific coordinate |
| `accept` | what the client takes: HTML, JSON, an image | a named type over any |
| `host` | the site asked for | a named host over any |

The emulators' dimensions are integers with fixed widths, and their sets are bitmaps. Paths and
users are not integers. They are partial orders, as the Onward! paper allows, so the web needs
one more kind of dimension, a **tree**: a coordinate is a node, a guard names a node and covers
everything under it, and one node is more specific than another when it is below it. Paths are
trees of segments. Users and roles are a small tree: anyone, signed in, then roles, then people.

## Why it fits

- **Overrides without editing.** A slot for `path: /titan/, user: admin` handles that case and
  nothing else, beside the general `/titan/` slot. No `if` is added to the general one.
- **Dimensions that ordinary routers leave to code inside the handler**, such as who is asking
  and what they accept, become part of the route, visible and checked.
- **Ambiguity is caught.** Two slots that match the same request equally are reported, not
  silently ordered by which file was loaded first.
- **The same dispatcher everywhere.** The `titan://` gateway at `/titan/`
  ([TINY-TITAN.md](TINY-TITAN.md)), the Snap! Cloud's API, the snapshot tiers
  ([KEEP-AND-SHARE.md](KEEP-AND-SHARE.md)) and the room server's messages are all requests with
  these dimensions.

## Mounting it in SvelteKit

SvelteKit, which serves hyperties.org, routes by files: a directory under `src/routes` is a URL,
and its `+server.js` answers requests there, one exported function per method, or `fallback` for
any method. A directory named `[...path]` catches every URL below it.

So the dispatcher mounts on one directory without touching the rest of the site:

```
apps/ties/src/routes/k/[...path]/+server.js    every request under /k/ goes to Korz
```

```js
// apps/ties/src/routes/k/[...path]/+server.js
import { dispatch } from '$lib/server/korz-web.js';
export const prerender = false;
/** @type {import('./$types').RequestHandler} */
export const fallback = (event) =>
	dispatch({ path: `/${event.params.path ?? ''}`, method: event.request.method, user: event.locals.user ?? null, accept: event.request.headers.get('accept') ?? '' }, event);
```

The handler a slot holds gets the request and returns a Response, or calls `next()` for the next
most specific slot, as the emulators' handlers do. Requests under `/k/` work only in the Node build
of the site, as `/api/snapcloud/` does; the static build has no server to dispatch them.

A second way in, for later: SvelteKit's `handle` hook in `hooks.server.js` sees every request
before routing, so a Korz dispatcher there could take any prefix it is given, and pass the rest on.

## Steps

1. The tree dimension kind in the Korz sea (`src/korz/korz.ts`), with specificity and ambiguity
   on trees, and tests.
2. `korz-web.js`: the dimensions above, a sea of web slots, and `dispatch`.
3. The `/k/` mount, with one route moved onto it as a test: the `titan://` gateway.
4. A view of the sea: every route, its guard and who installed it, as the emulators' Korz
   inspector shows their slots ([KORZ-INSPECT.md](KORZ-INSPECT.md)).

↑ [KORZ-DISPATCH](KORZ-DISPATCH.md) · [TINY-TITAN](TINY-TITAN.md) · [KEEP-AND-SHARE](KEEP-AND-SHARE.md)
