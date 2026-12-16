FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --no-audit --no-fund
COPY index.html tsconfig.json ./
COPY scripts/standalone.mjs scripts/server.mjs ./scripts/
COPY src ./src
COPY server ./server
RUN node scripts/standalone.mjs && node scripts/server.mjs

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/dist/server.mjs ./server/index.mjs
COPY --from=build /app/dist/stick-mmo.html /app/dist/licenses.txt ./dist/
USER node
EXPOSE 8080
CMD ["node", "server/index.mjs"]
