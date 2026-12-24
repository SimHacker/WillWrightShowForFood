#!/bin/sh
# Rebuild the GoAccess report every ten minutes from every access log Caddy has written:
# the live ones and the rolled, gzipped ones, all sites together, with a panel per site.
# Run by the goaccess service in apps/ebike-safari/deploy/docker-compose.yml.
set -u
GEO=/geo/dbip-city-lite.mmdb
while :; do
	set -- /logs/*.log*
	if [ -e "$1" ]; then
		geo=""
		[ -f "$GEO" ] && geo="--geoip-database=$GEO"
		for f in "$@"; do
			case "$f" in
			*.gz) gzip -dc "$f" ;;
			*) cat "$f" ;;
			esac
		done | nice goaccess - --log-format=CADDY --no-global-config $geo \
			--html-report-title="hyperties.org and ebike-safari.com" \
			-o /report/index.tmp.html &&
			mv /report/index.tmp.html /report/index.html
	fi
	sleep 600
done
