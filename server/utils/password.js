/* Нууц үгийг scrypt-ээр hash хийнэ (нэмэлт сан шаардлагагүй).
   Хадгалах хэлбэр: "<salt hex>:<hash hex>" */
import crypto from 'crypto'

const KEYLEN = 64

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(password), salt, KEYLEN).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':')
  if (!salt || !hash) return false
  const a = Buffer.from(hash, 'hex')
  const b = crypto.scryptSync(String(password), salt, KEYLEN)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
