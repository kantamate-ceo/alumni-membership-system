FROM node:20-alpine
WORKDIR /app

COPY backend/package*.json ./
RUN npm ci --only=production

COPY backend/ ./
RUN mkdir -p data logs

ENV PORT=5000
EXPOSE $PORT
CMD ["node", "server.js"]
