FROM oven/bun:1.4-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build.ts

FROM oven/bun:1.4-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=build /app/package.json ./
COPY --from=build /app/src/index.ts ./src/index.ts
COPY --from=build /app/src/index.html ./src/index.html
COPY --from=build /app/dist ./dist
EXPOSE 3000
CMD ["bun", "src/index.ts"]
