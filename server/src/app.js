import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { config } from './config.js'
import authRoutes from './routes/auth.js'
import bootstrapRoutes from './routes/bootstrap.js'
import serviceRoutes from './routes/services.js'
import userRoutes from './routes/users.js'
import appointmentRoutes from './routes/appointments.js'
import { errorHandler, notFound } from './middleware/errors.js'

export const app = express()
app.set('trust proxy', 1)
app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: config.clientOrigin }))
app.use(express.json({ limit: '100kb' }))
app.use((req, res, next) => {
  req.body = req.body ?? {}
  next()
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again in a few minutes.' },
})

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

app.use(['/api/auth/login', '/api/auth/register'], authLimiter)
app.use('/api/auth', authRoutes)
app.use('/api/bootstrap', bootstrapRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/users', userRoutes)
app.use('/api/appointments', appointmentRoutes)

app.use(notFound)
app.use(errorHandler)