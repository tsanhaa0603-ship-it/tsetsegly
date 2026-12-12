import jwt from 'jsonwebtoken'

/* Үйлчлүүлэгчийн токен. Admin-аас тусдаа нууцаар гарын үсэг зурна —
   ингэснээр нэг төрлийн токен нөгөөгийн оронд хэзээ ч хүчинтэй болохгүй. */
const secret = () => `${process.env.JWT_SECRET || ''}:customer`

export function signCustomerToken(customer) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET тохируулаагүй байна')
  return jwt.sign({ role: 'customer', sub: String(customer._id) }, secret(), { expiresIn: '90d' })
}

function readCustomer(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token || !process.env.JWT_SECRET) return null
  try {
    const p = jwt.verify(token, secret())
    return p.role === 'customer' ? p.sub : null
  } catch {
    return null
  }
}

/* Нэвтрэх шаардлагатай хаягууд */
export function requireCustomer(req, res, next) {
  const id = readCustomer(req)
  if (!id) return res.status(401).json({ error: 'Нэвтрэх шаардлагатай' })
  req.customerId = id
  next()
}

/* Нэвтэрсэн бол req.customerId-г тавина, үгүй бол үргэлжлүүлнэ (захиалга) */
export function optionalCustomer(req, res, next) {
  req.customerId = readCustomer(req)
  next()
}
