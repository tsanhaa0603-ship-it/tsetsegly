/* Утасны дугаарыг нэг хэлбэрт оруулна (server/utils/phone.js-тэй ижил дүрэм).
   Монгол дугаар → 8 орон ("+976 8844-4310" → "88444310").
   Гадаад дугаар → улсын кодтой ("0082 10 1234 5678" → "+821012345678").
   Буруу бол '' буцаана. */
export function normalizePhone(value) {
  const raw = String(value ?? '').trim()
  if (!/^[+\d\s().-]+$/.test(raw)) return ''
  const p = raw.replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/^\+?976(?=\d{8}$)/, '')
  if (/^\d{8}$/.test(p)) return p
  return /^\+(?!976)[1-9]\d{7,14}$/.test(p) ? p : ''
}

export const PHONE_ERROR = '8 оронтой дугаар, гадаад бол улсын кодтой нь оруулна уу (+82…)'
