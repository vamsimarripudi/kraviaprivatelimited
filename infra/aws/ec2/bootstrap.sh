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
COMPOSE_VERSION=v5.8.1
BUILDX_VERSION=v0.39.1
COMPOSE_PLUGIN_DIR=/usr/local/lib/docker/cli-plugins
COMPOSE_PLUGIN="$COMPOSE_PLUGIN_DIR/docker-compose"
BUILDX_PLUGIN="$COMPOSE_PLUGIN_DIR/docker-buildx"
mkdir -p /run/kravia
rm -f "$STATUS_MARKER"
trap 'rc=$?; printf "KRAVIA_BOOTSTRAP_FAILED sha=%s line=%s status=%s\\n" "$SHA" "$LINENO" "$rc" > "$STATUS_MARKER"; exit "$rc"' ERR

install_compose_plugin() {
  local machine compose_arch expected checksum_tmp binary_tmp actual
  machine="$(uname -m)"
  case "$machine" in
    x86_64|amd64)
      compose_arch=x86_64
      expected=cf2713394ca63900da5d00e0be12045634cea93a504e1ab2f2ae24eed7f2d359
      ;;
    aarch64|arm64)
      compose_arch=aarch64
      expected=e169103deb35aa6633a78eca0a2a0658275d573dd689a33c839c71badfa00cce
      ;;
    *)
      echo "Unsupported EC2 architecture for Docker Compose: $machine" >&2
      return 1
      ;;
  esac

  checksum_tmp="$(mktemp)"
  binary_tmp="$(mktemp)"
  curl --fail --silent --show-error --location \
    "https://github.com/docker/compose/releases/download/$COMPOSE_VERSION/checksums.txt" \
    --output "$checksum_tmp"
  curl --fail --silent --show-error --location \
    "https://github.com/docker/compose/releases/download/$COMPOSE_VERSION/docker-compose-linux-$compose_arch" \
    --output "$binary_tmp"
  actual="$(sha256sum "$binary_tmp" | awk '{print $1}')"
  if [[ "$actual" != "$expected" ]]; then
    echo "Docker Compose checksum mismatch for $compose_arch" >&2
    rm -f "$checksum_tmp" "$binary_tmp"
    return 1
  fi
  grep -F "*docker-compose-linux-$compose_arch" "$checksum_tmp" >/dev/null
  install -d -m 0755 "$COMPOSE_PLUGIN_DIR"
  install -m 0755 "$binary_tmp" "$COMPOSE_PLUGIN"
  rm -f "$checksum_tmp" "$binary_tmp"
}

install_buildx_plugin() {
  local machine buildx_arch expected checksum_tmp binary_tmp actual asset
  machine="$(uname -m)"
  case "$machine" in
    x86_64|amd64)
      buildx_arch=amd64
      expected=903090816da68f8bc1a2ff5346dd163a5adacfce4548d003c75df42cd47a9bf4
      ;;
    aarch64|arm64)
      buildx_arch=arm64
      expected=05c88e0f9152825e609a1cdb391faf14d5f94d23d071eaecb87bae69d98da8b8
      ;;
    *)
      echo "Unsupported EC2 architecture for Docker Buildx: $machine" >&2
      return 1
      ;;
  esac

  asset="buildx-$BUILDX_VERSION.linux-$buildx_arch"
  checksum_tmp="$(mktemp)"
  binary_tmp="$(mktemp)"
  curl --fail --silent --show-error --location \
    "https://github.com/docker/buildx/releases/download/$BUILDX_VERSION/checksums.txt" \
    --output "$checksum_tmp"
  curl --fail --silent --show-error --location \
    "https://github.com/docker/buildx/releases/download/$BUILDX_VERSION/$asset" \
    --output "$binary_tmp"
  actual="$(sha256sum "$binary_tmp" | awk '{print $1}')"
  if [[ "$actual" != "$expected" ]]; then
    echo "Docker Buildx checksum mismatch for $buildx_arch" >&2
    rm -f "$checksum_tmp" "$binary_tmp"
    return 1
  fi
  grep -F "*$asset" "$checksum_tmp" >/dev/null
  install -d -m 0755 "$COMPOSE_PLUGIN_DIR"
  install -m 0755 "$binary_tmp" "$BUILDX_PLUGIN"
  rm -f "$checksum_tmp" "$binary_tmp"
}

if command -v dnf >/dev/null 2>&1; then
  dnf install -y docker git python3
  if ! command -v curl >/dev/null 2>&1; then
    dnf install -y curl || dnf install -y curl-minimal
  fi
  dnf install -y docker-compose-plugin || true
elif command -v yum >/dev/null 2>&1; then
  yum install -y docker git python3
  if ! command -v curl >/dev/null 2>&1; then
    yum install -y curl || yum install -y curl-minimal
  fi
  yum install -y docker-compose-plugin || true
elif command -v apt-get >/dev/null 2>&1; then
  apt-get update -y
  DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io git python3 curl
  DEBIAN_FRONTEND=noninteractive apt-get install -y docker-compose-plugin || true
else
  echo 'Supported package manager not found' >&2
  exit 1
fi
systemctl enable --now docker
if ! docker compose version >/dev/null 2>&1; then
  install_compose_plugin
fi
docker compose version >/dev/null
install_buildx_plugin
docker buildx version >/dev/null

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
