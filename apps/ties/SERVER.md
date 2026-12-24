# The server jump

Caddy still serves `current` off a symlink. The container is the lid:
`/proxy`, `/view`, `/api/auth`. If it dies, the encyclopedia still reads.

A new image, from the laptop, is two deploys of the same commit, image first:

```
gcloud compute ssh ebike-safari-1 --zone=europe-west4-a --project=ebike-safari \
  --command="sudo SVELTE_ADAPTER=node bash /opt/WillWrightShowForFood/scripts/server-deploy.sh hyperties"  # 1. image
bash scripts/deploy-remote.sh hyperties                                  # 2. files
```

Step 1 builds `wwsff/hyperties:<id>` and recreates the container from it, but leaves `current`
pointing at a node release, which Caddy cannot serve as files: the site 404s until step 2. Step 2
restages the files under the same id, and since that image now exists it recreates the container
from it again. Plain `deploy-remote.sh hyperties` alone keeps whatever image matches its id, or
leaves the container as it was.

The image runs the server build `build-app.sh --mode node` makes on the VM. Workspace and
MicropolisCore packages are bundled into it (`vite.config.js` `ssr.noExternal`), and the image
installs only the npm packages the build leaves external (`deploy/Dockerfile`).

Same commit id tags `/data/releases/hyperties/releases/<id>` and
`wwsff/hyperties:<id>`. Build the image on linux.

| Path | Who |
|---|---|
| `/` articles | Caddy, files |
| `/proxy/gwern/…` | container, courtesy fetch, cache at `/data/hyperties/cache` |
| `/api/auth/*` | container, users + sessions in database `hyperties` |
| `/view/:id` | 501 until there is a views table |

Caddyfile: `deploy/hyperties-node.Caddyfile`. Rollback of the files is still
`deploy-app.sh --rollback <id>`.

`/microm8/` needs `static/microm8/microm8.wasm` and `wasm_exec.js`, which are gitignored. The
VM has no Go. `build-app.sh` fetches them by release key
(`packages/cabinet/scripts/microm8-wasm.mjs --fetch`) from
`https://storage.googleapis.com/wwsff-artifacts/microm8/<key>/`, checking `SHA256SUMS`. The key
hashes FORK.yml's base commit and Go version, the build flags and every patch, so a commit
names its module without anyone bumping a version.

The `microM8 module` workflow (`.github/workflows/microm8.yml`) builds and publishes a new key
when a patch or FORK.yml changes on main. A deploy started before it finishes waits up to
`MICROM8_WAIT` seconds (900) for it. Objects are write-once and cached as immutable.

The bucket is in ebike-safari, europe-west4, public read. GitHub Actions writes through
Workload Identity Federation (pool `github`, provider `github`, limited to this repository) as
`wwsff-ci@ebike-safari.iam.gserviceaccount.com`, which holds only `storage.objectCreator` on
the bucket. No key file exists. To publish by hand instead, as an account with write access:

```
cd packages/cabinet
node scripts/microm8-wasm.mjs --patches && node scripts/microm8-wasm.mjs --publish
```

## Access logs and the log report

Caddy writes every request for every site on the VM as JSON, one file per site, in
`/data/caddy/logs/` ([access-log.caddy](deploy/access-log.caddy)). Files roll at 100 MB, are
gzipped, and are kept for a year.

[GoAccess](https://goaccess.io) reads all of them, rolled files included, and rebuilds one report
every ten minutes ([goaccess.sh](deploy/goaccess.sh), the `goaccess` service in
[docker-compose.yml](../ebike-safari/deploy/docker-compose.yml)). It has a panel for each site and
countries from the free [DB-IP City Lite](https://db-ip.com/db/lite.php) database in
`/data/caddy/geo/`.

The report is at https://hyperties.org/admin/logs/ ([admin-logs.caddy](deploy/admin-logs.caddy)).
The user name is `admin`. The password is in `/data/secrets/goaccess/admin-password` on the
server, and Caddy checks it against a bcrypt hash in `/data/caddy/secrets/admin-auth.caddy`. To
change it, write a new password to the first file, put the output of
`docker exec deploy-caddy-1 caddy hash-password --plaintext '<password>'` in the second, and run
`scripts/reload-ingress.sh`.
