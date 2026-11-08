#!/usr/bin/env bash
# Recreates the throwaway test database from schema.prisma (test fixture; CI uses `prisma db push`).
set -e; export PGPASSWORD=${PGPASSWORD:-test}; H="-h localhost -U postgres"
psql $H -qc 'DROP DATABASE IF EXISTS shoe_test' -c 'CREATE DATABASE shoe_test'
node "$(dirname "$0")/schema-to-sql.mjs" | psql $H -d shoe_test -q -v ON_ERROR_STOP=1
psql $H -d shoe_test -q -v ON_ERROR_STOP=1 -f "$(dirname "$0")/../../prisma/sql/post-init.sql"
