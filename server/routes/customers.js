/* ─────────────────────────────────────────────────────────────
   Үйлчлүүлэгчийн бүртгэл ба баярын календарь

   POST   /api/customers/register      — бүртгүүлэх (утас + нууц үг)
   POST   /api/customers/login         — нэвтрэх
   GET    /api/customers/me            — профайл
   PATCH  /api/customers/me            — нэр, имэйл, зөвшөөрөл, нууц үг
   DELETE /api/customers/me            — бүртгэл, календариа бүрмөсөн устгах
   GET    /api/customers/occasions     — календарь
   POST   /api/customers/occasions     — баяр нэмэх
   PATCH  /api/customers/occasions/:id
   DELETE /api/customers/occasions/:id
   GET    /api/customers/orders        — миний захиалгууд
   GET    /api/customers/coupons       — хүчинтэй хямдралын кодууд
   GET    /api/customers/coupon/:code  — код шалгах (захиалгын хуудас)
───────────────────────────────────────────────────────────── */
import { Router } from 'express'
import Customer from '../models/Customer.js'
import Occasion from '../models/Occasion.js'
import Order from '../models/Order.js'
import Coupon from '../models/Coupon.js'
import { hashPassword, verifyPassword } from '../utils/password.js'
import { signCustomerToken, requireCustomer, optionalCustomer } from '../middleware/customerAuth.js'
import { isValidType, nextOccurrence, ubToday } from '../services/occasions.js'
import { findValidCoupon } from '../services/reminders.js'
import { deleteCustomerData } from '../services/customerData.js'

const router = Router()

const cleanPhone = (p) => String(p || '').replace(/\D/g, '')
const validPhone = (p) => /^\d{8}$/.test(p)
const str = (v, max = 120) => String(v ?? '').trim().slice(0, max)

const profile = (c) => ({
  id: c._id,
  phone: c.phone,
  name: c.name,
  email: c.email,
  marketingConsent: c.marketingConsent,
  createdAt: c.createdAt,
})

router.post('/register', async (req, res) => {
  try {
    const b = req.body || {}
    const phone = cleanPhone(b.phone)
    if (!validPhone(phone)) return res.status(400).json({ error: '8 оронтой утасны дугаар оруулна уу' })
    if (String(b.password || '').length < 6) return res.status(400).json({ error: 'Нууц үг дор хаяж 6 тэмдэгт байна' })
    if (await Customer.exists({ phone })) {
      return res.status(409).json({ error: 'Энэ дугаараар бүртгэл үүссэн байна. Нэвтэрнэ үү.' })
    }
    const consent = !!b.marketingConsent
    const customer = await Customer.create({
      phone,
      name: str(b.name, 60),
      email: str(b.email, 120),
      passwordHash: hashPassword(b.password),
      marketingConsent: consent,
      consentAt: consent ? new Date() : null,
      lastLoginAt: new Date(),
    })
    res.status(201).json({ token: signCustomerToken(customer), customer: profile(customer) })
  } catch (e) {
    console.error('POST /customers/register:', e.message)
    res.status(500).json({ error: 'Бүртгэл үүсгэхэд алдаа гарлаа' })
  }
})

const MAX_FAILED = 5
const LOCK_MINUTES = 15

router.post('/login', async (req, res) => {
  try {
    const phone = cleanPhone(req.body?.phone)
    const customer = await Customer.findOne({ phone }).select('+passwordHash +failedLogins +lockUntil')
    if (customer?.lockUntil && customer.lockUntil > new Date()) {
      const min = Math.ceil((customer.lockUntil - Date.now()) / 60000)
      return res.status(429).json({ error: `Олон удаа буруу оруулсан тул түр түгжигдлээ. ${min} минутын дараа дахин оролдоно уу.` })
    }
    if (!customer || !verifyPassword(req.body?.password || '', customer.passwordHash)) {
      if (customer) {
        const failed = (customer.failedLogins || 0) + 1
        await Customer.updateOne(
          { _id: customer._id },
          failed >= MAX_FAILED
            ? { failedLogins: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * 60000) }
            : { failedLogins: failed }
        )
      }
      return res.status(401).json({ error: 'Утас эсвэл нууц үг буруу байна' })
    }
    customer.lastLoginAt = new Date()
    customer.failedLogins = 0
    customer.lockUntil = null
    await customer.save()
    res.json({ token: signCustomerToken(customer), customer: profile(customer) })
  } catch (e) {
    console.error('POST /customers/login:', e.message)
    res.status(500).json({ error: 'Нэвтрэхэд алдаа гарлаа' })
  }
})

router.get('/me', requireCustomer, async (req, res) => {
  const c = await Customer.findById(req.customerId)
  if (!c) return res.status(401).json({ error: 'Нэвтрэх шаардлагатай' })
  res.json(profile(c))
})

