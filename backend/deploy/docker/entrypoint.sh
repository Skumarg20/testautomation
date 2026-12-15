#!/bin/sh
# Keeps everything the team changes in /data (a Docker volume): the database, the App-under-test settings, the AI
# settings and the key that encrypts the saved MargBooks passwords. A new image never loses them.
set -e
mkdir -p /data
for f in environments.json ai.json studio_settings.json qa_company_ids.json; do
  if [ ! -L "/app/backend/config/$f" ]; then
    if [ -f "/app/backend/config/$f" ] && [ ! -f "/data/$f" ]; then mv "/app/backend/config/$f" "/data/$f"; fi
    rm -f "/app/backend/config/$f"
    ln -s "/data/$f" "/app/backend/config/$f"
  fi
done
if [ -z "$STUDIO_SECRET_KEY" ]; then
  if [ ! -s /data/secret.key ]; then
    umask 077
    python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())" > /data/secret.key
  fi
  STUDIO_SECRET_KEY="$(cat /data/secret.key)"
  export STUDIO_SECRET_KEY
fi
exec "$@"
