FROM node:24-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src

FROM dependencies AS client
COPY index.html ./
COPY scripts/standalone.mjs ./scripts/
RUN node scripts/standalone.mjs

FROM dependencies AS server
COPY scripts/server.mjs ./scripts/
COPY server ./server
RUN node scripts/server.mjs

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY server/pwa ./server/pwa
COPY --from=server /app/dist/server.mjs ./server/index.mjs
COPY --from=client /app/dist/stick-mmo.html /app/dist/licenses.txt ./dist/
USER node
EXPOSE 8080
CMD ["node", "server/index.mjs"]
