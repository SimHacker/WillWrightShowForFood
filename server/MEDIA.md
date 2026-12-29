# Media: where the images and videos live

The photos, videos and memes the site shows (post images, CatSpace, demo recordings) are not in
git. They live on the VM's data disk, `/data/releases/hyperties/packs/media/<name>/`, which every
hyperties release links to as `/packs/`, so Caddy serves them at
`https://hyperties.org/packs/media/<name>/` with no change to its configuration. Videos stream:
Caddy's file server answers range requests, so a player can seek.

What is there is in git: `media/<name>.yml`, one manifest a folder, every file with its size and
sha1, written by the upload.

## Putting media up

Keep the originals in a folder on the Mac (`~/GroundUp/hyperties-media/<name>` by convention),
then:

    bash packages/cabinet/scripts/media-upload.sh ~/GroundUp/hyperties-media/cats cats

The folder goes over as one tar, is unpacked beside the old copy, checked file by file against
its sha1s (`MEDIA-SHA1SUMS`, served beside the files), and only then renamed over it, so a
half-finished upload never shows. Then commit `media/<name>.yml`.

CraftSpace collections built from media (CatSpace) are packs, not media folders: the pack
builder copies the pictures into the pack, and `packages/craftspace/scripts/craftspace-packs-upload.sh`
puts it at `/packs/craftspace/<id>/` on the same disk.

## Moving to cloud storage

Everything is addressed by its URL under `https://hyperties.org/packs/media/`, so moving is a
copy and a redirect: copy a folder to a bucket (`gcloud storage cp -r`), check the manifest's
sha1s there, and add a Caddy `redir` (or `reverse_proxy`) for `/packs/media/<name>/*` to the
bucket. Video alone can move first, since it is the bulk.
