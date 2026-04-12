import pino from 'pino'
import { config } from '../config.js'

/** Human-readable, colored lines in local dev; raw JSON in production / tests. */
export function createRootLogger(): pino.Logger {
  const level = config.isProd ? 'info' : 'debug'

  if (config.nodeEnv !== 'development') {
    return pino({ level })
  }

  return pino({
    level,
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:HH:MM:ss.l',
        ignore: 'pid,hostname',
        // HTTP completion uses `info` (yellow). `warn` uses yellow too (colorette has no “orange”).
        customColors: 'info:yellow,warn:yellow,error:red,fatal:bgRed',
        useOnlyCustomProps: false,
      },
    },
  })
}
