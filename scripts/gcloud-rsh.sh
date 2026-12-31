#!/usr/bin/env bash
# rsync's remote shell for the VM (rsync -e scripts/gcloud-rsh.sh): rsync calls it with the host
# and the command to run there, and it runs that command over gcloud compute ssh, as the uploads
# reach the VM everywhere else. Needs GCP_PROJECT and GCP_ZONE; CLOUDSDK_CORE_ACCOUNT as the
# caller set it (gcloud-account.sh).
set -euo pipefail
if [[ "${1:-}" == "-l" ]]; then shift 2; fi
host="$1"
shift
exec gcloud compute ssh "$host" --zone="${GCP_ZONE:?}" --project="${GCP_PROJECT:?}" --quiet -- "$@"
