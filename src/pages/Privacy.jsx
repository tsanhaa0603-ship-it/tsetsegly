/* Нууцлалын бодлого — Meta App Review-д шаардлагатай (Privacy Policy URL).
   /privacy — монгол, /privacy?lang=en — англи.
   Нэг хэл дээр засвал нөгөөг нь мөн адил засна. */
import { useSearchParams } from 'react-router-dom'

const UPDATED = '2026-12-24'
const EMAIL = 'tsanhaa0603@gmail.com'
const PHONE = '8844 4310'
const PHONE_INTL = '+976 8844 4310'

const SECTIONS_MN = [
  {
    title: '1. Бид ямар мэдээлэл цуглуулдаг вэ',
    items: [
      'Захиалгын мэдээлэл: захиалагчийн нэр, утас; хүлээн авагчийн нэр, утас; хүргэлтийн хаяг, огноо, цаг, тэмдэглэл.',
      'Бэлгийн контент: NFC картад оруулсан захидал, зураг, дууны холбоос.',
      'Төлбөрийн мэдээлэл: QPay-ийн нэхэмжлэлийн дугаар, төлсөн дүн, огноо. Таны банкны карт, дансны мэдээллийг бид хүлээн авдаггүй, хадгалдаггүй — төлбөрийг QPay шууд боловсруулна.',
      'Facebook Messenger-ийн мессеж: манай Page руу бичсэн мессежүүд болон Facebook-ийн өгдөг хэрэглэгчийн дугаар (Page-scoped ID).',
      'Instagram Direct мессеж: манай @tsetsegly.mn аккаунт руу бичсэн мессежүүд болон Instagram-ийн өгдөг хэрэглэгчийн дугаар (Instagram-scoped ID).',
    ],
  },
  {
    title: '2. Мэдээллийг юунд ашигладаг вэ',
    items: [
      'Захиалгыг бэлтгэх, хүргэх, төлбөрийг баталгаажуулах.',
      'Messenger болон Instagram Direct-ээр ирсэн асуултад хариулах. Хариуг бэлдэхэд Anthropic-ийн Claude хиймэл оюун ухааныг ашигладаг; ярианы агуулга зөвхөн хариу үүсгэх зорилгоор түүнд дамжина.',
      'Шинэ захиалга, мессежийн тухай мэдэгдлийг манай ажилтанд Telegram болон имэйлээр илгээх.',
      'Бид таны мэдээллийг зарж, сурталчилгааны зорилгоор гуравдагч этгээдэд өгдөггүй.',
    ],
  },
  {
    title: '3. Мэдээллийг хэнтэй хуваалцдаг вэ',
    items: [
      'QPay — төлбөр боловсруулах.',
      'Meta (Facebook Messenger, Instagram Direct) — мессеж хүлээн авах, илгээх.',
      'Anthropic (Claude) — Messenger, Instagram Direct-ийн хариу бэлдэх.',
      'MongoDB Atlas, Vercel — өгөгдөл хадгалах, вэбсайт ажиллуулах.',
      'Хуулиар шаардсан тохиолдолд эрх бүхий байгууллага.',
    ],
  },
  {
    title: '4. Хадгалах хугацаа',
    items: [
      'Захиалгын мэдээллийг нягтлан бодох бүртгэл, буцаалтын зорилгоор хадгална.',
      'Messenger болон Instagram Direct-ийн харилцан яриа бүрээс зөвхөн сүүлийн 20 мессежийг хадгална.',
    ],
  },
  {
    title: '5. Таны эрх ба мэдээлэл устгуулах',
    items: [
      `Өөрийн мэдээллийг харах, засуулах, устгуулах хүсэлтээ ${EMAIL} хаягаар эсвэл ${PHONE} утсаар илгээнэ үү.`,
      'Messenger эсвэл Instagram Direct-ийн ярианы түүхээ устгуулах бол манай Facebook Page эсвэл @tsetsegly.mn Instagram аккаунт руу "Миний мэдээллийг устгана уу" гэж бичихэд хангалттай.',
      'Хүсэлтийг 30 хоногийн дотор шийдвэрлэнэ.',
    ],
  },
]

