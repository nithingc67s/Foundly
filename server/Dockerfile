FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=5000

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY server/src ./server/src
RUN mkdir -p /app/server/uploads && chown -R node:node /app/server

USER node
EXPOSE 5000

CMD ["node", "server/src/server.js"]
