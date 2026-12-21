import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHead from '../components/PageHead'
import {
  DELIVERY_ZONES,
  OUT_OF_ZONE,
  FREE_DELIVERY_MIN,
  LAST_SAME_DAY_HOUR,
  CITY_DELIVERY_FEE,
} from '../lib/delivery'
import { sendContactMessage } from '../lib/api'
import { normalizePhone, PHONE_ERROR } from '../lib/phone'

const CONTACTS = [
  { label: 'Утас', value: '8844 4310', href: 'tel:88444310' },
  { label: 'Имэйл', value: 'tsanhaa0603@gmail.com', href: 'mailto:tsanhaa0603@gmail.com' },
  { label: 'Үйлчилгээ', value: 'Улаанбаатар хот · зөвхөн хүргэлт', href: null },
  { label: 'Ажлын цаг', value: '10:00 - 20:00', href: null },
]

function fmt(n) {
  return '₮' + Number(n || 0).toLocaleString('mn-MN')
}

const SOCIALS = [
  { label: 'Instagram', handle: '@tsetsegly.mn', href: 'https://www.instagram.com/tsetsegly.mn/' },
  { label: 'Facebook', handle: 'Tsetsegly', href: 'https://www.facebook.com/profile.php?id=61591020779423' },
]

export default function Contact() {
  const [form, setForm] = useState({ name: '', phone: '', message: '', website: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => ({ ...e, [field]: '', submit: '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (sending) return
    const err = {}
    if (!form.name.trim()) err.name = 'Нэрээ оруулна уу'
    if (!normalizePhone(form.phone)) err.phone = PHONE_ERROR
    if (!form.message.trim()) err.message = 'Мэдэгдлээ бичнэ үү'
    if (Object.keys(err).length) { setErrors(err); return }
    setErrors({})
    setSending(true)
    try {
      await sendContactMessage(form)
      setSent(true)
    } catch (ex) {
      setErrors({ submit: ex.message })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="bg-cream min-h-screen">
      <PageHead title="Холбоо барих">
        <p>Захиалга, асуулт, хамтын ажиллагааны талаар бидэнтэй чөлөөтэй холбогдоорой.</p>
        <p className="text-lg text-ink/75 mt-3">
          Tsetsegly салбар дэлгүүргүй. Баглаа бүрийг захиалга ирсний дараа гараар бэлтгэж,
          таны заасан хаягт хүргэж өгдөг.
        </p>
      </PageHead>

      {/* Хүргэлтийн бүс, төлбөр */}
      <section className="px-6 pb-12">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-2xl border border-gold-light/70 overflow-hidden"
            style={{ background: 'linear-gradient(160deg, #FFFDF8, #FAF7F2)' }}>
            <div className="px-6 pt-6 pb-4">
              <h2 className="font-playfair italic text-2xl md:text-3xl text-ink">
                Хүргэлтийн бүс, төлбөр
              </h2>
              <p className="font-cormorant text-base text-ink/75 mt-2 max-w-xl">
                Хотын доторх бүх чиглэлд хүргэлт{' '}
                <span className="text-gold-dark font-medium">{fmt(CITY_DELIVERY_FEE)}</span>.
                {' '}{fmt(FREE_DELIVERY_MIN)}-аас дээш захиалгад үнэгүй.
                Тухайн өдөртөө хүргүүлэхийн тулд {LAST_SAME_DAY_HOUR}:00 цагаас өмнө захиалаарай.
              </p>
            </div>

            <div className="px-6 pb-6">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[380px] border-collapse">
                  <thead>
                    <tr className="border-b border-gold-light/70">
                      <th className="text-left font-cormorant text-xs text-ink/65 py-2.5 pr-4">
                        Дүүрэг
                      </th>
                      <th className="text-left font-cormorant text-xs text-ink/65 py-2.5 pr-4">
                        Хугацаа
                      </th>
                      <th className="text-right font-cormorant text-xs text-ink/65 py-2.5">
                        Төлбөр
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {DELIVERY_ZONES.map((z) => (
                      <tr key={z.id} className="border-b border-gold-light/40">
                        <td className="font-cormorant text-base text-ink py-2.5 pr-4">{z.name}</td>
                        <td className="font-cormorant text-base text-ink/75 py-2.5 pr-4 whitespace-nowrap">{z.eta}</td>
                        <td className="font-cormorant text-base text-gold-dark py-2.5 text-right whitespace-nowrap">
                          {fmt(z.fee)}
                        </td>
                      </tr>
                    ))}
                    <tr>
                      <td className="font-cormorant text-base text-ink py-2.5 pr-4">{OUT_OF_ZONE.name}</td>
                      <td className="font-cormorant text-base text-ink/75 py-2.5 pr-4 whitespace-nowrap">{OUT_OF_ZONE.eta}</td>
                      <td className="font-cormorant text-base text-ink/65 py-2.5 text-right whitespace-nowrap">
                        Тохиролцоно
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <Link
                to="/build"
                className="inline-block mt-5 link-more"
              >
                Баглаа захиалах
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6">
          {/* Зүүн тал — мэдээлэл + сошиал */}
          <div className="flex flex-col gap-4">
            {/* Холбоо барих карт (2x2) */}
            <div className="grid sm:grid-cols-[3fr_4fr] gap-3">
              {CONTACTS.map((c) => {
                const inner = (
                  <div className="h-full flex flex-col gap-1 rounded-2xl border border-gold-light/70 px-4 py-4 transition-colors hover:border-gold-mid/60"
                    style={{ background: 'linear-gradient(160deg, #FFFDF8, #FAF7F2)' }}>
                    <p className="font-cormorant text-xs text-ink/65 mt-1">{c.label}</p>
                    <p className="font-cormorant text-base text-ink leading-tight break-words">{c.value}</p>
                  </div>
                )
                return c.href ? (
                  <a key={c.label} href={c.href} className="block">{inner}</a>
                ) : (
                  <div key={c.label}>{inner}</div>
                )
              })}
            </div>

            {/* Сошиал */}
            <div className="rounded-2xl border border-gold-light/70 px-6 py-5"
              style={{ background: 'linear-gradient(160deg, #FFFDF8, #FAF7F2)' }}>
              <p className="font-cormorant text-xs text-ink/65 mb-3">Нийгмийн сүлжээ</p>
              <div className="flex flex-col gap-2.5">
                {SOCIALS.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-gold-mid/30 px-4 py-2.5 hover:bg-gold-light/40 transition-colors group"
                  >
                    <span className="font-cormorant text-base text-ink">{s.label}</span>
                    <span className="font-cormorant text-sm text-gold-dark group-hover:translate-x-0.5 transition-transform">{s.handle}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Баруун тал — маягт */}
          <div className="rounded-2xl border border-gold-light/70 px-7 py-7"
            style={{ background: 'linear-gradient(160deg, #FFFDF8, #FBF6EC)' }}>
            {sent ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10">
                <div className="text-5xl mb-4">🌸</div>
                <h3 className="font-playfair italic text-2xl text-ink mb-2">Баярлалаа!</h3>
                <p className="font-cormorant text-lg text-ink/75 max-w-xs">
                  Удахгүй холбоо барина.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <h3 className="font-playfair italic text-2xl text-ink mb-1">Бидэнд бичих</h3>

                <div>
                  <label className="font-cormorant text-sm text-ink/75 mb-1 block">Нэр</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => set('name', e.target.value)}
                    placeholder="Таны нэр"
                    maxLength={80}
                    className={`w-full rounded-xl border px-4 py-2.5 font-cormorant text-base text-ink placeholder-ink/50 bg-white/60 focus:outline-none transition-colors ${errors.name ? 'border-red-300' : 'border-gold-light/80 focus:border-gold-mid'}`}
                  />
                  {errors.name && <p className="font-cormorant text-xs text-red-700 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="font-cormorant text-sm text-ink/75 mb-1 block">Утасны дугаар</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => set('phone', e.target.value)}
                    placeholder="8844 4310 эсвэл +82 10 1234 5678"
                    maxLength={24}
                    className={`w-full rounded-xl border px-4 py-2.5 font-cormorant text-base text-ink placeholder-ink/50 bg-white/60 focus:outline-none transition-colors ${errors.phone ? 'border-red-300' : 'border-gold-light/80 focus:border-gold-mid'}`}
                  />
                  {errors.phone && <p className="font-cormorant text-xs text-red-700 mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label className="font-cormorant text-sm text-ink/75 mb-1 block">Мэдэгдэл</label>
                  <textarea
                    value={form.message}
                    onChange={(e) => set('message', e.target.value)}
                    rows={4}
                    maxLength={2000}
                    placeholder="Захиалга эсвэл асуултаа бичнэ үү…"
                    className={`w-full rounded-xl border px-4 py-2.5 font-cormorant text-base text-ink placeholder-ink/50 bg-white/60 focus:outline-none resize-none transition-colors ${errors.message ? 'border-red-300' : 'border-gold-light/80 focus:border-gold-mid'}`}
                  />
                  {errors.message && <p className="font-cormorant text-xs text-red-700 mt-1">{errors.message}</p>}
                </div>

                {/* Спам ботын урхи: хүнд харагдахгүй */}
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  onChange={(e) => set('website', e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                {errors.submit && (
                  <p role="alert" className="font-cormorant text-base text-red-600">{errors.submit}</p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="disabled:opacity-60 btn btn-gold mt-1"
                >
                  {sending ? 'Илгээж байна…' : 'Илгээх'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
