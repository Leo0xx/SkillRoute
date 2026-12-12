FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 PRISMA_SCHEMA_ENGINE_BINARY=/bin/false CONTAINER_BUILD=true
COPY . .
RUN --mount=type=secret,id=proxy_ca \
    --mount=type=tmpfs,target=/app/node_modules \
    --mount=type=tmpfs,target=/root/.npm \
    --mount=type=tmpfs,target=/app/.next \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi && \
    npm ci --ignore-scripts --no-fund --no-audit && npm run build && \
    cp -R .next/standalone /dist && cp -R public /dist/ && cp -R .next/static /dist/.next/

FROM node:24-bookworm-slim AS app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 APP_MODE=read-only HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /dist /app
WORKDIR /app
USER node
EXPOSE 3000
CMD ["node","server.js"]
