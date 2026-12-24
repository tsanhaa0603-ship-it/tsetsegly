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
Өнгө төрх: тансаг, дулаан, эелдэг. Брэндийн гол өнгө: логоны гүн ногоон (#17392B). Бусад дэвсгэр: бордо (#5E1F28), алтлаг шар (#C9A961), цөцгий (#FAF7F2), ягаан (#B4466A).
Онцлог: баглаа бүрт NFC бэлгийн карт. Хүргэлт: хотын дотор 10,000₮, 150,000₮-өөс дээш үнэгүй. Төлбөр QPay-ээр сайт дээр.`

/* Claude-ийн хариунаас JSON-г салгаж авна */
export function parseJson(raw) {
  const m = String(raw).match(/\{[\s\S]*\}/)
  if (!m) throw new Error('Claude JSON буцаасангүй')
  return JSON.parse(m[0])
}

export const DEFAULT_IMAGE_PROMPT =
  'Luxury fresh flower bouquet wrapped in cream paper with an antique gold ribbon, soft natural window light, ' +
  'deep forest green (#17392B) studio background, ivory and warm gold accents, elegant and minimal, realistic product photography, no text, no logo, no people'

/* Claude-ийн хариунаас caption, imagePrompt-ыг уян хатан салгана:
   1) ===CAPTION=== / ===IMAGE=== тэмдэглэгээ, 2) JSON (```json ... ``` эсвэл тасарсан ч),
   3) аль нь ч биш бол бүх текстийг caption гэж үзнэ. */
export function parsePostDraft(raw, topic = '') {
  const text = String(raw || '').replace(/```(?:json)?/gi, '').trim()
  const fallbackPrompt = DEFAULT_IMAGE_PROMPT
  const clean = (s) => String(s || '').replace(/^["'\s]+|["'\s]+$/g, '').trim()

  const m = text.match(/=+\s*CAPTION\s*=+([\s\S]*?)(?:=+\s*IMAGE(?:_?PROMPT)?\s*=+([\s\S]*))?$/i)
  if (m && clean(m[1])) return { caption: clean(m[1]), imagePrompt: clean(m[2]) || fallbackPrompt }

  if (text.startsWith('{') || text.includes('"caption"')) {
    try {
      const j = parseJson(text)
      if (j.caption) return { caption: clean(j.caption), imagePrompt: clean(j.imagePrompt) || fallbackPrompt }
    } catch {}
    // Тасарсан JSON — талбаруудыг regex-ээр авна
    const cap = text.match(/"caption"\s*:\s*"((?:[^"\\]|\\.)*)/)
    const img = text.match(/"imagePrompt"\s*:\s*"((?:[^"\\]|\\.)*)/)
    if (cap) {
      const un = (s) => s.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      return { caption: clean(un(cap[1])), imagePrompt: img ? clean(un(img[1])) : fallbackPrompt }
    }
  }
  return { caption: clean(text), imagePrompt: fallbackPrompt }
}

/* recent — сүүлийн постуудын caption (давтахгүйн тулд)
   → { caption, imagePrompt } */
