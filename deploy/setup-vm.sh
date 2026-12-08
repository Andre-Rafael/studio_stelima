#!/usr/bin/env bash
# Prepara uma VM Ubuntu (22.04/24.04, ARM ou x86) para rodar o Studio Stelima.
# Rode UMA vez, na VM, a partir da pasta do projeto:  sudo bash deploy/setup-vm.sh
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Rode com sudo: sudo bash deploy/setup-vm.sh" >&2
  exit 1
fi

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_USER="${SUDO_USER:-ubuntu}"

echo "==> Atualizando pacotes"
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl git sqlite3 unattended-upgrades

echo "==> Instalando Docker (repositório oficial)"
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker
usermod -aG docker "$APP_USER"

echo "==> Swap de 2 GB (evita falta de memória no build do Maven em VMs pequenas)"
if ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Fuso horário"
timedatectl set-timezone America/Sao_Paulo

echo "==> Atualizações de segurança automáticas"
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> Pastas de dados e backup"
mkdir -p "$PROJECT_DIR/data/uploads" "$PROJECT_DIR/backups"
chown -R "$APP_USER:$APP_USER" "$PROJECT_DIR"
chmod +x "$PROJECT_DIR"/deploy/*.sh

echo "==> Backup diário às 03:00 (cron do root)"
CRON_LINE="0 3 * * * $PROJECT_DIR/deploy/backup.sh >> /var/log/stelima-backup.log 2>&1"
( crontab -l 2>/dev/null | grep -v 'deploy/backup.sh' ; echo "$CRON_LINE" ) | crontab -

echo
echo "Pronto. Saia e entre de novo no SSH (para o grupo docker valer) e siga o deploy/README.md."
