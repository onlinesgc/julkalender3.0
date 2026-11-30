# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Build stage: install all dependencies and compile TypeScript -> dist/
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------------------------------------------------------------------------
# Production dependencies stage: only runtime deps (no devDependencies)
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---------------------------------------------------------------------------
# Runtime stage
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

# Default to a local MongoDB; docker-compose overrides this to mongodb://mongo:27017/julkalender.
# Set MONGODB_URI to a MongoDB Atlas (mongodb+srv://...) string to use the online MongoDB instead.
ENV MONGODB_URI=mongodb://127.0.0.1:27017/julkalender

# The app needs DISCORD_BOT_TOKEN at runtime (pass it in; never bake secrets into the image).
# No inbound ports are required for the Discord bot itself.
CMD ["node", "dist/index.js"]
