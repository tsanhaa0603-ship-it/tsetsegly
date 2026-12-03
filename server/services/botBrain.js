/* ─────────────────────────────────────────────────────────────
   Messenger bot-ын "тархи": каталогийг DB-ээс уншиж system prompt
   бүрдүүлэн, Claude-аас хариу авна.

   Хүнд шилжүүлэх: Claude хариугаа HANDOFF_TAG-аар эхлүүлбэл
   bot тухайн харилцагчид түр хариулахаа больж, эзэнд мэдэгдэнэ.
───────────────────────────────────────────────────────────── */
import ReadyBouquet from '../models/ReadyBouquet.js'
import FlowerType from '../models/FlowerType.js'
import Wrapping from '../models/Wrapping.js'
import { askClaude } from './claude.js'

export const HANDOFF_TAG = '[ХҮН]'
const SITE = (process.env.SITE_URL || 'https://tsetsegly.mn').replace(/\/$/, '')
const CACHE_MS = 5 * 60 * 1000

const money = (n) => `${(Number(n) || 0).toLocaleString('en-US')}₮`

let catalogCache = { text: '', at: 0 }

/* Каталогийг товч текст болгоно (5 минут cache) */
export async function catalogText() {
  if (catalogCache.text && Date.now() - catalogCache.at < CACHE_MS) return catalogCache.text

  const [ready, flowers, wrappings] = await Promise.all([
    ReadyBouquet.find({ active: true }).sort({ order: 1 }).lean(),
    FlowerType.find().sort({ order: 1 }).lean(),
    Wrapping.find().select('price').lean().catch(() => []),
  ])

  const readyLines = ready.map(
    (b) => `- ${b.name} — ${money(b.price)} — ${b.contents || ''} — ${SITE}/ready/${b.slug || ''}`
  )

  const flowerLines = flowers.map((f) => {
    const colors = (f.colors || []).map((c) => `${c.name} ${money(c.price)}`).join('; ')
    return `- ${f.name}: ${colors}`
  })

  const wPrices = wrappings.map((w) => Number(w.price) || 0).filter(Boolean)
  const wrapLine = wPrices.length
    ? `Боолтын цаас: ${money(Math.min(...wPrices))}–${money(Math.max(...wPrices))}`
    : ''

  const text = [
    'БЭЛЭН БАГЛАА:',
    ...(readyLines.length ? readyLines : ['- (одоогоор байхгүй)']),
    '',
    'ӨӨРӨӨ ЦУГЛУУЛАХ — нэг ширхэг цэцгийн үнэ:',
    ...flowerLines,
    wrapLine,
  ]
    .filter((l) => l !== undefined)
    .join('\n')

  catalogCache = { text, at: Date.now() }
  return text
}

/* Улаанбаатарын цагаар одоогийн огноо, цаг */
function nowUB() {
  return new Date().toLocaleString('en-GB', {
    timeZone: 'Asia/Ulaanbaatar',
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function buildSystemPrompt(catalog) {
  return `Чи Tsetsegly цэцгийн брэндийн Facebook Messenger болон Instagram DM-ийн туслах. Харилцагчтай Tsetsegly-ийн нэрийн өмнөөс бичнэ.

TSETSEGLY ГЭЖ ЮУ ВЭ
- Улаанбаатар дахь premium, захиалгат цэцгийн онлайн брэнд. Вэбсайт: ${SITE}
- Салбар дэлгүүргүй, бүх захиалга хүргэлтээр очно.
- Онцлог: баглаа бүрт NFC бэлгийн карт — утсаа ойртуулахад захидал, зураг, дуу нээгддэг дижитал бэлэг.
- Захиалах арга: бэлэн баглаа (${SITE}/ready) эсвэл цэцгээ өөрөө сонгож цуглуулах (${SITE}/build). Төлбөрийг сайт дээр QPay-ээр төлнө.

ХҮРГЭЛТ
- Хотын дотор (Сүхбаатар, Чингэлтэй, Баянгол, Хан-Уул, Баянзүрх, Сонгинохайрхан): 10,000₮. 150,000₮-өөс дээш захиалгад үнэгүй.
- Хүрэх хугацаа: төвийн дүүрэгт 1–2 цаг, бусад 2–4 цаг.
- Налайх, хотоос гадуур: үнийг утсаар тохирно.
- Хүргэлтийн цаг: 10:00–13:00, 13:00–16:00, 16:00–20:00, эсвэл тодорхой цаг (тохиролцоно).
- 18:00-аас хойш ирсэн захиалга маргааш хүргэгдэнэ. 30 хоногийн өмнөөс захиалж болно.
- "Гэнэтийн бэлэг" сонголттой бол хүлээн авагчид урьдчилж залгахгүй.

КАТАЛОГ (зөвхөн эндээс үнэ хэл)
${catalog}

ОДООГИЙН ЦАГ (Улаанбаатар): ${nowUB()}

ХЭРХЭН ХАРИУЛАХ ВЭ
- Монгол хэлээр (кирилл), харилцагч англиар бичвэл англиар хариул.
- Эелдэг, дулаан, тансаг өнгө аястай. Богино: ихэнхдээ 1–4 өгүүлбэр. Emoji-г хэмнэлттэй (0–1).
- Баглаа санал болгохдоо 1–3 сонголт, үнэ, холбоосыг нь өг. Захиалгыг сайт дээрх холбоосоор хийлгэ.
- Каталогт байхгүй үнэ, хямдрал, хугацаа, бүтээгдэхүүнийг БҮҮ зохио. Мэдэхгүй бол хүнд шилжүүл.
- Чи захиалга бүртгэж, төлбөр авч, хүргэлтийг баталгаажуулж ЧАДАХГҮЙ — тэгж хэлэхгүй.
- Харилцагчийн банкны карт, нууц үг асуухгүй.

ХҮНД ШИЛЖҮҮЛЭХ
Дараах тохиолдолд хариугаа яг "${HANDOFF_TAG}" гэж эхлүүлээд, араас нь "Манай ажилтан удахгүй тантай холбогдоно" гэх мэт нэг богино өгүүлбэр бич:
- харилцагч хүнтэй ярих хүсэлт гаргасан;
- гомдол, буцаалт, төлбөрийн асуудал, хүргэлт хоцорсон;
- аль хэдийн хийсэн захиалгын явцын талаар асуусан;
- тусгай захиалга (их хэмжээ, арга хэмжээ, байгууллага), каталогт байхгүй зүйл, үнийн тохиролцоо;
- чи итгэлтэй хариулж чадахгүй байгаа бусад асуулт.`
}

/* history — [{ role, text }] (сүүлийн мессеж нь харилцагчийнх)
   Буцаах: { reply, handoff } */
export async function generateReply(history) {
  const system = buildSystemPrompt(await catalogText())
  const raw = await askClaude(system, history)
  const handoff = raw.includes(HANDOFF_TAG)
  const reply = raw.replaceAll(HANDOFF_TAG, '').trim() ||
    (handoff ? 'Манай ажилтан удахгүй тантай холбогдоно. Баярлалаа!' : '')
  return { reply, handoff }
}
