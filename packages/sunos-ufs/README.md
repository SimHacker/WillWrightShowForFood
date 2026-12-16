# @wwsff/sunos-ufs

Reads, writes and checks SunOS 4 disk images: the Sun disk label, and UFS as SunOS 4 has it
(4.3BSD-Tahoe, big-endian, with the dynamic cylinder group format). TypeScript with no
dependencies. Everything but the file and command line parts runs in a browser, over any
`BlockDevice`: a whole image in memory, a range-fetched one, or an overlay of written sectors on
top of one, as the page keeps them. Writes go to an overlay unless they are asked to go to the image.

It also does the image work around the emulated SPARCstation
([NEWS-WORKBENCH.md](../cabinet/sparcstation/NEWS-WORKBENCH.md)): installing an app's tar onto a
base image, building a sparse or packed image for download, moving a saved machine's disk
writes into an image, and putting the result on the server.

## Use

```sh
pnpm --filter @wwsff/sunos-ufs build
U="node packages/sunos-ufs/dist/cli.js"
$U info  disks/sunos414.hd                 # each file system: mount, size, free, clean
$U ls    disks/sunos414.hd /usr/local/bin
$U cat   disks/sunos414.hd /etc/fstab
$U put   disks/sunos414.hd ~/src/app /home/don/app --uid 100 --gid 10
$U install disks/sunos414.hd app.tar --prefix /usr/local
$U check disks/sunos414.hd                 # fsck -n of every file system
```

Paths are disk-wide: `/usr/local` goes to the file system the root's `/etc/fstab` mounts on `/usr`.
`--part g` takes paths inside one partition instead, `install` included, which is how a disk with
no `/etc/fstab` (the source disk) gets its trees. `--overlay page.spov` leaves the image alone
and reads and writes the page's overlay file. Every command that writes flushes the file systems
it touched, runs the check on each, and leaves a file system marked not clean if the check found
anything. `fix` rebuilds link counts, the maps and the counts, as `fsck -p` would.

```ts
import { OverlayBlocks, SunDisk, check, installTar, readTar } from "@wwsff/sunos-ufs";

const disk = new SunDisk(new OverlayBlocks(baseImage), true); // baseImage: any BlockDevice
for (const m of installTar(disk, readTar(tarBytes), { prefix: "/home/don", uid: 100, gid: 10 })) {
	m.fs.flush(Date.now() / 1000);
	console.log(m.mount, check(m.fs).problems);
}
```

`@wwsff/sunos-ufs/node` adds `FileBlocks` (an image file, kept sparse: a zero sector written over
a zero sector is skipped), `OverlayFile`, `createImage`, `cloneImage` and `sha1File`.

## Boot, work, save, flush, push

The usual round: boot the image in the page or the emulator, do some work on the machine, save the
machine, then make that work part of the image people download.

1. **Save.** The snapshot zip holds the machine and, in `scsi/N/written.yml` and `written.bin`,
   every disk sector written since the image was loaded.
2. **Flush.** `flush` moves those writes into a new image, and writes a snapshot that runs on it:

   ```sh
   $U snapshot desktop.zip --image disks/sunos414.hd   # its disks, its writes, how many differ
   $U flush desktop.zip disks/sunos414.hd --out disks/sunos414-desktop.hd --snapshot-out desktop-flushed.zip
   ```

   The new image is an APFS clone of the old one with only the changed sectors written. Many
   "written" sectors are the same as the image's (SunOS rewrites the superblock and the maps), and
   those are dropped. The new snapshot has no written sectors, and says which image it runs on in
   `scsi/N/disk.yml`: `sha1`, `name` and `blocks`. The cabinet carries that file through a load and
   the next save (`ScsiDisk.image`), so a snapshot saved from a flushed one still names its image.
   `flush` and `apply` check a snapshot's `disk.yml` against the image they are given and refuse
   a mismatch (`--no-verify` skips that).
3. **Push.** `push` puts an image on the server, at
   `/data/releases/hyperties/packs/sparc/<dest>`. With `--from <old image> --from-dest <its
   dest>`, when the server already has the old image and has `node`, it sends only the change:
   this package's `dist` and the sectors that differ, gzipped, applied to a reflink copy of the
   old image there, with the sha1 checked before the new image replaces anything. Otherwise it sends the
   whole image gzipped and unpacks it sparse. Without `--go` it only prints the `gcloud` commands
   it would run. It also writes the `.sha1` sidecar the page caches by.

Measured on the 4.1.4 desktop snapshot, 440 emulated seconds after power-on: 3,230 sectors
written; 1,677 differ from the image. The flushed snapshot is 6,746,397 bytes instead of
7,110,426. The new image's sha1 is the same every time
(`95998fbabb200fe971c13d300e14e75e17f95e6b`), and the change to send is 201 KB gzipped. Applied
in place to a clone of the old image, as the server does it, it gives the same sha1. The original pair
(old image, original snapshot) and the flushed pair (new image, flushed snapshot) were each run
for 30 more emulated seconds. All 23 state files came out identical. The disk each machine saw
was identical over every sector. A snapshot saved from the flushed one carried 186 written
sectors instead of 3,230, and its `disk.yml`.

`push --go` has not been run against the server yet.

## Building images

```sh
$U apply disks/base.hd app.spov desktop.zip --out disks/app.hd   # layers onto a clone
$U build disks/app.hd --out disks/app-fresh.hd --pack            # a fresh image, packed
$U diff  disks/base.hd disks/app.hd app.spov                     # the sectors that differ
```

