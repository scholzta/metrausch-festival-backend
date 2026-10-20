import 'dotenv/config'

import { createApp } from './app.ts'
import { env } from './config/env.ts'
import { logger } from './config/logger.ts'
import { prisma } from './db/prisma.ts'

const app = createApp()

const server = app.listen(env.PORT, env.HOST, () => {
  logger.info(
    { port: env.PORT, host: env.HOST, env: env.NODE_ENV },
    'Metrausch Festival API listening',
  )
})

// Without this, a port that is already taken is swallowed and the process
// sits there answering nothing.
server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    logger.fatal(
      { port: env.PORT },
      'That port is already in use. Stop whatever is using it, or set PORT.',
    )
    process.exit(1)
  }

  logger.fatal({ error }, 'The server could not start')
  process.exit(1)
})

let shuttingDown = false

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return
  shuttingDown = true

  logger.info({ signal }, 'Shutting down')

  const forceExit = setTimeout(() => {
    logger.error('Graceful shutdown timed out, forcing exit')
    process.exit(1)
  }, 10_000)
  forceExit.unref()

  server.close(async () => {
    try {
      await prisma.$disconnect()
      logger.info('Shutdown complete')
      process.exit(0)
    } catch (error) {
      logger.error({ error }, 'Failed to disconnect from the database')
      process.exit(1)
    }
  })
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM')
})

process.on('SIGINT', () => {
  void shutdown('SIGINT')
})

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection')
})

process.on('uncaughtException', (error) => {
  logger.fatal({ error }, 'Uncaught exception')
  process.exit(1)
})
