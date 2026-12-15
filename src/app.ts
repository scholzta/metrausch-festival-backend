import cors from 'cors'
import path from 'path'
import express, { type Express } from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'

import { env } from './config/env.ts'
import { logger } from './config/logger.ts'
import { errorHandler, notFoundHandler } from './middleware/error-handler.ts'
import { attachUser } from './middleware/auth.ts'
import { activitiesRouter } from './modules/activities/activities.routes.ts'
import { adminRouter } from './modules/admin/admin.routes.ts'
import { authRouter } from './modules/auth/auth.routes.ts'
import { bandsRouter } from './modules/bands/bands.routes.ts'
import { faqRouter } from './modules/faq/faq.routes.ts'
import { healthRouter } from './modules/health/health.routes.ts'
import { locationsRouter } from './modules/locations/locations.routes.ts'
import { merchRouter } from './modules/merch/merch.routes.ts'
import { ordersRouter } from './modules/orders/orders.routes.ts'
import { staffRouter } from './modules/staff/staff.routes.ts'
import { ticketsRouter } from './modules/tickets/tickets.routes.ts'
import { timetableRouter } from './modules/timetable/timetable.routes.ts'

export function createApp(): Express {
  const app = express()

  app.set('trust proxy', env.TRUST_PROXY)
  app.disable('x-powered-by')

  app.use(helmet())
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  )

  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'uploads'))
  )

  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  // Images uploaded for bands and activities.
  app.use(
    '/uploads',
    express.static(env.UPLOADS_DIR, {
      maxAge: '7d',
      index: false,
      dotfiles: 'deny',
    }),
  )

  app.use(
    pinoHttp({
      logger,
      autoLogging: {
        ignore: (req) => req.url === '/api/health',
      },
    }),
  )

  // Sign the request in if a session token is present.
  app.use(attachUser)

  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
    }),
  )

  app.get('/', (_req, res) => {
    res.json({
      data: {
        name: 'Metrausch Festival API',
        version: '0.1.0',
        docs: '/api',
      },
    })
  })

  app.use('/api/health', healthRouter)
  app.use('/api/auth', authRouter)
  app.use('/api/admin', adminRouter)
  app.use('/api/staff', staffRouter)
  app.use('/api/bands', bandsRouter)
  app.use('/api/timetable', timetableRouter)
  app.use('/api/activities', activitiesRouter)
  app.use('/api/locations', locationsRouter)
  app.use('/api/merch', merchRouter)
  app.use('/api/faq', faqRouter)
  app.use('/api/orders', ordersRouter)
  app.use('/api/tickets', ticketsRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
