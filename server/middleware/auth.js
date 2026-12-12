import jwt from 'jsonwebtoken'

/* Admin токен шалгах middleware.
   Зөвхөн role: 'admin' токеныг зөвшөөрнө — үйлчлүүлэгчийн токен
   (customerAuth.js) admin хаяг руу нэвтэрч болохгүй. */
export default function auth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) {
    return res.status(401).json({ error: 'Нэвтрэх шаардлагатай' })
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (payload.role !== 'admin') throw new Error('not admin')
    req.user = payload
    next()
  } catch {
    return res.status(401).json({ error: 'Token хүчингүй эсвэл хугацаа дууссан' })
  }
}
