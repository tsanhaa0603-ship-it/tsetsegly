/* ─────────────────────────────────────────────────────────────
   Баярын төрлүүд ба огнооны тооцоо (Улаанбаатарын цагаар, UTC+8).
   Frontend-ийн src/lib/occasions.js-тэй ижил жагсаалт.
───────────────────────────────────────────────────────────── */

// fixed: жил бүр тогтмол өдөртэй нийтийн баяр (сар, өдөр)
export const OCCASION_TYPES = [
  { id: 'birthday', label: 'Төрсөн өдөр' },
  { id: 'anniversary', label: 'Ойн баяр' },
  { id: 'wedding', label: 'Хурим' },
  { id: 'graduation', label: 'Төгсөлт' },
  { id: 'valentine', label: 'Гэгээн Валентины өдөр', fixed: [2, 14] },
  { id: 'womens', label: 'Эмэгтэйчүүдийн баяр', fixed: [3, 8] },
  { id: 'mothers', label: 'Эх үрсийн баяр', fixed: [6, 1] },
  { id: 'teachers', label: 'Багш нарын баяр' },
  { id: 'newyear', label: 'Шинэ жил', fixed: [12, 31] },
  { id: 'other', label: 'Бусад' },
]

export const typeLabel = (id) => OCCASION_TYPES.find((t) => t.id === id)?.label || 'Баяр'
export const isValidType = (id) => OCCASION_TYPES.some((t) => t.id === id)

/* Улаанбаатарын өнөөдрийн огноо (YYYY-MM-DD) */
export function ubToday(now = new Date()) {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10)
}

/* YYYY-MM-DD дээр n өдөр нэмнэ */
export function addDays(ymd, n) {
  const d = new Date(`${ymd}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

const pad = (n) => String(n).padStart(2, '0')

/* Тухайн жилд байхгүй өдрийг (2/29) тухайн сарын сүүлийн өдөр болгоно */
function clampDay(year, month, day) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return Math.min(day, last)
}

/* Баярын огноо fromYmd-ээс хойш (тэр өдрийг оруулаад) хамгийн ойрын нь.
   Нэг удаагийн (year-тай) баяр өнгөрсөн бол null. */
export function nextOccurrence(occ, fromYmd) {
  const fromYear = Number(fromYmd.slice(0, 4))
  if (occ.year) {
    const ymd = `${occ.year}-${pad(occ.month)}-${pad(clampDay(occ.year, occ.month, occ.day))}`
    return ymd >= fromYmd ? ymd : null
  }
  for (const y of [fromYear, fromYear + 1]) {
    const ymd = `${y}-${pad(occ.month)}-${pad(clampDay(y, occ.month, occ.day))}`
    if (ymd >= fromYmd) return ymd
  }
  return null
}

/* "12/19" */
export const shortDate = (ymd) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}`
