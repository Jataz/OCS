# syntax=docker/dockerfile:1.6

###############################################################################
# Stage 1 — Build the React SPA with Node
###############################################################################
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies first (cache-efficient layer)
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm,sharing=private \
    npm ci --no-audit --no-fund --prefer-offline 2>&1 | tail -n 20

# Now copy the rest of the source and build
COPY tsconfig*.json vite.config.ts tailwind.config.js postcss.config.js index.html ./
COPY src ./src

ARG VITE_API_BASE_URL=
ARG VITE_APP_TITLE=SigScale OCS

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_APP_TITLE=${VITE_APP_TITLE}

RUN --mount=type=cache,target=/root/.npm,sharing=private \
    npm run build 2>&1 | tail -n 50

###############################################################################
# Stage 2 — Serve the built SPA with nginx (alpine, ~12MB)
###############################################################################
FROM nginx:1.27-alpine AS runtime

LABEL org.opencontainers.image.title="SigScale OCS React Portal" \
      org.opencontainers.image.description="Modern React/TypeScript frontend for SigScale OCS" \
      org.opencontainers.image.source="https://github.com/sigscale/ocs"

# Copy a custom nginx config (SPA fallback + API proxy + gzip)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the built SPA assets
COPY --from=build /app/dist /usr/share/nginx/html

# Default healthcheck (nginx returning 200 for /index.html)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

EXPOSE 80 443

CMD ["nginx", "-g", "daemon off;"]
