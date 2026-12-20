/* ─────────────────────────────────────────────
   Үйлчлүүлэгчийн бүртгэл, календарь, хямдралын код
───────────────────────────────────────────── */
const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
const TOKEN_KEY = 'tsetsegly_customer_token'
const COUPON_KEY = 'tsetsegly_pending_coupon'

/* localStorage хаалттай (хувийн цонх) үед ч ажиллана */
function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key)
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    return null
  }
}

export const getCustomerToken = () => store(TOKEN_KEY)
export const setCustomerToken = (t) => store(TOKEN_KEY, t)
export const logoutCustomer = () => store(TOKEN_KEY, null)

/* SMS-ийн холбоосоор ирсэн кодыг захиалга хүртэл хадгална */
export const getPendingCoupon = () => store(COUPON_KEY) || ''
export const setPendingCoupon = (c) => store(COUPON_KEY, c ? String(c).toUpperCase() : null)

export function customerAuthHeader() {
  const t = getCustomerToken()
  return t ? { Authorization: `Bearer ${t}` } : {}
}

async function req(method, path, body) {
  const res = await fetch(`${API}/api/customers${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...customerAuthHeader() },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && path !== '/login') logoutCustomer()
  if (!res.ok) {
    const err = new Error(data.error || 'Алдаа гарлаа')
    err.status = res.status
    throw err
  }
  return data
}

export async function registerCustomer(payload) {
  const r = await req('POST', '/register', payload)
  setCustomerToken(r.token)
  return r.customer
}
export async function loginCustomer(phone, password) {
  const r = await req('POST', '/login', { phone, password })
  setCustomerToken(r.token)
  return r.customer
}
export const fetchMe = () => req('GET', '/me')
export const updateMe = (p) => req('PATCH', '/me', p)
export const fetchOccasions = () => req('GET', '/occasions')
export const createOccasion = (p) => req('POST', '/occasions', p)
export const updateOccasion = (id, p) => req('PATCH', `/occasions/${id}`, p)
export const deleteOccasion = (id) => req('DELETE', `/occasions/${id}`)
export const fetchMyOrders = () => req('GET', '/orders')
export const fetchMyCoupons = () => req('GET', '/coupons')
export const deleteMyAccount = (password) => req('DELETE', '/me', { password })
export const checkCoupon = (code) => req('GET', `/coupon/${encodeURIComponent(String(code).trim())}`)
