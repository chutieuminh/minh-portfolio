#!/usr/bin/env bash
set -euo pipefail

release=${1:?Supply a full Git commit SHA}
base=${2:?Supply a GHCR image prefix}
[[ $release =~ ^[0-9a-f]{40}$ && $base =~ ^ghcr\.io/[a-z0-9._/-]+$ ]]
cd "$(dirname "$0")/../.."
exec 9>.deploy.lock
flock -n 9

new_backend="$base/backend:$release"
new_frontend="$base/frontend:$release"
old_backend=
old_frontend=
if [[ -f .env.release ]]; then
  old_backend=$(sed -n 's/^BACKEND_IMAGE=//p' .env.release)
  old_frontend=$(sed -n 's/^FRONTEND_IMAGE=//p' .env.release)
fi
export BACKEND_IMAGE="$new_backend" FRONTEND_IMAGE="$new_frontend"
docker compose config --quiet
docker compose pull backend frontend migrate
docker compose up -d --no-recreate --wait mysql
docker compose --profile ops run --rm migrate

rollback() {
  if [[ -n $old_backend && -n $old_frontend ]]; then
    BACKEND_IMAGE="$old_backend" FRONTEND_IMAGE="$old_frontend"       docker compose up -d --no-deps --wait --wait-timeout 120 backend frontend nginx
  else
    docker compose stop nginx frontend backend
  fi
}
if ! docker compose up -d --no-deps --wait --wait-timeout 150 backend frontend nginx; then
  rollback
  exit 1
fi
if ! docker compose exec -T nginx wget -q -O /dev/null http://127.0.0.1:8080/internal-ready; then
  rollback
  exit 1
fi
umask 077
printf 'BACKEND_IMAGE=%s\nFRONTEND_IMAGE=%s\n' "$BACKEND_IMAGE" "$FRONTEND_IMAGE" > .env.release.tmp
mv .env.release.tmp .env.release
