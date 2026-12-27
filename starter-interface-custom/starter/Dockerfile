# Image de l'interface : build Vite, puis serveur Hono sur Bun. Versions figées.
FROM oven/bun:1.4.5-alpine AS base
WORKDIR /app

# Dépendances complètes (pour le build)
FROM base AS deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Dépendances de production seulement
FROM base AS deps-prod
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

# Build du navigateur (dist/client)
FROM deps AS build
COPY . .
RUN bun run build

# Image finale : pas de devDependencies, pas de sources du navigateur, utilisateur non root
FROM base AS final
ENV NODE_ENV=production
ENV PORT=3000
# Dans le conteneur, le serveur doit être joignable par Traefik ; aucun port n'est publié (compose.yaml).
ENV ADRESSE_ECOUTE=0.0.0.0
COPY --from=deps-prod /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY src/server ./src/server
COPY src/shared ./src/shared
USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/sante > /dev/null || exit 1
CMD ["bun", "src/server/index.ts"]
