# syntax=docker/dockerfile:1
ARG NODE_VERSION=24.16.0-alpine

# ---------- build stage ----------
FROM node:${NODE_VERSION} AS build
WORKDIR /app
ENV npm_config_update_notifier=false

COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/package.json
COPY apps/device-simulator/package.json apps/device-simulator/package.json
COPY apps/showroom-controller/package.json apps/showroom-controller/package.json
COPY apps/ha-bootstrap/package.json apps/ha-bootstrap/package.json
COPY docs/package.json docs/package.json
RUN npm ci

COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY apps/showroom-controller apps/showroom-controller

RUN npm run build -w @ciirc/contracts \
 && npm run build -w @ciirc/showroom-controller \
 && npm prune --omit=dev

# ---------- runtime stage ----------
FROM node:${NODE_VERSION} AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache wget

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/contracts/package.json ./packages/contracts/package.json
COPY --from=build /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=build /app/apps/showroom-controller/package.json ./apps/showroom-controller/package.json
COPY --from=build /app/apps/showroom-controller/dist ./apps/showroom-controller/dist
COPY inventory ./inventory
COPY release-manifest.json ./release-manifest.json

USER node
WORKDIR /app/apps/showroom-controller
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1

CMD ["node", "dist/main.js"]
