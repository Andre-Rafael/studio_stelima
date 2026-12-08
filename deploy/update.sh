#!/usr/bin/env bash
# Atualiza a aplicação na VM com o código mais recente do git.
# Uso (na pasta do projeto):  deploy/update.sh [branch]   (padrão: main)
set -euo pipefail

cd "$(dirname "$0")/.."
BRANCH="${1:-main}"

echo "==> Backup antes de atualizar"
sudo deploy/backup.sh

echo "==> Baixando código ($BRANCH)"
git fetch origin
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

echo "==> Rebuild e restart"
docker compose -f docker-compose.prod.yml up -d --build

echo "==> Limpando imagens antigas"
docker image prune -f

docker compose -f docker-compose.prod.yml ps
