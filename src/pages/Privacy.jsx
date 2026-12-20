/* Нууцлалын бодлого — Meta App Review-д шаардлагатай (Privacy Policy URL) */

const UPDATED = '2026-12-03'
const EMAIL = 'tsanhaa0603@gmail.com'
const PHONE = '8844 4310'

const SECTIONS = [
  {
    title: '1. Бид ямар мэдээлэл цуглуулдаг вэ',
    items: [
      'Захиалгын мэдээлэл: захиалагчийн нэр, утас; хүлээн авагчийн нэр, утас; хүргэлтийн хаяг, огноо, цаг, тэмдэглэл.',
      'Бэлгийн контент: NFC картад оруулсан захидал, зураг, дууны холбоос.',
      'Төлбөрийн мэдээлэл: QPay-ийн нэхэмжлэлийн дугаар, төлсөн дүн, огноо. Таны банкны карт, дансны мэдээллийг бид хүлээн авдаггүй, хадгалдаггүй — төлбөрийг QPay шууд боловсруулна.',
      'Facebook Messenger-ийн мессеж: манай Page руу бичсэн мессежүүд болон Facebook-ийн өгдөг хэрэглэгчийн дугаар (Page-scoped ID).',
      '"Миний календарь" бүртгэл (сайн дураар): нэр, утас, имэйл (заавал биш), нууц үг (зөвхөн тайлж уншигдахгүй хэлбэрээр), SMS авах зөвшөөрөл.',
      'Таны тэмдэглэсэн баярууд: баярын төрөл, огноо, хэнд зориулсан (жишээ нь "ээж"), тэмдэглэл. Нэвтэрсэн үедээ захиалга хийхдээ "сануулах"-ыг сонговол захиалгын баяр, огноо автоматаар хадгалагдана.',
      'Хямдралын код: танд илгээсэн код, ашигласан эсэх.',
    ],
  },
  {
    title: '2. Мэдээллийг юунд ашигладаг вэ',
    items: [
      'Захиалгыг бэлтгэх, хүргэх, төлбөрийг баталгаажуулах.',
      'Messenger-ээр ирсэн асуултад хариулах. Хариуг бэлдэхэд Anthropic-ийн Claude хиймэл оюун ухааныг ашигладаг; ярианы агуулга зөвхөн хариу үүсгэх зорилгоор түүнд дамжина.',
      'Шинэ захиалга, мессежийн тухай мэдэгдлийг манай ажилтанд Telegram болон имэйлээр илгээх.',
      'Зөвшөөрөл өгсөн бол баяр болохоос 7 хоногийн өмнө SMS-ээр сануулж, баглаа болон нэг удаагийн хямдралын код санал болгох. Зөвшөөрлөө "Миний календарь" хуудаснаас хэзээ ч унтрааж болно.',
      'Бид таны мэдээллийг зарж, сурталчилгааны зорилгоор гуравдагч этгээдэд өгдөггүй.',
    ],
  },
  {
    title: '3. Мэдээллийг хэнтэй хуваалцдаг вэ',
    items: [
      'QPay — төлбөр боловсруулах.',
      'Meta (Facebook Messenger) — мессеж хүлээн авах, илгээх.',
      'Anthropic (Claude) — Messenger-ийн хариу бэлдэх.',
      'SMS үйлчилгээ үзүүлэгч — баярын сануулга илгээх (зөвхөн утасны дугаар, мессежийн текст дамжина).',
      'MongoDB Atlas, Vercel — өгөгдөл хадгалах, вэбсайт ажиллуулах.',
      'Хуулиар шаардсан тохиолдолд эрх бүхий байгууллага.',
    ],
  },
  {
    title: '4. Хадгалах хугацаа',
    items: [
      'Захиалгын мэдээллийг нягтлан бодох бүртгэл, буцаалтын зорилгоор хадгална.',
      'Messenger-ийн ярианаас зөвхөн сүүлийн 20 мессежийг хадгална.',
      'Бүртгэл, баярын мэдээллийг та устгах хүртэл хадгална.',
    ],
  },
  {
    title: '5. Таны эрх ба мэдээлэл устгуулах',
    items: [
      `Өөрийн мэдээллийг харах, засуулах, устгуулах хүсэлтээ ${EMAIL} хаягаар эсвэл ${PHONE} утсаар илгээнэ үү.`,
      'Messenger-ийн ярианы түүхээ устгуулах бол манай Facebook Page руу "Миний мэдээллийг устгана уу" гэж бичихэд хангалттай.',
      '"Миний календарь" хуудасны "Бүртгэлээ устгах" товчоор бүртгэл, баярууд, хямдралын кодоо өөрөө шууд устгаж болно. Захиалгын баримт нягтлан бодох бүртгэлд үлдэнэ.',
      'Хүсэлтийг 30 хоногийн дотор шийдвэрлэнэ.',
    ],
  },
]

export default function Privacy() {
  return (
    <div className="bg-cream min-h-screen">
      <section className="pt-28 pb-10 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-cormorant tracking-[0.4em] text-sm uppercase text-gold-dark/70 mb-4">
            Tsetsegly · Нууцлал
          </p>
          <h1 className="font-playfair italic text-5xl md:text-6xl text-ink mb-4">
            Нууцлалын бодлого
          </h1>
          <div
            className="w-16 h-px mx-auto my-6"
            style={{ background: 'linear-gradient(90deg, transparent, #C9A961, transparent)' }}
          />
          <p className="font-cormorant text-lg text-ink/70 leading-relaxed">
            Tsetsegly (tsetsegly.mn) таны хувийн мэдээллийг хэрхэн цуглуулж, ашиглаж,
            хамгаалдгийг энд тайлбарлав.
          </p>
          <p className="font-cormorant text-sm text-ink/50 mt-2">Шинэчилсэн: {UPDATED}</p>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="max-w-3xl mx-auto space-y-10">
          {SECTIONS.map((s) => (
            <div key={s.title}>
              <h2 className="font-playfair italic text-2xl text-ink mb-4">{s.title}</h2>
              <ul className="space-y-2 list-disc pl-5 font-cormorant text-lg text-ink/80 leading-relaxed">
                {s.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h2 className="font-playfair italic text-2xl text-ink mb-4">6. Холбоо барих</h2>
            <p className="font-cormorant text-lg text-ink/80 leading-relaxed">
              Имэйл: <a className="underline" href={`mailto:${EMAIL}`}>{EMAIL}</a> · Утас:{' '}
              <a className="underline" href="tel:88444310">{PHONE}</a>
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
