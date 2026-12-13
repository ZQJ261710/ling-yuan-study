#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
[ "$(id -u)" = 0 ] || { echo "Run with sudo sh deploy/install.sh"; exit 1; }
python3 -c 'import sys; assert sys.version_info >= (3, 11), "Python 3.11+ required"'
dest=/opt/lingyuan/backend
getent group lingyuan >/dev/null || groupadd --system lingyuan
id lingyuan >/dev/null 2>&1 || useradd --system -g lingyuan -d "$dest" -s /usr/sbin/nologin lingyuan
install -d -m 755 "$dest/app"
install -d -m 700 -o lingyuan -g lingyuan "$dest/data"
if [ "$(pwd -P)" != "$dest" ]; then
  install -m 644 app/*.py app/schema.sql "$dest/app/"
  install -m 644 requirements.txt "$dest/"
fi
if [ ! -f "$dest/.env" ]; then
  if [ -f .env ]; then
    install -m 640 -g lingyuan .env "$dest/.env"
  else
    install -m 640 -g lingyuan .env.example "$dest/.env"
    sed -i "s/^INVITE_CODE=.*/INVITE_CODE=$(python3 -c 'import secrets;print(secrets.token_urlsafe(24))')/" "$dest/.env"
    echo "An invite was generated in $dest/.env"
  fi
fi
chown root:lingyuan "$dest/.env"
chmod 640 "$dest/.env"
python3 -m venv "$dest/.venv"
"$dest/.venv/bin/python" -m pip install --only-binary=:all: --no-cache-dir -r "$dest/requirements.txt"
install -m 644 deploy/lingyuan-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable lingyuan-api.service
systemctl restart lingyuan-api.service
systemctl is-active lingyuan-api.service
