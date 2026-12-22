#!/usr/bin/env bash
set -euo pipefail
umask 022

root=/opt/minh-portfolio
live="$root/live"
releases="$root/releases"
domain=tranngocminh.io.vn
services=(minh-portfolio-backend.service minh-portfolio-frontend.service)

healthy() {
  curl -fsS --connect-timeout 2 --max-time 5 --resolve "$domain:443:127.0.0.1" \
    "https://$domain/readyz" >/dev/null &&
  curl -fsS --connect-timeout 2 --max-time 5 --resolve "$domain:443:127.0.0.1" \
    "https://$domain/" >/dev/null
}

if [[ ${SSH_ORIGINAL_COMMAND:-} == check ]]; then
  healthy
  printf 'Portfolio deploy access verified.\n'
  exit
fi

if [[ ! ${SSH_ORIGINAL_COMMAND:-} =~ ^deploy\ ([0-9a-f]{40})$ ]]; then
  echo 'Expected deploy followed by a full Git commit SHA.' >&2
  exit 1
fi

sha=${BASH_REMATCH[1]}
exec 9>"$live/deploy.lock"
flock -w 120 9
previous=$(readlink -f "$live/current")
candidate=$(mktemp -d "$releases/$sha.XXXXXXXX")
chmod 755 "$candidate"
verified=false

activate() {
  local target=$1
  ln -sfn "$target" "$live/next"
  mv -Tf "$live/next" "$live/current"
}

restart() {
  sudo -n /usr/bin/systemctl restart "${services[@]}"
}

wait_until_healthy() {
  local attempt
  for attempt in {1..20}; do
    if healthy; then return 0; fi
    sleep 2
  done
  return 1
}

cleanup() {
  if [[ $(readlink -f "$live/current") == "$candidate" ]] && ! $verified; then
    echo 'Release interrupted or unhealthy. Returning to the previous portfolio release.' >&2
    if ! activate "$previous" || ! restart || ! wait_until_healthy; then
      echo 'The previous release did not pass the health check.' >&2
    fi
  fi
  if [[ $(readlink -f "$live/current") != "$candidate" ]]; then
    rm -rf -- "$candidate"
  fi
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

timeout 180 tar -xzf - --no-same-owner --no-same-permissions -C "$candidate"
test -f "$candidate/backend/dist/server.js"
test -f "$candidate/frontend/.next/standalone/server.js"
diff -qr --strip-trailing-cr "$root/approved-migrations" "$candidate/backend/migrations" || {
  echo 'Apply and verify the portfolio migration separately, then update the approved migration files on the VPS.' >&2
  exit 1
}
ln -s /var/cache/minh-portfolio-next "$candidate/frontend/.next/standalone/.next/cache"

activate "$candidate"
restart
wait_until_healthy
verified=true

for saved in "$releases"/*; do
  [[ -d $saved && $saved != "$candidate" && $saved != "$previous" ]] || continue
  [[ ${saved##*/} =~ ^[0-9a-f]{40}\.[A-Za-z0-9]{8}$ ]] || continue
  rm -rf -- "$saved"
done
printf 'Portfolio deployed %s\n' "$sha"
