#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
compose=(docker compose --env-file .env)
if [[ -f .env.release ]]; then compose+=(--env-file .env.release); fi
backup_root=$(realpath -m "${1:-backups}")
umask 077
mkdir -p "$backup_root"
work=$(mktemp -d "$backup_root/.incomplete.XXXXXXXX")
name="$(date -u +%Y%m%dT%H%M%SZ)"
exec 9>.deploy.lock
flock -n 9
running=$("${compose[@]}" ps --status running -q backend)
cleanup() {
  if [[ -n $running ]]; then "${compose[@]}" start backend; fi
}
trap cleanup EXIT
if [[ -n $running ]]; then "${compose[@]}" stop backend; fi
"${compose[@]}" exec -T mysql sh -ec '
  export MYSQL_PWD="$MYSQL_PASSWORD"
  exec mysqldump --single-transaction --no-tablespaces --set-gtid-purged=OFF -u "$MYSQL_USER" "$MYSQL_DATABASE"
' | gzip -c > "$work/database.sql.gz"
"${compose[@]}" run --rm --no-deps -T --entrypoint tar backend -C /data/uploads -czf - . > "$work/uploads.tar.gz"
( cd "$work" && sha256sum database.sql.gz uploads.tar.gz > SHA256SUMS )
cleanup
trap - EXIT
mv -T "$work" "$backup_root/$name"
printf '%s\n' "$backup_root/$name"
