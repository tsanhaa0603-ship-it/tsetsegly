/* ─────────────────────────────────────────────────────────────
   Үйлчлүүлэгчийн мэдээллийн төв (admin)

   GET  /api/admin/customers            — бүх үйлчлүүлэгч (захиалгаас + бүртгэлтэй)
   GET  /api/admin/customers/:phone     — нэг үйлчлүүлэгчийн дэлгэрэнгүй
   GET  /api/admin/occasions/upcoming   — ойрын баярууд (?days=30)
   GET  /api/admin/reminders            — илгээсэн сануулга, кодууд
   POST /api/admin/reminders/run        — сануулгыг одоо ажиллуулах (?dry=1 — туршилт)
   GET  /api/admin/reminders/cron       — Vercel Cron (өдөр бүр)
───────────────────────────────────────────────────────────── */
import crypto from 'crypto'
import { Router } from 'express'
import auth from '../middleware/auth.js'
import Customer from '../models/Customer.js'
import Occasion from '../models/Occasion.js'
import Order from '../models/Order.js'
import Coupon from '../models/Coupon.js'
import { ubToday, addDays, nextOccurrence } from '../services/occasions.js'
import { runDailyReminders, occasionTitle } from '../services/reminders.js'
import { smsConfigured } from '../services/sms.js'
import { deleteCustomerData } from '../services/customerData.js'
import { hashPassword } from '../utils/password.js'

const router = Router()

/* Cron — Vercel "Authorization: Bearer <CRON_SECRET>" илгээнэ */
router.get('/reminders/cron', async (req, res) => {
  const secret = (process.env.CRON_SECRET || '').trim()
  const a = Buffer.from(String(req.get('authorization') || ''))
  const b = Buffer.from(`Bearer ${secret}`)
  if (!secret) return res.status(503).json({ error: 'CRON_SECRET тохируулаагүй байна' })
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.sendStatus(401)
  try {
    const r = await runDailyReminders()
    res.json({ ok: true, today: r.today, target: r.target, count: r.count })
  } catch (e) {
    console.error('reminders cron:', e.message)
    res.status(500).json({ ok: false, error: e.message })
  }
})

router.use(auth)

/* Захиалгаас утсаар бүлэглэж, бүртгэлтэй хэрэглэгчтэй нэгтгэнэ */
router.get('/customers', async (req, res) => {
  const [orderStats, customers, occasionCounts] = await Promise.all([
    Order.aggregate([
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$customerPhone',
          name: { $first: '$customerName' },
          orders: { $sum: 1 },
          paidOrders: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, 1, 0] } },
          spent: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalPrice', 0] } },
          lastOrderAt: { $first: '$createdAt' },
          firstOrderAt: { $last: '$createdAt' },
        },
      },
    ]),
    Customer.find().lean(),
    Occasion.aggregate([{ $group: { _id: '$customer', n: { $sum: 1 } } }]),
  ])

  const occByCustomer = Object.fromEntries(occasionCounts.map((o) => [String(o._id), o.n]))
  const byPhone = new Map()
  for (const s of orderStats) {
    byPhone.set(s._id, {
      phone: s._id, name: s.name, registered: false, orders: s.orders, paidOrders: s.paidOrders,
      spent: s.spent, lastOrderAt: s.lastOrderAt, firstOrderAt: s.firstOrderAt, occasions: 0,
    })
  }
  for (const c of customers) {
    const row = byPhone.get(c.phone) || {
      phone: c.phone, name: c.name, orders: 0, paidOrders: 0, spent: 0, lastOrderAt: null, firstOrderAt: null,
    }
    Object.assign(row, {
      name: c.name || row.name,
      registered: true,
      email: c.email,
      marketingConsent: c.marketingConsent,
      registeredAt: c.createdAt,
      occasions: occByCustomer[String(c._id)] || 0,
    })
    byPhone.set(c.phone, row)
  }
  const list = [...byPhone.values()].sort(
    (a, b) => new Date(b.lastOrderAt || b.registeredAt || 0) - new Date(a.lastOrderAt || a.registeredAt || 0)
  )
  res.json({
    summary: {
      total: list.length,
      registered: customers.length,
      consent: customers.filter((c) => c.marketingConsent).length,
      repeat: list.filter((r) => r.orders > 1).length,
      revenue: list.reduce((s, r) => s + (r.spent || 0), 0),
    },
    customers: list,
  })
})

