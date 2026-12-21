# GitHub-backed distribution: catalogs and content in public repositories

*How Soul City distributes things: metadata catalogs and free content,
both in public repositories. The machine-readable specification is
[github-distribution-model.yml](github-distribution-model.yml).*

Soul City distributes metadata catalogs and, when the content isn't sold,
the content itself from public GitHub repositories: MOOLLM skills and
Soul City bridge payloads alongside Sims object repositories. This
replaces the way The Sims Resource (TSR) has players browse for files.
Creators' subscription sites are linked to from the catalog (federated),
not copied into it.

## The principle

Ship both: CARD and CATALOG indexes (CARD is MOOLLM's per-item metadata
file), and the `.iff`, `.fam` and playset binaries, whenever the creator
chooses free distribution on git. Entries with metadata only remain for
Internet Archive pointers, paid storefronts and content whose rights we
don't hold. GitHub is the long-term host. It provides version history,
forks, pull requests, blame and releases, and for the content we
distribute ourselves it replaces browse sites covered in ads and short
links that break. We still link to SimFileShare's permanent URLs and to
the paid archives of creators like Heather and Steve.

## What each kind of site is replaced by

- **The TSR model** (free files behind ads, a paid VIP tier for
  convenience, no version history, broken links) is replaced by a
  searchable CARD catalog in the repository: clone it or download a
  release zip, with install instructions in the tree and links in from
  the Steam guide.
- **The SimFileShare model** is only partly replaced. SimFileShare (SFS)
  remains fine for creators who post on Tumblr (Simblr), and we index
  their links in CARD metadata. Free objects native to our repositories
  live in GitHub, with no separate upload in another window.
- **The Exchange model** (uploading to thesims.ea.com, plus web pages
  generated locally) is replaced by a git pull request plus publishing to
  Soul City, with an optional tray watcher in SoulAngel that turns a
  saved game into a repository path or release tag.

## The repos

- [**WillWrightShowForFood**](https://github.com/SimHacker/WillWrightShowForFood):
  the show catalog, a Sims object repository and the Soul City hub
  index. Directories for each linked brand are in `catalogs/`, character
  rooms and source collections in `characters/`, episode files and
  bridge specifications in `repo-shows/`.
- [**moollm**](https://github.com/SimHacker/moollm): skills distributed as
  content. Installable protocols are in `skills/`, along with adventure
  rooms, character overlays and Soul City payloads. MOOLLM skills are
  content in the same way Sims objects are: they can be forked, they carry
  attribution, and homefun (work the audience does after a show and
  submits as a pull request) is merged back in.
- **MicropolisCore**: the engine and a playable WebAssembly version,
  with links to the catalogs.

## Federation rules

The design doesn't take business from existing creators: it sends buyers
to ZombieSims lifetime deals and to SimFreaks. Soul City provides
infrastructure and doesn't sell content
([landscape](../sims1-community-landscape.md)). Free on GitHub: the
SimProv giveaway pattern, Don's composable objects, show files and MOOLLM
examples. Linked only: paid sets and VIP convenience tiers, listed with
metadata CARDs. Never in a public repository: EA game binaries or
expansions, paid products without explicit permission, or executables
(prefer `.iff`, `.fam` or `.zip` with a README).

Each existing site and what replaces it: TSR's ad-supported browsing and
VIP tier become browsing git with CARD search and no ads. SimFileShare's
central short links, which have no search, become git permanent URLs plus
a searchable index. The Exchange's EA server becomes git pull requests
and Family Album YAML. [Tiny Life's
Workshop](../../repo-shows/will-wright-premiere/game-bridge-sims1-tinylife.md)
is linked in CARDs, and the soul-file bridge adds to the work of
[Ell](../../characters/ellpeck/README.md) rather than replacing it. MOOLLM
skill zips become the `skills/` tree, which keeps changing.

## Related

- [Soul City catalog](README.md) · [Browser ecosystem](browser-ecosystem.md)
- [Steam guide strategy](steam-community-guide.md) · [SoulAngel](soul-angel.md)
- [Sims 1 community landscape](../sims1-community-landscape.md)
