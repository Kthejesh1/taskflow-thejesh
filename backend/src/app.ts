import express from 'express'
import cors from 'cors'
import { pinoHttp } from 'pino-http'
import type { Logger } from 'pino'
import { config } from './config.js'
import { httpLogSerializers } from './logging/httpSerializers.js'
import { authRouter } from './routes/auth.js'
import { projectsRouter } from './routes/projects.js'
import { projectTasksRouter } from './routes/projectTasks.js'
import { tasksRouter } from './routes/tasks.js'
import { usersRouter } from './routes/users.js'
import { requireAuth } from './middleware/auth.js'
import { errorHandler } from './middleware/error.js'
import { HttpError } from './errors.js'

/** Express app factory: middleware order matters (CORS → JSON → logging → routes → 404 → errors). */
export function createApp(logger: Logger): express.Application {
  const app = express()
  app.disable('x-powered-by')
  app.use(
    cors({
      origin: config.corsOrigin,
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '1mb' }))
  app.use(
    pinoHttp({
      logger,
      autoLogging: true,
      serializers: httpLogSerializers,
      customSuccessMessage: (req, res, responseTime) =>
        `${req.method} ${(req as express.Request).originalUrl ?? req.url} → ${res.statusCode} ${responseTime}ms`,
      customErrorMessage: (req, res, err) =>
        `${req.method} ${(req as express.Request).originalUrl ?? req.url} → ${res.statusCode} ${err.message}`,
    }) as express.RequestHandler,
  )

  app.use('/auth', authRouter)

  // Register nested project task routes before `/projects` so `/projects/:id/tasks` matches correctly.
  app.use(
    '/projects/:projectId/tasks',
    requireAuth,
    projectTasksRouter,
  )
  app.use('/projects', requireAuth, projectsRouter)
  app.use('/tasks', requireAuth, tasksRouter)
  app.use('/users', requireAuth, usersRouter)

  app.use((_req, _res, next) => {
    next(new HttpError(404, 'not found'))
  })

  app.use(errorHandler(logger))

  return app
}
