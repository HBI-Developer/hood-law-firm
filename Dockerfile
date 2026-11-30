FROM node:24-alpine AS development-dependencies-env
RUN corepack enable && apk add --no-cache python3 make g++
COPY . /app
WORKDIR /app
RUN pnpm install --frozen-lockfile

FROM node:24-alpine AS production-dependencies-env
RUN corepack enable && apk add --no-cache python3 make g++
COPY ./package.json pnpm-lock.yaml pnpm-workspace.yaml /app/
WORKDIR /app
RUN pnpm install --frozen-lockfile --prod

FROM node:24-alpine AS build-env
RUN corepack enable
COPY . /app/
COPY --from=development-dependencies-env /app/node_modules /app/node_modules
WORKDIR /app
RUN pnpm run build

FROM node:24-alpine
RUN corepack enable && addgroup -S app && adduser -S -G app app
COPY ./package.json pnpm-lock.yaml pnpm-workspace.yaml /app/
COPY --from=production-dependencies-env /app/node_modules /app/node_modules
COPY --from=build-env /app/build /app/build
COPY --from=build-env /app/app/databases/hoodbinadel /app/app/databases/hoodbinadel
RUN chown -R app:app /app
WORKDIR /app
USER app
CMD ["pnpm", "run", "start"]
