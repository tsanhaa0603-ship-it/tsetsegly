/* Бэлэн баглааны бүх зургийг нэг жагсаалт болгоно:
   үндсэн зураг (image) эхэнд, дараа нь нэмэлт зурагнууд (images). */
export function bouquetImages(b) {
  if (!b) return []
  const list = [b.image, ...(Array.isArray(b.images) ? b.images : [])]
    .map((x) => (x || '').trim())
    .filter(Boolean)
  return [...new Set(list)]
}
