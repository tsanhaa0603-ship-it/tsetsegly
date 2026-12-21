import { Router } from 'express'
import Order from '../models/Order.js'
import auth from '../middleware/auth.js'
import { notifyNewOrder } from '../services/notify.js'
import ReadyBouquet from '../models/ReadyBouquet.js'
import { findShortages } from '../services/stock.js'
import { optionalCustomer } from '../middleware/customerAuth.js'
import Customer from '../models/Customer.js'
import Occasion from '../models/Occasion.js'
import { findValidCoupon, redeemCoupon } from '../services/reminders.js'
import { isValidType } from '../services/occasions.js'
import { normalizePhone } from '../utils/phone.js'

const router = Router()
const STATUS_FLOW = ['new', 'preparing', 'ready', 'delivered']

/* POST /api/orders — public: frontend захиалга үүсгэнэ */
router.post('/', optionalCustomer, async (req, res) => {
  try {
    const b = req.body || {}
    if (!b.customerName || !b.customerPhone) {
      return res.status(400).json({ error: 'Нэр болон утасны дугаар шаардлагатай' })
    }
    const customerPhone = normalizePhone(b.customerPhone)
    if (!customerPhone) return res.status(400).json({ error: 'Захиалагчийн утасны дугаар буруу байна' })
    const d = b.delivery || {}
    if (!d.zone || !d.address || !d.recipientPhone) {
      return res.status(400).json({ error: 'Хүргэлтийн бүс, хаяг, хүлээн авагчийн утас шаардлагатай' })
    }
    const flowers = Array.isArray(b.flowers) ? b.flowers : []
    // Бэлэн баглааны нэр, үнийг хөтчөөс биш, өгөгдлийн сангаас авна
    let ready = null
    if (b.readyBouquet?.id) {
      const id = String(b.readyBouquet.id)
      ready = /^[a-f\d]{24}$/i.test(id) ? await ReadyBouquet.findOne({ _id: id, active: true }).lean() : null
      if (!ready) return res.status(400).json({ error: 'Энэ баглаа одоогоор захиалах боломжгүй байна' })
      const expected = ready.price - Math.max(0, Number(b.discount) || 0) + (Number(b.deliveryFee) || 0)
      if (Number(b.readyBouquet.price) !== ready.price || Number(b.totalPrice) !== expected) {
        return res.status(409).json({ error: 'Баглааны үнэ өөрчлөгдсөн байна. Баглаагаа дахин сонгоно уу' })
      }
    } else if (!flowers.some((f) => Number(f?.qty) > 0)) {
      // Баглаагүй захиалга зөвхөн хүргэлтийн үнээр төлөгдөхөөс сэргийлнэ
      return res.status(400).json({ error: 'Баглаа сонгогдоогүй байна. Хуудсаа шинэчлээд дахин сонгоно уу' })
    }
    // Үлдэгдэл хүрэлцэх эсэхийг шалгана
    const shortages = await findShortages(flowers)
    if (shortages.length) {
      const list = shortages.map((s) => `${s.name} (үлдэгдэл ${s.stock})`).join(', ')
      return res.status(409).json({ error: `Үлдэгдэл хүрэлцэхгүй: ${list}`, shortages })
    }
    // Хямдралын код: хүчинтэй бөгөөд эзэмшигчийнх (нэвтэрсэн эсвэл ижил утас) байх ёстой
    const couponCode = String(b.couponCode || '').trim().toUpperCase()
    if (couponCode) {
      const r = await findValidCoupon(couponCode, req.customerId)
      if (!r.ok) return res.status(400).json({ error: r.error })
      if (!req.customerId && r.coupon.customer) {
        const owner = await Customer.findById(r.coupon.customer).select('phone').lean()
        if (owner?.phone !== customerPhone) {
          return res.status(400).json({ error: 'Кодыг SMS ирсэн дугаараар эсвэл нэвтэрч ашиглана уу' })
        }
      }
    }
    const occ = b.occasion || {}
    const order = await Order.create({
      customer: req.customerId || null,
      occasion: {
        type: isValidType(occ.type) ? occ.type : '',
        relation: String(occ.relation || '').trim().slice(0, 60),
      },
      couponCode,
      flowers,
      readyBouquet: ready
        ? { id: String(ready._id), name: ready.name, contents: ready.contents, price: ready.price }
        : undefined,
      bouquetShape: b.bouquetShape || '',
      wrapType: ['simple', 'fancy'].includes(b.wrapType) ? b.wrapType : '',
      wrapping: b.wrapping || '',
      ribbon: b.ribbon || '',
      nfcText: b.nfcText || '',
      music: b.music || '',
      recipientName: b.recipientName || '',
      letterText: b.letterText || '',
      letterFont: b.letterFont || 'elegant',
      photos: Array.isArray(b.photos) ? b.photos : [],
      delivery: {
        zone: d.zone || '',
        address: d.address || '',
        note: d.note || '',
        recipientName: d.recipientName || '',
        recipientPhone: d.recipientPhone || '',
        surprise: !!d.surprise,
        date: d.date || '',
        slot: d.slot || '',
      },
      deliveryFee: Number(b.deliveryFee) || 0,
      totalPrice: Number(b.totalPrice) || 0,
      discount: Math.max(0, Number(b.discount) || 0),
      promo: String(b.promo || '').slice(0, 80),
      customerName: b.customerName,
      customerPhone,
      status: 'new',
    })
    if (couponCode && !(await redeemCoupon(couponCode, order._id))) {
      // Зэрэг хоёр захиалгад ашиглах оролдлого — энэ захиалгыг цуцлана
      await Order.deleteOne({ _id: order._id })
      return res.status(400).json({ error: 'Код аль хэдийн ашиглагдсан' })
    }
    await saveOccasionFromOrder(order, req.customerId, occ)
    await notifyNewOrder(order)
    res.status(201).json({ id: order._id, status: order.status, createdAt: order.createdAt })
  } catch (e) {
    console.error('POST /orders:', e.message)
    res.status(500).json({ error: 'Захиалга хадгалахад алдаа гарлаа' })
  }
})

