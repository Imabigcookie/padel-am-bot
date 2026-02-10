# Build stage
FROM node:24-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma/
COPY prisma.config.ts tsconfig.json ./
RUN npx prisma generate

COPY src ./src/
RUN npm run build

# Production stage
FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm install prisma

COPY prisma ./prisma/
COPY prisma.config.ts ./
COPY --from=builder /app/dist ./dist
COPY assets ./assets

# Run migrations then start the bot
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
