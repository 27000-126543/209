/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import reservoirRoutes from './routes/reservoirs.js'
import stationRoutes from './routes/stations.js'
import equipmentRoutes from './routes/equipment.js'
import dispatchRoutes from './routes/dispatch.js'
import taskRoutes from './routes/tasks.js'
import monitoringRoutes from './routes/monitoring.js'
import maintenanceRoutes from './routes/maintenance.js'
import scheduleRoutes from './routes/schedule.js'
import statisticsRoutes from './routes/statistics.js'
import { initDatabase } from './database.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api/auth', authRoutes)
app.use('/api/reservoirs', reservoirRoutes)
app.use('/api/stations', stationRoutes)
app.use('/api/equipment', equipmentRoutes)
app.use('/api/dispatch', dispatchRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/monitoring', monitoringRoutes)
app.use('/api/maintenance', maintenanceRoutes)
app.use('/api/schedule', scheduleRoutes)
app.use('/api/statistics', statisticsRoutes)

initDatabase().then(() => {
  console.log('Database initialized')
}).catch((err) => {
  console.error('Database init failed:', err)
})

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
