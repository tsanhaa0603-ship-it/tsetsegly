/* ─────────────────────────────────────────────────────────────
   Пост хийдэг туслах — бүх урсгалыг энд холбоно:

   1. Өдөр бүр (cron) → Claude caption бичнэ → Higgsfield зураг үүсгэнэ
      → Telegram руу товчтой ноорог илгээнэ.
   2. Telegram дээр ✅ дарвал Facebook Page + Instagram-д нийтэлнэ.
      ✍️ — caption-ыг дахин бичнэ, 🖼 — шинэ зураг, ❌ — алгасна.
      Ноорог мессежид reply бичвэл тэр заавраар caption-ыг засна
      ("!" -ээр эхэлбэл яг тэр текстийг caption болгоно).
   3. FB / IG постын комментод Claude богино хариулна (гомдлыг хүнд шилжүүлнэ).
   4. Даваа гараг бүр 7 хоногийн тайлан Telegram-д ирнэ.
───────────────────────────────────────────────────────────── */
import Post from '../models/Post.js'
import CommentReply from '../models/CommentReply.js'
import TelegramUpdate from '../models/TelegramUpdate.js'
import Conversation from '../models/Conversation.js'
import Order from '../models/Order.js'
import ReadyBouquet from '../models/ReadyBouquet.js'
import Setting from '../models/Setting.js'
import FlowerType from '../models/FlowerType.js'
import { planFor, upcomingPlan } from '../content/postPlan.js'
import {
  themeForToday,
  writePost,
  reviseCaption,
  writeImagePrompt,
  writeCommentReply,
  summarizeWeek,
} from './contentBrain.js'
import { higgsfieldConfigured, generateImage, checkImage } from './higgsfield.js'
import {
  publishFacebook,
  publishInstagram,
  publishFacebookCarousel,
  publishInstagramCarousel,
  replyComment,
  postStats,
} from './metaPublish.js'
import {
  tg,
  esc,
  chatIds,
  isAllowedChat,
  sendMessage,
  sendPhoto,
  sendAlbum,
  editCaption,
  answerCallback,
  broadcastText,
} from './telegram.js'

const SITE = (process.env.SITE_URL || 'https://tsetsegly.mn').replace(/\/$/, '')
const money = (n) => `${(Number(n) || 0).toLocaleString('en-US')}₮`

const commentMode = () => (process.env.SOCIAL_COMMENT_MODE || 'auto').trim().toLowerCase()

/* ───────── Эзний байнгын дүрэм (/style) ───────── */

const STYLE_KEY = 'post_style'
export async function getStyle() {
  const doc = await Setting.findOne({ key: STYLE_KEY }).lean().catch(() => null)
  return doc?.value || ''
}
async function setStyle(value) {
  await Setting.updateOne({ key: STYLE_KEY }, { $set: { value } }, { upsert: true })
}

/* "зураг: ..." мөрийг ялгана → { topic, imageHint } */
const IMAGE_LINE = /^\s*(?:зураг|zurag|image|img)\s*[:：-]\s*(.+)$/i
export function parsePostInput(text) {
  const lines = String(text || '').split('\n')
  let imageHint = ''
  const rest = []
  for (const l of lines) {
    const m = l.match(IMAGE_LINE)
    if (m) imageHint = [imageHint, m[1].trim()].filter(Boolean).join(', ')
    else rest.push(l)
  }
  return { topic: rest.join('\n').trim(), imageHint }
}

/* ───────── Зураг ───────── */

