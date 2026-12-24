/* ─────────────────────────────────────────────────────────────
   Telegram Bot API — товчтой ноорог илгээх, засах, хариулах.

   TELEGRAM_BOT_TOKEN — @BotFather-аас авсан token (notify.js-тэй ижил)
   TELEGRAM_CHAT_ID   — зөвхөн эдгээр chat-аас ирсэн товч/командыг хүлээж авна
───────────────────────────────────────────────────────────── */
import crypto from 'node:crypto'

const TIMEOUT_MS = 10000
export const CAPTION_MAX = 1024 // Telegram зурагны caption-ы хязгаар

export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function chatIds() {
  return (process.env.TELEGRAM_CHAT_ID || '').split(',').map((s) => s.trim()).filter(Boolean)
}

export const isAllowedChat = (id) => chatIds().includes(String(id))

/* Webhook-ийн нууц — CRON_SECRET-ээс гаргана (тусдаа env хэрэггүй) */
export function webhookSecret() {
  const base = (process.env.CRON_SECRET || '').trim()
  if (!base) return ''
  return crypto.createHash('sha256').update(`tg:${base}`).digest('hex').slice(0, 48)
}

export async function tg(method, body, timeoutMs = TIMEOUT_MS) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim()
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN тохируулаагүй байна')
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  })
  const data = await res.json().catch(() => ({}))
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description || res.status}`)
  return data.result
}

/* Caption-ыг Telegram-ын хязгаарт багтаана */
export function fitCaption(html, max = CAPTION_MAX) {
  if (html.length <= max) return html
  // HTML tag таслахгүйн тулд энгийн текстээр богиносгоно
  return html.replace(/<[^>]+>/g, '').slice(0, max - 1) + '…'
}

export const sendMessage = (chat_id, html, extra = {}) =>
  tg('sendMessage', { chat_id, text: html, parse_mode: 'HTML', disable_web_page_preview: true, ...extra })

export const sendPhoto = (chat_id, photo, html, extra = {}) =>
  tg('sendPhoto', { chat_id, photo, caption: fitCaption(html), parse_mode: 'HTML', ...extra })

/* 2–10 зургийг нэг цомгоор (товч дэмждэггүй) */
export const sendAlbum = (chat_id, urls) =>
  tg('sendMediaGroup', { chat_id, media: urls.map((media) => ({ type: 'photo', media })) }, 30000)

export const editCaption = (chat_id, message_id, html, extra = {}) =>
  tg('editMessageCaption', { chat_id, message_id, caption: fitCaption(html), parse_mode: 'HTML', ...extra })

export const answerCallback = (callback_query_id, text = '') =>
  tg('answerCallbackQuery', { callback_query_id, text }).catch(() => {})

/* Бүх зөвшөөрөгдсөн chat руу текст илгээнэ */
export async function broadcastText(html) {
  await Promise.allSettled(chatIds().map((id) => sendMessage(id, html)))
}