A layer is a `.spov` overlay or a snapshot zip's disk writes (`--target N` picks the disk). `apply`
clones the image (`cp -c` on APFS, `cp --reflink=auto --sparse=always` on Linux) and writes the
layers on the clone. `--in-place` writes the image itself. `build` writes a new sparse image,
leaving out sectors that are zero. Three options leave out more:

- `--zero-swap`: partition `b`. It also holds the installer's miniroot, which nothing reads.
- `--zero-free`: the free fragments of each file system, only of file systems that are marked
  clean and pass the check.
- `--pack`: each file system rebuilt with the same geometry and every file at the front, in tree
  order, so a range-fetched disk reads files in a few long runs. `/boot` stays at its fragments,
  since the boot block holds its block list. Hard links, devices, symlinks, owners, modes and times
  are kept. Swap is left out too, unless `--keep-swap`. On the 4.1.4 disk it rebuilds `/`, `/usr`
  and `/home` in about 5 seconds. Fragmentation goes from 1.1% to none, with the same files and the same
  fragments used. The packed disk boots, and SunOS's `fsck` passes it.

**These three are only for an image that boots fresh.** A snapshot's kernel remembers its swap,
its buffer cache and the maps of every cylinder group. Under a snapshot, an image may only change
by exact composition: `apply`, or `flush`, which writes the snapshot's own sectors.

## Tested

`pnpm --filter @wwsff/sunos-ufs test`. The real-disk tests read `disks/sunos414.hd` and
`snaps/sunos414-desktop.zip` under `$SPARC_WORK` (default `~/GroundUp/git/sparcstation`), are
skipped when those are missing, and write only to overlays in memory, never to the images.

- The check (`fsck -n`, passes 1 to 5) agrees with the real disks exactly, rotational position
  tables included.
- Write, check, read back and remove, with files up to 17.5 MB (double indirect blocks), leaving
  the counts as they were. Repair of broken link counts and maps.
- SHA-1 against `node:crypto`; tar and SPOV round trips; a snapshot rewritten unchanged is the
  same zip, byte for byte.
- A tar installed across `/`, `/usr` and `/home` checks clean, and one installed within a single
  partition of a disk with no `fstab`.
- Pack into an overlay over zeros: the same files, directories and fragments, `/boot` at the same
  fragments, file contents equal.
- SunOS itself is the oracle. After this tool's writes, in MAME, `fsck -n` passed all three file
  systems; `cmp` and `sum` matched the files; symlinks, device nodes and deletions were as written.

## Notes

- **APFS and sparse files.** APFS keeps a file sparse only up to 127 separately written regions;
  at 128 it allocates the whole file. A 2 GB image built with many runs therefore takes 2 GB on the
  Mac, whatever its contents. A clone (`cp -c`) shares the original's blocks and costs only what
  changes. Node's `copyFileSync` with `COPYFILE_FICLONE` made a full copy, so `cloneImage` runs `cp`.
  Gzipped, or on the Linux server, the zeros cost nothing.
- Partition `b` carries the installer's miniroot, whose superblock says it is mounted on `/`, so
  mount points come from the root's `/etc/fstab`, not from the superblocks.
- Superblock copies sit at the start of every cylinder group, including group 0 at byte 16384. The
  stagger gap before them can be allocated.

## Next

- The page: a catalog entry naming the image a snapshot runs on, checked against `disk.yml`.
- Done: the NeWS workstation's two disks are built through it
  (`../cabinet/sparcstation/news-workstation/build.sh`).

## Mounting an image on the Mac [proposed] (Don, 16 December 2026)

A disk image mounted read-write on the Mac, at a directory, for building and browsing a disk
while no emulator runs on it: Finder, `cp`, an editor and `git diff` on a Sun's files, then
`sunos-ufs check` before it boots again. A running machine is another matter: its kernel holds
the superblock, cylinder groups, inodes and directories in memory and writes them back when it
likes, so a write from outside is lost or corrupts the file system. A running machine's files go
through its own kernel instead, by its NFS server through Titan
(`../cabinet/VIRTUAL-NETWORK.md`, "Titan on the network").

- **No FUSE.** The Mac has neither macFUSE nor FUSE-T, and macFUSE's kernel extension needs
  Recovery to allow. `mount_nfs` comes with macOS, so `sunos-ufs mount IMAGE DIR` serves the
  image as NFS version 3 over TCP on localhost, from Node, and mounts it:
  `mount -t nfs -o vers=3,tcp,port=P,mountport=P,locallocks,nolocks,noac localhost:/ DIR`. One
  program answers MOUNT and NFS on one port, so no portmapper.
- **What it needs from `Ufs`.** It has `lookup`, `stat`, `entries`, `readRange`, `writeFile`,
  `mkdir`, `unlink`, `rmdir` and symlinks. It lacks `rename`, a write at an offset, truncation,
  and setting a mode, owner or times on an existing inode. NFS writes come in pieces: a file
  open for writing is kept in memory and written whole at COMMIT, or when it has been quiet for
  a second.
- **Names and owners.** The Mac sees the image's own uids, gids and modes, as an NFS client sees
  any server's; a Mac user is not mapped to `don` or `root`. File handles are the inode number
  and its generation.
- **One writer.** `mount` takes a lock on the image, and the emulator and `sunos-ufs` refuse an
  image that is locked. `umount` flushes, unlocks and runs `check`.
- **Other disks later.** The same server can front any file system a cabinet emulates, through
  one interface: the PDP-10's, the Apple II's DOS 3.3 and ProDOS disks.

