#!/usr/bin/env bash
# Idempotent EC2 runtime bootstrap executed through the reviewed SSM role.
set -Eeuo pipefail
umask 077

SHA="${1:-}"
if [[ ! "$SHA" =~ ^[a-f0-9]{40}$ ]]; then
  echo '40-character commit SHA required' >&2
  exit 2
fi
if [[ "${EUID}" -ne 0 ]]; then
  echo 'Root execution through SSM Run Command required' >&2
  exit 2
fi

REPO=/opt/kravia/repo
DEPLOY=/opt/kravia/deploy.sh
STATUS_MARKER=/run/kravia/bootstrap-status
mkdir -p /run/kravia
trap 'rc=$?; printf "KRAVIA_BOOTSTRAP_FAILED sha=%s line=%s status=%s\\n" "$SHA" "$LINENO" "$rc" > "$STATUS_MARKER"; exit "$rc"' ERR

if command -v dnf >/dev/null 2>&1; then
  dnf install -y docker git python3
  dnf install -y docker-compose-plugin || true
elif command -v yum >/dev/null 2>&1; then
  yum install -y docker git python3
  yum install -y docker-compose-plugin || true
elif command -v apt-get >/dev/null 2>&1; then
  apt-get update -y
  DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io docker-compose-plugin git python3 curl
else
  echo 'Supported package manager not found' >&2
  exit 1
fi
systemctl enable --now docker
docker compose version >/dev/null

install -d -m 0700 -o root -g root /opt/kravia
install -d -m 0700 -o root -g root /etc/kravia
install -d -m 0700 -o 10001 -g 10001 /var/lib/kravia/private-vault

if [[ -e "$REPO" && ! -d "$REPO/.git" ]]; then
  echo "$REPO exists but is not a Git checkout" >&2
  exit 1
fi
if [[ ! -d "$REPO/.git" ]]; then
  git clone --quiet https://github.com/vamsimarripudi/kraviaprivatelimited.git "$REPO"
else
  git -C "$REPO" fetch origin main --quiet
fi

curl --fail --silent --show-error --location \
  "https://raw.githubusercontent.com/vamsimarripudi/kraviaprivatelimited/$SHA/infra/aws/ec2/deploy.sh" \
  --output "$DEPLOY"
chown root:root "$DEPLOY"
chmod 0700 "$DEPLOY"

echo "KRAVIA EC2 bootstrap ready for $SHA"
