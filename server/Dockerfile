FROM node:22-alpine AS development

WORKDIR /usr/src/app

RUN npm install -g pnpm@10

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

EXPOSE 9000

CMD ["pnpm", "run", "start:dev"]
