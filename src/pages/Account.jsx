import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  getCustomerToken, logoutCustomer, registerCustomer, loginCustomer, fetchMe, updateMe, deleteMyAccount,
  fetchOccasions, createOccasion, updateOccasion, deleteOccasion, fetchMyOrders, fetchMyCoupons,
} from '../lib/customer'
import { OCCASION_TYPES, findOccasionType, occasionLabel, MONTHS, shortDate, daysUntil } from '../lib/occasions'
import { ubToday } from '../lib/promo'
import { getStatus } from '../lib/orderStatus'

const inputCls =
  'w-full rounded-xl border border-gold-light/80 px-4 py-2.5 font-cormorant text-base text-ink placeholder-ink/30 bg-white/60 focus:outline-none focus:border-gold-mid'
const labelCls = 'font-cormorant text-sm text-ink/60 mb-1 block'
const cardCls = 'rounded-2xl border border-gold-light/80 bg-white/40 px-5 py-5'
const fmt = (n) => '₮' + Number(n || 0).toLocaleString('mn-MN')

function GoldButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`relative px-8 py-3 font-cormorant text-base tracking-widest uppercase text-ink font-medium rounded-sm disabled:opacity-60 ${className}`}
      style={{ background: 'linear-gradient(135deg, #F4EBD3, #C9A961, #8A6E2F)' }}
    >
      {children}
    </button>
  )
}

/* ─── Нэвтрэх / бүртгүүлэх ─── */
function AuthForms({ onDone }) {
  const [mode, setMode] = useState('register')
  const [f, setF] = useState({ name: '', phone: '', password: '', email: '', marketingConsent: true })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setErr('') }

  async function submit(e) {
    e.preventDefault()
    if (!/^\d{8}$/.test(f.phone)) return setErr('8 оронтой утасны дугаар оруулна уу')
    if (f.password.length < 6) return setErr('Нууц үг дор хаяж 6 тэмдэгт байна')
    setBusy(true)
    try {
      onDone(mode === 'register' ? await registerCustomer(f) : await loginCustomer(f.phone, f.password))
    } catch (x) {
      setErr(x.message)
      if (x.status === 409) setMode('login')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-md mx-auto">
      <div className={`${cardCls} mb-6`} style={{ background: 'linear-gradient(160deg, #FEFCF7, #F4EBD3)' }}>
        <p className="font-cormorant text-lg text-ink/75 leading-relaxed">
          🗓 Хайртай хүмүүсийнхээ төрсөн өдөр, ойн баярыг тэмдэглээд орхи —
          баяр болохоос <b>7 хоногийн өмнө</b> бид SMS-ээр сануулж, урьдчилсан захиалгад{' '}
          <b style={{ color: '#B4383F' }}>20% хямдрал</b> санал болгоно.
        </p>
      </div>

      <div className="flex mb-5 border-b border-gold-light/80">
        {[['register', 'Бүртгүүлэх'], ['login', 'Нэвтрэх']].map(([m, l]) => (
          <button
            key={m}
            onClick={() => { setMode(m); setErr('') }}
            className={`flex-1 pb-3 font-cormorant tracking-widest uppercase text-sm ${mode === m ? 'text-ink border-b-2 border-gold-mid' : 'text-ink/40'}`}
          >
            {l}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4">
        {mode === 'register' && (
          <div>
            <label className={labelCls}>Таны нэр</label>
            <input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={60} placeholder="Нэр" />
          </div>
        )}
        <div>
          <label className={labelCls}>Утасны дугаар</label>
          <input className={inputCls} type="tel" inputMode="numeric" maxLength={8} value={f.phone}
            onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))} placeholder="8 оронтой дугаар" autoComplete="username" />
        </div>
        <div>
          <label className={labelCls}>Нууц үг</label>
          <input className={inputCls} type="password" value={f.password} onChange={(e) => set('password', e.target.value)}
            placeholder="Дор хаяж 6 тэмдэгт" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
        </div>
        {mode === 'register' && (
          <>
            <div>
              <label className={labelCls}>Имэйл (заавал биш)</label>
              <input className={inputCls} type="email" value={f.email} onChange={(e) => set('email', e.target.value)} maxLength={120} placeholder="name@example.com" />
            </div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={f.marketingConsent} onChange={(e) => set('marketingConsent', e.target.checked)} className="mt-1 accent-[#C9A961]" />
              <span className="font-cormorant text-base text-ink/70">
                Баярын сануулга, хямдралын саналыг SMS-ээр авахыг зөвшөөрч байна
                <span className="block text-sm text-ink/40">Хэзээ ч тохиргооноосоо унтрааж болно. <Link to="/privacy" className="underline">Нууцлалын бодлого</Link></span>
              </span>
            </label>
          </>
        )}
        {err && <p className="font-cormorant text-base text-red-500">⚠ {err}</p>}
        <GoldButton type="submit" disabled={busy} className="mt-2">
          {busy ? 'Түр хүлээнэ үү…' : mode === 'register' ? 'Бүртгүүлэх' : 'Нэвтрэх'}
        </GoldButton>
        {mode === 'login' && (
          <p className="font-cormorant text-sm text-ink/45 text-center">
            Нууц үгээ мартсан бол <a href="tel:88444310" className="underline">8844 4310</a> дугаарт залгаарай —
            түр нууц үг үүсгэж өгнө.
          </p>
        )}
      </form>
    </div>
  )
}

