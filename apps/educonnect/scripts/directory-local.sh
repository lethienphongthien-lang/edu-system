#!/usr/bin/env bash
set -euo pipefail

database=${1:-}
if [[ $# != 1 || ! $database =~ ^edu_directory_local_[a-z0-9_]+$ ]]; then
  echo 'Cách dùng: npm run directory:local -w @edu/educonnect -- edu_directory_local_<ten-ban-sao>' >&2
  exit 2
fi

directory_sql=$(cd "$(dirname -- "$0")/../prisma/directory" && pwd)
unset PGHOSTADDR PGSERVICE
db=(psql -X --host=/var/run/postgresql --port=5432 --dbname="$database" -v ON_ERROR_STOP=1)
if [[ $("${db[@]}" -Atqc "SELECT to_regclass('directory.student') IS NOT NULL") == f ]]; then
  "${db[@]}" -f "$directory_sql/local-preview.sql"
fi
"${db[@]}" -f "$directory_sql/local-commands.sql"
