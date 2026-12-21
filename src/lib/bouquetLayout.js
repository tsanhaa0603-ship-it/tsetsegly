/* Сонгосон цэцгүүдийг баглааны бөөрөнхий хэлбэрт байрлуулна.
   Санамсаргүй тоо ашиглахгүй: ижил сонголт үргэлж ижил зураг гаргана. */

export const MAX_BLOOMS = 60 // үүнээс олон бол харьцааг нь хадгалж цөөлж зурна

/* Цэцгийн харьцангуй хэмжээ (сарнай = 1) */
const SIZE = {
  hydrangea: 1.55, peony: 1.3, sunflower: 1.3, lily: 1.45, orchid: 1.35,
  freesia: 1.5, eustoma: 1.35, romashka: 1.25, minirose: 1.25, udval: 1.1,
  bashir: 1.05, gerbera: 1.05, pingpong: 0.85, tulip: 0.9,
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5))

/* { variant: qty } → [variant, ...] : төрлүүдийг жигд холино */
export function spreadBlooms(selected, flat, max = MAX_BLOOMS) {
  const entries = Object.entries(selected || {}).filter(([k, q]) => q > 0 && flat[k])
  const total = entries.reduce((s, [, q]) => s + q, 0)
  if (!total) return []

  const ratio = Math.min(1, max / total)
  const out = []
  for (const [key, qty] of entries) {
    const n = Math.max(1, Math.round(qty * ratio))
    for (let i = 0; i < n; i++) out.push({ key, nth: i, order: (i + 0.5) / n })
  }
  return out.sort((a, b) => a.order - b.order || a.key.localeCompare(b.key))
}

/* Төрөл бүрийг баглаагаар жигд тараана: том цэцэг төв рүү, ижил нь бие биеэсээ хол */
function assignSlots(list, sizes) {
  const n = list.length
  const slots = list.map((_, i) => {
    const d = n === 1 ? 0 : Math.sqrt((i + 0.4) / n)
    const a = i * GOLDEN - Math.PI / 2
    return { x: d * Math.cos(a), y: d * Math.sin(a), d }
  })
  const placed = {}
  const free = new Set(slots.keys())
  const result = []
  const queue = list.map((b, i) => ({ b, size: sizes[i] })).sort((p, q) => q.size - p.size)
  for (const { b, size } of queue) {
    const same = placed[b.key] || (placed[b.key] = [])
    let best = -1, bestScore = -Infinity
    for (const i of free) {
      const s = slots[i]
      const near = same.length ? Math.min(...same.map((o) => Math.hypot(o.x - s.x, o.y - s.y))) : 0
      const score = near - s.d * (size - 0.6)
      if (score > bestScore) { best = i; bestScore = score }
    }
    free.delete(best)
    same.push(slots[best])
    result.push({ ...b, size, x: slots[best].x, y: slots[best].y })
  }
  return result
}

/* → { blooms: [{ id, key, x, y, r, rot }], radius } — төв нь (0, 0) */
export function layoutBouquet(selected, flat) {
  const list = spreadBlooms(selected, flat)
  if (!list.length) return { blooms: [], radius: 0 }

  const sizes = list.map((b) => SIZE[flat[b.key].flowerKey] || 1)
  const area = Math.sqrt(sizes.reduce((s, z) => s + z * z, 0))
  const base = Math.min(50, 150 / area)
  const spread = base * area * 0.62

  const pts = assignSlots(list, sizes).map((b) => ({
    id: `${b.key}#${b.nth}`, key: b.key, x: b.x * spread, y: b.y * spread, r: base * b.size,
  }))

  // Хэт давхацсан цэцгүүдийг бага зэрэг салгаж, төв рүү нь нягтруулна
  for (let step = 0; step < 50; step++) {
    for (const p of pts) { p.x *= 0.985; p.y *= 0.985 }
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j]
        const dx = b.x - a.x || 0.01, dy = b.y - a.y || 0.01
        const dist = Math.hypot(dx, dy)
        const push = ((a.r + b.r) * 0.6 - dist) / 2
        if (push <= 0) continue
        a.x -= (dx / dist) * push; a.y -= (dy / dist) * push
        b.x += (dx / dist) * push; b.y += (dy / dist) * push
      }
    }
  }

  const reach = Math.max(...pts.map((p) => Math.hypot(p.x, p.y) + p.r * 0.75))
  const k = Math.min(1, 124 / reach)
  const radius = reach * k
  const blooms = pts
    .map((p) => ({ ...p, x: p.x * k, y: p.y * k * 0.9, r: p.r * k, rot: ((p.x * k) / radius) * 26 }))
    .sort((a, b) => a.y - b.y) // дээд тал нь ар талд
  return { blooms, radius }
}

/* /flowers/rose-red.png → /flowers/bloom/rose-red.webp (админ оруулсан зурагт байхгүй) */
export function bloomImage(image) {
  const m = /^\/flowers\/([\w-]+)\.png$/.exec(image || '')
  return m ? `/flowers/bloom/${m[1]}.webp` : ''
}
