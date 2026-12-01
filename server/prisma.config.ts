import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
    schema: 'src/infrastructures/prisma/schema.prisma',
    migrations: {
        path: 'src/infrastructures/prisma/migrations',
    },
    datasource: {
        url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '',
    },
});
