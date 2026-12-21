# The browser ecosystem: replacing the Exchange without asking permission

*Soul City's specification for Sims 1 tools that run in the browser:
reading and writing saves with consent, with no zip files, no file
Explorer and no dead Share button. The machine-readable specification is
[browser-ecosystem.yml](browser-ecosystem.yml).*

This is a local user interface that runs entirely in the browser, plus an
optional catalog server. It reads and writes UserData saves with the
player's consent, and replaces the Internet button in the game's control
panel (the UCP) with something at least as convenient and much more
capable.

## The problem

The Steam Legacy Collection (January 31, 2025) shipped the game without
any way to share what players make: no Exchange server or upload
pipeline, no Internet or Share button in the UCP, no cloud sync for Auto
Generate Web Pages, and no Sims Creator in the bundle
([the research](../../characters/will-wright/sources/sims1-legacy-collection-exchange-gap/README.md)).
The community works around this with zip files made by hand,
SimFileShare, Tumblr and Discord. Players have to leave the game, open a
file manager and relearn 2005 workflows, with worse discovery and no
official support.

## The vision

- **No zip, no Explorer.** The user never has to find UserData paths. The
  browser app (a PWA, or WebView2 embedded in SoulAngel) opens the save
  tree through the File System Access API or a native FileBridge.
- **Replaces the Internet button.** One click on "Share this lot" parses
  the IFF or FAM file, validates it, shows a consent dialog, and then
  publishes to the catalog, copies a SimFileShare link, or opens a pull
  request to the GitHub catalog branch.
- **Offline first.** A service worker and local cache let you browse
  catalogs, install objects, edit Family Album YAML and run compatibility
  checks without a network connection, and sync when you're online.
- **Consent everywhere.** Nothing is uploaded without explicit consent for
  each item: public, unlisted link, metadata only, or local draft.

## What it can do

Reading save files: once the user grants access to the folder, the app
indexes Neighborhoods, Houses, Characters, Web Pages, Downloads and
Objects, and parses IFF headers, GUID tables, family trees and lot
metadata into a searchable local catalog. A "file cop" copies lots,
families and objects between neighborhoods, with a preview of how GUIDs
will be remapped and a shopping list of missing dependencies. A GUID
collision manager detects duplicates on install. A compatibility engine
checks expansion flags and engine versions. The graveyard manager lists
urns and tombstones found in the save, for resurrecting, killing and
cloning characters, each with the operator's consent.

Sharing goes through a full pipeline: parse, validate, virus scan,
compatibility report, consent, upload and catalog entry. It links to
existing sites rather than replacing them: SimFileShare links are indexed
in CARD metadata, ModTheSims and TSR are deep-linked with their VIP tiers
left alone, and free objects live in git, where pull requests serve as
the modern Exchange upload ([the distribution
model](github-distribution-model.md)). Safety comes from server-side
scanning, an allowlist of file extensions (no executables), a quarantine
queue and chains of attribution. The SimFileShare compromise in April
2025 showed that an account alone should never be trusted.

## The gap-fill matrix

Each feature missing from the Legacy Collection has a named replacement.
The dead Internet button becomes the browser hub and a tray hotkey.
Generate Web Pages becomes the local album generator with one-click
publishing. Hand-made zip files become FileBridge, which finds the Steam
UserData folder automatically. SimFileShare's missing search becomes the
CARD index. Custom objects missing from shared lots become a shopping
list with one-click download. GUID collisions are handled by the remap
manager. The missing Sims Creator is out of scope for version 1 (we link
to the Transmogrifier documentation instead). The user interface, which
is tiny at 4K, gets documented workarounds plus SoulAngel's
text-to-speech and Simplifier accessibility features.

## Rollout

1. **Web:** browse CARD catalogs stored in git; a Steam Community Guide
   pointing at repository roots; a read-only save parsing demo in the
   browser.
2. **Local write:** FileBridge or the directory picker, to install
   objects, use the file cop and edit Family Album YAML.
3. **Publish:** upload with consent to the catalog server, with virus
   scanning and compatibility checks.
4. **SoulAngel:** WebView2 shell, tray watcher, stream integration and
   the graveyard manager
   ([the sims1 Soul Bridge](sims1-soul-bridge.md)).

## Related

- [SoulAngel](soul-angel.md) · [sims1 Soul Bridge](sims1-soul-bridge.md)
- [GitHub distribution model](github-distribution-model.md) · [Steam guide strategy](steam-community-guide.md)
- [The Exchange gap research](../../characters/will-wright/sources/sims1-legacy-collection-exchange-gap/README.md)
