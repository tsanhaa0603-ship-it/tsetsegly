/* ─────────────────────────────────────────────────────────────
   Баярын сануулга — өдөр бүр Vercel Cron-оор ажиллана.

   Баяр 7 хоногийн дараа болох бүртгэлтэй (зөвшөөрөл өгсөн)
   үйлчлүүлэгч бүрт:
     1. Нэг удаагийн 20%-ийн хямдралын код үүсгэнэ (баярын өдөр хүртэл хүчинтэй)
     2. Бэлэн баглаанаас нэгийг санал болгоно
     3. SMS явуулна. SMS тохируулаагүй/амжилтгүй бол admin-д
        Telegram-аар дамжуулж гараар илгээлгэнэ.
   Давхар илгээхгүйн тулд Occasion.lastRemindedFor-д баярын огноог тэмдэглэнэ.
───────────────────────────────────────────────────────────── */
import crypto from 'crypto'
import Occasion from '../models/Occasion.js'
import Coupon from '../models/Coupon.js'
import ReadyBouquet from '../models/ReadyBouquet.js'
import { ubToday, addDays, nextOccurrence, shortDate, typeLabel } from './occasions.js'
import { sendSms } from './sms.js'
import { notifyAdmin } from './notify.js'

export const REMIND_DAYS_BEFORE = 7
export const COUPON_PERCENT = 20
const SITE = (process.env.SITE_URL || 'https://tsetsegly.mn').replace(/\/$/, '')

// Төөрөгдөл үүсгэх тэмдэгтүүдгүй (0/O, 1/I)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function newCode() {
  const b = crypto.randomBytes(6)
  return 'TS-' + Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('')
}

/* Баярын нэрийг хүнд ойлгомжтой болгоно: "Ээжийн төрсөн өдөр" эсвэл "Болд-ын төрсөн өдөр" */
export function occasionTitle(occ) {
  if (occ.title) return occ.title
  const who = occ.relation || occ.recipientName
  const label = typeLabel(occ.type)
  return who ? `${who} — ${label.toLowerCase()}` : label
}

/* Кирилл SMS нь 67 тэмдэгт тутамд нэг SMS болно — 2 SMS (134)-д багтаана.
   Санал болгох баглааны нэрийг багтвал л оруулна; холбоос нь баглааг өөрөө харуулна. */
