# Agents working in this repo

**Never use the chat memory tool (`/memories`, session, user or repo scopes).** It stores notes
outside git, where no person or other agent will find them. If it is not in git it does not
exist. Plans, findings, preferences and to-dos go into the repo's own docs, next to the work
they describe, and get committed.

**Untracked files are Don's work in progress, not strangers.** When committing, add and commit
everything, untracked files included, unless Don says otherwise. Don't leave anything to fall
through the cracks.

**Building is not testing.** While developing, run only what bears directly on the change, and
only when it tells you something new. On the SPARCstation that is the `-dev` probe for the
program you are changing, which fetches the repo's files into a running snapshot in seconds,
or `psh` into the machine. Don't rebuild disks or snapshots to try a change. A rebuild remakes
snapshots, not tests: `sparc-snap.mjs rebuild` runs no probes unless they are named or
`--probes` is given, and nothing else runs alongside it.
