# CraftSpace tables [proposed] (Don, 1 January 2027)

One set of database tables for every CraftSpace collection (MachineSpace, SciFiSpace, CatSpace,
SeminarSpace, HyperSpace, CrackSpace and the rest, and the Reading Room), with a key saying which
space a row belongs to, so they are stored together and managed the same way. It goes in the
site's existing Postgres, the `hyperties` database, beside the accounts and the library
([ACCOUNTS-AND-LIBRARY.md](ACCOUNTS-AND-LIBRARY.md)).

## What lives where

**The files in GitHub are the single source of truth, for now and for everything**: a collection's
YAML, its items, their titles, captions, tags and sources, and the reviews too, as the
[craftspace skill](https://github.com/SimHacker/moollm/blob/main/skills/craftspace/SKILL.md)
describes them. The database is a copy of them, kept in step:

- **Import and sync**: a crank reads the files and brings the tables up to date.
- **Push back**: what changes in the database (a review posted on the site, a like, someone's own
  item) is written back to the files and committed, so git stays the truth and the history.
- **Media stays in storage** on the data disk, referred to by path, never in the database.

People's data is still theirs: they can download all of it as plain files and delete it, as the
accounts design says.

Nothing is imported yet (Don, 1 January 2027): the schema is designed, and the files are used as
they are until the sync is written.

## The tables

Every table has the space as part of its key, and a `meta jsonb` column for everything that has no
column yet, as the site's other tables do. Columns are added when a field is used often enough to
be worth indexing; until then it lives in `meta`.

```sql
-- A collection: hyperspace, catspace, reading-room, ...
create table spaces (
  space     text primary key,              -- lower case: hyperspace, machinespace
  title     text not null,                 -- what people see: HyperSpace
  meta      jsonb not null default '{}'    -- facets, magnets, defaults, the pack it builds
);

-- A thing in a space: a stack, a cat photo, a talk, a machine
create table things (
  space     text not null references spaces,
  id        text not null,                 -- the item id, as in git: maccam, nelson-blep-on-the-couch
  title     text not null,
  kind      text,                          -- stack, photo, video, talk, machine
  owner     uuid references users,         -- null for curated things
  file      text,                          -- the file in git it syncs with
  meta      jsonb not null default '{}',   -- everything else: facets, keywords, captions, links, sources, mirrors
  created   timestamptz not null default now(),
  updated   timestamptz not null default now(),
  primary key (space, id)
);
create index things_meta on things using gin (meta);

-- What people think of a thing, in their own words
create table reviews (
  id        uuid primary key default gen_random_uuid(),
  space     text not null,
  thing     text not null,
  reviewer  uuid references users,         -- null for reviews from git, the reviewer named in meta
  text      text not null,
  picture   text,                          -- a storage path
  meta      jsonb not null default '{}',
  created   timestamptz not null default now(),
  foreign key (space, thing) references things
);

-- One like per person per thing
create table likes (
  space     text not null,
  thing     text not null,
  liker     uuid not null references users,
  created   timestamptz not null default now(),
  primary key (space, thing, liker),
  foreign key (space, thing) references things
);

-- A thing's snapshots and recorded runs (speedruns, cozy sessions), shared and traded
create table runs (
  id        uuid primary key default gen_random_uuid(),
  space     text not null,
  thing     text not null,
  owner     uuid not null references users,
  kind      text not null,                 -- snapshot, journal
  file      text not null,                 -- a storage path: the zip, the JOURNAL.yml
  parent    uuid references runs,          -- the snapshot or run it started from
  meta      jsonb not null default '{}',   -- title, notes, timeline chat, machine time
  created   timestamptz not null default now(),
  foreign key (space, thing) references things
);

-- Counts, kept by the day so they can be summed and charted
create table counts (
  space     text not null,
  thing     text not null,
  day       date not null,
  views     integer not null default 0,
  plays     integer not null default 0,
  primary key (space, thing, day)
);
```

Lists (a top ten, a guide's tour, someone's favorites) are the library's lists
([ACCOUNTS-AND-LIBRARY.md](ACCOUNTS-AND-LIBRARY.md#storage-and-the-library-in-it-proposed)),
whose items can point at things by `(space, id)`.

## The first use

Don's review of Alien Musk is the first review, in git in
`packages/cabinet/hypercard/stacks/alienmusk/STACK.yml` under `reviews:`. The first things to sync
are HyperSpace's stacks, from `packages/cabinet/hypercard/stacks/`.

## Steps

1. The tables: `apps/ties/db/init/006_craftspaces.sql`, written, not applied yet.
   `scripts/provision-db-roles.sh` applies the init files (it also reasserts every role and
   password), or it can be run by hand with `psql`.
2. The sync: each collection's files into `spaces` and `things`, and their reviews into `reviews`,
   run with the pack builds.
3. The push back: rows changed on the site written to their files and committed.
4. An API: a thing with its reviews, likes and runs; post a review or a like when signed in.
5. The pages: a thing's page shows its reviews and likes, and a signed-in person adds their own.
6. Export: a person's reviews, likes, things and runs as plain files, from their account page.
