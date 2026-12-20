import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  fetchAdminCustomers, fetchAdminCustomer, fetchUpcomingOccasions, fetchReminders, runReminders,
  updateAdminCustomer, resetCustomerPassword, deleteAdminCustomer,
  getToken, AuthError,
} from '../../lib/api'
import { getStatus, formatTugrik, formatDate } from '../../lib/orderStatus'
import { occasionLabel, shortDate, daysUntil } from '../../lib/occasions'
import { ubToday } from '../../lib/promo'

const card = { background: 'linear-gradient(160deg, #2A2A2A, #1A1A1A)' }
const inputCls = 'w-full rounded-lg border border-gold-mid/20 bg-black/40 text-cream font-cormorant text-base px-3 py-2 focus:outline-none focus:border-gold-mid placeholder-cream/25'
const TABS = [
  { key: 'customers', label: '👥 Хэрэглэгчид' },
  { key: 'upcoming', label: '📅 Ойрын баярууд' },
  { key: 'reminders', label: '📨 Сануулга' },
]

function Stat({ label, value, accent = '#F5EFE0' }) {
  return (
    <div className="rounded-2xl border border-gold-mid/15 p-4" style={card}>
      <p className="font-cormorant text-sm text-cream/45">{label}</p>
      <p className="font-playfair text-2xl mt-1" style={{ color: accent }}>{value}</p>
    </div>
  )
}

function Pill({ children, color = '#C9A961' }) {
  return (
    <span className="inline-block font-cormorant text-xs px-2 py-0.5 rounded-full border"
      style={{ color, borderColor: `${color}55`, background: `${color}14` }}>
      {children}
    </span>
  )
}

function whenLabel(date) {
  const d = daysUntil(date, ubToday())
  if (d === 0) return 'өнөөдөр'
  if (d === 1) return 'маргааш'
  return `${d} хоногийн дараа`
}

/* ── Бүртгэл засах, нууц үг шинэчлэх, устгах ── */
function ManageCustomer({ phone, customer, onAuthError, onChanged, onDeleted }) {
  const [edit, setEdit] = useState(null)
  const [tempPw, setTempPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function run(fn) {
    setBusy(true); setErr('')
    try { await fn() } catch (e) {
      if (e instanceof AuthError) onAuthError()
      else setErr(e.message)
    } finally { setBusy(false) }
  }
  const save = () => run(async () => { await updateAdminCustomer(phone, edit); setEdit(null); onChanged() })
  const reset = () => {
    if (!window.confirm(`${phone}-ийн нууц үгийг шинэчлэх үү? Хуучин нууц үг ажиллахгүй болно.`)) return
    run(async () => { const r = await resetCustomerPassword(phone); setTempPw(r.password) })
  }
  const remove = () => {
    if (!window.confirm(`${phone}-ийн бүртгэл, баярууд, кодуудыг бүрмөсөн устгах уу? Захиалгын түүх үлдэнэ.`)) return
    run(async () => { await deleteAdminCustomer(phone); onDeleted() })
  }

  return (
    <section className="rounded-xl border border-gold-mid/15 p-4">
      {edit ? (
        <div className="grid sm:grid-cols-2 gap-3">
          <input className={inputCls} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Нэр" />
          <input className={inputCls} value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} placeholder="Имэйл" />
          <label className="flex items-center gap-2 text-cream/70 sm:col-span-2">
            <input type="checkbox" checked={edit.marketingConsent} onChange={(e) => setEdit({ ...edit, marketingConsent: e.target.checked })} />
            SMS сануулга авахыг зөвшөөрсөн
          </label>
          <div className="flex gap-3 sm:col-span-2">
            <button disabled={busy} onClick={save} className="px-4 py-1.5 rounded-lg border border-gold-mid/50 text-gold-light disabled:opacity-50">Хадгалах</button>
            <button onClick={() => setEdit(null)} className="text-cream/50 underline">Болих</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setEdit({ name: customer.name || '', email: customer.email || '', marketingConsent: !!customer.marketingConsent })}
            className="px-3 py-1.5 rounded-lg border border-gold-mid/25 text-cream/75 hover:border-gold-mid">✏️ Засах</button>
          <button disabled={busy} onClick={reset}
            className="px-3 py-1.5 rounded-lg border border-gold-mid/25 text-cream/75 hover:border-gold-mid disabled:opacity-50">🔑 Нууц үг шинэчлэх</button>
          <button disabled={busy} onClick={remove}
            className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-300 hover:border-red-400 disabled:opacity-50">🗑 Бүртгэл устгах</button>
        </div>
      )}
      {tempPw && (
        <p className="mt-3 text-cream/80">
          Түр нууц үг: <span className="font-mono text-xl text-gold-light tracking-widest">{tempPw}</span>
          <span className="block text-sm text-cream/45">Хэрэглэгчид утсаар хэлж өгөөд, нэвтэрсний дараа солихыг зөвлөөрэй. Энэ кодыг дахин харах боломжгүй.</span>
        </p>
      )}
      {err && <p className="mt-2 text-red-400">{err}</p>}
    </section>
  )
}

