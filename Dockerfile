FROM node:20-alpine AS builder

WORKDIR /app

# Copy workspace root and all package.json files
COPY package.json package-lock.json* ./
COPY shared/package.json ./shared/
COPY api/package.json ./api/
COPY worker/package.json ./worker/

RUN npm ci

# Generate Prisma client
COPY api/prisma ./api/prisma
RUN npx -w api prisma generate

# Build shared first
COPY shared/tsconfig.json shared/tsconfig.build.json ./shared/
COPY shared/src ./shared/src
RUN npm run build -w shared

# Build api
COPY api/tsconfig.json api/nest-cli.json ./api/
COPY api/src ./api/src
RUN npm run build -w api

# Build worker
COPY worker/tsconfig.json worker/tsconfig.build.json ./worker/
COPY worker/src ./worker/src
RUN npm run build -w worker

# --- API target ---
FROM node:20-alpine AS api

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/shared/dist ./shared/dist
COPY --from=builder /app/shared/package.json ./shared/
COPY --from=builder /app/api/dist ./api/dist
COPY --from=builder /app/api/package.json ./api/
COPY --from=builder /app/api/prisma ./api/prisma
COPY --from=builder /app/package.json ./

EXPOSE 3000

CMD ["node", "api/dist/main"]

# --- Worker target ---
FROM node:20-alpine AS worker

RUN apk add --no-cache ffmpeg

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/shared/dist ./shared/dist
COPY --from=builder /app/shared/package.json ./shared/
COPY --from=builder /app/worker/dist ./worker/dist
COPY --from=builder /app/worker/package.json ./worker/
COPY --from=builder /app/api/prisma ./api/prisma
COPY --from=builder /app/package.json ./

CMD ["node", "worker/dist/worker"]