router.get('/customers/:phone', async (req, res) => {
  const phone = String(req.params.phone).replace(/\D/g, '')
  const customer = await Customer.findOne({ phone }).lean()
  const [orders, occasions, coupons] = await Promise.all([
    Order.find({ customerPhone: phone })
      .select('flowers totalPrice status paymentStatus delivery occasion couponCode createdAt')
      .sort({ createdAt: -1 }).limit(100).lean(),
    customer ? Occasion.find({ customer: customer._id }).lean() : [],
    customer ? Coupon.find({ customer: customer._id }).sort({ createdAt: -1 }).limit(50).lean() : [],
  ])
  const today = ubToday()
  res.json({
    phone,
    customer: customer && {
      name: customer.name, email: customer.email, marketingConsent: customer.marketingConsent,
      createdAt: customer.createdAt, lastLoginAt: customer.lastLoginAt,
    },
    orders,
    occasions: occasions
      .map((o) => ({ ...o, displayTitle: occasionTitle(o), nextDate: nextOccurrence(o, today) }))
      .sort((a, b) => (a.nextDate || '9').localeCompare(b.nextDate || '9')),
    coupons,
  })
})

/* Бүртгэлтэй хэрэглэгчийн мэдээлэл засах */
router.patch('/customers/:phone', async (req, res) => {
  const phone = String(req.params.phone).replace(/\D/g, '')
  const c = await Customer.findOne({ phone })
  if (!c) return res.status(404).json({ error: 'Бүртгэл олдсонгүй' })
  const b = req.body || {}
  if (b.name !== undefined) c.name = String(b.name).trim().slice(0, 60)
  if (b.email !== undefined) c.email = String(b.email).trim().slice(0, 120)
  if (b.marketingConsent !== undefined) {
    const v = !!b.marketingConsent
    if (v && !c.marketingConsent) c.consentAt = new Date()
    c.marketingConsent = v
  }
  await c.save()
  res.json({ ok: true })
})

/* Нууц үгээ мартсан хэрэглэгчид түр нууц үг үүсгэнэ (админ утсаар хэлж өгнө) */
router.post('/customers/:phone/reset-password', async (req, res) => {
  const phone = String(req.params.phone).replace(/\D/g, '')
  const c = await Customer.findOne({ phone })
  if (!c) return res.status(404).json({ error: 'Бүртгэл олдсонгүй' })
  const password = String(crypto.randomInt(100000, 1000000)) // 6 оронтой тоо
  await Customer.updateOne({ _id: c._id }, { passwordHash: hashPassword(password), failedLogins: 0, lockUntil: null })
  res.json({ password })
})

router.delete('/customers/:phone', async (req, res) => {
  const phone = String(req.params.phone).replace(/\D/g, '')
  const c = await Customer.findOne({ phone })
  if (!c) return res.status(404).json({ error: 'Бүртгэл олдсонгүй' })
  await deleteCustomerData(c._id)
  res.json({ ok: true })
})

router.get('/occasions/upcoming', async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 366)
  const today = ubToday()
  const until = addDays(today, days)
  const all = await Occasion.find().populate('customer', 'name phone marketingConsent').lean()
  const list = all
    .map((o) => ({ ...o, displayTitle: occasionTitle(o), nextDate: nextOccurrence(o, today) }))
    .filter((o) => o.nextDate && o.nextDate <= until && o.customer)
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate))
    .map((o) => ({
      id: o._id, title: o.displayTitle, type: o.type, recipientName: o.recipientName, relation: o.relation,
      nextDate: o.nextDate, source: o.source, remind: o.remind,
      reminded: o.lastRemindedFor === o.nextDate,
      customer: { name: o.customer.name, phone: o.customer.phone, consent: o.customer.marketingConsent },
    }))
  res.json(list)
})

router.get('/reminders', async (req, res) => {
  const list = await Coupon.find().populate('customer', 'name phone').populate('usedOrder', 'totalPrice')
    .sort({ createdAt: -1 }).limit(200).lean()
  res.json({
    smsConfigured: smsConfigured(),
    reminders: list,
    stats: {
      sent: list.length,
      used: list.filter((c) => c.usedAt).length,
      revenue: list.reduce((s, c) => s + (c.usedOrder?.totalPrice || 0), 0),
    },
  })
})

router.post('/reminders/run', async (req, res) => {
  try {
    const r = await runDailyReminders({ dryRun: req.query.dry === '1' })
    res.json(r)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

export default router
