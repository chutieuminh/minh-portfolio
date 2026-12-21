#!/usr/bin/env bash
set -euo pipefail
backup=$(realpath "${1:?Supply backup directory}")
[[ ${2:-} == --empty-environment ]] || { echo "Restore requires --empty-environment."; exit 1; }
project=${3:?Supply a dedicated empty Compose project name}
[[ $project =~ ^portfolio_restore_[a-z0-9_]+$ ]] || { echo "Use a dedicated portfolio_restore_* project name."; exit 1; }
cd "$(dirname "$0")/../.."
export API_GATEWAY_SUBNET=${RESTORE_API_GATEWAY_SUBNET:-172.31.239.0/24}
export NGINX_PROXY_IP=${RESTORE_NGINX_PROXY_IP:-172.31.239.10}
compose=(docker compose -p "$project" --env-file .env)
if [[ -f .env.release ]]; then compose+=(--env-file .env.release); fi
exec 9>".restore.$project.lock"
flock -n 9
( cd "$backup" && sha256sum --check --strict SHA256SUMS )
"${compose[@]}" up -d --wait mysql
tables=$("${compose[@]}" exec -T mysql sh -ec '
  export MYSQL_PWD="$MYSQL_PASSWORD"
  mysql -N -u "$MYSQL_USER" "$MYSQL_DATABASE" -e "SHOW TABLES"
')
[[ -z $tables ]] || { echo "Target schema already contains tables."; exit 1; }
"${compose[@]}" run --rm --no-deps -T --entrypoint sh backend -ec 'test -z "$(ls -A /data/uploads)"'
python3 - "$backup/uploads.tar.gz" <<'PY'
import re
import sys
import tarfile
with tarfile.open(sys.argv[1], "r:gz") as archive:
    for member in archive:
        if member.name in (".", "./") and member.isdir():
            continue
        if not member.isfile() or not re.fullmatch(r'(?:\./)?[a-f0-9-]{36}', member.name):
            raise SystemExit("Invalid upload archive member")
PY
gzip -dc "$backup/database.sql.gz" | "${compose[@]}" exec -T mysql sh -ec '
  export MYSQL_PWD="$MYSQL_PASSWORD"
  exec mysql -u "$MYSQL_USER" "$MYSQL_DATABASE"
'
"${compose[@]}" run --rm --no-deps -T --entrypoint tar backend --no-same-permissions -xzf - -C /data/uploads < "$backup/uploads.tar.gz"
echo "Backup restored to isolated project $project. Start and verify services using dedicated staging ports and origin."
