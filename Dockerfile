FROM node:22-alpine
WORKDIR /app

# Install dependencies first so Docker can cache this layer.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN mkdir -p /data && chown -R node:node /data /app

ENV PORT=8000 DATA_DIR=/data
USER node
EXPOSE 8000
CMD ["node", "server.js"]
