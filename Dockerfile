# syntax=docker/dockerfile:1
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# .env is copied with the source; NEXT_PUBLIC_* values are inlined at build time.
ENV NEXT_TELEMETRY_DISABLED=1
# "build" runs the data sharding script first, then next build.
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY --from=builder /app/public ./public
COPY --from=builder /app/data/generated ./data/generated
COPY --from=builder /app/.env ./.env
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
RUN mkdir -p data/submissions && chown -R nextjs:nodejs data
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
