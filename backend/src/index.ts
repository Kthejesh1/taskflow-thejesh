import http from 'node:http'
import { createApp } from './app.js'
import { config } from './config.js'
import { closePool } from './db/pool.js'
import { runMigrationsUp } from './db/runMigrations.js'
import { createRootLogger } from './logging/logger.js'

const logger = createRootLogger()

/** Boot: migrate DB, listen, then drain the pool on SIGTERM/SIGINT. */
async function main(): Promise<void> {
  await runMigrationsUp()
  const app = createApp(logger)
  const server = http.createServer(app)

  await new Promise<void>((resolve, reject) => {
    server.listen(config.port, () => {
      logger.info({ port: config.port }, 'listening')
      resolve()
    })
    server.on('error', reject)
  })

  const shutdown = (signal: string): void => {
    logger.info({ signal }, 'shutdown')
    server.close((closeErr) => {
      if (closeErr) {
        logger.error({ err: closeErr }, 'server close error')
      }
      void closePool()
        .then(() => {
          process.exit(0)
        })
        .catch((err) => {
          logger.error({ err }, 'pool close error')
          process.exit(1)
        })
    })
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

main().catch((err) => {
  logger.error({ err }, 'fatal')
  process.exitCode = 1
})
