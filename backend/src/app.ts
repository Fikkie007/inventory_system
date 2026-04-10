import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

import storesRoutes from './routes/stores'
import itemsRoutes from './routes/items'
import transactionsRoutes from './routes/transactions'
import dashboardRoutes from './routes/dashboard'
import jenisRoutes from './routes/jenis'
import { errorHandler } from './middleware/errorHandler'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Inventory API is running' })
})

// API Routes
app.use('/api/stores', storesRoutes)
app.use('/api/items', itemsRoutes)
app.use('/api/transactions', transactionsRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/jenis', jenisRoutes)

// Error handler middleware (must be after all routes)
app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})