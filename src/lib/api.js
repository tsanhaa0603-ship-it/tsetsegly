/* ─────────────────────────────────────────────
   Backend API холболт
   VITE_API_URL .env-д тохируулагдана.
───────────────────────────────────────────── */
import { DEFAULT_CATALOG, flattenCatalog } from './flowers'
import { DEFAULT_WRAPPINGS } from './wrappings'
import { DEFAULT_SHAPES } from './shapes'
import { customerAuthHeader } from './customer'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

/* Frontend order → backend payload руу хувиргах.
   order.flowers нь { 'flowerKey:colorKey': qty } хэлбэртэй. */
export function buildOrderPayload(order, catalog = DEFAULT_CATALOG) {
  const g = order.gift || {}
  const dv = order.delivery || {}
  const flat = flattenCatalog(catalog)
  const flowers = Object.entries(order.flowers || {})
    .filter(([, qty]) => qty > 0)
    .map(([variant, qty]) => {
      const m = flat[variant] || {}
      return {
        id: variant,
        name: m.name || variant,
        emoji: m.emoji || '🌸',
        color: m.colorKey || '',
        hex: m.hex || '',
        image: m.image || '',
        price: m.price || 0,
        qty,
      }
    })

  return {
    flowers,
    bouquetShape: order.shape || '',
    wrapType: order.wrapType || '',
    wrapping: order.wrapping || '',
    ribbon: order.ribbon || '',
    nfcText: g.nfcText || '',
    music: g.musicUrl || '',
    recipientName: g.recipientName || '',
    letterText: g.letterText || '',
    letterFont: g.letterFont || 'elegant',
    photos: g.photos || [],
    totalPrice: order.total || 0,
    customerName: order.name || '',
    customerPhone: order.phone || '',
    deliveryFee: order.deliveryFee || 0,
    discount: order.discount || 0,
    promo: order.promo || '',
    couponCode: order.couponCode || '',
    occasion: order.occasion?.type
      ? { type: order.occasion.type, relation: order.occasion.relation || '', remember: !!order.occasion.remember }
      : undefined,
    delivery: {
      zone: dv.zone || '',
      address: dv.address || '',
      note: dv.note || '',
      recipientName: dv.recipientName || '',
      recipientPhone: dv.recipientPhone || '',
      surprise: !!dv.surprise,
      date: dv.date || '',
      slot: dv.slot || '',
    },
  }
}

