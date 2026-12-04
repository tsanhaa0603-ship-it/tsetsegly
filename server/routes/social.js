/* ─────────────────────────────────────────────────────────────
   Пост хийдэг туслахын endpoint-ууд.

   GET  /api/social/cron/daily     — өдрийн пост ноорог (Vercel Cron)
   GET  /api/social/cron/finalize  — дуусаагүй зургийг шалгах (Vercel Cron)
   GET  /api/social/cron/weekly    — 7 хоногийн тайлан (Vercel Cron)
   POST /api/social/telegram       — Telegram webhook (товч, команд)
   GET  /api/social/setup?key=…    — Telegram webhook-ийг нэг удаа холбох

   CRON_SECRET — Vercel Cron автоматаар "Authorization: Bearer <CRON_SECRET>"
   толгой илгээдэг. Setup-д ?key=<CRON_SECRET> гэж өгнө.
───────────────────────────────────────────────────────────── */
import express from 'express'
import crypto from 'node:crypto'
import { createDailyDraft, finalizePending, sendWeeklyReport, handleTelegramUpdate, publishedLog } from '../services/social.js'
import { tg, webhookSecret } from '../services/telegram.js'

const router = express.Router()

const secret = () => (process.env.CRON_SECRET || '').trim()

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ''))
  const y = Buffer.from(String(b || ''))
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y)
}

function requireCron(req, res, next) {
  if (!secret()) return res.status(503).json({ error: 'CRON_SECRET тохируулаагүй байна' })
  if (!safeEqual(req.get('authorization'), `Bearer ${secret()}`)) return res.sendStatus(401)
  next()
}

const run = (fn) => async (req, res) => {
  try {
    res.json({ ok: true, result: await fn(req) })
  } catch (e) {
    console.error(`social ${req.path}:`, e.message)
    res.status(500).json({ ok: false, error: e.message })
  }
}

router.get(
  '/cron/daily',
  requireCron,
  run(async () => {
    await finalizePending()
    const post = await createDailyDraft({ maxWaitMs: 40000 })
    return { postId: post._id, status: post.status }
  })
)

/* Нийтлэгдсэн постууд — аль хэдийн олон нийтэд харагдаж буй мэдээлэл тул нууцгүй */
router.get('/log', async (req, res) => {
  try {
    res.json({ posts: await publishedLog({ days: Number(req.query.days) || 30 }) })
  } catch (e) {
    console.error('social log:', e.message)
    res.status(500).json({ error: 'log unavailable' })
  }
})

router.get('/cron/finalize', requireCron, run(() => finalizePending()))

router.get('/cron/weekly', requireCron, run(() => sendWeeklyReport()))

router.post('/telegram', async (req, res) => {
  const expected = webhookSecret()
  if (!expected || !safeEqual(req.get('x-telegram-bot-api-secret-token'), expected)) return res.sendStatus(401)
  await handleTelegramUpdate(req.body || {})
  // Дутуу ноорог (зураг удаан үүссэн) байвал шалгана
  await finalizePending().catch(() => {})
  res.sendStatus(200)
})

router.get(
  '/setup',
  (req, res, next) => (secret() && safeEqual(req.query.key, secret()) ? next() : res.sendStatus(401)),
  run(async (req) => {
    const url = `https://${req.get('host')}/api/social/telegram`
    await tg('setWebhook', {
      url,
      secret_token: webhookSecret(),
      allowed_updates: ['message', 'callback_query'],
      drop_pending_updates: true,
    })
    await tg('setMyCommands', {
      commands: [
        { command: 'post', description: 'Шинэ пост ноорог гаргах' },
        { command: 'plan', description: 'Ирэх постуудын төлөвлөгөө' },
        { command: 'style', description: 'Байнгын дүрэм (жишээ: /style Богино бич)' },
        { command: 'report', description: '7 хоногийн тайлан' },
        { command: 'help', description: 'Тусламж' },
      ],
    })
    return { webhook: url }
  })
)

export default router