/* ─── Сарын календарь ─── */
function MonthCalendar({ occasions, today, onPickDay }) {
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) }))
  const { y, m } = cursor
  const first = new Date(Date.UTC(y, m - 1, 1))
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const lead = (first.getUTCDay() + 6) % 7 // Даваа гарагаас эхэлнэ
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]

  const onDay = (d) => occasions.filter((o) => o.month === m && o.day === d && (!o.year || o.year === y))
  const move = (n) => setCursor(({ y, m }) => {
    const t = m + n
    return t < 1 ? { y: y - 1, m: 12 } : t > 12 ? { y: y + 1, m: 1 } : { y, m: t }
  })

  return (
    <div className={cardCls}>
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => move(-1)} className="px-3 py-1 text-gold-dark text-xl" aria-label="Өмнөх сар">‹</button>
        <p className="font-playfair italic text-xl text-ink">{y} оны {MONTHS[m - 1]}</p>
        <button onClick={() => move(1)} className="px-3 py-1 text-gold-dark text-xl" aria-label="Дараах сар">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'].map((d) => (
          <div key={d} className="font-cormorant text-xs uppercase tracking-widest text-ink/35 pb-1">{d}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} />
          const ymd = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
          const items = onDay(d)
          const isToday = ymd === today
          return (
            <button
              key={ymd}
              onClick={() => onPickDay(m, d, items)}
              title={items.map(occasionLabel).join(', ')}
              className={`aspect-square rounded-lg flex flex-col items-center justify-center font-cormorant text-sm transition-colors
                ${items.length ? 'bg-gold-light/50 border border-gold-mid/50 text-ink font-medium' : 'hover:bg-gold-light/25 text-ink/70'}
                ${isToday ? 'ring-1 ring-gold-dark' : ''}`}
            >
              <span>{d}</span>
              {items.length > 0 && (
                <span className="text-[11px] leading-none">{items.slice(0, 2).map((o) => findOccasionType(o.type)?.emoji || '🌸').join('')}</span>
              )}
            </button>
          )
        })}
      </div>
      <p className="font-cormorant text-xs text-ink/40 mt-3">Өдөр дээр дарж баяр нэмнэ үү</p>
    </div>
  )
}

/* ─── Баяр нэмэх / засах ─── */
const emptyForm = { type: 'birthday', relation: '', recipientName: '', month: '', day: '', oneOff: false, note: '', remind: true }

function OccasionForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setErr('') }

  function pickType(t) {
    const fixed = findOccasionType(t)?.fixed
    setF((x) => ({ ...x, type: t, ...(fixed ? { month: fixed[0], day: fixed[1] } : {}) }))
  }

  async function submit(e) {
    e.preventDefault()
    if (!f.month || !f.day) return setErr('Сар, өдрөө сонгоно уу')
    setBusy(true)
    try {
      await onSave({
        type: f.type, relation: f.relation, recipientName: f.recipientName, note: f.note, remind: f.remind,
        month: Number(f.month), day: Number(f.day), year: f.oneOff ? Number(ubToday().slice(0, 4)) : null,
      })
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  const days = f.month ? new Date(Date.UTC(2024, Number(f.month), 0)).getUTCDate() : 31

  return (
    <form onSubmit={submit} className={`${cardCls} flex flex-col gap-4`}>
      <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40">{initial._id ? 'Баяр засах' : 'Шинэ баяр нэмэх'}</p>
      <div className="flex flex-wrap gap-2">
        {OCCASION_TYPES.map((t) => (
          <button key={t.id} type="button" onClick={() => pickType(t.id)}
            className={`px-3 py-1.5 rounded-full border font-cormorant text-sm ${f.type === t.id ? 'border-gold-mid bg-gold-light/50 text-ink' : 'border-gold-light/80 text-ink/60'}`}>
            {t.emoji} {t.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Хэн бэ (таны хэн)</label>
          <input className={inputCls} value={f.relation} onChange={(e) => set('relation', e.target.value)} maxLength={60} placeholder="Ээж, Эхнэр, Найз…" />
        </div>
        <div>
          <label className={labelCls}>Нэр (заавал биш)</label>
          <input className={inputCls} value={f.recipientName} onChange={(e) => set('recipientName', e.target.value)} maxLength={60} placeholder="Сараа" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Сар</label>
          <select className={inputCls} value={f.month} onChange={(e) => set('month', e.target.value)}>
            <option value="">—</option>
            {MONTHS.map((l, i) => <option key={l} value={i + 1}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Өдөр</label>
          <select className={inputCls} value={f.day} onChange={(e) => set('day', e.target.value)}>
            <option value="">—</option>
            {Array.from({ length: days }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-3 cursor-pointer font-cormorant text-base text-ink/70">
        <input type="checkbox" checked={f.oneOff} onChange={(e) => set('oneOff', e.target.checked)} className="accent-[#C9A961]" />
        Зөвхөн энэ жил (жил бүр давтагдахгүй)
      </label>
      <label className="flex items-center gap-3 cursor-pointer font-cormorant text-base text-ink/70">
        <input type="checkbox" checked={f.remind} onChange={(e) => set('remind', e.target.checked)} className="accent-[#C9A961]" />
        7 хоногийн өмнө SMS-ээр сануулах
      </label>
      <div>
        <label className={labelCls}>Тэмдэглэл (заавал биш)</label>
        <input className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} maxLength={300} placeholder="Цагаан сарнай дуртай гэх мэт" />
      </div>
      {err && <p className="font-cormorant text-base text-red-500">⚠ {err}</p>}
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onCancel} className="font-cormorant text-sm tracking-widest uppercase text-ink/40">Болих</button>
        <GoldButton type="submit" disabled={busy}>{busy ? 'Хадгалж байна…' : 'Хадгалах'}</GoldButton>
      </div>
    </form>
  )
}

/* ─── Нэвтэрсэн хэрэглэгчийн самбар ─── */
function Dashboard({ me, setMe, onLogout }) {
  const today = ubToday()
  const [occasions, setOccasions] = useState([])
  const [orders, setOrders] = useState([])
  const [coupons, setCoupons] = useState([])
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)

  const reload = () => fetchOccasions().then(setOccasions)
  useEffect(() => {
    Promise.all([fetchOccasions(), fetchMyOrders(), fetchMyCoupons()])
      .then(([o, ord, c]) => { setOccasions(o); setOrders(ord); setCoupons(c) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const upcoming = useMemo(() => occasions.filter((o) => o.nextDate), [occasions])

  async function save(payload) {
    if (form._id) await updateOccasion(form._id, payload)
    else await createOccasion(payload)
    setForm(null)
    await reload()
  }
  async function remove(o) {
    if (!window.confirm(`"${occasionLabel(o)}"-г устгах уу?`)) return
    await deleteOccasion(o._id)
    await reload()
  }
  function edit(o) {
    setForm({ ...emptyForm, ...o, oneOff: !!o.year })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function pickDay(month, day, items) {
    if (items.length === 1) return edit(items[0])
    setForm({ ...emptyForm, month, day })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  async function toggleConsent() {
    setMe(await updateMe({ marketingConsent: !me.marketingConsent }))
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-cormorant text-lg text-ink/70">Сайн байна уу, <span className="text-gold-dark font-medium">{me.name || me.phone}</span></p>
        <button onClick={onLogout} className="font-cormorant text-sm tracking-widest uppercase text-ink/40 hover:text-ink/70">Гарах</button>
      </div>

      {!me.marketingConsent && (
        <div className="rounded-xl px-4 py-3 font-cormorant text-base flex items-center justify-between gap-3"
          style={{ background: 'rgba(201,169,97,0.12)', border: '1px solid rgba(201,169,97,0.5)' }}>
          <span className="text-ink/70">SMS сануулга унтраалттай байна — баярын өмнө бид танд мэдэгдэхгүй.</span>
          <button onClick={toggleConsent} className="text-gold-dark underline whitespace-nowrap">Асаах</button>
        </div>
      )}

      {coupons.map((c) => (
        <div key={c.code} className="rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3"
          style={{ background: 'rgba(180,56,63,0.07)', border: '1px solid rgba(180,56,63,0.3)' }}>
          <div>
            <p className="font-cormorant text-base" style={{ color: '#8E2A35' }}>🎁 {c.occasionTitle} — {shortDate(c.occasionDate)}</p>
            <p className="font-playfair text-xl" style={{ color: '#B4383F' }}>{c.percent}% хямдрал · <span className="font-mono">{c.code}</span></p>
            <p className="font-cormorant text-xs text-ink/45">{shortDate(c.occasionDate)} хүртэл хүчинтэй, нэг удаа</p>
          </div>
          <Link to={c.suggestedBouquet ? `/r/${c.code}` : '/build'} className="font-cormorant text-sm tracking-widest uppercase text-gold-dark underline">
            Захиалах →
          </Link>
        </div>
      ))}

      {form ? (
        <OccasionForm key={form._id || `${form.month}-${form.day}`} initial={form} onSave={save} onCancel={() => setForm(null)} />
      ) : (
        <div className="flex justify-center">
          <GoldButton onClick={() => setForm({ ...emptyForm })}>+ Баяр нэмэх</GoldButton>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <MonthCalendar occasions={occasions} today={today} onPickDay={pickDay} />

        <div className={cardCls}>
          <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-3">Ойрын баярууд</p>
          {loading && <p className="font-cormorant text-ink/40">Ачаалж байна…</p>}
          {!loading && !upcoming.length && (
            <p className="font-cormorant text-base text-ink/50">
              Одоогоор баяр алга. Төрсөн өдөр, ойн баяраа нэмбэл бид 7 хоногийн өмнө сануулна.
            </p>
          )}
          <ul className="flex flex-col divide-y divide-gold-light/60">
            {upcoming.map((o) => {
              const n = daysUntil(o.nextDate, today)
              return (
                <li key={o._id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-cormorant text-base text-ink">
                      {findOccasionType(o.type)?.emoji} {occasionLabel(o)}
                      {o.recipientName && o.relation && <span className="text-ink/45"> · {o.recipientName}</span>}
                    </p>
                    <p className="font-cormorant text-sm text-ink/50">
                      {shortDate(o.nextDate)} · {n === 0 ? 'өнөөдөр' : `${n} хоногийн дараа`}
                      {!o.remind && ' · сануулахгүй'}
                      {o.source === 'order' && ' · захиалгаас'}
                    </p>
                  </div>
                  <div className="flex gap-3 shrink-0 font-cormorant text-sm">
                    <button onClick={() => edit(o)} className="text-gold-dark">Засах</button>
                    <button onClick={() => remove(o)} className="text-ink/35 hover:text-red-500">Устгах</button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      <div className={cardCls}>
        <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-3">Миний захиалгууд</p>
        {!orders.length && <p className="font-cormorant text-base text-ink/50">Нэвтэрсэн үедээ хийсэн захиалга энд харагдана.</p>}
        <ul className="flex flex-col divide-y divide-gold-light/60">
          {orders.map((o) => (
            <li key={o._id} className="py-3 flex items-center justify-between gap-3 font-cormorant">
              <div className="min-w-0">
                <p className="text-base text-ink truncate">
                  {(o.flowers || []).map((f) => `${f.name}${f.qty > 1 ? ` ×${f.qty}` : ''}`).join(', ') || 'Баглаа'}
                </p>
                <p className="text-sm text-ink/50">
                  {new Date(o.createdAt).toLocaleDateString('mn-MN')}
                  {o.delivery?.recipientName && ` · ${o.delivery.recipientName}-д`}
                  {o.occasion?.type && ` · ${findOccasionType(o.occasion.type)?.label}`}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-base text-ink">{fmt(o.totalPrice)}</p>
                <p className="text-xs text-ink/45">{getStatus(o.status).label}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className={`${cardCls} flex items-center justify-between gap-3`}>
        <span className="font-cormorant text-base text-ink/70">Баярын SMS сануулга, санал авах</span>
        <button onClick={toggleConsent}
          className={`w-12 h-7 rounded-full relative transition-colors ${me.marketingConsent ? 'bg-gold-mid' : 'bg-ink/15'}`}
          aria-label="SMS сануулга">
          <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${me.marketingConsent ? 'left-6' : 'left-1'}`} />
        </button>
      </div>

      <DeleteAccount onDeleted={onLogout} />
    </div>
  )
}

/* ─── Бүртгэл устгах ─── */
function DeleteAccount({ onDeleted }) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!window.confirm('Бүртгэл, календарь, хямдралын кодууд бүрмөсөн устна. Итгэлтэй байна уу?')) return
    setBusy(true); setErr('')
    try {
      await deleteMyAccount(password)
      onDeleted()
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="self-center font-cormorant text-sm text-ink/35 hover:text-red-500 underline">
        Бүртгэлээ устгах
      </button>
    )
  }
  return (
    <form onSubmit={submit} className={cardCls} style={{ borderColor: 'rgba(220,38,38,0.35)' }}>
      <p className="font-cormorant text-base text-ink/70 mb-3">
        Таны бүртгэл, тэмдэглэсэн баярууд, ашиглаагүй хямдралын кодууд бүрмөсөн устна.
        Өмнөх захиалгын баримт нягтлан бодох бүртгэлд үлдэнэ.
      </p>
      <label className={labelCls}>Баталгаажуулахын тулд нууц үгээ оруулна уу</label>
      <input className={inputCls} type="password" value={password} onChange={(e) => { setPassword(e.target.value); setErr('') }} autoComplete="current-password" />
      {err && <p className="font-cormorant text-base text-red-500 mt-2">⚠ {err}</p>}
      <div className="flex gap-4 mt-4 items-center">
        <button type="submit" disabled={busy || !password} className="font-cormorant px-4 py-2 rounded-lg bg-red-600 text-white disabled:opacity-50">
          {busy ? 'Устгаж байна…' : 'Бүрмөсөн устгах'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="font-cormorant text-ink/50 underline">Болих</button>
      </div>
    </form>
  )
}

export default function Account() {
  const [me, setMe] = useState(null)
  const [checking, setChecking] = useState(() => !!getCustomerToken())

  useEffect(() => {
    if (!getCustomerToken()) return
    fetchMe().then(setMe).catch(() => logoutCustomer()).finally(() => setChecking(false))
  }, [])

  return (
    <div className="min-h-screen bg-cream pt-24 pb-20 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <p className="font-cormorant tracking-[0.4em] text-xs uppercase text-gold-dark/60 mb-2">Tsetsegly</p>
          <h1 className="font-playfair italic text-4xl md:text-5xl text-ink">Миний календарь</h1>
          <div className="w-16 h-px mx-auto mt-4" style={{ background: 'linear-gradient(90deg, transparent, #C9A961, transparent)' }} />
        </div>
        {checking ? (
          <p className="text-center font-cormorant text-ink/40">Ачаалж байна…</p>
        ) : me ? (
          <Dashboard me={me} setMe={setMe} onLogout={() => { logoutCustomer(); setMe(null) }} />
        ) : (
          <AuthForms onDone={setMe} />
        )}
      </div>
    </div>
  )
}