/* ── Хэрэглэгчийн дэлгэрэнгүй ── */
function CustomerDetail({ phone, onClose, onAuthError, onChanged }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    fetchAdminCustomer(phone).then(setData).catch((e) => {
      if (e instanceof AuthError) onAuthError()
      else setErr(e.message)
    })
  }, [phone, onAuthError, version])

  const changed = () => { setVersion((v) => v + 1); onChanged() }

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto p-4 bg-black/70" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl border border-gold-mid/25 p-5 my-8" style={card} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="font-playfair text-xl text-cream">{data?.customer?.name || 'Хэрэглэгч'}</p>
            <a href={`tel:${phone}`} className="font-cormorant text-gold-light">📱 {phone}</a>
          </div>
          <button onClick={onClose} className="text-cream/50 hover:text-cream text-2xl leading-none">×</button>
        </div>
        {err && <p className="text-red-400 font-cormorant">{err}</p>}
        {!data && !err && <p className="font-cormorant text-cream/40">Ачаалж байна…</p>}
        {data && (
          <div className="space-y-5 font-cormorant">
            <div className="flex flex-wrap gap-2">
              {data.customer ? <Pill color="#22C55E">Бүртгэлтэй · {formatDate(data.customer.createdAt).slice(0, 10)}</Pill> : <Pill color="#9CA3AF">Бүртгэлгүй (зочин)</Pill>}
              {data.customer && (data.customer.marketingConsent
                ? <Pill color="#3B82F6">SMS зөвшөөрсөн</Pill>
                : <Pill color="#EF4444">SMS зөвшөөрөөгүй</Pill>)}
              {data.customer?.email && <Pill>{data.customer.email}</Pill>}
            </div>

            {data.customer && (
              <ManageCustomer phone={phone} customer={data.customer} onAuthError={onAuthError}
                onChanged={changed} onDeleted={() => { onChanged(); onClose() }} />
            )}

            <section>
              <h3 className="text-sm tracking-widest uppercase text-cream/40 mb-2">Баярууд ({data.occasions.length})</h3>
              {data.occasions.length === 0 && <p className="text-cream/35">Тэмдэглэсэн баяр алга</p>}
              <ul className="space-y-1.5">
                {data.occasions.map((o) => (
                  <li key={o._id} className="flex justify-between gap-3 text-cream/85">
                    <span>{o.displayTitle}{o.relation ? ` · ${o.relation}` : ''} {o.source === 'order' && <Pill color="#A78BFA">захиалгаас</Pill>}</span>
                    <span className="text-cream/50 whitespace-nowrap">{o.nextDate ? shortDate(o.nextDate) : 'өнгөрсөн'}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="text-sm tracking-widest uppercase text-cream/40 mb-2">Захиалгууд ({data.orders.length})</h3>
              {data.orders.length === 0 && <p className="text-cream/35">Захиалга алга</p>}
              <ul className="space-y-1.5">
                {data.orders.map((o) => {
                  const st = getStatus(o.status)
                  return (
                    <li key={o._id} className="flex flex-wrap justify-between gap-2 text-cream/85">
                      <span>
                        {formatDate(o.createdAt).slice(0, 10)}
                        {o.occasion?.type && ` · ${occasionLabel({ type: o.occasion.type })}`}
                        {o.occasion?.relation && ` (${o.occasion.relation})`}
                        {o.couponCode && <> · <Pill color="#22C55E">{o.couponCode}</Pill></>}
                      </span>
                      <span className="whitespace-nowrap">
                        {formatTugrik(o.totalPrice)} · <span style={{ color: st.color }}>{st.label}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>

            {data.coupons.length > 0 && (
              <section>
                <h3 className="text-sm tracking-widest uppercase text-cream/40 mb-2">Хөнгөлөлтийн кодууд</h3>
                <ul className="space-y-1.5">
                  {data.coupons.map((c) => (
                    <li key={c._id} className="flex justify-between gap-3 text-cream/85">
                      <span>{c.code} · {c.occasionTitle}</span>
                      <span className="text-cream/50">{c.usedAt ? '✅ ашигласан' : new Date(c.expiresAt) < new Date() ? 'хугацаа дууссан' : 'хүлээгдэж буй'}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* Хэрэглэгчдийн жагсаалтыг Excel-д нээгдэх CSV болгож татна */
function downloadCsv(rows) {
  const cols = [
    ['Нэр', (r) => r.name], ['Утас', (r) => r.phone], ['Имэйл', (r) => r.email],
    ['Бүртгэлтэй', (r) => (r.registered ? 'Тийм' : 'Үгүй')],
    ['SMS зөвшөөрсөн', (r) => (r.registered ? (r.marketingConsent ? 'Тийм' : 'Үгүй') : '')],
    ['Захиалга', (r) => r.orders], ['Төлөгдсөн захиалга', (r) => r.paidOrders], ['Зарцуулсан (₮)', (r) => r.spent],
    ['Баяр', (r) => (r.registered ? r.occasions : '')],
    ['Сүүлийн захиалга', (r) => (r.lastOrderAt ? formatDate(r.lastOrderAt).slice(0, 10) : '')],
    ['Бүртгүүлсэн', (r) => (r.registeredAt ? formatDate(r.registeredAt).slice(0, 10) : '')],
  ]
  const esc = (v) => {
    let t = String(v ?? '')
    if (/^[=+\-@]/.test(t)) t = `'${t}` // Excel томьёо болж ажиллахаас сэргийлнэ
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
  }
  const lines = [cols.map((c) => c[0]), ...rows.map((r) => cols.map((c) => c[1](r)))].map((l) => l.map(esc).join(','))
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `tsetsegly-hereglegchid-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

/* ── Хэрэглэгчдийн жагсаалт ── */
function CustomersTab({ onAuthError }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    fetchAdminCustomers().then(setData).catch((e) => {
      if (e instanceof AuthError) onAuthError()
      else setErr(e.message)
    })
  }, [onAuthError, version])

  const list = useMemo(() => {
    if (!data) return []
    const s = q.trim().toLowerCase()
    return data.customers.filter((c) => {
      if (filter === 'registered' && !c.registered) return false
      if (filter === 'repeat' && c.orders < 2) return false
      if (!s) return true
      return (c.phone || '').includes(s) || (c.name || '').toLowerCase().includes(s)
    })
  }, [data, q, filter])

  if (err) return <p className="text-red-400 font-cormorant">{err}</p>
  if (!data) return <p className="font-cormorant text-cream/40">Ачаалж байна…</p>
  const s = data.summary

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <Stat label="Нийт хэрэглэгч" value={s.total} />
        <Stat label="Бүртгэлтэй" value={s.registered} accent="#22C55E" />
        <Stat label="SMS зөвшөөрсөн" value={s.consent} accent="#3B82F6" />
        <Stat label="Давтан захиалсан" value={s.repeat} accent="#EAB308" />
        <Stat label="Төлөгдсөн орлого" value={formatTugrik(s.revenue)} accent="#C9A961" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input className={inputCls} placeholder="Нэр эсвэл утсаар хайх…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={() => downloadCsv(list)}
          className="font-cormorant whitespace-nowrap px-4 py-2 rounded-lg border border-gold-mid/30 text-cream/80 hover:border-gold-mid">
          ⬇ Excel татах
        </button>
        <select className={`${inputCls} sm:w-56`} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all" style={{ background: '#1A1A1A' }}>Бүгд</option>
          <option value="registered" style={{ background: '#1A1A1A' }}>Зөвхөн бүртгэлтэй</option>
          <option value="repeat" style={{ background: '#1A1A1A' }}>Давтан захиалсан</option>
        </select>
      </div>

      <div className="rounded-2xl border border-gold-mid/15 overflow-x-auto" style={card}>
        <table className="w-full font-cormorant text-left">
          <thead className="text-cream/40 text-sm">
            <tr>
              <th className="px-4 py-3 font-normal">Хэрэглэгч</th>
              <th className="px-4 py-3 font-normal">Захиалга</th>
              <th className="px-4 py-3 font-normal">Зарцуулсан</th>
              <th className="px-4 py-3 font-normal">Баяр</th>
              <th className="px-4 py-3 font-normal">Сүүлд</th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.phone} onClick={() => setOpen(c.phone)}
                className="border-t border-gold-mid/10 cursor-pointer hover:bg-white/5 text-cream/85">
                <td className="px-4 py-3">
                  <div>{c.name || '—'} {c.registered && <Pill color="#22C55E">бүртгэлтэй</Pill>}</div>
                  <div className="text-sm text-cream/45">{c.phone}</div>
                </td>
                <td className="px-4 py-3">{c.orders}</td>
                <td className="px-4 py-3 whitespace-nowrap">{formatTugrik(c.spent)}</td>
                <td className="px-4 py-3">{c.registered ? c.occasions : '—'}</td>
                <td className="px-4 py-3 text-sm text-cream/50 whitespace-nowrap">{formatDate(c.lastOrderAt || c.registeredAt).slice(0, 10)}</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-cream/35">Хэрэглэгч олдсонгүй</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {open && <CustomerDetail phone={open} onClose={() => setOpen(null)} onAuthError={onAuthError} onChanged={() => setVersion((v) => v + 1)} />}
    </>
  )
}

/* ── Ойрын баярууд ── */
function UpcomingTab({ onAuthError }) {
  const [days, setDays] = useState(30)
  const [list, setList] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    fetchUpcomingOccasions(days).then(setList).catch((e) => {
      if (e instanceof AuthError) onAuthError()
      else setErr(e.message)
    })
  }, [days, onAuthError])

  return (
    <>
      <div className="flex items-center gap-3 mb-4 font-cormorant text-cream/60">
        <span>Дараагийн</span>
        {[7, 14, 30, 90].map((d) => (
          <button key={d} onClick={() => { if (d !== days) { setList(null); setDays(d) } }}
            className={`px-3 py-1 rounded-full border ${days === d ? 'border-gold-mid text-gold-light' : 'border-gold-mid/20 hover:border-gold-mid/50'}`}>
            {d} хоног
          </button>
        ))}
      </div>
      {err && <p className="text-red-400 font-cormorant">{err}</p>}
      {!list && !err && <p className="font-cormorant text-cream/40">Ачаалж байна…</p>}
      {list && list.length === 0 && <p className="font-cormorant text-cream/40">Энэ хугацаанд тэмдэглэсэн баяр алга.</p>}
      {list && list.length > 0 && (
        <ul className="space-y-2">
          {list.map((o) => (
            <li key={o.id} className="rounded-xl border border-gold-mid/15 p-4 flex flex-wrap items-center justify-between gap-3 font-cormorant" style={card}>
              <div>
                <p className="text-cream text-lg">{o.title}{o.relation ? ` · ${o.relation}` : ''}</p>
                <p className="text-sm text-cream/50">
                  {o.customer.name} · <a href={`tel:${o.customer.phone}`} className="hover:text-cream">{o.customer.phone}</a>
                </p>
              </div>
              <div className="text-right">
                <p className="text-gold-light">{shortDate(o.nextDate)} · {whenLabel(o.nextDate)}</p>
                <div className="flex gap-1.5 justify-end mt-1">
                  {o.reminded && <Pill color="#22C55E">сануулсан</Pill>}
                  {!o.remind && <Pill color="#9CA3AF">сануулга унтраасан</Pill>}
                  {!o.customer.consent && <Pill color="#EF4444">SMS зөвшөөрөөгүй</Pill>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/* ── Сануулгын түүх ── */
function RemindersTab({ onAuthError }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)

  const load = useCallback(() => {
    fetchReminders().then(setData).catch((e) => {
      if (e instanceof AuthError) onAuthError()
      else setErr(e.message)
    })
  }, [onAuthError])
  useEffect(load, [load])

  async function run(dry) {
    if (!dry && !window.confirm('7 хоногийн дараах баяртай хэрэглэгчдэд одоо сануулга илгээх үү?')) return
    setBusy(true); setErr('')
    try {
      const r = await runReminders(dry)
      setPreview({ ...r, dry })
      if (!dry) load()
    } catch (e) {
      if (e instanceof AuthError) onAuthError()
      else setErr(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (!data && !err) return <p className="font-cormorant text-cream/40">Ачаалж байна…</p>

  return (
    <>
      {data && (
        <div className={`rounded-2xl border p-4 mb-5 font-cormorant ${data.smsConfigured ? 'border-green-500/30' : 'border-yellow-500/30'}`} style={card}>
          {data.smsConfigured
            ? <p className="text-green-400">✅ SMS холбогдсон. Өдөр бүр 10:00 цагт 7 хоногийн дараах баяртай хэрэглэгчдэд SMS автоматаар явна.</p>
            : <p className="text-yellow-300">⚠ SMS үйлчилгээ холбогдоогүй байна. Сануулга бүр таны Telegram руу ирнэ, та хэрэглэгч рүү гараар илгээнэ.</p>}
        </div>
      )}

      {data && (
        <div className="grid grid-cols-3 gap-3 mb-5">
          <Stat label="Илгээсэн код" value={data.stats.sent} />
          <Stat label="Ашигласан" value={data.stats.used} accent="#22C55E" />
          <Stat label="Кодоор орсон орлого" value={formatTugrik(data.stats.revenue)} accent="#C9A961" />
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-5">
        <button disabled={busy} onClick={() => run(true)}
          className="font-cormorant px-4 py-2 rounded-lg border border-gold-mid/30 text-cream/80 hover:border-gold-mid disabled:opacity-50">
          👀 Өнөөдөр хэнд явахыг харах
        </button>
        <button disabled={busy} onClick={() => run(false)}
          className="font-cormorant px-4 py-2 rounded-lg bg-gold-mid/20 border border-gold-mid/50 text-gold-light hover:bg-gold-mid/30 disabled:opacity-50">
          📨 Одоо илгээх
        </button>
      </div>
      {err && <p className="text-red-400 font-cormorant mb-4">{err}</p>}

      {preview && (
        <div className="rounded-2xl border border-gold-mid/20 p-4 mb-6 font-cormorant" style={card}>
          <p className="text-cream mb-2">
            {preview.dry ? 'Урьдчилж харах' : 'Илгээлээ'} · {shortDate(preview.target)}-ний баяр · {preview.count} хэрэглэгч
          </p>
          {preview.count === 0 && <p className="text-cream/45">Өнөөдөр илгээх сануулга алга.</p>}
          <ul className="space-y-2">
            {preview.results.map((r, i) => (
              <li key={i} className="text-sm text-cream/75 border-t border-gold-mid/10 pt-2">
                <span className="text-cream">{r.name} · {r.phone}</span>
                <p className="text-cream/55 break-words">{r.message}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && (
        <div className="rounded-2xl border border-gold-mid/15 overflow-x-auto" style={card}>
          <table className="w-full font-cormorant text-left text-sm">
            <thead className="text-cream/40">
              <tr>
                <th className="px-4 py-3 font-normal">Огноо</th>
                <th className="px-4 py-3 font-normal">Хэрэглэгч</th>
                <th className="px-4 py-3 font-normal">Баяр</th>
                <th className="px-4 py-3 font-normal">Код</th>
                <th className="px-4 py-3 font-normal">Төлөв</th>
              </tr>
            </thead>
            <tbody>
              {data.reminders.map((c) => (
                <tr key={c._id} className="border-t border-gold-mid/10 text-cream/80">
                  <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(c.createdAt).slice(0, 10)}</td>
                  <td className="px-4 py-2.5">{c.customer?.name || '—'}<div className="text-cream/45">{c.customer?.phone}</div></td>
                  <td className="px-4 py-2.5">{c.occasionTitle}</td>
                  <td className="px-4 py-2.5">{c.code}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {c.usedAt ? <Pill color="#22C55E">ашигласан</Pill>
                      : c.sentVia === 'sms' ? <Pill color="#3B82F6">SMS явсан</Pill>
                        : <Pill color="#EAB308">гараар илгээх</Pill>}
                  </td>
                </tr>
              ))}
              {data.reminders.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-cream/35">Одоогоор сануулга илгээгээгүй</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export default function AdminCustomers() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('customers')
  const onAuthError = useCallback(() => navigate('/admin/login', { replace: true }), [navigate])

  useEffect(() => {
    if (!getToken()) navigate('/admin/login', { replace: true })
  }, [navigate])

  return (
    <div className="min-h-screen" style={{ background: '#161616', color: '#F5EFE0' }}>
      <header className="border-b border-gold-mid/15 sticky top-0 z-20 backdrop-blur-sm" style={{ background: 'rgba(22,22,22,0.9)' }}>
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <Link to="/admin" className="font-cormorant text-cream/50 hover:text-cream">← Захиалгууд</Link>
            <span className="font-cormorant tracking-[0.3em] text-xs uppercase text-cream/40">Хэрэглэгчийн дата төв</span>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-5 py-8">
        <div className="flex flex-wrap gap-2 mb-6">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`font-cormorant px-4 py-2 rounded-lg border transition-colors ${tab === t.key ? 'border-gold-mid text-gold-light bg-gold-mid/10' : 'border-gold-mid/20 text-cream/60 hover:text-cream'}`}>
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'customers' && <CustomersTab onAuthError={onAuthError} />}
        {tab === 'upcoming' && <UpcomingTab onAuthError={onAuthError} />}
        {tab === 'reminders' && <RemindersTab onAuthError={onAuthError} />}
      </main>
    </div>
  )
}
