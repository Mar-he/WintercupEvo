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

FROM node:24-alpine AS runner
WORKDIR /app


# Copy built assets only
COPY --from=builder /app/dist ./dist

EXPOSE 4173
CMD ["node", "dist/server.js"]

