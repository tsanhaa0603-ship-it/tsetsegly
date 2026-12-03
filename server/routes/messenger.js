/* ─────────────────────────────────────────────────────────────
   Facebook Messenger + Instagram DM webhook — Claude-аар хариулдаг bot.

   GET  /api/messenger/webhook — Meta-ийн webhook баталгаажуулалт
   POST /api/messenger/webhook — ирсэн мессежүүд

   Горим (MESSENGER_BOT_MODE):
   - draft (default) — bot харилцагчид ЮУ Ч илгээхгүй; харилцагчийн мессеж
     болон санал болгож буй хариуг Telegram/имэйлээр эзэнд явуулна.
     Эзэн Page inbox-оос өөрөө хариулна. Эхний долоо хоногуудад зориулсан.
   - auto — bot харилцагчид шууд хариулна. Эзэн Page-ээс гараар хариулбал
     тухайн харилцагчид bot PAUSE_HOURS цаг хариулахаа больно.
   - off — webhook мессежийг хүлээн авч хадгалах ч хариу үүсгэхгүй.
───────────────────────────────────────────────────────────── */
import { Router } from 'express'
import Conversation from '../models/Conversation.js'
import {
  verifySignature,
  signatureDiagnostics,
  sendText,
  sendTyping,
} from '../services/messenger.js'
import { generateReply } from '../services/botBrain.js'
import { notifyAdmin } from '../services/notify.js'
import { handleComment } from '../services/social.js'

const router = Router()
const HISTORY_LIMIT = 20
const SEEN_LIMIT = 50
const PAUSE_HOURS = Number(process.env.MESSENGER_PAUSE_HOURS) || 12

const mode = () => (process.env.MESSENGER_BOT_MODE || 'draft').toLowerCase()
const isPaused = (conv) => conv.pausedUntil && conv.pausedUntil > new Date()
const pauseDate = () => new Date(Date.now() + PAUSE_HOURS * 3600 * 1000)

/* ─── GET: Meta webhook баталгаажуулалт ─── */
router.get('/webhook', (req, res) => {
  const vtoken = process.env.MESSENGER_VERIFY_TOKEN
  if (
    req.query['hub.mode'] === 'subscribe' &&
    vtoken &&
    req.query['hub.verify_token'] === vtoken
  ) {
    return res.status(200).send(req.query['hub.challenge'])
  }
  res.sendStatus(403)
})

/* Мессежийн текстийг гаргаж авна (зураг, стикер г.м. бол тайлбар) */
function messageText(message) {
  if (message.text) return message.text
  const types = (message.attachments || []).map((a) => a.type).filter(Boolean)
  if (types.length) return `[Харилцагч ${types.join(', ')} илгээсэн]`
  return ''
}

const BOT_MIDS_LIMIT = 50
const LABEL = { messenger: 'Messenger', instagram: 'Instagram' }

/* DB-ийн түлхүүр: Instagram-ийн id-г "ig:"-ээр ялгана */
const convKey = (id, channel) => (channel === 'instagram' ? `ig:${id}` : id)

