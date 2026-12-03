/* ─────────────────────────────────────────────
   Хямдралын тохиргоо
   Огноо нь Улаанбаатарын цагаар (UTC+8), эхлэх ба дуусах өдөр хоёулаа орно.
   Дараагийн хямдралд зөвхөн энэ объектыг солиход хангалттай.
───────────────────────────────────────────── */
export const PROMO = {
  label: 'Өвлийн хямдрал',
  start: '2026-12-05',
  end: '2026-12-20',
  percent: 20,
  freeDelivery: true,
}

/* Улаанбаатарын өнөөдрийн огноо (YYYY-MM-DD) */
export function ubToday(now = new Date()) {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10)
}

export function isPromoActive(now = new Date()) {
  const d = ubToday(now)
  return d >= PROMO.start && d <= PROMO.end
}

/* Хямдарсан үнэ (₮ — бүхэл төгрөгөөр) */
export function salePrice(price, now = new Date()) {
  const p = Number(price) || 0
  return isPromoActive(now) ? Math.round(p * (1 - PROMO.percent / 100)) : p
}

/* Хямдралын дүн (хэдэн ₮ хасагдах) */
export function discountOf(amount, now = new Date()) {
  const a = Number(amount) || 0
  return a - salePrice(a, now)
}

/* "12/5 – 12/20" */
export function promoRangeLabel() {
  const f = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`
  return `${f(PROMO.start)} – ${f(PROMO.end)}`
}