router.patch('/me', requireCustomer, async (req, res) => {
  const b = req.body || {}
  const c = await Customer.findById(req.customerId).select('+passwordHash')
  if (!c) return res.status(401).json({ error: 'Нэвтрэх шаардлагатай' })
  if (b.name !== undefined) c.name = str(b.name, 60)
  if (b.email !== undefined) c.email = str(b.email, 120)
  if (b.marketingConsent !== undefined) {
    const v = !!b.marketingConsent
    if (v && !c.marketingConsent) c.consentAt = new Date()
    c.marketingConsent = v
  }
  if (b.newPassword) {
    if (!verifyPassword(b.currentPassword || '', c.passwordHash)) {
      return res.status(400).json({ error: 'Одоогийн нууц үг буруу байна' })
    }
    if (String(b.newPassword).length < 6) return res.status(400).json({ error: 'Нууц үг дор хаяж 6 тэмдэгт байна' })
    c.passwordHash = hashPassword(b.newPassword)
  }
  await c.save()
  res.json(profile(c))
})

/* Хэрэглэгч бүртгэлээ өөрөө устгах — нууц үгээр баталгаажуулна */
router.delete('/me', requireCustomer, async (req, res) => {
  const c = await Customer.findById(req.customerId).select('+passwordHash')
  if (!c) return res.status(401).json({ error: 'Нэвтрэх шаардлагатай' })
  if (!verifyPassword(req.body?.password || '', c.passwordHash)) {
    return res.status(400).json({ error: 'Нууц үг буруу байна' })
  }
  await deleteCustomerData(c._id)
  res.json({ ok: true })
})

/* ── Календарь ── */
function occasionFields(b) {
  const out = {}
  if (b.type !== undefined) out.type = isValidType(b.type) ? b.type : 'other'
  for (const k of ['title', 'recipientName', 'relation']) if (b[k] !== undefined) out[k] = str(b[k], 80)
  if (b.note !== undefined) out.note = str(b.note, 300)
  if (b.remind !== undefined) out.remind = !!b.remind
  if (b.month !== undefined) out.month = Number(b.month)
  if (b.day !== undefined) out.day = Number(b.day)
  if (b.year !== undefined) out.year = b.year ? Number(b.year) : null
  return out
}

function validDate(f) {
  if (!(f.month >= 1 && f.month <= 12)) return false
  const last = new Date(Date.UTC(2024, f.month, 0)).getUTCDate() // өндөр жил: 2/29 зөвшөөрнө
  return f.day >= 1 && f.day <= last
}

const withNext = (o, today = ubToday()) => ({ ...o, nextDate: nextOccurrence(o, today) })

router.get('/occasions', requireCustomer, async (req, res) => {
  const list = await Occasion.find({ customer: req.customerId }).lean()
  const today = ubToday()
  res.json(list.map((o) => withNext(o, today)).sort((a, b) => (a.nextDate || '9') .localeCompare(b.nextDate || '9')))
})

router.post('/occasions', requireCustomer, async (req, res) => {
  const f = occasionFields(req.body || {})
  if (!validDate(f)) return res.status(400).json({ error: 'Огноо буруу байна' })
  if ((await Occasion.countDocuments({ customer: req.customerId })) >= 100) {
    return res.status(400).json({ error: 'Календарьт хамгийн ихдээ 100 баяр хадгална' })
  }
  const occ = await Occasion.create({ ...f, customer: req.customerId, source: 'manual' })
  res.status(201).json(withNext(occ.toObject()))
})

router.patch('/occasions/:id', requireCustomer, async (req, res) => {
  try {
    const occ = await Occasion.findOne({ _id: req.params.id, customer: req.customerId })
    if (!occ) return res.status(404).json({ error: 'Олдсонгүй' })
    const f = occasionFields(req.body || {})
    if (!validDate({ month: f.month ?? occ.month, day: f.day ?? occ.day })) {
      return res.status(400).json({ error: 'Огноо буруу байна' })
    }
    // Огноо солигдвол дахин сануулах боломжтой болгоно
    if ((f.month && f.month !== occ.month) || (f.day && f.day !== occ.day)) occ.lastRemindedFor = ''
    Object.assign(occ, f)
    await occ.save()
    res.json(withNext(occ.toObject()))
  } catch {
    res.status(400).json({ error: 'Буруу ID' })
  }
})

router.delete('/occasions/:id', requireCustomer, async (req, res) => {
  try {
    await Occasion.deleteOne({ _id: req.params.id, customer: req.customerId })
    res.json({ ok: true })
  } catch {
    res.status(400).json({ error: 'Буруу ID' })
  }
})

router.get('/orders', requireCustomer, async (req, res) => {
  const orders = await Order.find({ customer: req.customerId })
    .select('flowers totalPrice status paymentStatus delivery.date delivery.recipientName occasion couponCode createdAt')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()
  res.json(orders)
})

router.get('/coupons', requireCustomer, async (req, res) => {
  const list = await Coupon.find({ customer: req.customerId, usedAt: null, expiresAt: { $gt: new Date() } })
    .select('code percent occasionTitle occasionDate expiresAt suggestedBouquet')
    .sort({ expiresAt: 1 })
    .lean()
  res.json(list)
})

/* Код шалгах — нэвтэрсэн бол өөрийнх эсэхийг ч шалгана */
router.get('/coupon/:code', optionalCustomer, async (req, res) => {
  const r = await findValidCoupon(req.params.code, req.customerId)
  if (!r.ok) return res.status(404).json({ error: r.error })
  res.json({
    code: r.coupon.code, percent: r.coupon.percent, expiresAt: r.coupon.expiresAt,
    occasionTitle: r.coupon.occasionTitle, suggestedBouquet: r.coupon.suggestedBouquet,
  })
})

export default router
