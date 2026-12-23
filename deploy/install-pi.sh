#!/bin/bash
set -euo pipefail
# Installs database, backend and website on a Raspberry Pi and starts them at boot.
# Safe to run again: password, settings and recorded data are kept.
# Before running it, prepare the project folder (on any computer):
#   (cd backend && npm ci --omit=dev)
#   (cd solarmax-display-app && npm ci && REACT_APP_API_URL=. npm run build)
SRC="$(cd "$(dirname "$0")/.." && pwd)"
APP=/opt/solarmax-display
ENVFILE="$HOME/solarmax.env"
sudo apt-get update
sudo apt-get install -y mariadb-server nodejs curl
sudo systemctl enable --now mariadb
if [ ! -f "$ENVFILE" ]; then
  umask 077
  cat > "$ENVFILE" <<ENV
DATABASEHOST=127.0.0.1
DATABASEUSER=solarmax
PASSWORD=$(openssl rand -hex 16)
DATABASENAME=solarmax
API_PORT=3001
INVERTER_HOST=192.168.179.95
INVERTER_DATA_TRACKING_INTERVAL=60000
GRAMS_CO2_PER_KWH=400
ENERGY_PRICE_PER_KWH=0.123
ENERGY_REWARD_PER_KWH=0.123
CURRENCY=€
ENV
fi
PW=$(sed -n 's/^PASSWORD=//p' "$ENVFILE")
sudo mariadb <<SQL
CREATE DATABASE IF NOT EXISTS solarmax;
CREATE USER IF NOT EXISTS 'solarmax'@'localhost';
CREATE USER IF NOT EXISTS 'solarmax'@'127.0.0.1';
ALTER USER 'solarmax'@'localhost' IDENTIFIED BY '$PW';
ALTER USER 'solarmax'@'127.0.0.1' IDENTIFIED BY '$PW';
GRANT ALL PRIVILEGES ON solarmax.* TO 'solarmax'@'localhost';
GRANT ALL PRIVILEGES ON solarmax.* TO 'solarmax'@'127.0.0.1';
CREATE TABLE IF NOT EXISTS solarmax.inverterData (
  time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  solarPower SMALLINT UNSIGNED,
  housePower SMALLINT,
  gridPower SMALLINT,
  batteryPower SMALLINT,
  batteryCharge SMALLINT UNSIGNED,
  batteryCapacity SMALLINT,
  INDEX idx_time (time)
);
SQL
grep -q '^INVERTER_HOST=' "$ENVFILE" || echo 'INVERTER_HOST=192.168.179.95' >> "$ENVFILE"
chmod 600 "$ENVFILE"

NODE_MAJOR=$(/usr/bin/node -p 'process.versions.node.split(".")[0]')
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "ERROR: Node.js 18 or newer is needed, found $NODE_MAJOR"; exit 1
fi

sudo systemctl stop solarmax-display 2>/dev/null || true
PORT=$(sed -n 's/^API_PORT=\([0-9]*\).*/\1/p' "$ENVFILE")
if sudo ss -ltnH "sport = :$PORT" | grep -q .; then
  echo "ERROR: port $PORT is already used by another program:"
  sudo ss -ltnp "sport = :$PORT"
  echo "Change API_PORT in $ENVFILE and run this again."; exit 1
fi

sudo mkdir -p "$APP"
sudo rm -rf "$APP/backend" "$APP/solarmax-display-app"
sudo cp -r "$SRC/backend" "$SRC/solarmax-display-app" "$APP/"
sudo chown -R root:root "$APP"
sudo chmod -R u=rwX,go=rX "$APP"

sudo tee /etc/systemd/system/solarmax-display.service >/dev/null <<UNIT
[Unit]
Description=SolarMax display (backend and website)
Wants=network-online.target
After=network-online.target mariadb.service
StartLimitIntervalSec=0

[Service]
WorkingDirectory=$APP/backend
EnvironmentFile=$ENVFILE
ExecStart=/usr/bin/node app.js
Restart=always
RestartSec=10
DynamicUser=yes

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now solarmax-display

OK=no
for _ in $(seq 15); do
  if curl -fs -m 3 -o /dev/null "http://127.0.0.1:$PORT/producedPower?timeframe=today"; then OK=yes; break; fi
  sleep 1
done
if [ $OK = no ]; then
  echo "ERROR: the backend does not answer. Last log lines:"
  sudo journalctl -u solarmax-display -n 30 --no-pager; exit 1
fi

INVERTER=$(sed -n 's/^INVERTER_HOST=//p' "$ENVFILE")
echo
echo "Installed, and starts automatically at boot."
echo "Website: http://$(hostname).local:$PORT  or  http://$(hostname -I | awk '{print $1}'):$PORT"
if curl -s -m 12 -o /dev/null "http://127.0.0.1:$PORT/general" -f; then
  echo "Inverter $INVERTER: reachable"
else
  echo "Inverter $INVERTER: NOT reachable - no solar data will be recorded."
  echo "Set INVERTER_HOST in $ENVFILE, then: sudo systemctl restart solarmax-display"
fi
