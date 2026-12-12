/* ─────────────────────────────────────────────────────────────
   SMS илгээх — аль ч Монголын SMS үйлчилгээ (messagepro.mn,
   Unitel/Mobicom/Skytel API, callpro гэх мэт)-тэй env-ээр холбогдоно.

   SMS_URL — хүсэлтийн хаяг, {to} болон {text} орлуулагчтай. Жишээ:
     https://api.example.mn/send?key=XXXX&from=72001234&to={to}&text={text}
   SMS_METHOD — GET (анхдагч) эсвэл POST
   SMS_BODY — POST үед JSON загвар, жишээ: {"to":"{to}","text":"{text}"}
   SMS_AUTH_HEADER — шаардлагатай бол "Authorization: Bearer XXXX" гэх мэт

   Тохируулаагүй бол { sent: false, reason: 'not_configured' } буцаана —
   дуудагч тал admin-д Telegram-аар дамжуулж гараар илгээлгэнэ.
───────────────────────────────────────────────────────────── */

export const smsConfigured = () => Boolean((process.env.SMS_URL || '').trim())

/* 8 оронтой дугаар → үйлчилгээ үзүүлэгчийн хүлээдэг хэлбэр (SMS_PHONE_PREFIX, жишээ "976") */
const formatTo = (phone) => `${process.env.SMS_PHONE_PREFIX || ''}${String(phone).replace(/\D/g, '')}`

export async function sendSms(phone, text) {
  if (!smsConfigured()) return { sent: false, reason: 'not_configured' }

  const to = formatTo(phone)
  const method = (process.env.SMS_METHOD || 'GET').toUpperCase()
  const fill = (tpl, enc) =>
    tpl.replaceAll('{to}', enc(to)).replaceAll('{text}', enc(text))

  const url = fill(process.env.SMS_URL.trim(), encodeURIComponent)
  const headers = {}
  const auth = (process.env.SMS_AUTH_HEADER || '').trim()
  if (auth.includes(':')) {
    const i = auth.indexOf(':')
    headers[auth.slice(0, i).trim()] = auth.slice(i + 1).trim()
  }
  let body
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json'
    // JSON доторх текстийг зөв escape хийнэ (хашилтыг хасна)
    body = fill(process.env.SMS_BODY || '{"to":"{to}","text":"{text}"}', (s) => JSON.stringify(s).slice(1, -1))
  }

  try {
    const res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(10000) })
    const resText = (await res.text()).slice(0, 300)
    if (!res.ok) return { sent: false, reason: `HTTP ${res.status}: ${resText}` }
    return { sent: true, response: resText }
  } catch (e) {
    return { sent: false, reason: e.message }
  }
}
