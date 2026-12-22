FROM oven/bun:1.4.4 AS base
WORKDIR /app
COPY package.json bun.lock ./

FROM base AS build
RUN bun install --frozen-lockfile
COPY . .
RUN bun --bun run check && bun run test && bun run build

FROM oven/bun:1.4.4 AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build /app/build ./build
COPY --from=build /app/data/invoice-demo.pdf /app/data/invoice-preview.png ./data/
USER bun
EXPOSE 3000
CMD ["bun", "--no-install", "./build/index.js"]
