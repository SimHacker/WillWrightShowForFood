-- CraftSpace tables (server/CRAFTSPACES.md): one set for every collection, keyed by its space.
-- The files in GitHub are the single source of truth; these tables are a copy kept in step with
-- them, and what changes here is written back to the files. Nothing imports into them yet.

-- A collection: hyperspace, catspace, reading-room, ...
CREATE TABLE IF NOT EXISTS spaces (
  space     text primary key,              -- lower case: hyperspace, machinespace
  title     text not null,                 -- what people see: HyperSpace
  meta      jsonb not null default '{}'    -- facets, magnets, defaults, the pack it builds
);

-- A thing in a space: a stack, a cat photo, a talk, a machine
CREATE TABLE IF NOT EXISTS things (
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
CREATE INDEX IF NOT EXISTS things_meta on things using gin (meta);

-- What people think of a thing, in their own words
CREATE TABLE IF NOT EXISTS reviews (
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
CREATE TABLE IF NOT EXISTS likes (
  space     text not null,
  thing     text not null,
  liker     uuid not null references users,
  created   timestamptz not null default now(),
  primary key (space, thing, liker),
  foreign key (space, thing) references things
);

-- A thing's snapshots and recorded runs (speedruns, cozy sessions), shared and traded
CREATE TABLE IF NOT EXISTS runs (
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
CREATE TABLE IF NOT EXISTS counts (
  space     text not null,
  thing     text not null,
  day       date not null,
  views     integer not null default 0,
  plays     integer not null default 0,
  primary key (space, thing, day)
);
