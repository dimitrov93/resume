#!/bin/sh
# Runs all migrations on an empty local Postgres 16+ and then the checks. Usage: sh supabase/tests/run.sh
set -e
cd "$(dirname "$0")"
BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1)
PATH="$BIN:$PATH"
DIR=$(mktemp -d)
AS=""
[ "$(id -u)" = 0 ] && chown postgres "$DIR" && AS="runuser -u postgres --"
$AS "$(command -v initdb)" -D "$DIR/db" -U postgres -A trust >/dev/null
$AS "$(command -v pg_ctl)" -D "$DIR/db" -o "-p 5499 -k $DIR -c listen_addresses=" -w start >/dev/null
trap '$AS "$(command -v pg_ctl)" -D "$DIR/db" -m immediate stop >/dev/null; rm -rf "$DIR"' EXIT
run() { psql -h "$DIR" -p 5499 -U postgres -q -v ON_ERROR_STOP=1 -o /dev/null "$@"; }
run -f local.sql
# The households came to a database with people in it.
for f in ../migrations/*.sql; do
  case "$f" in *0033_*) run -f before.sql ;; esac
  # These two are extensions of the server.
  grep -v 'create extension if not exists pg_' "$f" | run -f - || { echo "failed: $f"; exit 1; }
done
[ -f households.sql ] && run -f households.sql
run -f kids.sql
echo "All checks passed"
