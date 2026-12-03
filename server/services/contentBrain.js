/* ─────────────────────────────────────────────────────────────
   Пост бичих, засах, коммент хариулах "тархи" (Claude).
───────────────────────────────────────────────────────────── */
import { askClaude } from './claude.js'
import { catalogText, HANDOFF_TAG } from './botBrain.js'

const SITE = (process.env.SITE_URL || 'https://tsetsegly.mn').replace(/\/$/, '')

/* Долоо хоногийн өдөр бүрийн сэдэв (0 = Ням) — постууд давтагдахгүй, олон төрөл байна */
export const WEEKLY_THEMES = [
  'Сэтгэл хөдөлгөм ишлэл эсвэл бодол + тайван, тансаг цэцгийн зураг (худалдааны дуудлага бага)',
  'Каталогоос нэг бэлэн баглааг онцлох — нэр, үнэ, холбоос',
  'Цэцгийн арчилгааны практик зөвлөгөө (жишээ нь баглааг удаан тэсвэрлүүлэх арга)',
  'Бэлгийн санаа — хэнд, ямар үед ямар цэцэг тохирох вэ',
  'Tsetsegly-ийн онцлог: NFC бэлгийн карт (утсаа ойртуулахад захидал, зураг, дуу нээгддэг)',
  'Амралтын өдрийн захиалга — урьдчилж захиалах, хүргэлтийн нөхцөл',
  'Хайр, романтик сэдэв — каталогоос нэг баглаа санал болгох',
]

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/* Улаанбаатарын цагаар тухайн өдрийн сэдэв */
export function themeForToday(date = new Date()) {
  const short = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Ulaanbaatar', weekday: 'short' }).format(date)
  return WEEKLY_THEMES[DAYS.indexOf(short)] || WEEKLY_THEMES[0]
}

const todayUB = () =>
  new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Ulaanbaatar', weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })

const BRAND = `Tsetsegly — Улаанбаатар дахь premium, захиалгат цэцгийн онлайн брэнд (${SITE}).
Өнгө төрх: тансаг, дулаан, эелдэг. Брэндийн өнгө: цөцгий-зааны соёо (#FAF7F2), эртний алт (#C9A961).
Онцлог: баглаа бүрт NFC бэлгийн карт. Хүргэлт: хотын дотор 10,000₮, 150,000₮-өөс дээш үнэгүй. Төлбөр QPay-ээр сайт дээр.`

/* Claude-ийн хариунаас JSON-г салгаж авна */
export function parseJson(raw) {
  const m = String(raw).match(/\{[\s\S]*\}/)
  if (!m) throw new Error('Claude JSON буцаасангүй')
  return JSON.parse(m[0])
}

/* recent — сүүлийн постуудын caption (давтахгүйн тулд)
   → { caption, imagePrompt } */