/* Бүртгэлтэй үйлчлүүлэгч "жил бүр сануулах"-ыг сонгосон бол баярыг календарьт
   автоматаар нэмнэ (хүргэлтийн огноогоор). Алдаа гарсан ч захиалгыг унагаахгүй. */
async function saveOccasionFromOrder(order, customerId, occ) {
  try {
    const date = order.delivery?.date || ''
    if (!customerId || !occ.remember || !isValidType(occ.type) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    const month = Number(date.slice(5, 7))
    const day = Number(date.slice(8, 10))
    const recipientName = order.delivery?.recipientName || ''
    // Ижил хүнд ижил өдөр ижил баяр аль хэдийн бүртгэгдсэн бол дахин нэмэхгүй
    const exists = await Occasion.exists({ customer: customerId, type: occ.type, month, day, recipientName })
    if (exists) return
    await Occasion.create({
      customer: customerId,
      type: occ.type,
      relation: String(occ.relation || '').trim().slice(0, 60),
      recipientName,
      month,
      day,
      source: 'order',
      order: order._id,
    })
  } catch (e) {
    console.error('saveOccasionFromOrder:', e.message)
  }
}

/* GET /api/orders — admin: бүх захиалга (зурггүйгээр, хөнгөн) */
router.get('/', auth, async (req, res) => {
  const { status } = req.query
  const filter = status ? { status } : {}
  const orders = await Order.find(filter).select('-photos').sort({ createdAt: -1 })
  res.json(orders)
})

/* GET /api/orders/:id — admin: нэг захиалгын бүрэн мэдээлэл */
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ error: 'Захиалга олдсонгүй' })
    res.json(order)
  } catch {
    res.status(400).json({ error: 'Буруу ID' })
  }
})

/* PATCH /api/orders/:id/status — admin: статус өөрчлөх */
router.patch('/:id/status', auth, async (req, res) => {
  const { status } = req.body || {}
  if (!STATUS_FLOW.includes(status)) {
    return res.status(400).json({ error: `Статус нь ${STATUS_FLOW.join(', ')}-ийн нэг байх ёстой` })
  }
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).select('-photos')
    if (!order) return res.status(404).json({ error: 'Захиалга олдсонгүй' })
    res.json(order)
  } catch {
    res.status(400).json({ error: 'Буруу ID' })
  }
})

export default router
