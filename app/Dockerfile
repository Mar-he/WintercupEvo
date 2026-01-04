####
# Multi-stage build for Vite/TanStack Router app
# 1) Build static assets
# 2) Serve them with a lightweight Node file server (no nginx)
####

FROM node:24-alpine AS builder

RUN apk add --update npm

WORKDIR /app

# Install deps first for better layer caching
COPY package*.json ./
RUN npm install

# Build the app
COPY . .
RUN npm run build
RUN ls

FROM node:24-alpine AS runner
WORKDIR /app


# Copy Nitro output (contains server + public assets + bundled runtime deps)
COPY --from=builder /app/.output ./.output

EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]

