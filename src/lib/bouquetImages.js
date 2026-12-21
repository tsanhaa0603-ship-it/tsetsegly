/* Бэлэн баглааны бүх зургийг нэг жагсаалт болгоно:
   үндсэн зураг (image) эхэнд, дараа нь нэмэлт зурагнууд (images). */
export function bouquetImages(b) {
  if (!b) return []
  const list = [b.image, ...(Array.isArray(b.images) ? b.images : [])]
    .map((x) => (x || '').trim())
    .filter(Boolean)
  return [...new Set(list)]
}

/* Галерейд бичлэг ч орж болно: нэмэлт зургийн жагсаалтад .mp4/.webm хаяг бичнэ. */
export function isVideo(src) {
  return /\.(mp4|webm)(\?.*)?$/i.test(src || '')
}

/* Бичлэгийн нүүр зураг: /ready/нэр.mp4 → /ready/нэр-poster.jpg */
export function videoPoster(src) {
  return (src || '').replace(/\.(mp4|webm)(\?.*)?$/i, '-poster.jpg')
}
