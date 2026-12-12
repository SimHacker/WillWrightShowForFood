# Sourced by the scripts that reach the VM. When gcloud's active account cannot see the
# instance, the first other credentialed account that can is used for this run, through
# CLOUDSDK_CORE_ACCOUNT; gcloud's own configuration is left as it is. Needs PROJECT, ZONE and
# INSTANCE set.
gcloud_can_see() {
	CLOUDSDK_CORE_ACCOUNT="$1" gcloud compute instances describe "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --format='value(status)' >/dev/null 2>&1
}

if [[ -z "${CLOUDSDK_CORE_ACCOUNT:-}" ]] && ! gcloud compute instances describe "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --format='value(status)' >/dev/null 2>&1; then
	for account in $(gcloud auth list --format='value(account)' 2>/dev/null); do
		if gcloud_can_see "$account"; then
			export CLOUDSDK_CORE_ACCOUNT="$account"
			echo "gcloud: the active account cannot reach $INSTANCE; using $account for this run" >&2
			break
		fi
	done
fi
