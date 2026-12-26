/* ─────────────────────────────────────────────────────────────
   Өнөөдрийн хүргэлтийн сануулга — өглөө бүр Vercel Cron-оор ажиллана.

   Хүргэх огноо нь өнөөдөр (УБ цагаар) бөгөөд хүргэгдээгүй захиалгуудыг
   цагийн хуваариар нь эрэмбэлж нэг имэйлээр админд илгээнэ.
   Захиалга байхгүй өдөр юу ч илгээхгүй. Имэйл тохируулаагүй эсвэл
   амжилтгүй бол сануулга алдагдахгүйн тулд Telegram-аар явуулна.
───────────────────────────────────────────────────────────── */
import Order from '../models/Order.js'
import { ubToday, shortDate } from './occasions.js'
import { ADMIN_URL, esc, money, notifyAdmin, sendEmail } from './notify.js'

// src/lib/delivery.js-ийн TIME_SLOTS, DELIVERY_ZONES-той ижил байх ёстой
// (server тусдаа deploy хийгддэг тул тэндээс import хийх боломжгүй)
const SLOTS = {
  morning: '10:00 – 13:00',
  midday: '13:00 – 16:00',
  afternoon: '16:00 – 20:00',
  exact: 'Тодорхой цаг (утсаар тохирно)',
}
const ZONES = {
  sukhbaatar: 'Сүхбаатар',
  chingeltei: 'Чингэлтэй',
  bayangol: 'Баянгол',
  khanuul: 'Хан-Уул',
  bayanzurkh: 'Баянзүрх',
  songinokhairkhan: 'Сонгинохайрхан',
  other: 'Бусад (Налайх, хотоос гадуур)',
}
const STATUSES = { new: 'Шинэ', preparing: 'Бэлтгэж байна', ready: 'Бэлэн' }

const slotOrder = Object.keys(SLOTS)
const slotRank = (o) => {
  const i = slotOrder.indexOf(o.delivery?.slot)
  return i < 0 ? slotOrder.length : i
}

/* Нэг захиалгын мөрүүд (HTML-д аюулгүй болгоогүй энгийн текст) */
function lines(o) {
  const d = o.delivery || {}
  const flowers = (o.flowers || [])
    .filter((f) => f.qty > 0)
    .map((f) => `${f.name} ×${f.qty}`)
    .join(', ')
  return [
    `🕐 ${SLOTS[d.slot] || 'Цаг заагаагүй'} · ${STATUSES[o.status] || o.status}`,
    `📞 Хүлээн авагч: ${[d.recipientName, d.recipientPhone].filter(Boolean).join(' ')}`,
    `🚚 ${[ZONES[d.zone] || d.zone, d.address].filter(Boolean).join(', ')}`,
    d.note && `📝 ${d.note}`,
    d.surprise && '🤫 Гэнэтийн бэлэг — урьдчилж залгахгүй',
    o.readyBouquet?.name && `🎀 ${[o.readyBouquet.name, o.readyBouquet.contents].filter(Boolean).join(' — ')}`,
    flowers && `💐 ${flowers}`,
    `👤 Захиалагч: ${o.customerName} ${o.customerPhone}`,
    `💰 ${money(o.totalPrice)} — ${o.paymentStatus === 'paid' ? 'төлсөн' : '⚠ ТӨЛӨӨГҮЙ'}`,
  ].filter(Boolean)
}

export async function sendDeliveryDigest({ now = new Date() } = {}) {
  const today = ubToday(now)
  const orders = await Order.find({ 'delivery.date': today, status: { $ne: 'delivered' } })
    .select('-photos')
    .sort({ createdAt: 1 })
    .lean()
  if (!orders.length) return { today, count: 0, sentVia: null }
  orders.sort((a, b) => slotRank(a) - slotRank(b))

  const title = `🚚 Өнөөдөр (${shortDate(today)}) хүргэх ${orders.length} захиалга`
  const html =
    `<h2>${esc(title)}</h2>` +
    orders.map((o, i) => `<p><b>${i + 1}.</b> ${lines(o).map(esc).join('<br>')}</p>`).join('<hr>') +
    `<p><a href="${esc(ADMIN_URL)}">Admin самбар нээх</a></p>`

  try {
    if (await sendEmail(title, html)) return { today, count: orders.length, sentVia: 'email' }
    console.error('Хүргэлтийн сануулга: RESEND_API_KEY / NOTIFY_EMAIL_TO тохируулаагүй')
  } catch (e) {
    console.error('Хүргэлтийн сануулга имэйлээр явсангүй:', e.message)
  }

  // Telegram мессеж 4096 тэмдэгтийн хязгаартай тул 5-аар хувааж илгээнэ
  let sent = true
  for (let i = 0; i < orders.length; i += 5) {
    const part = orders.slice(i, i + 5).flatMap((o, j) => [`— ${i + j + 1} —`, ...lines(o)])
    sent = (await notifyAdmin(title, part)) && sent
  }
  if (!sent) throw new Error('Хүргэлтийн сануулгыг ямар ч сувгаар илгээж чадсангүй')
  return { today, count: orders.length, sentVia: 'telegram' }
}
