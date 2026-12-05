# ---- Etapa 1: dependencias (incluye herramientas de compilación por si better-sqlite3 no trae binario precompilado)
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package.json ./
RUN npm install --omit=dev

# ---- Etapa 2: imagen de producción ligera
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 DB_PATH=/data/tareas.db
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY scripts ./scripts
COPY public ./public
# Carpeta de datos persistentes (montar un volumen aquí)
RUN mkdir -p /data && chown node:node /data
VOLUME ["/data"]
EXPOSE 3000
USER node
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "src/server.js"]
