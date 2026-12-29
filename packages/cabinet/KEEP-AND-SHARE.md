# Keep and share: mirrors, accounts, and snapshots from the browser to GitHub [designed]

The Machine Room keeps a copy of everything it runs that someone else controls, so the room
keeps working when another site goes away. It lets people sign in with accounts they already
have, GitHub first. Every snapshot can be saved in three places: the browser, hyperties.org,
and the person's own GitHub repo. A snapshot that keeps changing becomes a branch, with one
commit for each save. GitHub then does what it already does well (issues, pull requests,
review, stars, Pages), and the room doesn't rebuild any of it.

This file ties together plans made elsewhere:
- [CARTRIDGES.md §7](CARTRIDGES.md#7-git-your-own-repo-a-pull-request-ci-deploy): commits and
  pull requests from the page;
- [SAVE-FILES.md](SAVE-FILES.md#where-saves-live): the save format and where saves live;
- [PRESERVATION.md](PRESERVATION.md): the Internet Archive as a partner;
- the Snap! Cloud hyperties.org already runs
  ([snapcloud.js](../../apps/ties/src/lib/server/snapcloud.js)).

## 1. Mirrors: a copy of everything not under our control

**What is mirrored.** Anything a cartridge loads from another site: disk and tape images,
Smalltalk and Squeak images, ROMs, fonts, manuals, scans, music, the pages a guide links to.
Freudenbergs.de, which held Vanessa Freudenberg's SqueakJS images, went offline, and her
launcher's links broke with it. That is the case this plan is for.

**Where the copies live.**
- **Our cloud storage is the copy the room uses.** It is on our own server and storage, which
  are faster than any archive. These are the `/packs/` trees the machines already load
  (`/packs/sparc/`, `/packs/squeak/`, the ITS and TOPS-10 packs), uploaded by the
  `*-packs-upload.sh` scripts in [scripts/](scripts/).
- **The Internet Archive holds a second copy.** We submit what it doesn't already have: Save
  Page Now for pages, and items for collections of files, each with its provenance. The Archive
  can go offline, and on 28 December 2026 it did for a while, so it is never the only copy and
  never the copy a page loads from.
- **Git holds only the manifest.** The files stay out of git, with no Git LFS; the
  manifest lists each file's SHA-256 and size, where it came from, when it was fetched, and the
  Wayback Machine address if there is one. [squeak/PACKS.yml](squeak/PACKS.yml), written by
  [squeak-mirror.mjs](scripts/squeak-mirror.mjs), is the first of these.

**How a file is fetched.** The mirror scripts try sources in order and record which one
answered:
1. the original site;
2. known mirrors of it, such as files.squeak.org for every Squeak release, Scratch's own
   download site, and the Smalltalk Zoo at the Computer History Museum;
3. the Wayback Machine, waiting and backing off when it asks;
4. a copy someone hands us. Its hash is checked against any copy found later.

Each world or cartridge names its sources in its catalog entry, so the next person can see
where everything came from.

**Credit, not caveats.** Each mirrored file keeps its authors' names, its license file, and a
link to where it came from. That is how the room credits the people whose work it runs.

## 2. Accounts: our own, joined to others

**hyperties.org keeps its own user database**
([auth.js](../../apps/ties/src/lib/server/auth.js)). That is what every machine page and the
Snap! Cloud already use. A person can then connect other accounts to it, the way many sites
offer "connect your GitHub account":
- **The `connected_accounts` table** joins each external account to a hyperties.org user:
  provider, the account's id and name, the scopes granted, and the token, sealed.
- **Tokens stay on the server.** A token is held by the server, never in the page's storage,
  as [CARTRIDGES.md §7](CARTRIDGES.md#7-git-your-own-repo-a-pull-request-ci-deploy) already
  requires. The page asks the server to act, and the server checks the request and makes the
  call.
- **Sign in with any connected account,** once it is connected. New accounts can then come
  from GitHub instead of only by invitation, if Don chooses.
- **Each site decides what is possible.** We connect wherever the other site offers a way:
  OAuth, a GitHub App, or keys the person pastes, such as the Internet Archive's upload keys.
  Where a site offers nothing, its account isn't connectable.

**GitHub is the first account to connect,** and the most useful:
- **It is a GitHub App,** asking only for contents, issues and pull requests, on the
  repositories the person picks.
- **It covers storage, publishing and collaboration.** Connecting it gives storage
  (repositories), publishing (Pages), and collaboration (issues, pull requests, review,
  discussions, stars).
- **It matches how [MOOLLM](https://github.com/SimHacker/moollm) already works.** MOOLLM keeps
  its characters, skills and worlds in GitHub repos, so a Machine Room snapshot and a MOOLLM
  world can live in the same repo.

## 3. Snapshots in three tiers

Every machine's Snapshots panel ([SnapshotsPanel.svelte](../../apps/ties/src/lib/SnapshotsPanel.svelte))
gets the same three destinations, whatever the machine is: the PDP-7, Micropolis, Snap!,
SqueakJS, the SPARCstation.

| Tier | Who | What it is | Status |
|---|---|---|---|
| **This browser** | anyone, signed in or not | the snapshot shelf (IndexedDB and the origin private file system); download and upload as a zip | built |
| **hyperties.org** | anyone signed in | uploaded to our cloud storage under the person's account; private, shared by link, or published to the catalog | built for Snap! projects (the Snap! Cloud); planned for every snapshot |
| **Your GitHub repo** | anyone with GitHub connected | committed to a repo and branch the person picks, by GitHub's Git Data API, with no clone | planned |

**Saving to one tier doesn't move the others.** Each save goes to the tiers the person has
switched on. The panel shows which tiers hold each snapshot and whether they agree, by its
SHA-1.

**A snapshot that keeps evolving is a branch.**
- **History becomes git history.** Snapshots already name the one they continued from (`from`,
  kept by [snapshot-parent.js](../../apps/ties/src/lib/snapshot-parent.js)). On GitHub that
  chain is a branch.
- **Every save is a commit.** It writes the changed files and links back to the commit before
  it. A save to the branch's tip moves the branch forward, so one city or one world keeps
  growing in a single branch.
- **Loading an older commit and saving starts a new branch** from it, so it never rewrites what
  is there.
- **A Micropolis city's timeline is the plainest case.** Each save of the city is a commit, the
  commit message says what happened ("year 1923, population 14,200, a fire in the industrial
  zone"), and GitHub's history view becomes the city's history.

**Big files go to the server, not git.** A Micropolis city or an Apple //e save is small and
commits as it is. A SPARCstation's disk or a Squeak image is too big for git:
- the commit holds the manifest, with each large file's hash and size;
- the bytes go to our cloud storage, stored once by hash, as
  [SAVE-FILES.md](SAVE-FILES.md#where-saves-live) already stores a disk once;
- a repo can still be cloned and read, and anyone opening it from hyperties.org gets the
  bytes from our storage.

**Commit cadence.** Each save is about four requests, well inside GitHub's limit of 5,000 an
hour for each user. Autosave can commit on a timer, or when the machine reaches a point worth
keeping, such as a year passing in the city.

### Soulvenirs

A **soulvenir** is a souvenir brought home from a trip into a game: the game, the high scores,
the character's name, and whatever else the Machine Room can read from the game's save or its
memory. It can come from Hard Hat Mack, a guess-the-number game on the PDP-7's teletype, or Lunar
Lander. Soulvenirs collect like stickers on a travel trunk, earn badges, and become family album
pages: YAML Jazz metadata, a Markdown description for the story, and the pictures and clips,
which import and export everywhere.
- **Most importantly, it is a snapshot you can jump back into**: your own game, as you left it,
  resumed with one click.
- **Kept in the same tiers as snapshots**: the browser, hyperties.org, and your GitHub repo.
- **The snapshot is the trip's record**: the soulvenir points at the snapshot it was read from,
  so you can go back to the moment it came from.

The design, with the souvenir and album page types it builds on, is in MOOLLM's
[Soul City souvenirs](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/SOUVENIRS.md#soulvenirs-what-you-bring-home-from-a-trip-into-a-game).

## 4. GitHub as the meeting place

Once a person has connected GitHub, the room uses what GitHub already has instead of building
its own:
- **Issues** on a snapshot: "this city floods in 1950", with a link that opens the city at that
  commit.
- **Pull requests** to someone else's city, world or cartridge. The page forks, branches, commits
  and opens the pull request when the person can't push, as
  [CARTRIDGES.md §7](CARTRIDGES.md#7-git-your-own-repo-a-pull-request-ci-deploy) describes.
- **Review**: GitHub's diff of a save's YAML shows what changed, and a link to each side opens
  both running.
- **Curation**: stars, topics (a `machine-room` topic finds every repo of snapshots), lists,
  and forks as remixes.
- **Publishing**: a repo's Pages site can show its snapshots, and a hyperties.org link
  (`?cart=gh:owner/repo/path@ref`) opens any of them running.
- **Discussions** for the retrocomputing and computer history community around a machine or a
  collection.

The room's own catalog lists what people have published from their repos, beside the room's own
entries.

## Order of work

1. **Mirrors.** Fallback sources in [squeak-mirror.mjs](scripts/squeak-mirror.mjs), then the
   same manifest form for every pack. Submit to the Internet Archive what it lacks.
2. **Snapshots on hyperties.org** for every machine, as the Snap! Cloud already does for Snap!
   projects: upload, list, share by link, open.
3. **The GitHub App, and connected accounts.** Sign-in with GitHub comes with it.
4. **Saving to a repo.** One commit for each save, a branch for each evolving snapshot, and
   Micropolis's city timeline first.
5. **Pull requests, issues and links from the page,** and the catalog listing published repos.
6. **More connected accounts,** wherever another site offers a way to connect.

↑ [README](README.md) · [CARTRIDGES](CARTRIDGES.md) · [SAVE-FILES](SAVE-FILES.md) · [PRESERVATION](PRESERVATION.md) · [SQUEAK](SQUEAK.md) · [SNAP](SNAP.md)


## Private disks, for everyone (Don, 29 December 2026) [designed]

An account comes with storage on the server, and with it disk images of your own: a `/private`
disk for your machines, made, filled, mounted and unmounted from the page, where the page lets you
manage your disk images and where each is mounted in your own machines. Today there is one, Don's
private source disk, and it is mounted by typing its code into the SPARC page's private disk
field (The disk). That is the start of a sharing system for every resource the Machine Room has,
disks first, with the three kinds of visibility YouTube gives a video:

- **private**: only you;
- **unlisted**: anyone who has the link or the code;
- **public**: anyone, and in the catalog if you put it there.

Sharing is a fundamental capability, not a feature: snapshots, disks, cartridges, journals and
collections all travel the same way, from one person to another, or out to everyone.
