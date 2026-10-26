#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Deploy the frontend to a remote host via SSH + Docker + Traefik.
#   - rsyncs the source (no node_modules/.next/.git/.env)
#   - builds a Next.js standalone Docker image (with .env as a build secret)
#   - (re)starts the container on PORT and ensures the Traefik route
#
# Configure via env vars (or edit the defaults below):
#   DEPLOY_HOST=user@host DEPLOY_APP=my-app DEPLOY_DOMAIN=example.com DEPLOY_PORT=3000 bash scripts/deploy.sh
# ---------------------------------------------------------------------------
set -euo pipefail

HOST="${DEPLOY_HOST:?Set DEPLOY_HOST, e.g. user@host}"
APP="${DEPLOY_APP:-nextcms}"
DOMAIN="${DEPLOY_DOMAIN:?Set DEPLOY_DOMAIN, e.g. example.com}"
PORT="${DEPLOY_PORT:-3000}"
REMOTE_DIR="docker/${APP}"   # relative to the remote home dir
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"   # the frontend/ dir

step() { printf "\n\033[1;36m▸ %s\033[0m\n" "$1"; }

if [ ! -f "${HERE}/.env" ]; then
  echo "✗ ${HERE}/.env missing — need it for the build secret." >&2
  exit 1
fi

step "Sync source → ${HOST}:~/${REMOTE_DIR}"
ssh "$HOST" "mkdir -p ~/${REMOTE_DIR}"
rsync -az --delete \
  --exclude 'node_modules' --exclude '.next' --exclude '.git' \
  --exclude '.env' --exclude '.env.*' --exclude '*.bak' \
  --exclude '.claude' --exclude '.DS_Store' --exclude '*.log' \
  --exclude 'backup' \
  "${HERE}/" "${HOST}:${REMOTE_DIR}/"

step "Place build .env (SITE_URL → ${DOMAIN})"
scp -q "${HERE}/.env" "${HOST}:${REMOTE_DIR}/.env"
ssh "$HOST" "cd ${REMOTE_DIR} && \
  sed -i 's#^NEXT_PUBLIC_SITE_URL=.*#NEXT_PUBLIC_SITE_URL=https://${DOMAIN}#' .env || true"

step "Build image (${APP}:latest)"
ssh "$HOST" "cd ${REMOTE_DIR} && DOCKER_BUILDKIT=1 docker build --secret id=env,src=.env -t ${APP}:latest ."

step "(Re)start container on :${PORT}"
ssh "$HOST" "docker rm -f ${APP} >/dev/null 2>&1 || true; \
  docker run -d --name ${APP} --restart unless-stopped \
    -p ${PORT}:3000 \
    --add-host host.docker.internal:host-gateway \
    ${APP}:latest"

step "Ensure Traefik route"
ssh "$HOST" "cat > ~/docker/traefik/conf/${APP}.yml" <<EOF
# ${APP} frontend — standalone Next.js container on host :${PORT}
http:
  routers:
    ${APP}:
      rule: "Host(\`${DOMAIN}\`)"
      entryPoints: [websecure]
      service: ${APP}
      tls:
        certResolver: le
  services:
    ${APP}:
      loadBalancer:
        servers:
          - url: "http://host.docker.internal:${PORT}"
EOF

step "Health check"
sleep 4
ssh "$HOST" "curl -s -o /dev/null -w 'local :${PORT} → %{http_code}\n' --max-time 8 http://localhost:${PORT}/ || true"

printf "\n\033[1;32m✓ Deployed → https://%s\033[0m\n" "$DOMAIN"
echo "  (Traefik provisions the TLS cert on first external hit — give it a few seconds.)"