const absUrl = (u) => (/^https?:\/\//.test(u) ? u : `${SITE}/${String(u).replace(/^\//, '')}`)

/* Higgsfield ажиллахгүй үед: каталогийн бэлэн баглааны зургаас санамсаргүй нэгийг */
async function fallbackImage() {
  const items = await ReadyBouquet.find({ active: true, image: { $ne: '' } }).select('image').lean()
  if (!items.length) return ''
  return absUrl(items[Math.floor(Math.random() * items.length)].image)
}

/* → { url } эсвэл { requestId } (дуусаагүй) */
async function makeImage(prompt, maxWaitMs) {
  if (higgsfieldConfigured()) {
    try {
      const r = await generateImage(prompt, { maxWaitMs })
      if (r.url || r.requestId) return r
    } catch (e) {
      console.error('Higgsfield:', e.message)
    }
  }
  return { url: await fallbackImage() }
}

/* ───────── Telegram ноорог ───────── */

/* Carousel-ийн товчтой ноорог нь цомгийн доорх текст мессеж байдаг */
const isCarousel = (post) => (post.images || []).length > 1

const KEYBOARD = (id, carousel = false) => ({
  inline_keyboard: [
    [{ text: '✅ Нийтлэх (FB + IG)', callback_data: `pub:${id}` }],
    [
      { text: '✍️ Дахин бичих', callback_data: `cap:${id}` },
      ...(carousel ? [] : [{ text: '🖼 Шинэ зураг', callback_data: `img:${id}` }]),
    ],
    [{ text: '❌ Алгасах', callback_data: `skip:${id}` }],
  ],
})

function draftHtml(post) {
  return [
    `📝 <b>Постын ноорог</b> — ${esc(post.topic).slice(0, 80)}`,
    '',
    esc(post.caption),
    '',
    '<i>Засах бол энэ мессежид reply бичээрэй.</i>',
  ].join('\n')
}

async function sendDraft(post) {
  const [first] = chatIds()
  if (!first) throw new Error('TELEGRAM_CHAT_ID тохируулаагүй байна')
  const html = draftHtml(post)
  const carousel = isCarousel(post)
  if (carousel) await sendAlbum(first, post.images)
  const msg = post.imageUrl && !carousel
    ? await sendPhoto(first, post.imageUrl, html, { reply_markup: KEYBOARD(post._id) })
    : await sendMessage(first, html, { reply_markup: KEYBOARD(post._id, carousel) })
  post.tgChatId = String(first)
  post.tgMessageId = msg.message_id
  post.status = 'draft'
  await post.save()
}

async function refreshDraft(post) {
  if (!post.tgMessageId) return sendDraft(post)
  const html = draftHtml(post)
  if (post.imageUrl && !isCarousel(post)) {
    await editCaption(post.tgChatId, post.tgMessageId, html, { reply_markup: KEYBOARD(post._id) })
  } else {
    await tg('editMessageText', {
      chat_id: post.tgChatId,
      message_id: post.tgMessageId,
      text: html,
      parse_mode: 'HTML',
      reply_markup: KEYBOARD(post._id, isCarousel(post)),
    })
  }
}

/* Ноорогийг дуусгаж (товчгүй) үр дүнг харуулна */
async function closeDraft(post, footer) {
  if (!post.tgMessageId) return broadcastText(footer)
  const html = `${esc(post.caption).slice(0, 700)}\n\n${footer}`
  const fn = post.imageUrl && !isCarousel(post) ? editCaption : (c, m, h, x) =>
    tg('editMessageText', { chat_id: c, message_id: m, text: h, parse_mode: 'HTML', ...x })
  await fn(post.tgChatId, post.tgMessageId, html, { reply_markup: { inline_keyboard: [] } }).catch((e) =>
    console.error('closeDraft:', e.message)
  )
}

/* ───────── Пост үүсгэх ───────── */

export async function createDraft({ topic, imageHint = '', maxWaitMs = 40000 } = {}) {
  const theme = topic || themeForToday()
  const recent = (await Post.find({ status: { $in: ['draft', 'published'] } }).sort({ createdAt: -1 }).limit(7).lean())
    .map((p) => p.caption)
    .filter(Boolean)

  const style = await getStyle()
  const { caption, imagePrompt } = await writePost({ topic: theme, recent, style, imageHint })
  const post = await Post.create({ topic: theme, caption, imagePrompt, status: 'generating' })

  const img = await makeImage(imagePrompt, maxWaitMs)
  if (img.url) {
    post.imageUrl = img.url
    await sendDraft(post)
  } else {
    post.hfRequestId = img.requestId
    await post.save()
    await broadcastText('🎨 Постын зураг бэлтгэгдэж байна — удахгүй ноорог ирнэ.')
  }
  return post
}

/* Бэлэн зураг, caption-тай carousel ноорог */
export async function createCarouselDraft({ title, caption, images, flower, colors }) {
  const urls = images.map(absUrl)
  const post = await Post.create({ topic: title, caption, imageUrl: urls[0], images: urls, status: 'generating' })
  await sendDraft(post)
  await warnSoldOut(flower, colors)
  return post
}

/* Постод гарсан цэцгийн дууссан өнгийг нийтлэхээс өмнө сануулна */
async function warnSoldOut(flower, colors = []) {
  if (!flower) return
  try {
    const doc = await FlowerType.findOne({ key: flower }).lean()
    const out = (doc?.colors || [])
      .filter((c) => colors.includes(c.key) && (c.available === false || c.stock === 0))
      .map((c) => c.name)
    if (out.length) await broadcastText(`⚠️ Энэ постын дараах өнгө сайтад дууссан байна: ${esc(out.join(', '))}`)
  } catch (e) {
    console.error('warnSoldOut:', e.message)
  }
}

/* Өдрийн cron: төлөвлөгөөнд тухайн өдрийн пост байвал түүгээр, үгүй бол ердийн сэдвээр */
export async function createDailyDraft({ maxWaitMs = 40000, date = new Date() } = {}) {
  const plan = planFor(date)
  if (!plan) return createDraft({ maxWaitMs })
  if (plan.images?.length > 1) return createCarouselDraft(plan)
  const { topic, imageHint } = parsePostInput(plan.text)
  return createDraft({ topic, imageHint, maxWaitMs })
}

/* Нийтлэгдсэн постуудын жагсаалт (public мэдээлэл) — doc-д бүртгэхэд */
export async function publishedLog({ days = 30, now = new Date() } = {}) {
  const since = new Date(now.getTime() - Math.min(Math.max(days, 1), 90) * 24 * 3600 * 1000)
  const posts = await Post.find({ status: 'published', publishedAt: { $gte: since } }).sort({ publishedAt: -1 }).limit(40).lean()
  const stats = await Promise.all(posts.map((p) => postStats(p)))
  return posts.map((p, i) => ({
    date: p.publishedAt,
    title: String(p.caption || '').split('\n').find((l) => l.trim()) || '',
    caption: p.caption,
    facebook: p.fbPostId ? `https://www.facebook.com/${p.fbPostId}` : '',
    instagram: Boolean(p.igMediaId),
    likes: stats[i].fbLikes + stats[i].igLikes,
    comments: stats[i].fbComments + stats[i].igComments,
  }))
}

/* Дуусаагүй зурагтай постуудыг шалгаж ноорог болгоно (cron + /post-ын дараа) */
export async function finalizePending() {
  const pending = await Post.find({ status: 'generating', hfRequestId: { $ne: '' } })
  let done = 0
  for (const post of pending) {
    try {
      const r = await checkImage(post.hfRequestId)
      if (!r.done && Date.now() - post.createdAt.getTime() < 2 * 3600 * 1000) continue
      post.imageUrl = r.ok ? r.url : await fallbackImage()
      post.hfRequestId = ''
      await sendDraft(post)
      done++
    } catch (e) {
      console.error('finalizePending:', e.message)
    }
  }
  return done
}

/* ───────── Нийтлэх ───────── */

export async function publishPost(post) {
  if (post.status === 'published') return post
  if (!post.imageUrl) throw new Error('Зураггүй пост нийтлэх боломжгүй')

  const errors = []
  try {
    post.fbPostId = isCarousel(post)
      ? await publishFacebookCarousel(post.images, post.caption)
      : await publishFacebook(post.imageUrl, post.caption)
  } catch (e) {
    errors.push(`Facebook: ${e.message}`)
  }
  try {
    post.igMediaId = isCarousel(post)
      ? await publishInstagramCarousel(post.images, post.caption)
      : await publishInstagram(post.imageUrl, post.caption)
  } catch (e) {
    errors.push(`Instagram: ${e.message}`)
  }

  const ok = Boolean(post.fbPostId || post.igMediaId)
  post.status = ok ? 'published' : 'failed'
  post.publishedAt = ok ? new Date() : null
  post.error = errors.join(' | ')
  await post.save()

  const lines = [
    post.fbPostId ? '✅ Facebook-т нийтлэгдлээ' : '⚠️ Facebook-т гарсангүй',
    post.igMediaId ? '✅ Instagram-д нийтлэгдлээ' : '⚠️ Instagram-д гарсангүй',
    ...errors.map((e) => `<code>${esc(e).slice(0, 200)}</code>`),
  ]
  await closeDraft(post, lines.join('\n'))
  return post
}

/* ───────── Telegram webhook ───────── */

async function handleCallback(cb) {
  const chatId = cb.message?.chat?.id
  if (!isAllowedChat(chatId)) return answerCallback(cb.id, 'Зөвшөөрөлгүй')
  const [action, id] = String(cb.data || '').split(':')
  const post = await Post.findById(id).catch(() => null)
  if (!post) return answerCallback(cb.id, 'Пост олдсонгүй')
  if (post.status !== 'draft') return answerCallback(cb.id, 'Энэ ноорог аль хэдийн шийдэгдсэн')

  if (action === 'pub') {
    await answerCallback(cb.id, 'Нийтэлж байна…')
    await publishPost(post)
  } else if (action === 'skip') {
    post.status = 'skipped'
    await post.save()
    await answerCallback(cb.id, 'Алгаслаа')
    await closeDraft(post, '❌ Алгассан')
  } else if (action === 'cap') {
    await answerCallback(cb.id, 'Дахин бичиж байна…')
    post.caption = await reviseCaption(post.caption, '', await getStyle())
    await post.save()
    await refreshDraft(post)
  } else if (action === 'img') {
    await answerCallback(cb.id, 'Шинэ зураг үүсгэж байна (~1 мин)…')
    await regenerateImage(post, chatId)
  } else {
    await answerCallback(cb.id)
  }
}

async function regenerateImage(post, chatId) {
  if (isCarousel(post)) {
    await sendMessage(chatId, 'Олон зурагтай постын зургийг эндээс солих боломжгүй. Текстийг нь засаж болно.')
    return
  }
  const img = await makeImage(post.imagePrompt, 50000)
  if (!img.url) {
    await sendMessage(chatId, 'Зураг хугацаандаа бэлэн болсонгүй. Дахин 🖼 дарж үзээрэй.')
    return
  }
  post.imageUrl = img.url
  await post.save()
  const media = { type: 'photo', media: img.url, caption: draftHtml(post).slice(0, 1024), parse_mode: 'HTML' }
  try {
    await tg('editMessageMedia', {
      chat_id: post.tgChatId,
      message_id: post.tgMessageId,
      media,
      reply_markup: KEYBOARD(post._id),
    })
  } catch {
    // Анхны ноорог зураггүй (текст) байсан бол шинээр илгээнэ
    await sendDraft(post)
  }
}

const HELP = [
  '<b>Пост хийдэг туслах</b>',
  '',
  '<b>/post</b> — өнөөдрийн сэдвээр ноорог',
  '<b>/post заавар</b> — таны заавраар. Жишээ:',
  '<code>/post Цагаан сарын бэлэг, ахмадуудад, хүндэтгэлтэй, 3 өгүүлбэр, үнэ бүү дурд',
  'зураг: цагаан сарнай, мөнгөлөг тууз, цасан цонхны дэргэд</code>',
  '"зураг:"-аар эхэлсэн мөр — зураг ямар байхыг заана.',
  '',
  '<b>Ноорог дээр reply:</b>',
  '• "илүү богино болго" гэх мэт — текстийг засна',
  '• "!Миний текст" — яг тэр текстийг caption болгоно',
  '• "зураг: улаан алтанзул, модон ширээн дээр" — шинэ зураг',
  '',
  '<b>/style дүрэм</b> — бүх постод мөрдөх байнгын дүрэм хадгална',
  '<b>/style</b> — одоогийн дүрмийг харах, <b>/style арилга</b> — устгах',
  '<b>/plan</b> — ирэх өдрүүдийн пост төлөвлөгөө',
  '<b>/report</b> — 7 хоногийн тайлан',
].join('\n')

async function handleMessage(msg) {
  const chatId = msg.chat?.id
  if (!isAllowedChat(chatId)) return
  const text = String(msg.text || '').trim()
  if (!text) return

  // Ноорог дээр reply → caption засах
  const replyTo = msg.reply_to_message?.message_id
  if (replyTo) {
    const post = await Post.findOne({ tgMessageId: replyTo, tgChatId: String(chatId), status: 'draft' })
    if (post) {
      const { topic: rest, imageHint } = parsePostInput(text)
      if (imageHint && isCarousel(post)) {
        await regenerateImage(post, chatId)
        if (!rest) return
      } else if (imageHint) {
        await sendMessage(chatId, '🎨 Шинэ зураг үүсгэж байна (~1 мин)…')
        post.imagePrompt = await writeImagePrompt(imageHint)
        await post.save()
        await regenerateImage(post, chatId)
        if (!rest) return
      }
      const capText = imageHint ? rest : text
      post.caption = capText.startsWith('!') ? capText.slice(1).trim() : await reviseCaption(post.caption, capText, await getStyle())
      await post.save()
      await refreshDraft(post)
      return
    }
  }

  const cmd = text.split(/\s+/)[0]
  const command = cmd.toLowerCase().replace(/@.*$/, '')
  const args = text.slice(cmd.length).trim() // мөр шилжилтийг хадгална
  if (command === '/post') {
    await sendMessage(chatId, '✍️ Пост бэлтгэж байна (~1 мин)…')
    const { topic, imageHint } = parsePostInput(args)
    await createDraft({ topic: topic || undefined, imageHint })
  } else if (command === '/plan') {
    const list = upcomingPlan(new Date(), 7)
    await sendMessage(
      chatId,
      list.length
        ? ['🗓 <b>Ирэх постууд</b> (09:00-д ноорог ирнэ)', ...list.map((p) => `${p.date.slice(5)} — ${esc(p.title)}`)].join('\n')
        : 'Төлөвлөгөөт пост алга — өдөр бүр долоо хоногийн ердийн сэдвээр ноорог ирнэ.'
    )
  } else if (command === '/style') {
    if (!args) {
      const cur = await getStyle()
      await sendMessage(chatId, cur ? `📌 <b>Одоогийн дүрэм:</b>\n${esc(cur)}` : 'Байнгын дүрэм хадгалаагүй байна. Жишээ: <code>/style Богино бич, emoji бүү хэрэглэ</code>')
    } else if (/^(арилга|устга|clear|reset)$/i.test(args)) {
      await setStyle('')
      await sendMessage(chatId, '🗑 Байнгын дүрмийг устгалаа.')
    } else {
      await setStyle(args)
      await sendMessage(chatId, `✅ Хадгаллаа. Дараагийн бүх пост энэ дүрмийг дагана:\n${esc(args)}`)
    }
  } else if (command === '/report') {
    await sendMessage(chatId, await weeklyReportHtml())
  } else if (command === '/start' || command === '/help') {
    await sendMessage(chatId, HELP)
  }
}

export async function handleTelegramUpdate(update) {
  if (typeof update?.update_id === 'number') {
    try {
      await TelegramUpdate.create({ updateId: update.update_id })
    } catch (e) {
      if (e.code === 11000) return // давхар ирсэн
      throw e
    }
  }
  try {
    if (update.callback_query) await handleCallback(update.callback_query)
    else if (update.message) await handleMessage(update.message)
  } catch (e) {
    console.error('Telegram update:', e.message)
    const chatId = update.callback_query?.message?.chat?.id || update.message?.chat?.id
    if (isAllowedChat(chatId)) await sendMessage(chatId, `⚠️ Алдаа: <code>${esc(e.message).slice(0, 300)}</code>`).catch(() => {})
  }
}

/* ───────── Коммент ───────── */

/* channel: 'facebook' | 'instagram' */
export async function handleComment({ channel, commentId, text, fromId, username, ownId }) {
  const mode = commentMode()
  if (mode === 'off' || !commentId || !text) return
  if (fromId && ownId && String(fromId) === String(ownId)) return // өөрсдийн хариу

  try {
    await CommentReply.create({ commentId, channel, text, from: username || fromId || '', status: 'processing' })
  } catch (e) {
    if (e.code === 11000) return
    throw e
  }

  const label = channel === 'instagram' ? 'Instagram' : 'Facebook'
  let result
  try {
    result = await writeCommentReply({ text, channel, username })
  } catch (e) {
    await CommentReply.updateOne({ commentId }, { status: 'failed' })
    throw e
  }

  if (result.skip) {
    await CommentReply.updateOne({ commentId }, { status: 'skipped' })
    return
  }
  if (result.handoff) {
    await CommentReply.updateOne({ commentId }, { status: 'handoff' })
    await broadcastText(
      `🙋 <b>${label} коммент — хүн хариулах хэрэгтэй</b>\n${esc(username ? `@${username}: ` : '')}${esc(text)}`
    )
    return
  }
  if (mode === 'draft') {
    await CommentReply.updateOne({ commentId }, { status: 'skipped', reply: result.reply })
    await broadcastText(
      `💬 <b>${label} коммент</b>\n${esc(text)}\n\nСанал болгох хариу: ${esc(result.reply)}`
    )
    return
  }
  await replyComment(channel, commentId, result.reply)
  await CommentReply.updateOne({ commentId }, { status: 'replied', reply: result.reply })
}

/* ───────── 7 хоногийн тайлан ───────── */

export async function weeklyStats(now = new Date()) {
  const since = new Date(now.getTime() - 7 * 24 * 3600 * 1000)

  const [msgAgg, orders, paid, posts, comments] = await Promise.all([
    Conversation.aggregate([
      { $unwind: '$messages' },
      { $match: { 'messages.role': 'user', 'messages.at': { $gte: since } } },
      { $group: { _id: '$channel', msgs: { $sum: 1 }, people: { $addToSet: '$psid' } } },
    ]),
    Order.countDocuments({ createdAt: { $gte: since } }),
    Order.aggregate([
      { $match: { paymentStatus: 'paid', paidAt: { $gte: since } } },
      { $group: { _id: null, n: { $sum: 1 }, sum: { $sum: '$paidAmount' } } },
    ]),
    Post.find({ status: 'published', publishedAt: { $gte: since } }).lean(),
    CommentReply.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
  ])

  const dm = Object.fromEntries(msgAgg.map((r) => [r._id || 'messenger', { msgs: r.msgs, people: r.people.length }]))
  const postStatsList = await Promise.all(posts.map((p) => postStats(p)))
  const engagement = postStatsList.reduce(
    (a, s) => ({
      likes: a.likes + s.fbLikes + s.igLikes,
      comments: a.comments + s.fbComments + s.igComments,
    }),
    { likes: 0, comments: 0 }
  )
  const best = posts
    .map((p, i) => ({ p, score: postStatsList[i].fbLikes + postStatsList[i].igLikes + 2 * (postStatsList[i].fbComments + postStatsList[i].igComments) }))
    .sort((a, b) => b.score - a.score)[0]

  return {
    messenger: dm.messenger || { msgs: 0, people: 0 },
    instagram: dm.instagram || { msgs: 0, people: 0 },
    orders,
    paidCount: paid[0]?.n || 0,
    paidSum: paid[0]?.sum || 0,
    posts: posts.length,
    likes: engagement.likes,
    postComments: engagement.comments,
    bestPost: best ? best.p.caption.split('\n')[0].slice(0, 80) : '',
    commentsByStatus: Object.fromEntries(comments.map((c) => [c._id, c.n])),
  }
}

export async function weeklyReportHtml() {
  const s = await weeklyStats()
  const c = s.commentsByStatus
  const lines = [
    '📊 <b>Tsetsegly — сүүлийн 7 хоног</b>',
    '',
    `💬 Messenger: ${s.messenger.people} хүн, ${s.messenger.msgs} мессеж`,
    `📸 Instagram DM: ${s.instagram.people} хүн, ${s.instagram.msgs} мессеж`,
    `🛒 Захиалга: ${s.orders} (төлөгдсөн ${s.paidCount} — ${money(s.paidSum)})`,
    `📝 Нийтэлсэн пост: ${s.posts} — ❤️ ${s.likes}, 💭 ${s.postComments}`,
    s.bestPost && `🏆 Шилдэг пост: ${esc(s.bestPost)}`,
    `🤖 Коммент: bot хариулсан ${c.replied || 0}, хүнд шилжүүлсэн ${c.handoff || 0}`,
  ].filter(Boolean)

  try {
    const summary = await summarizeWeek(lines.join('\n').replace(/<[^>]+>/g, ''))
    if (summary) lines.push('', `💡 ${esc(summary)}`)
  } catch (e) {
    console.error('summarizeWeek:', e.message)
  }
  return lines.join('\n')
}

export async function sendWeeklyReport() {
  await broadcastText(await weeklyReportHtml())
}
