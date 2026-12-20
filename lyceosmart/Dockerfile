# ---- Étape 1 : build du frontend ----
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci || npm install
COPY . .
# En production, l'API est servie sur la même origine via le reverse proxy :
# VITE_API_URL vide => les appels partent en relatif (/api/...).
ENV VITE_API_URL=""
RUN npm run build

# ---- Étape 2 : service statique (nginx) ----
FROM nginx:1.27-alpine AS runtime
# Config SPA (fallback index.html pour le routage côté client).
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
