#!/usr/bin/env bash
# Backup do banco SQLite e das fotos. Roda pelo cron (configurado no setup-vm.sh)
# ou na mão:  sudo deploy/backup.sh
#
# Usa o ".backup" do sqlite3, que gera uma cópia consistente mesmo com o app rodando.
# Guarda os últimos KEEP_DAYS dias em ./backups.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DATA_DIR="$PROJECT_DIR/data"
BACKUP_DIR="$PROJECT_DIR/backups"
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%Y-%m-%d_%H%M)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

mkdir -p "$BACKUP_DIR"

if [[ ! -f "$DATA_DIR/stelima.db" ]]; then
  echo "$(date) ERRO: $DATA_DIR/stelima.db não existe" >&2
  exit 1
fi

sqlite3 "$DATA_DIR/stelima.db" ".backup '$TMP/stelima.db'"
sqlite3 "$TMP/stelima.db" "PRAGMA integrity_check;" | grep -qx ok

mkdir -p "$DATA_DIR/uploads"
cp -a "$DATA_DIR/uploads" "$TMP/uploads"

ARCHIVE="$BACKUP_DIR/stelima_$STAMP.tar.gz"
tar -czf "$ARCHIVE" -C "$TMP" stelima.db uploads

find "$BACKUP_DIR" -name 'stelima_*.tar.gz' -mtime +"$KEEP_DAYS" -delete

echo "$(date) OK: $ARCHIVE ($(du -h "$ARCHIVE" | cut -f1))"
