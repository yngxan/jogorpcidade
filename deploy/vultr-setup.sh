#!/usr/bin/env bash
set -euo pipefail

# Deploy automático — Reinos da Muralha (Ubuntu / Debian na Vultr VPS)
# Uso sem domínio (IP direto na porta 4177):
#   curl -fsSL https://raw.githubusercontent.com/yngxan/jogorpcidade/main/deploy/vultr-setup.sh | sudo bash
# Uso com domínio + HTTPS automático (Caddy):
#   sudo bash deploy/vultr-setup.sh seu-dominio.com

REPO_URL="${REPO_URL:-https://github.com/yngxan/jogorpcidade.git}"
APP_DIR="${APP_DIR:-/opt/reinos-da-muralha}"
PORTA="${PORTA:-4177}"
DOMINIO="${1:-}"
SERVICO="reinos-muralha"

if [[ "${EUID}" -ne 0 ]]; then
  echo "Rode com sudo: sudo bash $0 ${DOMINIO}"
  exit 1
fi

echo "==> [1/5] Atualizando pacotes base e git/curl..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl git ca-certificates gnupg

echo "==> [2/5] Verificando Node.js 22..."
PRECISA_NODE=1
if command -v node >/dev/null 2>&1; then
  NODE_MAJOR="$(node -v | sed -E 's/^v([0-9]+).*/\1/')"
  if [[ "${NODE_MAJOR}" -ge 22 ]]; then
    PRECISA_NODE=0
    echo "    Node $(node -v) já instalado."
  fi
fi

if [[ "${PRECISA_NODE}" -eq 1 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs
  echo "    Node $(node -v) instalado."
fi

echo "==> [3/5] Baixando/atualizando repositório em ${APP_DIR}..."
if [[ -d "${APP_DIR}/.git" ]]; then
  git -C "${APP_DIR}" fetch --all --prune
  git -C "${APP_DIR}" reset --hard origin/main
else
  rm -rf "${APP_DIR}"
  git clone --depth 1 "${REPO_URL}" "${APP_DIR}"
fi
mkdir -p "${APP_DIR}/data"

NODE_BIN="$(command -v node)"

echo "==> [4/5] Configurando serviço systemd (${SERVICO}.service)..."
cat >/etc/systemd/system/${SERVICO}.service <<EOF
[Unit]
Description=Reinos da Muralha - Servidor HTTP e WebSocket Multiplayer
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
Environment=NODE_ENV=production
Environment=HOST=0.0.0.0
Environment=PORT=${PORTA}
ExecStart=${NODE_BIN} ${APP_DIR}/server.mjs
Restart=always
RestartSec=3
StandardOutput=journal
StandardError=journal
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable "${SERVICO}"
systemctl restart "${SERVICO}"

if [[ -n "${DOMINIO}" ]]; then
  echo "==> [4b] Configurando Caddy com HTTPS automático para ${DOMINIO}..."
  if ! command -v caddy >/dev/null 2>&1; then
    apt-get install -y -qq debian-keyring debian-archive-keyring apt-transport-https
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
    apt-get update -qq
    apt-get install -y -qq caddy
  fi
  cat >/etc/caddy/Caddyfile <<EOF
${DOMINIO} {
    encode gzip
    reverse_proxy 127.0.0.1:${PORTA}
}
EOF
  systemctl enable caddy
  systemctl restart caddy
fi

echo "==> [5/5] Liberando portas no firewall (ufw, se ativo)..."
if command -v ufw >/dev/null 2>&1; then
  ufw allow 22/tcp >/dev/null || true
  ufw allow "${PORTA}/tcp" >/dev/null || true
  if [[ -n "${DOMINIO}" ]]; then
    ufw allow 80/tcp >/dev/null || true
    ufw allow 443/tcp >/dev/null || true
  fi
  if ufw status | grep -qi "inactive"; then
    echo "    (ufw inativo; mantendo como está para não bloquear SSH)"
  else
    ufw reload >/dev/null || true
  fi
fi

IP_PUB="$(curl -fsS --max-time 4 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
echo ""
echo "============================================================"
echo "  REINOS DA MURALHA NO AR!"
echo "============================================================"
echo "  Serviço : systemctl status ${SERVICO}"
echo "  Logs    : journalctl -u ${SERVICO} -f"
echo "  Estado  : ${APP_DIR}/data/estado.json"
echo "  URL IP  : http://${IP_PUB}:${PORTA}"
echo "  API     : http://${IP_PUB}:${PORTA}/api/estado"
echo "  WS      : ws://${IP_PUB}:${PORTA}/ws"
if [[ -n "${DOMINIO}" ]]; then
  echo "  Domínio : https://${DOMINIO}"
  echo "  WSS     : wss://${DOMINIO}/ws"
fi
echo "============================================================"
