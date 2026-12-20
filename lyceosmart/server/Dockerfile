# ---- Étape 1 : dépendances (compile les modules natifs : better-sqlite3) ----
FROM node:20-bookworm-slim AS deps
WORKDIR /app
# Outils de build pour les modules natifs.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json* ./
# Installe uniquement les dépendances de production.
RUN npm ci --omit=dev || npm install --omit=dev

# ---- Étape 2 : runtime minimal ----
FROM node:20-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV PORT=4000
WORKDIR /app

# FFmpeg sert de relais entre le flux RTSP de la caméra et le navigateur.
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Utilisateur non-root (sécurité).
RUN useradd --create-home --shell /usr/sbin/nologin appuser

# Dépendances déjà compilées + code source.
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

# Dossier de données (volume pour SQLite ; ignoré en mode Postgres).
RUN mkdir -p /data/media && chown -R appuser:appuser /app /data
ENV LYCEO_DB_PATH=/data/data.sqlite

USER appuser
EXPOSE 4000

# Healthcheck interne (liveness).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/index.js"]
