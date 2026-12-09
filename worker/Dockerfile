FROM node:22-alpine

ENV NODE_ENV=production \
    WORKER_HEALTH_PORT=8081

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY server/src ./server/src
COPY worker/src ./worker/src

USER node
EXPOSE 8081

CMD ["node", "worker/src/worker.js"]
