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

dnf install -y docker git python3
dnf install -y docker-compose-plugin || true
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
