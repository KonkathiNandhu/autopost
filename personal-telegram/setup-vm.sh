#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/opt/uprise-autopost
DATA_DIR=/var/lib/uprise-telegram
SERVICE_USER=uprise

apt-get update
apt-get install -y git python3-venv python3-pip
id -u "$SERVICE_USER" >/dev/null 2>&1 || useradd --system --home-dir "$APP_DIR" --create-home "$SERVICE_USER"
mkdir -p "$APP_DIR" "$DATA_DIR"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only origin main
else
  if [ -n "$(find "$APP_DIR" -mindepth 1 -maxdepth 1 -print -quit 2>/dev/null)" ]; then
    mv "$APP_DIR" "${APP_DIR}.backup.$(date +%Y%m%d%H%M%S)"
    mkdir -p "$APP_DIR"
  fi
  git clone --depth 1 https://github.com/KonkathiNandhu/autopost.git "$APP_DIR"
fi
python3 -m venv "$APP_DIR/personal-telegram/.venv"
"$APP_DIR/personal-telegram/.venv/bin/pip" install --upgrade pip
"$APP_DIR/personal-telegram/.venv/bin/pip" install -r "$APP_DIR/personal-telegram/requirements.txt"
if [ ! -s "$DATA_DIR/service-token" ]; then
  umask 077
  python3 -c 'import secrets; print(secrets.token_urlsafe(48))' > "$DATA_DIR/service-token"
fi
chown -R "$SERVICE_USER":"$SERVICE_USER" "$APP_DIR" "$DATA_DIR"
chmod 700 "$DATA_DIR"
cat > /etc/systemd/system/uprise-telegram.service <<EOF
[Unit]
Description=UpriseHQ personal Telegram service
After=network-online.target
Wants=network-online.target

[Service]
User=$SERVICE_USER
WorkingDirectory=$APP_DIR/personal-telegram
Environment=PERSONAL_SERVICE_TOKEN_FILE=$DATA_DIR/service-token
Environment=PERSONAL_SERVICE_TOKEN=$(cat "$DATA_DIR/service-token")
Environment=TELEGRAM_CONFIG_PATH=$DATA_DIR/credentials.json
Environment=TELEGRAM_SESSION_PATH=$DATA_DIR/account
ExecStart=$APP_DIR/personal-telegram/.venv/bin/uvicorn service:app --host 0.0.0.0 --port 8788
Restart=always
RestartSec=5
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now uprise-telegram.service
systemctl --no-pager --full status uprise-telegram.service
echo
echo "Service token saved at $DATA_DIR/service-token"
echo "Service is listening on port 8788. HTTPS reverse proxy and dashboard gateway are the next step."
