/* ─────────────────────────────────────────────────────────────
   Higgsfield API — постын зураг үүсгэх (асинхрон: илгээх → төлөв шалгах).

   HF_API_KEY_ID, HF_API_KEY_SECRET — console.higgsfield.ai → API keys
   HF_IMAGE_MODEL — заавал биш (default: higgsfield-ai/soul/v2/standard)

   API-ийн төлбөр нь Higgsfield-ийн subscription credit-ээс тусдаа,
   урьдчилж цэнэглэсэн долларын үлдэгдлээс хасагдана.
───────────────────────────────────────────────────────────── */

const BASE = 'https://api.higgsfield.ai'
const DEFAULT_MODEL = 'higgsfield-ai/soul/v2/standard'
const TERMINAL = ['completed', 'failed', 'nsfw', 'canceled']

export function higgsfieldConfigured() {
  return Boolean((process.env.HF_API_KEY_ID || '').trim() && (process.env.HF_API_KEY_SECRET || '').trim())
}

function authHeader() {
  return `Key ${(process.env.HF_API_KEY_ID || '').trim()}:${(process.env.HF_API_KEY_SECRET || '').trim()}`
}

async function call(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
      ...(method === 'POST' ? { 'Idempotency-Key': crypto.randomUUID() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`Higgsfield ${res.status}: ${JSON.stringify(data).slice(0, 200)}`)
  return data
}

/* Зураг үүсгэх хүсэлт илгээнэ → request_id */
export async function submitImage(prompt) {
  const model = (process.env.HF_IMAGE_MODEL || '').trim() || DEFAULT_MODEL
  const data = await call(`/${model}`, { method: 'POST', body: { prompt } })
  if (!data.request_id) throw new Error('Higgsfield request_id буцаасангүй')
  return data.request_id
}

/* → { done, ok, url, status } */
export async function checkImage(requestId) {
  const data = await call(`/requests/${encodeURIComponent(requestId)}/status`)
  const status = String(data.status || '')
  const url = data.images?.[0]?.url || ''
  return { done: TERMINAL.includes(status), ok: status === 'completed' && Boolean(url), url, status }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/* Илгээгээд maxWaitMs хүртэл хүлээнэ.
   → { url } дууссан бол, { requestId } хугацаа хүрэлцээгүй бол (дараа нь checkImage-ээр авна) */
export async function generateImage(prompt, { maxWaitMs = 45000, intervalMs = 4000 } = {}) {
  const requestId = await submitImage(prompt)
  const until = Date.now() + maxWaitMs
  while (Date.now() < until) {
    await sleep(intervalMs)
    const r = await checkImage(requestId)
    if (r.done) {
      if (!r.ok) throw new Error(`Зураг үүссэнгүй (${r.status})`)
      return { url: r.url, requestId }
    }
  }
  return { url: '', requestId }
}
