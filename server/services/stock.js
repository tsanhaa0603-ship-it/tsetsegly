/* ─────────────────────────────────────────────
   Цэцгийн үлдэгдэл
   - Захиалга үүсэхэд үлдэгдэл хүрэлцэх эсэхийг шалгана
   - Төлбөр баталгаажихад үлдэгдлээс хасна (нэг захиалгад нэг л удаа)
   stock === null/undefined бол тэр өнгийн үлдэгдлийг хянахгүй.
───────────────────────────────────────────── */
import FlowerType from '../models/FlowerType.js'
import Order from '../models/Order.js'

const isTracked = (stock) => typeof stock === 'number'

/* order.flowers ([{ id: 'flowerKey:colorKey', qty }]) → нэг өнгөөр нэгтгэсэн жагсаалт */
function groupFlowers(flowers) {
  const map = new Map()
  for (const f of flowers || []) {
    const [flowerKey, colorKey] = String(f.id || '').split(':')
    const qty = Math.max(0, Math.floor(Number(f.qty) || 0))
    if (!flowerKey || !colorKey || !qty) continue
    const k = `${flowerKey}:${colorKey}`
    const cur = map.get(k) || { flowerKey, colorKey, name: f.name || k, qty: 0 }
    cur.qty += qty
    map.set(k, cur)
  }
  return [...map.values()]
}

/* Үлдэгдэл хүрэлцэхгүй мөрүүдийг буцаана: [{ id, name, stock, qty }] */
export async function findShortages(flowers) {
  const items = groupFlowers(flowers)
  if (!items.length) return []
  const types = await FlowerType.find({ key: { $in: [...new Set(items.map((i) => i.flowerKey))] } }).lean()
  const short = []
  for (const it of items) {
    const color = types.find((t) => t.key === it.flowerKey)?.colors?.find((c) => c.key === it.colorKey)
    if (!color) continue
    const unavailable = color.available === false
    if (unavailable || (isTracked(color.stock) && color.stock < it.qty)) {
      short.push({
        id: `${it.flowerKey}:${it.colorKey}`,
        name: color.name || it.name,
        stock: unavailable ? 0 : color.stock,
        qty: it.qty,
      })
    }
  }
  return short
}

/* Төлөгдсөн захиалгын цэцгийг үлдэгдлээс хасна. Давхар дуудагдсан ч нэг л удаа хасна. */
export async function deductStockForOrder(orderId) {
  // Атомаар "хассан" гэж тэмдэглэнэ — callback, polling зэрэг ирсэн ч нэг нь л үргэлжилнэ
  const order = await Order.findOneAndUpdate(
    { _id: orderId, stockDeducted: { $ne: true } },
    { stockDeducted: true },
    { new: true, projection: { flowers: 1 } }
  )
  if (!order) return

  for (const it of groupFlowers(order.flowers)) {
    const filter = { 'c.key': it.colorKey, 'c.stock': { $type: 'number' } }
    await FlowerType.updateOne(
      { key: it.flowerKey },
      { $inc: { 'colors.$[c].stock': -it.qty } },
      { arrayFilters: [filter] }
    )
    // Сөрөг болохоос сэргийлнэ
    await FlowerType.updateOne(
      { key: it.flowerKey },
      { $set: { 'colors.$[c].stock': 0 } },
      { arrayFilters: [{ 'c.key': it.colorKey, 'c.stock': { $lt: 0 } }] }
    )
  }
}
