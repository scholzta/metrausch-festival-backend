import 'dotenv/config'

import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Read directly instead of via env() so `prisma generate` works in CI
    // where no database is reachable.
    url: process.env.DATABASE_URL ?? '',
  },
})
