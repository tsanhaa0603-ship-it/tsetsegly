/* POST /api/contact — "Холбоо барих" хуудасны мессежийг админд хүргэнэ.
   Мессеж хадгалагддаггүй тул аль нэг сувгаар бодитоор хүрсэн үед л амжилттай гэж хариулна. */
import { Router } from 'express'
import { notifyAdmin } from '../services/notify.js'
import { normalizePhone } from '../utils/phone.js'

const router = Router()
const str = (v, max) => String(v ?? '').trim().slice(0, max)

router.post('/', async (req, res) => {
  const b = req.body || {}
  // Далд талбарыг зөвхөн спам бот бөглөнө
  if (b.website) return res.status(201).json({ ok: true })

  const name = str(b.name, 80)
  const message = str(b.message, 2000)
  const phone = normalizePhone(b.phone)
  if (!name || !message) return res.status(400).json({ error: 'Нэр болон мэдэгдлээ бичнэ үү' })
  if (!phone) return res.status(400).json({ error: 'Утасны дугаар буруу байна' })

  const delivered = await notifyAdmin('✉️ Сайтаас мессеж ирлээ', [`👤 ${name} — ${phone}`, message])
  if (!delivered) {
    return res.status(502).json({ error: 'Мессеж илгээгдсэнгүй. 8844 4310 дугаарт залгана уу' })
  }
  res.status(201).json({ ok: true })
})

export default router