export async function writePost({ topic, recent = [], style = '', imageHint = '' }) {
  const catalog = await catalogText()
  const system = `Чи Tsetsegly цэцгийн брэндийн Facebook, Instagram-ийн контент менежер.
${BRAND}

КАТАЛОГ (үнэ, баглааны нэрийг ЗӨВХӨН эндээс ав, зохиож болохгүй):
${catalog}

${style ? `ЭЗНИЙ БАЙНГЫН ДҮРЭМ (доорх ерөнхий дүрмээс давуу):\n${style}\n\n` : ''}ДҮРЭМ (эзний заавар, байнгын дүрэмтэй зөрчилдвөл эзнийхийг дагана)
- Эзний "Сэдэв / заавар"-т өгсөн урт, өнгө аяс, агуулга, бүтцийг ЯГ дага.
- Caption монгол хэлээр (кирилл). Урт нь заагаагүй бол 300–700 тэмдэгт, эхний мөр нь анхаарал татсан богино өгүүлбэр.
- Заагаагүй бол emoji 2–4, төгсгөлд 5–8 hashtag (#tsetsegly #цэцэг #улаанбаатар ... ).
- Хямдрал, урамшуулал, хугацаа, бүтээгдэхүүн зохиож болохгүй.
- Худалдааны пост бол сайтын холбоос эсвэл "DM-ээр бичээрэй" гэж дуусга.
- imagePrompt: англиар, зураг үүсгэгчид зориулсан 1–3 өгүүлбэр. Тансаг, бодит гэрэл зураг маягийн цэцгийн баглаа;
  дэвсгэр нь брэндийн гүн ногоон (deep forest green #17392B), цөцгий, алтлаг өргөлттэй (эзэн өөр дэвсгэр заагаагүй бол); зурагт текст, лого, хүний нүүр БҮҮ оруул.
- Сүүлийн постуудтай ижил санаа, эхлэл давтахгүй.

Яг дараах хэлбэрээр хариул (өөр тайлбар бичихгүй):
===CAPTION===
(caption энд)
===IMAGE===
(англи imagePrompt энд)`

  const user = [
    `Өнөөдөр: ${todayUB()}`,
    `Сэдэв / заавар: ${topic}`,
    imageHint ? `Зургийн тайлбар (эзнээс — imagePrompt-ыг ЯГ энэ санаагаар англиар, дэлгэрэнгүй бич): ${imageHint}` : '',
    recent.length ? `Сүүлийн постууд (давтахгүй):\n${recent.map((c) => `- ${c.slice(0, 160)}`).join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')

  const raw = await askClaude(system, [{ role: 'user', text: user }], { maxTokens: 2000, timeoutMs: 40000 })
  const out = parsePostDraft(raw, topic)
  if (!out.caption) {
    console.error('writePost: caption олдсонгүй. Claude хариу:', String(raw).slice(0, 500))
    throw new Error('Claude caption буцаасангүй — /post-оор дахин оролдоно уу')
  }
  return out
}

/* Эзний заавраар caption-ыг засна (заавар хоосон бол шинээр бичнэ) */
export async function reviseCaption(caption, instruction = '', style = '') {
  const catalog = await catalogText()
  const system = `Чи Tsetsegly цэцгийн брэндийн контент менежер.
${BRAND}

КАТАЛОГ (үнэ зохиож болохгүй):
${catalog}

${style ? `ЭЗНИЙ БАЙНГЫН ДҮРЭМ:\n${style}\n\n` : ''}Өгсөн caption-ыг эзний заавраар ЯГ засаад ЗӨВХӨН шинэ caption-ы текстийг буцаа (тайлбаргүй).
Монгол хэлээр. Заавар урт, өнгө аясыг заасан бол түүнийг дага.`
  const user = `Одоогийн caption:\n${caption}\n\nЗаавар: ${instruction || 'Өөр өнцгөөс, илүү сонирхолтой болгож шинээр бич.'}`
  const out = (await askClaude(system, [{ role: 'user', text: user }], { maxTokens: 1200, timeoutMs: 30000 })).trim()
  if (!out) throw new Error('Claude хоосон caption буцаалаа')
  return out
}

/* Эзний (монгол) зургийн тайлбарыг зураг үүсгэгчид зориулсан англи prompt болгоно */
export async function writeImagePrompt(hint) {
  const system = `You write prompts for an AI image generator for Tsetsegly, a premium flower brand.
Turn the owner's description (often in Mongolian) into ONE detailed English prompt (2–4 sentences).
Follow the owner's description exactly (subject, colors, setting, mood). Add photographic detail (lighting, composition,
realistic product photography). Never add text, logos or watermarks. Reply with the prompt only.`
  const out = (await askClaude(system, [{ role: 'user', text: hint }], { maxTokens: 400, timeoutMs: 20000 })).trim()
  return out.replace(/^["'\s]+|["'\s]+$/g, '') || hint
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
