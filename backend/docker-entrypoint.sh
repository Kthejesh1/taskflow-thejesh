#!/bin/sh
set -e
cd /app
node dist/migrate.js up
exec node dist/index.js