/* Харилцагчаас ирсэн нэг мессежийг боловсруулна */
async function handleIncoming(userId, message, channel) {
  const mid = message.mid
  const text = messageText(message).trim()
  if (!text) return
  const psid = convKey(userId, channel)
  const label = LABEL[channel]

  // Давхар ирсэн (Meta retry) мессежийг алгасна — атомаар mid нэмнэ
  const conv = await Conversation.findOneAndUpdate(
    { psid, seenMids: { $ne: mid } },
    {
      $set: { channel },
      $push: {
        seenMids: { $each: [mid], $slice: -SEEN_LIMIT },
        messages: { $each: [{ role: 'user', text }], $slice: -HISTORY_LIMIT },
      },
    },
    { new: true, upsert: true }
  ).catch((e) => {
    if (e.code === 11000) return null // давхардсан mid → upsert зөрчил
    throw e
  })
  if (!conv) return

  const m = mode()
  if (m === 'off') return
  if (m === 'auto' && isPaused(conv)) return

  if (m === 'auto') await sendTyping(userId)

  let result
  try {
    result = await generateReply(conv.messages)
  } catch (e) {
    console.error('Claude хариу үүсгэх алдаа:', e.message)
    await notifyAdmin(`⚠️ ${label} bot хариулж чадсангүй`, [
      `Харилцагч: ${userId}`,
      `Мессеж: ${text}`,
      `Алдаа: ${e.message}`,
    ])
    return
  }
  const { reply, handoff } = result

  if (m === 'draft') {
    await notifyAdmin(handoff ? `🙋 ${label}: хүн хэрэгтэй` : `💬 ${label}: шинэ мессеж`, [
      `Харилцагч: ${userId}`,
      `Бичсэн: ${text}`,
      `Bot-ын санал болгох хариу: ${reply}`,
      `${label} inbox-оос өөрөө хариулна уу.`,
    ])
    return
  }

  // auto горим
  const sentIds = await sendText(userId, reply, channel)
  const update = {
    $push: {
      messages: { $each: [{ role: 'assistant', text: reply }], $slice: -HISTORY_LIMIT },
      botMids: { $each: sentIds, $slice: -BOT_MIDS_LIMIT },
    },
  }
  if (handoff) update.$set = { pausedUntil: pauseDate() }
  await Conversation.updateOne({ psid }, update)

  if (handoff) {
    await notifyAdmin(`🙋 ${label}: хүн хэрэгтэй`, [
      `Харилцагч: ${userId}`,
      `Бичсэн: ${text}`,
      `Bot ${PAUSE_HOURS} цаг хариулахаа больсон. ${label} inbox-оос хариулна уу.`,
    ])
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/* Bot өөрөө илгээсэн мессеж мөн эсэх.
   Messenger echo-д app_id ирдэг; Instagram-д ирэхгүй тул илгээсэн id-уудтай тулгана.
   Echo заримдаа id хадгалагдахаас өмнө ирдэг тул нэг удаа дахин шалгана. */
async function isBotMessage(psid, message) {
  const ourApp = process.env.META_APP_ID
  if (ourApp && message.app_id && String(message.app_id) === String(ourApp)) return true
  if (!message.mid) return false
  for (let i = 0; i < 2; i++) {
    if (await Conversation.exists({ psid, botMids: message.mid })) return true
    if (i === 0) await sleep(1500)
  }
  return false
}

/* Page / Instagram аккаунтаас илгээгдсэн мессеж (echo).
   Bot-ынх биш бол эзэн гараар хариулсан гэсэн үг → bot түр чимээгүй болно. */
async function handleEcho(userId, message, channel) {
  if (!message.text) return
  const psid = convKey(userId, channel)
  if (await isBotMessage(psid, message)) return
  const update = {
    $set: { channel },
    $push: { messages: { $each: [{ role: 'assistant', text: message.text }], $slice: -HISTORY_LIMIT } },
  }
  if (mode() === 'auto') update.$set.pausedUntil = pauseDate()
  await Conversation.updateOne({ psid }, update, { upsert: true })
}

/* ─── POST: ирсэн event-үүд ───
   Serverless орчинд хариу буцаасны дараа функц зогсож болзошгүй тул
   бүгдийг боловсруулсны дараа 200 буцаана. Алдаа гарсан ч 200 буцаана
   (эс бөгөөс Meta дахин дахин илгээнэ). */
router.post('/webhook', async (req, res) => {
  if (!verifySignature(req.rawBody, req.get('x-hub-signature-256'))) {
    console.warn(
      'Messenger webhook: гарын үсэг таарсангүй',
      JSON.stringify(signatureDiagnostics(req.rawBody, req.get('x-hub-signature-256')))
    )
    return res.sendStatus(403)
  }

  const body = req.body || {}
  // page → Facebook Messenger, instagram → Instagram DM (ижил бүтэцтэй event)
  const channel = { page: 'messenger', instagram: 'instagram' }[body.object]
  if (!channel) return res.sendStatus(404)

  const tasks = []
  for (const entry of body.entry || []) {
    for (const ev of entry.messaging || []) {
      const msg = ev.message
      if (!msg) continue
      if (msg.is_echo) tasks.push(handleEcho(ev.recipient?.id, msg, channel))
      else tasks.push(handleIncoming(ev.sender?.id, msg, channel))
    }
    // Постын коммент: Page → field "feed", Instagram → field "comments"
    for (const ch of entry.changes || []) {
      const v = ch.value || {}
      if (channel === 'messenger' && ch.field === 'feed' && v.item === 'comment' && v.verb === 'add') {
        tasks.push(
          handleComment({
            channel: 'facebook',
            commentId: v.comment_id,
            text: v.message,
            fromId: v.from?.id,
            username: v.from?.name,
            ownId: entry.id,
          })
        )
      } else if (channel === 'instagram' && ch.field === 'comments') {
        tasks.push(
          handleComment({
            channel: 'instagram',
            commentId: v.id,
            text: v.text,
            fromId: v.from?.id,
            username: v.from?.username,
            ownId: entry.id,
          })
        )
      }
    }
  }

  const results = await Promise.allSettled(tasks)
  results
    .filter((r) => r.status === 'rejected')
    .forEach((r) => console.error('Messenger event алдаа:', r.reason?.message))

  res.sendStatus(200)
})

export default router
