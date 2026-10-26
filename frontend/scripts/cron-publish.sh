#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Löst die geplante Veröffentlichung aus (pages.publish_at / blog_posts.publish_at).
#
#   ./scripts/cron-publish.sh
#
# Warum HTTP und nicht direkt in die DB: `publishDueContent()` ruft
# `revalidatePath()` — das funktioniert nur im Next.js-Request-Kontext. Ein
# SQL-Update von außen würde zwar veröffentlichen, die Seiten blieben aber im
# Cache stehen.
#
# Als Cron-Eintrag (stündlich zur vollen Stunde):
#   0 * * * * /pfad/zum/repo/scripts/cron-publish.sh >>/var/log/nextcms-publish.log 2>&1
#
# Läuft die App im Docker-Container (scripts/deploy.sh), gehört der Eintrag auf
# den HOST und zeigt auf die öffentliche Domain — der Container selbst hat
# keinen Cron.
#
# Überschreibbar per Env: ENV_FILE, SITE_URL, CRON_SECRET.
# ---------------------------------------------------------------------------
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ENV_FILE:-${HERE}/.env}"

# Wert aus der .env lesen: letzte Zuweisung gewinnt, Anführungszeichen weg.
env_val() {
  [ -f "$ENV_FILE" ] || return 0
  grep -E "^${1}=" "$ENV_FILE" | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"
}

SECRET="${CRON_SECRET:-$(env_val CRON_SECRET)}"
BASE="${SITE_URL:-$(env_val NEXT_PUBLIC_SITE_URL)}"
[ -n "$BASE" ] || BASE="$(env_val BETTER_AUTH_URL)"
[ -n "$BASE" ] || BASE="http://localhost:3000"
BASE="${BASE%/}"

if [ -z "$SECRET" ]; then
  echo "cron-publish: CRON_SECRET ist leer (${ENV_FILE}). Erzeugen: openssl rand -hex 32" >&2
  exit 1
fi

# -f: HTTP-Fehler werden zum Exit-Code, damit Cron die Mail schickt.
curl -fsS --max-time 60 -X POST \
  -H "Authorization: Bearer ${SECRET}" \
  "${BASE}/api/cron/publish"
echo
