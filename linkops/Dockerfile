# ---- Stage 1: Builder ----
FROM node:20-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build --if-present
RUN npm ci --omit=dev

# ---- Stage 2: Runtime ----
FROM node:20-slim

WORKDIR /app

# Create non-root system user for security hardening
RUN groupadd -r appgroup && useradd -r -g appgroup -s /bin/false appuser

# Copy production node_modules and compiled output from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./

# Switch to unprivileged appuser
USER appuser

EXPOSE 3000

ENV PORT=3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:${PORT:-3000}/health || exit 1

CMD ["node", "dist/app.js"]
