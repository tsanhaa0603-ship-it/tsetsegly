import { Router } from 'express'
import FlowerType from '../models/FlowerType.js'
import { DEFAULT_FLOWERS } from '../config/seedFlowers.js'
import auth from '../middleware/auth.js'

const router = Router()

/* Анхдагч зураг: 'flowerKey:colorKey' → '/flowers/....png' */
const DEFAULT_IMAGES = {}
for (const f of DEFAULT_FLOWERS) {
  for (const c of f.colors) DEFAULT_IMAGES[`${f.key}:${c.key}`] = c.image
}
const defaultImage = (flowerKey, colorKey) => DEFAULT_IMAGES[`${flowerKey}:${colorKey}`] || ''

/* Үлдэгдэл: хоосон → null (хянахгүй), бусад → 0-ээс багагүй бүхэл тоо */
function parseStock(v) {
  if (v === null || v === undefined || v === '') return null
  const n = Math.floor(Number(v))
  return Number.isFinite(n) ? Math.max(0, n) : null
}

/* Collection хоосон бол анхдагч өгөгдлийг lazy seed хийнэ */
async function ensureSeeded() {
  const count = await FlowerType.estimatedDocumentCount()
  if (count === 0) {
    await FlowerType.insertMany(DEFAULT_FLOWERS)
  }
}

/* Өмнөх admin хадгалалтаар устсан зургийг анхдагчаас сэргээнэ (DB-д ч бичнэ) */
async function repairImages(flowers) {
  const fixes = []
  const out = flowers.map((doc) => {
    const f = doc.toObject()
    let changed = false
    f.colors = (f.colors || []).map((c) => {
      if (!c.image) {
        const img = defaultImage(f.key, c.key)
        if (img) { changed = true; return { ...c, image: img } }
      }
      return c
    })
    if (changed) fixes.push(FlowerType.updateOne({ key: f.key }, { colors: f.colors }))
    return f
  })
  if (fixes.length) await Promise.all(fixes)
  return out
}

/* GET /api/flowers — public: цэцгийн каталог (дууссан өнгө ч хамт — frontend шүүнэ) */
router.get('/', async (req, res) => {
  try {
    await ensureSeeded()
    const flowers = await FlowerType.find().sort({ order: 1 })
    res.json(await repairImages(flowers))
  } catch (e) {
    console.error('GET /flowers:', e.message)
    res.status(500).json({ error: 'Каталог татахад алдаа гарлаа' })
  }
})

/* PATCH /api/flowers/:key — admin: цэцгийн өнгүүд/мэдээлэл шинэчлэх
   (өнгө нэмэх/хасах/үнэ тохируулах — colors массивыг бүхэлд нь солино) */
router.patch('/:key', auth, async (req, res) => {
  try {
    const { name, emoji, hint, colors } = req.body || {}
    const existing = await FlowerType.findOne({ key: req.params.key })
    if (!existing) return res.status(404).json({ error: 'Цэцэг олдсонгүй' })

    const update = {}
    if (name !== undefined) update.name = name
    if (emoji !== undefined) update.emoji = emoji
    if (hint !== undefined) update.hint = hint
    if (Array.isArray(colors)) {
      const prevImages = Object.fromEntries((existing.colors || []).map((c) => [c.key, c.image]))
      update.colors = colors.map((c) => ({
        key: c.key,
        name: c.name,
        hex: c.hex || '#C9A961',
        // Зураг ирээгүй бол өмнөхийг, байхгүй бол анхдагчийг үлдээнэ — зураг хэзээ ч санамсаргүй устахгүй
        image: c.image || prevImages[c.key] || defaultImage(req.params.key, c.key),
        price: Number(c.price) || 0,
        available: c.available !== false,
        stock: parseStock(c.stock),
      }))
    }
    const flower = await FlowerType.findOneAndUpdate({ key: req.params.key }, update, { new: true })
    res.json(flower)
  } catch (e) {
    console.error('PATCH /flowers:', e.message)
    res.status(500).json({ error: 'Шинэчлэхэд алдаа гарлаа' })
  }
})

/* POST /api/flowers — admin: шинэ цэцгийн төрөл нэмэх */
router.post('/', auth, async (req, res) => {
  try {
    const { key, name, emoji, hint } = req.body || {}
    const k = String(key || '').trim().toLowerCase()
    if (!/^[a-z0-9_-]{2,30}$/.test(k)) {
      return res.status(400).json({ error: 'Түлхүүр нь латин жижиг үсэг/тоо байх ёстой (жишээ: carnation)' })
    }
    if (!String(name || '').trim()) return res.status(400).json({ error: 'Нэр оруулна уу' })
    if (await FlowerType.exists({ key: k })) return res.status(409).json({ error: 'Ийм түлхүүртэй цэцэг байна' })

    const last = await FlowerType.findOne().sort({ order: -1 }).select('order').lean()
    const flower = await FlowerType.create({
      key: k,
      name: String(name).trim(),
      emoji: emoji || '🌸',
      hint: hint || '',
      order: (last?.order || 0) + 1,
      colors: [],
    })
    res.status(201).json(flower)
  } catch (e) {
    console.error('POST /flowers:', e.message)
    res.status(500).json({ error: 'Нэмэхэд алдаа гарлаа' })
  }
})

/* DELETE /api/flowers/:key — admin: цэцгийн төрлийг бүхэлд нь устгах */
router.delete('/:key', auth, async (req, res) => {
  try {
    const r = await FlowerType.deleteOne({ key: req.params.key })
    if (!r.deletedCount) return res.status(404).json({ error: 'Цэцэг олдсонгүй' })
    res.json({ ok: true })
  } catch (e) {
    console.error('DELETE /flowers:', e.message)
    res.status(500).json({ error: 'Устгахад алдаа гарлаа' })
  }
})

export default router