const SECTIONS_EN = [
  {
    title: '1. What information we collect',
    items: [
      'Order information: the name and phone number of the person ordering; the name and phone number of the recipient; the delivery address, date, time and notes.',
      'Gift content: the letter, photos and music link added to the NFC card.',
      'Payment information: the QPay invoice number, amount paid and date. We do not receive or store your bank card or account details; QPay processes the payment directly.',
      'Facebook Messenger messages: the messages you send to our Page and the user ID provided by Facebook (Page-scoped ID).',
      'Instagram Direct messages: the messages you send to our @tsetsegly.mn account and the user ID provided by Instagram (Instagram-scoped ID).',
    ],
  },
  {
    title: '2. How we use the information',
    items: [
      'To prepare and deliver orders and to confirm payments.',
      'To answer questions received through Messenger and Instagram Direct. We use Claude, an artificial intelligence service from Anthropic, to prepare replies; the content of the conversation is sent to it only for the purpose of generating a reply.',
      'To notify our staff of new orders and messages through Telegram and email.',
      'We do not sell your information or give it to third parties for advertising purposes.',
    ],
  },
  {
    title: '3. Who we share information with',
    items: [
      'QPay — payment processing.',
      'Meta (Facebook Messenger, Instagram Direct) — receiving and sending messages.',
      'Anthropic (Claude) — preparing Messenger and Instagram Direct replies.',
      'MongoDB Atlas, Vercel — storing data and running the website.',
      'Competent authorities, where required by law.',
    ],
  },
  {
    title: '4. How long we keep information',
    items: [
      'We keep order information for accounting and refund purposes.',
      'We keep only the last 20 messages of each Messenger and Instagram Direct conversation.',
    ],
  },
  {
    title: '5. Your rights and data deletion',
    items: [
      `To view, correct or delete your information, send a request to ${EMAIL} or call ${PHONE_INTL}.`,
      'To delete your Messenger or Instagram Direct conversation history, simply send "Please delete my data" to our Facebook Page or our @tsetsegly.mn Instagram account.',
      'We resolve requests within 30 days.',
    ],
  },
]

const TEXT = {
  mn: {
    eyebrow: 'Tsetsegly · Нууцлал',
    title: 'Нууцлалын бодлого',
    intro:
      'Tsetsegly (tsetsegly.mn) таны хувийн мэдээллийг хэрхэн цуглуулж, ашиглаж, хамгаалдгийг энд тайлбарлав.',
    updated: 'Шинэчилсэн',
    sections: SECTIONS_MN,
    contact: '6. Холбоо барих',
    email: 'Имэйл',
    phone: 'Утас',
    phoneText: PHONE,
  },
  en: {
    eyebrow: 'Tsetsegly · Privacy',
    title: 'Privacy Policy',
    intro:
      'This page explains how Tsetsegly (tsetsegly.mn) collects, uses and protects your personal information.',
    updated: 'Last updated',
    sections: SECTIONS_EN,
    contact: '6. Contact us',
    email: 'Email',
    phone: 'Phone',
    phoneText: PHONE_INTL,
  },
}

const LANGS = [
  { code: 'mn', label: 'Монгол' },
  { code: 'en', label: 'English' },
]

export default function Privacy() {
  const [params, setParams] = useSearchParams()
  const lang = params.get('lang') === 'en' ? 'en' : 'mn'
  const t = TEXT[lang]

  return (
    <div lang={lang} className="bg-cream min-h-screen">
      <section className="pt-28 pb-10 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-cormorant text-sm text-gold-dark mb-4">
            {t.eyebrow}
          </p>
          <h1 className="font-playfair italic text-5xl md:text-6xl text-ink mb-4">
            {t.title}
          </h1>
          <div
            className="w-16 h-px mx-auto my-6"
            style={{ background: 'linear-gradient(90deg, transparent, #C9A961, transparent)' }}
          />
          <p className="font-cormorant text-lg text-ink/70 leading-relaxed">
            {t.intro}
          </p>
          <p className="font-cormorant text-sm text-ink/65 mt-2">{t.updated}: {UPDATED}</p>
          <div className="mt-6 flex justify-center gap-6 font-cormorant text-lg">
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                aria-pressed={lang === l.code}
                onClick={() => setParams(l.code === 'en' ? { lang: 'en' } : {}, { replace: true })}
                className={`px-2 py-1 border-b ${
                  lang === l.code ? 'border-gold-dark text-ink' : 'border-transparent text-ink/70 hover:text-ink'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="max-w-3xl mx-auto space-y-10">
          {t.sections.map((s) => (
            <div key={s.title}>
              <h2 className="font-playfair italic text-2xl text-ink mb-4">{s.title}</h2>
              <ul className="space-y-2 list-disc pl-5 font-cormorant text-lg text-ink/80 leading-relaxed">
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h2 className="font-playfair italic text-2xl text-ink mb-4">{t.contact}</h2>
            <p className="font-cormorant text-lg text-ink/80 leading-relaxed">
              {t.email}: <a className="underline" href={`mailto:${EMAIL}`}>{EMAIL}</a> · {t.phone}:{' '}
              <a className="underline" href="tel:+97688444310">{t.phoneText}</a>
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
