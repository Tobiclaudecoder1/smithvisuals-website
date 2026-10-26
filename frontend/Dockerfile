# syntax=docker/dockerfile:1
# Next.js standalone build for deployment.
FROM node:22-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
# Pin pnpm to the version used locally (lockfile v9). Avoids corepack pulling the
# latest pnpm (11.8+), whose stricter lockfile supply-chain verification broke the build.
RUN corepack prepare pnpm@11.0.9 --activate

# --- dependencies ---
FROM base AS deps
WORKDIR /app
# pnpm-workspace.yaml carries the `overrides`/`allowBuilds` config that pnpm 11
# reads (the package.json `pnpm` field is ignored) — must be present or the
# frozen install errors with ERR_PNPM_LOCKFILE_CONFIG_MISMATCH.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

# --- build ---
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_OUTPUT=standalone
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
# Build-time env. `next build` INLINES jedes NEXT_PUBLIC_* in das Client-Bundle
# — was hier fehlt, steht im Browser als `undefined` und ist nach dem Build nicht
# mehr per Container-Env korrigierbar, nur durch einen neuen Build.
#
# Genau das war der Fall: NEXT_PUBLIC_S3_PUBLIC_ENDPOINT fehlte, obwohl
# Client-Code ihn liest — jedes Image lieferte kaputte Medien-URLs aus. Die
# Liste hier muss deckungsgleich sein mit:
#   grep -rhoE 'process\.env\.NEXT_PUBLIC_[A-Z0-9_]+' app components lib | sort -u
#
# Die frueheren SUPABASE-Argumente sind ersatzlos weg: Supabase ist aus dem Repo
# entfernt, sie wurden von nichts mehr gelesen.
#
# Coolify injiziert diese als --build-arg fuer jede als "Build Variable"
# markierte Env-Var. Lokal: --build-arg KEY=VALUE, oder ueber den `build.args`-
# Block des frontend-Service in docker-compose.yml.
# better-auth wirft beim Konstruieren, wenn kein Secret gesetzt ist, und
# `next build` konstruiert es beim Prerendern. Der Wert hier ist deshalb bewusst
# ein PLATZHALTER und niemals das echte Secret: er lebt nur in der builder-Stage,
# die das Runtime-Image nicht kopiert (nur .next/standalone und public wandern
# hinueber). Das echte Secret kommt zur Laufzeit aus der Container-Env — siehe
# den `environment`-Block des frontend-Service in docker-compose.yml.
ARG BETTER_AUTH_SECRET=build-time-placeholder-not-a-real-secret
ENV BETTER_AUTH_SECRET=$BETTER_AUTH_SECRET

ARG NEXT_PUBLIC_SITE_NAME
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_S3_PUBLIC_ENDPOINT
ARG NEXT_PUBLIC_FRONTEND_MEDIA_BUCKET
ARG NEXT_PUBLIC_PAGEBUILDER_MEDIA_BUCKET
ARG NEXT_PUBLIC_CONTACT_FORM_UPLOAD_BUCKET
ENV NEXT_PUBLIC_SITE_NAME=$NEXT_PUBLIC_SITE_NAME \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_S3_PUBLIC_ENDPOINT=$NEXT_PUBLIC_S3_PUBLIC_ENDPOINT \
    NEXT_PUBLIC_FRONTEND_MEDIA_BUCKET=$NEXT_PUBLIC_FRONTEND_MEDIA_BUCKET \
    NEXT_PUBLIC_PAGEBUILDER_MEDIA_BUCKET=$NEXT_PUBLIC_PAGEBUILDER_MEDIA_BUCKET \
    NEXT_PUBLIC_CONTACT_FORM_UPLOAD_BUCKET=$NEXT_PUBLIC_CONTACT_FORM_UPLOAD_BUCKET
RUN --mount=type=cache,id=next-cache,target=/app/.next/cache pnpm build

# --- migrator ---
# Schema, Seed und MinIO-Buckets. Eine eigene Stufe, weil dafuer die
# devDependencies gebraucht werden (tsx, drizzle-kit) — das Runtime-Image
# unten hat sie bewusst nicht, und genau deshalb musste `pnpm db:setup` bisher
# vom Host laufen. Als eigene Stufe wandert nichts davon ins Laufzeit-Image:
# der `migrate`-Service in docker-compose.yml baut nur diese Stufe, laeuft
# einmal durch und beendet sich.
#
# Wiederholbar: `drizzle-kit migrate` fuehrt nur aus, was im Journal fehlt, und
# jedes INSERT der Seeds traegt ein ON CONFLICT. Ein zweiter Start aendert also
# nichts — das muss so bleiben, sonst haengt sich die Anwendung an einem
# `depends_on: service_completed_successfully` auf, das nie erfolgreich wird.
FROM base AS migrator
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production
CMD ["sh", "-c", "pnpm db:setup && pnpm storage:setup"]

# --- runtime ---
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN groupadd -r nodejs && useradd -r -g nodejs -u 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
