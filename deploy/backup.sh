#!/bin/bash
# Backup automático do MySQL: dump compactado a cada BACKUP_INTERVAL_HOURS,
# mantendo os últimos BACKUP_RETENTION_DAYS dias em /backups.
set -uo pipefail

INTERVAL=$(( ${BACKUP_INTERVAL_HOURS:-24} * 3600 ))
KEEP_DAYS=${BACKUP_RETENTION_DAYS:-7}

while true; do
  stamp=$(date +%Y%m%d-%H%M%S)
  file="/backups/${MYSQL_DATABASE}-${stamp}.sql.gz"

  if mysqldump -h "${MYSQL_HOST:-db}" -u "${MYSQL_USER}" -p"${MYSQL_PASSWORD}" \
      --single-transaction --routines --no-tablespaces "${MYSQL_DATABASE}" | gzip > "${file}.tmp"; then
    mv "${file}.tmp" "${file}"
    echo "[backup] ok: ${file} ($(du -h "${file}" | cut -f1))"
  else
    rm -f "${file}.tmp"
    echo "[backup] ERRO ao gerar ${file}" >&2
  fi

  find /backups -name '*.sql.gz' -mtime +"${KEEP_DAYS}" -delete
  sleep "${INTERVAL}"
done
