#!/usr/bin/env bash
set -euo pipefail

database=${1:-}
if [[ $# != 1 || ! $database =~ ^edu_directory_local_marketing_demo_[0-9]{8}$ ]]; then
  echo 'Dùng tên edu_directory_local_marketing_demo_YYYYMMDD cho cơ sở dữ liệu mới.' >&2
  exit 2
fi
demo_password=${EDU_MARKETING_DEMO_PASSWORD:-}
if [[ ${#demo_password} -lt 12 ]]; then
  echo 'Cung cấp EDU_MARKETING_DEMO_PASSWORD từ 12 ký tự.' >&2
  exit 2
fi
db_user=$(id -un)
if [[ ! $db_user =~ ^[a-zA-Z0-9_.-]+$ ]]; then
  echo 'Tên người dùng PostgreSQL local có ký tự chưa được hỗ trợ.' >&2
  exit 2
fi

cd -- "$(dirname -- "$0")/../../.."
socket=/var/run/postgresql
unset PGHOSTADDR PGSERVICE PGPORT
createdb --host="$socket" --port=5432 --maintenance-db=postgres "$database"
export DATABASE_URL="postgresql://$db_user@localhost:5432/$database?host=$socket"
export DIRECT_URL="$DATABASE_URL" DATABASE_POOLED_URL="$DATABASE_URL"
npm exec -w @edu/educonnect -- prisma db push --skip-generate

psql_demo=(psql -X --host="$socket" --port=5432 --dbname="$database" -v ON_ERROR_STOP=1)
for migration in 20261115000100_shared_data_sync 20261119000000_rollover_follow_edu 20261121000000_shared_delete_and_write_guard; do
  "${psql_demo[@]}" -f "apps/educonnect/prisma/migrations/$migration/migration.sql"
done
"${psql_demo[@]}" -c 'UPDATE edu."SyncSetting" SET enabled=true WHERE id=1'
for script in local-preview local-commands local-roster; do
  "${psql_demo[@]}" -f "apps/educonnect/prisma/directory/$script.sql"
done
"${psql_demo[@]}" -f apps/library/prisma/migrate-local.sql
"${psql_demo[@]}" -f apps/marketing/demo/seed.sql
"${psql_demo[@]}" -f apps/marketing/demo/showcase.sql
