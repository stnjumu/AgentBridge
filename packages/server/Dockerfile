FROM node:22-alpine AS base
WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy workspace files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/core/package.json packages/core/
COPY packages/server/package.json packages/server/

# Install dependencies
RUN pnpm install --frozen-lockfile || pnpm install

# Copy source
COPY tsconfig.base.json ./
COPY packages/core/ packages/core/
COPY packages/server/ packages/server/

# Build
RUN pnpm --filter @agentbridge/core build
RUN pnpm --filter @agentbridge/server build

# Production stage
FROM node:22-alpine
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY --from=base /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=base /app/packages/core/package.json packages/core/
COPY --from=base /app/packages/core/dist/ packages/core/dist/
COPY --from=base /app/packages/server/package.json packages/server/
COPY --from=base /app/packages/server/dist/ packages/server/dist/
COPY --from=base /app/node_modules/ node_modules/
COPY --from=base /app/packages/core/node_modules/ packages/core/node_modules/ 
COPY --from=base /app/packages/server/node_modules/ packages/server/node_modules/

ENV NODE_ENV=production
ENV PORT=3100
EXPOSE 3100

CMD ["node", "packages/server/dist/index.js"]
