FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY backend/package*.json ./backend/
RUN npm ci --omit=dev --workspace=backend

COPY backend ./backend
COPY scripts/run-tests.mjs ./scripts/

ENV NODE_ENV=production
EXPOSE 5000

ARG APP_UID=10001
ARG APP_GID=10001
RUN addgroup -S -g ${APP_GID} appgroup && adduser -S -u ${APP_UID} appuser -G appgroup
USER appuser

WORKDIR /app/backend
CMD ["node", "src/start.js"]
