# syntax=docker/dockerfile:1
ARG CADDY_VERSION=2.11.1-alpine

# Build the VitePress documentation into a static site served by Caddy.
FROM node:24.16.0-alpine AS docs
WORKDIR /app
ENV npm_config_update_notifier=false
# git is required by VitePress lastUpdated (falls back gracefully without a repo).
RUN apk add --no-cache git
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/package.json
COPY apps/device-simulator/package.json apps/device-simulator/package.json
COPY apps/showroom-controller/package.json apps/showroom-controller/package.json
COPY apps/ha-bootstrap/package.json apps/ha-bootstrap/package.json
COPY docs/package.json docs/package.json
RUN npm ci
COPY tsconfig.base.json ./
COPY inventory inventory
COPY docs docs
RUN npm run docs:build

FROM caddy:${CADDY_VERSION}
COPY caddy/Caddyfile /etc/caddy/Caddyfile
COPY --from=docs /app/docs/.vitepress/dist /srv/docs