/* Захиалга үүсгэх — { id } буцаана */
export async function createOrder(payload) {
  const res = await fetch(`${API}/api/orders`, {
    method: 'POST',
    // Нэвтэрсэн бол захиалга бүртгэлд холбогдоно
    headers: { 'Content-Type': 'application/json', ...customerAuthHeader() },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const err = new Error(body.error || 'Захиалга илгээхэд алдаа гарлаа')
    err.status = res.status
    err.shortages = body.shortages || []
    throw err
  }
  return res.json()
}

/* ─────────────────────────────────────────────
   QPay төлбөр
───────────────────────────────────────────── */

/* Захиалгад QPay нэхэмжлэх (QR) үүсгэх.
   Буцаах: { invoiceId, qrImage, qrText, urls } эсвэл { alreadyPaid: true } */
export async function createQpayInvoice(orderId) {
  const res = await fetch(`${API}/api/qpay/invoice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId }),
  })
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    throw new Error(e.error || 'Төлбөрийн нэхэмжлэх үүсгэхэд алдаа гарлаа')
  }
  return res.json()
}

/* Төлбөрийн статус шалгах (polling).
   Буцаах: { paymentStatus: 'unpaid' | 'paid', paidAmount, ... } */
export async function fetchPaymentStatus(orderId) {
  const res = await fetch(`${API}/api/qpay/status/${orderId}`)
  if (!res.ok) throw new Error('Төлбөрийн статус шалгахад алдаа гарлаа')
  return res.json()
}

/* ─────────────────────────────────────────────
   Admin (JWT)
───────────────────────────────────────────── */
const TOKEN_KEY = 'tsetsegly_admin_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}
export function setToken(t) {
  localStorage.setItem(TOKEN_KEY, t)
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}
function authHeader() {
  const t = getToken()
  return t ? { Authorization: `Bearer ${t}` } : {}
}

/* 401 үед дахин нэвтрэх шаардлагатайг илэрхийлэх алдаа */
export class AuthError extends Error {
  constructor(message = 'Нэвтрэх хугацаа дууссан') {
    super(message)
    this.code = 'AUTH'
  }
}

/* Admin нэвтрэх — { token, username } буцаана */
export async function adminLogin(password) {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password }),
  })
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    throw new Error(e.error || 'Нэвтрэхэд алдаа гарлаа')
  }
  return res.json()
}

/* Бүх захиалга татах (admin) */
export async function fetchOrders() {
  const res = await fetch(`${API}/api/orders`, { headers: authHeader() })
  if (res.status === 401) {
    clearToken()
    throw new AuthError()
  }
  if (!res.ok) throw new Error('Захиалга татахад алдаа гарлаа')
  return res.json()
}

/* Захиалгын статус шинэчлэх (admin) */
export async function updateOrderStatus(id, status) {
  const res = await fetch(`${API}/api/orders/${id}/status`, {
    method: 'PATCH',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
  if (res.status === 401) {
    clearToken()
    throw new AuthError()
  }
  if (!res.ok) throw new Error('Статус шинэчлэхэд алдаа гарлаа')
  return res.json()
}

/* ── Цэцгийн каталог ── */
/* GET /api/flowers — public каталог. Амжилтгүй бол DEFAULT_CATALOG. */
/* Зураггүй өнгөнд анхдагч каталогийн зургийг тавина (сервер шинэчлэгдээгүй үед ч зураг гарна) */
function withDefaultImages(catalog) {
  const defaults = flattenCatalog(DEFAULT_CATALOG)
  return catalog.map((f) => ({
    ...f,
    colors: (f.colors || []).map((c) =>
      c.image ? c : { ...c, image: defaults[`${f.key}:${c.key}`]?.image || '' }
    ),
  }))
}

export async function fetchFlowers() {
  try {
    const res = await fetch(`${API}/api/flowers`)
    if (!res.ok) return DEFAULT_CATALOG
    const data = await res.json()
    return Array.isArray(data) && data.length ? withDefaultImages(data) : DEFAULT_CATALOG
  } catch {
    return DEFAULT_CATALOG
  }
}

/* PATCH /api/flowers/:key — admin: цэцгийн өнгүүд шинэчлэх */
export async function updateFlowerType(key, payload) {
  const res = await fetch(`${API}/api/flowers/${key}`, {
    method: 'PATCH',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.status === 401) {
    clearToken()
    throw new AuthError()
  }
  if (!res.ok) throw new Error('Шинэчлэхэд алдаа гарлаа')
  return res.json()
}

/* POST /api/flowers — admin: шинэ цэцгийн төрөл */
export async function createFlowerType(payload) {
  const res = await fetch(`${API}/api/flowers`, {
    method: 'POST',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || 'Нэмэхэд алдаа гарлаа')
  return body
}

/* DELETE /api/flowers/:key — admin: цэцгийн төрөл устгах */
export async function deleteFlowerType(key) {
  const res = await fetch(`${API}/api/flowers/${key}`, { method: 'DELETE', headers: authHeader() })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Устгахад алдаа гарлаа')
  return true
}

/* ── Бэлэн баглаа ── */
/* GET /api/ready — public идэвхтэй баглаанууд */
export async function fetchReadyBouquets() {
  try {
    const res = await fetch(`${API}/api/ready`)
    if (!res.ok) return []
    return res.json()
  } catch {
    return []
  }
}

/* GET /api/ready/slug/:slug — нэг баглааны дэлгэрэнгүй.
   Олдоогүй эсвэл алдаа гарвал null. */
export async function fetchReadyBouquet(slug) {
  try {
    const res = await fetch(`${API}/api/ready/slug/${encodeURIComponent(slug)}`)
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

/* GET /api/ready/manage — admin бүгд */
export async function fetchAllReadyBouquets() {
  const res = await fetch(`${API}/api/ready/manage`, { headers: authHeader() })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Татахад алдаа гарлаа')
  return res.json()
}

export async function createReadyBouquet(payload) {
  const res = await fetch(`${API}/api/ready`, {
    method: 'POST',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Үүсгэхэд алдаа гарлаа')
  return res.json()
}

export async function updateReadyBouquet(id, payload) {
  const res = await fetch(`${API}/api/ready/${id}`, {
    method: 'PATCH',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Шинэчлэхэд алдаа гарлаа')
  return res.json()
}

export async function deleteReadyBouquet(id) {
  const res = await fetch(`${API}/api/ready/${id}`, {
    method: 'DELETE',
    headers: authHeader(),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Устгахад алдаа гарлаа')
  return res.json()
}

/* ── Боолтын цаас ── */
/* GET /api/wrappings — public. Амжилтгүй бол DEFAULT_WRAPPINGS. */
export async function fetchWrappings() {
  try {
    const res = await fetch(`${API}/api/wrappings`)
    if (!res.ok) return DEFAULT_WRAPPINGS
    const data = await res.json()
    return Array.isArray(data) && data.length ? data : DEFAULT_WRAPPINGS
  } catch {
    return DEFAULT_WRAPPINGS
  }
}

/* GET /api/wrappings/manage — admin бүгд */
export async function fetchAllWrappings() {
  const res = await fetch(`${API}/api/wrappings/manage`, { headers: authHeader() })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Татахад алдаа гарлаа')
  return res.json()
}

export async function createWrapping(payload) {
  const res = await fetch(`${API}/api/wrappings`, {
    method: 'POST',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    throw new Error(e.error || 'Үүсгэхэд алдаа гарлаа')
  }
  return res.json()
}

export async function updateWrapping(mongoId, payload) {
  const res = await fetch(`${API}/api/wrappings/${mongoId}`, {
    method: 'PATCH',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Шинэчлэхэд алдаа гарлаа')
  return res.json()
}

export async function deleteWrapping(mongoId) {
  const res = await fetch(`${API}/api/wrappings/${mongoId}`, {
    method: 'DELETE',
    headers: authHeader(),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Устгахад алдаа гарлаа')
  return res.json()
}

/* ── Баглааны хэлбэр ── */
/* GET /api/shapes — public. Амжилтгүй бол DEFAULT_SHAPES. */
export async function fetchShapes() {
  try {
    const res = await fetch(`${API}/api/shapes`)
    if (!res.ok) return DEFAULT_SHAPES
    const data = await res.json()
    return Array.isArray(data) && data.length ? data : DEFAULT_SHAPES
  } catch {
    return DEFAULT_SHAPES
  }
}

/* GET /api/shapes/manage — admin бүгд */
export async function fetchAllShapes() {
  const res = await fetch(`${API}/api/shapes/manage`, { headers: authHeader() })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Татахад алдаа гарлаа')
  return res.json()
}

export async function createShape(payload) {
  const res = await fetch(`${API}/api/shapes`, {
    method: 'POST',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    throw new Error(e.error || 'Үүсгэхэд алдаа гарлаа')
  }
  return res.json()
}

export async function updateShape(mongoId, payload) {
  const res = await fetch(`${API}/api/shapes/${mongoId}`, {
    method: 'PATCH',
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Шинэчлэхэд алдаа гарлаа')
  return res.json()
}

export async function deleteShape(mongoId) {
  const res = await fetch(`${API}/api/shapes/${mongoId}`, {
    method: 'DELETE',
    headers: authHeader(),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Устгахад алдаа гарлаа')
  return res.json()
}

/* NFC бэлгийн мэдээлэл татах — олдохгүй бол null.

   Хуваалцсан холбоосыг нээж буй хүн хоосон дэлгэц удаан хүлээвэл
   орхидог. Сервер удаашрах эсвэл унтарсан үед мөнхөд хүлээхгүйн
   тулд 8 секундын хязгаар тавьж, localStorage руу шилжинэ. */
export async function fetchGift(id, timeoutMs = 8000) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${API}/api/gift/${id}`, { signal: ctrl.signal })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/* Backend эсвэл localStorage-аас ирсэн өгөгдлийг нэгдсэн хэлбэрт оруулна */
export function normalizeGift(raw) {
  if (!raw) return null
  const g = raw.gift || {}

  // flowers нь array (backend) эсвэл map (localStorage) байж болно
  let flowers = []
  if (Array.isArray(raw.flowers)) {
    flowers = raw.flowers
  } else if (raw.flowers && typeof raw.flowers === 'object') {
    const flat = flattenCatalog(DEFAULT_CATALOG)
    flowers = Object.entries(raw.flowers)
      .filter(([, qty]) => qty > 0)
      .map(([variant, qty]) => {
        const m = flat[variant] || {}
        return { id: variant, name: m.name || variant, emoji: m.emoji || '🌸', hex: m.hex || '', image: m.image || '', qty }
      })
  }

  return {
    flowers,
    shape: raw.bouquetShape || raw.shape || null,
    wrapType: raw.wrapType || null,
    wrapping: raw.wrapping || null,
    ribbon: raw.ribbon || null,
    senderName: raw.senderName || raw.customerName || raw.name || '',
    recipientName: raw.recipientName || g.recipientName || '',
    letterText: raw.letterText || g.letterText || '',
    letterFont: raw.letterFont || g.letterFont || 'elegant',
    music: raw.music || g.musicUrl || '',
    nfcText: raw.nfcText || g.nfcText || '',
    photos: raw.photos || g.photos || [],
  }
}

/* ── Хэрэглэгчийн дата төв (admin) ── */
async function adminGet(path) {
  const res = await fetch(`${API}${path}`, { headers: authHeader() })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  if (!res.ok) throw new Error('Мэдээлэл татахад алдаа гарлаа')
  return res.json()
}
export const fetchAdminCustomers = () => adminGet('/api/admin/customers')
export const fetchAdminCustomer = (phone) => adminGet(`/api/admin/customers/${encodeURIComponent(phone)}`)
export const fetchUpcomingOccasions = (days = 30) => adminGet(`/api/admin/occasions/upcoming?days=${days}`)
export const fetchReminders = () => adminGet('/api/admin/reminders')
export async function runReminders(dry = false) {
  const res = await fetch(`${API}/api/admin/reminders/run${dry ? '?dry=1' : ''}`, {
    method: 'POST', headers: authHeader(),
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Алдаа гарлаа')
  return data
}

async function adminSend(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401) { clearToken(); throw new AuthError() }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Алдаа гарлаа')
  return data
}
export const updateAdminCustomer = (phone, p) => adminSend('PATCH', `/api/admin/customers/${encodeURIComponent(phone)}`, p)
export const resetCustomerPassword = (phone) => adminSend('POST', `/api/admin/customers/${encodeURIComponent(phone)}/reset-password`)
export const deleteAdminCustomer = (phone) => adminSend('DELETE', `/api/admin/customers/${encodeURIComponent(phone)}`)
