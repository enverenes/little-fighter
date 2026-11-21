FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
COPY server ./server
COPY tools/server.mjs ./tools/server.mjs
RUN npm run server:build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/server-dist ./server-dist
USER node
EXPOSE 8787
CMD ["node", "server-dist/index.mjs"]
