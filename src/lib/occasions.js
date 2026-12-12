/* Баярын төрлүүд — server/services/occasions.js-тэй ижил байх ёстой.
   fixed: жил бүр тогтмол өдөртэй нийтийн баяр [сар, өдөр] */
export const OCCASION_TYPES = [
  { id: 'birthday', label: 'Төрсөн өдөр', emoji: '🎂' },
  { id: 'anniversary', label: 'Ойн баяр', emoji: '💍' },
  { id: 'wedding', label: 'Хурим', emoji: '💒' },
  { id: 'graduation', label: 'Төгсөлт', emoji: '🎓' },
  { id: 'valentine', label: 'Гэгээн Валентины өдөр', emoji: '💘', fixed: [2, 14] },
  { id: 'womens', label: 'Эмэгтэйчүүдийн баяр', emoji: '🌷', fixed: [3, 8] },
  { id: 'mothers', label: 'Эх үрсийн баяр', emoji: '🤱', fixed: [6, 1] },
  { id: 'teachers', label: 'Багш нарын баяр', emoji: '📚' },
  { id: 'newyear', label: 'Шинэ жил', emoji: '🎄', fixed: [12, 31] },
  { id: 'other', label: 'Бусад', emoji: '🌸' },
]

export const findOccasionType = (id) => OCCASION_TYPES.find((t) => t.id === id)

/* "Ээж — төрсөн өдөр" эсвэл өөрийн өгсөн нэр */
export function occasionLabel(o) {
  if (o.title) return o.title
  const t = findOccasionType(o.type)
  const who = o.relation || o.recipientName
  return who ? `${who} — ${(t?.label || 'Баяр').toLowerCase()}` : t?.label || 'Баяр'
}

export const MONTHS = ['1-р сар', '2-р сар', '3-р сар', '4-р сар', '5-р сар', '6-р сар',
  '7-р сар', '8-р сар', '9-р сар', '10-р сар', '11-р сар', '12-р сар']

/* "12/20" */
export const shortDate = (ymd) => (ymd ? `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}` : '')

/* Улаанбаатарын өнөөдрөөс хэд хоногийн дараа (YYYY-MM-DD-ээр) */
export function daysUntil(ymd, today) {
  return Math.round((new Date(`${ymd}T00:00:00Z`) - new Date(`${today}T00:00:00Z`)) / 86400000)
}