const SMS_MAX = 134
export function composeMessage({ name, title, date, bouquet, code }) {
  const host = SITE.replace(/^https?:\/\//, '')
  const head = `Tsetsegly: ${name ? `${name}, ` : ''}${title} ${shortDate(date)}-нд.`
  const tail = ` Урьдчилан захиалбал ${COUPON_PERCENT}% хямдрал: ${host}/r/${code}`
  const sug = bouquet ? ` Санал: ${bouquet.name}.` : ''
  return (head + sug + tail).length <= SMS_MAX ? head + sug + tail : head + tail
}

/* Санал болгох баглаа — идэвхтэй бэлэн баглаанаас санамсаргүй нэг */
async function pickBouquet() {
  const list = await ReadyBouquet.find({ active: true, slug: { $exists: true, $ne: '' } })
    .select('name slug price').lean()
  return list.length ? list[Math.floor(Math.random() * list.length)] : null
}

/* dryRun: юу илгээгдэхийг буцаана, юу ч өөрчлөхгүй */
export async function runDailyReminders({ dryRun = false, now = new Date() } = {}) {
  const today = ubToday(now)
  const target = addDays(today, REMIND_DAYS_BEFORE)
  const month = Number(target.slice(5, 7))
  const day = Number(target.slice(8, 10))

  // 2/29-ийг өндөр биш жилд 2/28-нд сануулна
  const dayMatch = month === 2 && day === 28 ? { $in: [28, 29] } : day
  const candidates = await Occasion.find({ remind: true, month, day: dayMatch, lastRemindedFor: { $ne: target } })
    .populate('customer', 'name phone marketingConsent')
    .lean()

  const results = []
  for (const occ of candidates) {
    if (nextOccurrence(occ, today) !== target) continue           // нэг удаагийн, өөр жилийн
    const c = occ.customer
    if (!c?.marketingConsent || !c.phone) continue

    const title = occasionTitle(occ)
    const bouquet = await pickBouquet()
    const code = newCode()
    const message = composeMessage({ name: c.name, title, date: target, bouquet, code })

    if (dryRun) {
      results.push({ phone: c.phone, name: c.name, title, date: target, message })
      continue
    }

    // Давхар илгээхээс сэргийлж эхлээд атомаар тэмдэглэнэ
    const claimed = await Occasion.updateOne(
      { _id: occ._id, lastRemindedFor: { $ne: target } },
      { lastRemindedFor: target }
    )
    if (!claimed.modifiedCount) continue

    const sms = await sendSms(c.phone, message)
    const sentVia = sms.sent ? 'sms' : sms.reason === 'not_configured' ? 'manual' : 'failed'
    await Coupon.create({
      code,
      percent: COUPON_PERCENT,
      customer: c._id,
      occasion: occ._id,
      occasionDate: target,
      occasionTitle: title,
      suggestedBouquet: bouquet?.slug || '',
      // Баярын өдрийн төгсгөл хүртэл (УБ цагаар 23:59 = UTC 15:59)
      expiresAt: new Date(`${target}T15:59:59Z`),
      sentVia,
      sentError: sms.sent ? '' : sms.reason,
      message,
    })
    results.push({ phone: c.phone, name: c.name, title, date: target, code, sentVia, message })
  }

  if (!dryRun && results.length) {
    const manual = results.filter((r) => r.sentVia !== 'sms')
    await notifyAdmin('🎁 Баярын сануулга', [
      `${shortDate(target)}-ний баярт ${results.length} сануулга, SMS-ээр явсан: ${results.length - manual.length}`,
      manual.length ? `⚠ ${manual.length}-ийг гараар илгээнэ үү (SMS тохируулаагүй эсвэл амжилтгүй) — доор:` : '',
    ])
    // Telegram мессеж 4096 тэмдэгтийн хязгаартай тул 8-аар хувааж илгээнэ
    for (let i = 0; i < manual.length; i += 8) {
      const lines = []
      for (const r of manual.slice(i, i + 8)) lines.push(`📱 ${r.phone}`, r.message, '—')
      await notifyAdmin('📨 Илгээх SMS', lines)
    }
  }
  return { today, target, count: results.length, results }
}

/* Захиалгад код хэрэглэх боломжтой эсэх (хэрэглэхгүй, зөвхөн шалгана) */
export async function findValidCoupon(code, customerId = null) {
  const c = String(code || '').trim().toUpperCase()
  if (!c) return { ok: false, error: 'Код оруулна уу' }
  const coupon = await Coupon.findOne({ code: c }).lean()
  if (!coupon) return { ok: false, error: 'Код олдсонгүй' }
  if (coupon.usedAt) return { ok: false, error: 'Код аль хэдийн ашиглагдсан' }
  if (coupon.expiresAt < new Date()) return { ok: false, error: 'Кодын хугацаа дууссан' }
  if (customerId && coupon.customer && String(coupon.customer) !== String(customerId)) {
    return { ok: false, error: 'Энэ код өөр хэрэглэгчийнх' }
  }
  return { ok: true, coupon }
}

/* Захиалга үүсэхэд кодыг атомаар "ашигласан" болгоно. Амжилтгүй бол null. */
export async function redeemCoupon(code, orderId) {
  return Coupon.findOneAndUpdate(
    { code: String(code).trim().toUpperCase(), usedAt: null, expiresAt: { $gt: new Date() } },
    { usedAt: new Date(), usedOrder: orderId },
    { new: true }
  )
}

