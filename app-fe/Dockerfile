FROM node:24-alpine AS build
WORKDIR /src
# corepack installs the pnpm version named in package.json
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY vendor ./vendor
RUN pnpm install --frozen-lockfile
COPY . .
# Which build a line of the log is about, such as the commit. Without it, the version in package.json.
ARG APP_VERSION
RUN pnpm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /src/.next/standalone ./
COPY --from=build /src/.next/static ./.next/static
COPY --from=build /src/public ./public
USER node
CMD ["node", "server.js"]
