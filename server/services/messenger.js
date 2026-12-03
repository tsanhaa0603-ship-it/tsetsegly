/* ─────────────────────────────────────────────────────────────
   Facebook Messenger Send API + webhook гарын үсэг шалгах.

   META_PAGE_ACCESS_TOKEN — Page-ийн access token (Meta App → Messenger → Generate token)
   META_APP_SECRET        — App Settings → Basic → App secret (webhook-ийн гарын үсэгт)
───────────────────────────────────────────────────────────── */
import crypto from 'node:crypto'

const GRAPH_URL = 'https://graph.facebook.com/v21.0/me/messages'
const TIMEOUT_MS = 8000
const MAX_LEN = 1900 // Messenger 2000 тэмдэгтийн хязгаартай

/* X-Hub-Signature-256 толгойг rawBody-той тулгаж шалгана.
   META_APP_SECRET тохируулаагүй бол false (хүсэлтийг хүлээж авахгүй). */
/* Гарын үсэг яагаад таарахгүй байгааг нууц мэдээлэл задруулахгүйгээр тайлбарлана */
export function signatureDiagnostics(rawBody, header) {
  const secret = (process.env.META_APP_SECRET || '').trim()
  const raw = process.env.META_APP_SECRET || ''
  return {
    secretSet: Boolean(secret),
    secretLength: secret.length, // Meta-ийн App secret 32 тэмдэгт байдаг
    secretHadWhitespace: raw.length !== secret.length,
    secretLooksLikeAppId: /^\d+$/.test(secret),
    rawBodyBytes: rawBody ? rawBody.length : 0,
    headerPresent: Boolean(header),
    headerFormatOk: /^sha256=[0-9a-f]{64}$/.test(String(header || '')),
  }
}

export function verifySignature(rawBody, header) {
  const secret = (process.env.META_APP_SECRET || '').trim()
  if (!secret || !rawBody || !header) return false
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(String(header))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

async function callSendApi(body) {
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) throw new Error('META_PAGE_ACCESS_TOKEN тохируулаагүй байна')
  const res = await fetch(`${GRAPH_URL}?access_token=${encodeURIComponent(token)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) {
    const t = await res.text().catch(() => '')
    throw new Error(`Send API ${res.status}: ${t.slice(0, 200)}`)
  }
}

/* Урт текстийг догол мөр / өгүүлбэрээр нь хуваана */
export function splitText(text, max = MAX_LEN) {
  const parts = []
  let rest = String(text || '').trim()
  while (rest.length > max) {
    let cut = rest.lastIndexOf('\n', max)
    if (cut < max / 2) cut = rest.lastIndexOf('. ', max)
    if (cut < max / 2) cut = max
    parts.push(rest.slice(0, cut + 1).trim())
    rest = rest.slice(cut + 1).trim()
  }
  if (rest) parts.push(rest)
  return parts
}

export async function sendText(psid, text) {
  for (const part of splitText(text)) {
    await callSendApi({
      recipient: { id: psid },
      messaging_type: 'RESPONSE',
      message: { text: part },
    })
  }
}

/* "бичиж байна..." заагч — алдаа гарвал алгасна */
export async function sendTyping(psid) {
  try {
    await callSendApi({ recipient: { id: psid }, sender_action: 'typing_on' })
  } catch (e) {
    console.warn('typing_on:', e.message)
  }
}
