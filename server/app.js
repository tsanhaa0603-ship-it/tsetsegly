import express from 'express'
import cors from 'cors'
import connectDB from './config/db.js'
import authRoutes from './routes/auth.js'
import orderRoutes from './routes/orders.js'
import giftRoutes from './routes/gift.js'
import flowerRoutes from './routes/flowers.js'
import readyRoutes from './routes/ready.js'
import wrappingRoutes from './routes/wrappings.js'
import shapeRoutes from './routes/shapes.js'
import qpayRoutes from './routes/qpay.js'
import customerRoutes from './routes/customers.js'
import adminRoutes from './routes/admin.js'
import messengerRoutes from './routes/messenger.js'
import socialRoutes from './routes/social.js'
import contactRoutes from './routes/contact.js'

const app = express()

// ── Middleware ──
app.use(cors())
// rawBody — Messenger webhook-ийн гарын үсгийг шалгахад хэрэгтэй
app.use(
  express.json({
    limit: '15mb',
    verify: (req, res, buf) => {
      req.rawBody = buf
    },
  })
)

// DB хэрэггүй тул холболтын шалгалтаас өмнө
app.use('/api/contact', contactRoutes)

// ── DB холболтыг хүсэлт бүрийн өмнө баталгаажуулна (serverless-д cold start бүрт, cached) ──
app.use(async (req, res, next) => {
  try {
    await connectDB()
    next()
  } catch (err) {
    console.error('DB холболтын алдаа:', err.message)
    res.status(503).json({ error: 'Өгөгдлийн сантай холбогдож чадсангүй' })
  }
})

// ── Health check ──
const health = (req, res) =>
  res.json({ ok: true, service: 'Tsetsegly API', time: new Date().toISOString() })
app.get('/', health)
app.get('/api/health', health)

// ── Routes ──
app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/gift', giftRoutes)
app.use('/api/flowers', flowerRoutes)
app.use('/api/ready', readyRoutes)
app.use('/api/wrappings', wrappingRoutes)
app.use('/api/shapes', shapeRoutes)
app.use('/api/qpay', qpayRoutes)
app.use('/api/customers', customerRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/messenger', messengerRoutes)
app.use('/api/social', socialRoutes)

// ── 404 ──
app.use((req, res) => res.status(404).json({ error: 'Хаяг олдсонгүй' }))

export default app