export async function writePost({ topic, recent = [] }) {
  const catalog = await catalogText()
  const system = `Чи Tsetsegly цэцгийн брэндийн Facebook, Instagram-ийн контент менежер.
${BRAND}

КАТАЛОГ (үнэ, баглааны нэрийг ЗӨВХӨН эндээс ав, зохиож болохгүй):
${catalog}

ДҮРЭМ
- Caption монгол хэлээр (кирилл), 300–700 тэмдэгт, эхний мөр нь анхаарал татсан богино өгүүлбэр.
- Emoji 2–4, төгсгөлд 5–8 hashtag (#tsetsegly #цэцэг #улаанбаатар ... ).
- Хямдрал, урамшуулал, хугацаа, бүтээгдэхүүн зохиож болохгүй.
- Худалдааны пост бол сайтын холбоос эсвэл "DM-ээр бичээрэй" гэж дуусга.
- imagePrompt: англиар, зураг үүсгэгчид зориулсан 1–3 өгүүлбэр. Тансаг, бодит гэрэл зураг маягийн цэцгийн баглаа;
  цөцгий/зааны соёо, алтлаг өнгө аяс; зурагт текст, лого, хүний нүүр БҮҮ оруул.
- Сүүлийн постуудтай ижил санаа, эхлэл давтахгүй.

Зөвхөн дараах JSON-оор хариул:
{"caption": "...", "imagePrompt": "..."}`

  const user = [
    `Өнөөдөр: ${todayUB()}`,
    `Сэдэв: ${topic}`,
    recent.length ? `Сүүлийн постууд (давтахгүй):\n${recent.map((c) => `- ${c.slice(0, 160)}`).join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')

  const out = parseJson(await askClaude(system, [{ role: 'user', text: user }], { maxTokens: 1200 }))
  if (!out.caption || !out.imagePrompt) throw new Error('Caption эсвэл imagePrompt дутуу')
  return { caption: String(out.caption).trim(), imagePrompt: String(out.imagePrompt).trim() }
}

/* Эзний заавраар caption-ыг засна (заавар хоосон бол шинээр бичнэ) */
export async function reviseCaption(caption, instruction = '') {
  const catalog = await catalogText()
  const system = `Чи Tsetsegly цэцгийн брэндийн контент менежер.
${BRAND}

КАТАЛОГ (үнэ зохиож болохгүй):
${catalog}

Өгсөн caption-ыг заавраар засаад ЗӨВХӨН шинэ caption-ы текстийг буцаа (тайлбаргүй).
Монгол хэлээр, 300–700 тэмдэгт, төгсгөлд hashtag-тай.`
  const user = `Одоогийн caption:\n${caption}\n\nЗаавар: ${instruction || 'Өөр өнцгөөс, илүү сонирхолтой болгож шинээр бич.'}`
  const out = (await askClaude(system, [{ role: 'user', text: user }], { maxTokens: 900 })).trim()
  if (!out) throw new Error('Claude хоосон caption буцаалаа')
  return out
}

export const SKIP_TAG = '[АЛГАС]'

/* Постын коммент → { reply, handoff, skip } */
export async function writeCommentReply({ text, channel, username = '' }) {
  const catalog = await catalogText()
  const system = `Чи Tsetsegly цэцгийн брэндийн ${channel === 'instagram' ? 'Instagram' : 'Facebook'} постын комментод хариулдаг.
${BRAND}

КАТАЛОГ (үнэ зохиож болохгүй):
${catalog}

ДҮРЭМ
- Олон нийтэд харагдах хариу тул БОГИНО: 1–2 өгүүлбэр, emoji 0–1.
- Коммент монголоор бол монголоор, англиар бол англиар.
- Магтаал, emoji, баяр хүргэлт → дулаахан талархал.
- Үнэ, захиалга, хүргэлтийн асуулт → товч хариулаад "Дэлгэрэнгүйг DM-ээр бичээрэй 🌸" эсвэл сайтын холбоос.
- Хувийн мэдээлэл (утас, хаяг) комментоор бүү асуу.
- Гомдол, сөрөг сэтгэгдэл, буцаалт, төлбөр, хийсэн захиалгын асуудал, маргаантай зүйл → хариугаа яг "${HANDOFF_TAG}" гэж л бич.
- Спам, бусдыг tag хийсэн, утгагүй коммент → яг "${SKIP_TAG}" гэж л бич.`
  const raw = (
    await askClaude(system, [{ role: 'user', text: `${username ? `@${username}: ` : ''}${text}` }], { maxTokens: 300 })
  ).trim()
  if (raw.includes(HANDOFF_TAG)) return { reply: '', handoff: true, skip: false }
  if (raw.includes(SKIP_TAG) || !raw) return { reply: '', handoff: false, skip: true }
  return { reply: raw, handoff: false, skip: false }
}

/* Долоо хоногийн тоонуудаас 2–3 өгүүлбэрийн дүгнэлт, зөвлөмж */
export async function summarizeWeek(statsText) {
  const system = `Чи Tsetsegly цэцгийн брэндийн маркетингийн зөвлөх. Өгсөн долоо хоногийн тоог харж
монгол хэлээр 2–3 өгүүлбэрийн товч дүгнэлт, дараагийн 7 хоногт хийх 1 тодорхой зөвлөмж бич. Тоо зохиож болохгүй.`
  return (await askClaude(system, [{ role: 'user', text: statsText }], { maxTokens: 300 })).trim()
}
