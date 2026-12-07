# packages/

Shared libraries for the **evolving organism** — abstract reusable parts from show harvests
so other organisms (repos, shows, forks) can compose them.

**Person prose and media** stay in [`characters/`](../characters/README.md) ([`character-colocation.yml`](../process/character-colocation.yml)).
**Code** that generalizes across shows lands here.

| Layer | Path | What gets abstracted |
|-------|------|----------------------|
| **Skills** | [`../skills/`](../skills/README.md) | MOOLLM protocols, CARD/SKILL.md — agent + human runnable |
| **Packages** | `packages/*` | TypeScript, Python, WASM — `@wwsff/*` libs |

**Scoreboard:** we judge **cost to ship** (tokens, spend, time — efficiency vs extravagance)
AND **solution quality** (taste, power). Then **merge** the winner back via PR and **extract**
what's reusable here — don't leave genius on a dead branch.

| Package | Status |
|---------|--------|
| [`wwsff-tooling/`](wwsff-tooling/README.md) | Dev utilities stub (verify, future sync) |
| [`tiny-teco/`](tiny-teco/README.md) | TinyTeco (`@wwsff/tiny-teco`) — ITS subset, Minsky 1981 mail |
| [`cabinet/`](cabinet/README.md) | Cabinet (`@wwsff/cabinet`) — emulator backplane; PDP-7 first plugin |
| [`ecg/`](ecg/README.md) | ECG (`@wwsff/ecg`) — Embedded Constraint Graphics as courseware; design stage |
| [`turing/`](turing/SCHEMA.yml) | YAML-Jazz Turing machines (Cherniak-class + UTMs); the recovered PCOMP disk in [`PCOMP.md`](turing/PCOMP.md) |
| [`bridge/`](bridge/README.md) | Bridge (`@wwsff/bridge`) — the base layer for game bridges: binary records declared as data and encoded back over the original bytes, comment-preserving YAML Jazz merges, world locations as `FILE#key/sub`. Used by the cabinet's Wizardry worlds |
| [`flavors/`](flavors/README.md) | Flavors (`@wwsff/flavors`) — directories that inherit from directories: bases and mixins, C3 precedence, merge-patch overlay rules, comments kept, YAML/JSON/OGDL and plugin syntaxes in and out, files kept at their flavor's path, LiquidJS templates, recipe steps with output/zip builders, and an optional full form of who set what. The cabinet's cartridges are its first user |
| [`sunos-bar/`](sunos-bar/README.md) | SunOS bar (`@wwsff/sunos-bar`) — reads SunOS 4 bar archives from raw 1/4-inch Sun tape dumps; compress(1) decoding; reads past damaged blocks. Tested on a 1992 Turing Institute tape |
| [`sunos-ufs/`](sunos-ufs/README.md) | SunOS UFS (`@wwsff/sunos-ufs`) — reads, writes and checks SunOS 4 disk images (Sun label, 4.3BSD-Tahoe UFS) in Node or a browser, over images or written-sector overlays; installs tars, packs images, moves a saved machine's disk writes into a new image, pushes images to the server. Checked against SunOS's own `fsck` |

For now the code stays in the repos it is already in. ECG and the music engine
(`@wwsff/cabinet`, export `./dance`) are here. Ties imports both. VitaMoo is in
[MicropolisCore](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo), and a
demo that needs the picture embeds [vitamoo.space](https://vitamoo.space). The blend is the
seam between them: weights and a configuration.

The plan, on hold: a new monorepo for the MIT-licensed reusable modules, with some apps in it
too. Packages and apps of every language live there together. An app big enough for its own
audience gets its own repo. The GPL Micropolis code stays in MicropolisCore. VitaMoo is Don's,
so he can relicense it less restrictively and bring it out with the other reusable work.
Nothing moves until that repo exists.

Python packages can live here too (`packages/foo/pyproject.toml`) when we add them.

See [`../process/showmaker-network.yml`](../process/showmaker-network.yml#evolving-organism).
