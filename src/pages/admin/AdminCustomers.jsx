import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import {
  fetchAdminCustomers, fetchAdminCustomer, fetchUpcomingOccasions, fetchReminders, runReminders,
  getToken, AuthError,
} from '../../lib/api'
import { getStatus, formatTugrik, formatDate } from '../../lib/orderStatus'
import { occasionLabel, shortDate, daysUntil } from '../../lib/occasions'
import { ubToday } from '../../lib/promo'

const inputCls = 'adm-input'
const TABS = [
  { key: 'customers', label: 'Хэрэглэгчид' },
  { key: 'upcoming', label: 'Ойрын баярууд' },
  { key: 'reminders', label: 'Сануулга' },
]

function Stat({ label, value, accent = '#18241D' }) {
  return (
    <div className="rounded-2xl border bg-white border-leaf-900/15 p-4">
      <p className="text-sm text-leaf-950/60">{label}</p>
      <p className="font-semibold text-2xl mt-1" style={{ color: accent }}>{value}</p>
    </div>
  )
}

function Pill({ children, color = '#8A6E2F' }) {
  return (
    <span className="inline-block text-xs px-2 py-0.5 rounded-full border"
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

/* ── Хэрэглэгчийн дэлгэрэнгүй ── */
function CustomerDetail({ phone, onClose, onAuthError }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    fetchAdminCustomer(phone).then(setData).catch((e) => {
      if (e instanceof AuthError) onAuthError()
      else setErr(e.message)
    })
  }, [phone, onAuthError])

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto p-4 bg-leaf-950/50" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl border bg-white border-leaf-900/15 p-5 my-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="font-semibold text-xl text-leaf-950">{data?.customer?.name || 'Хэрэглэгч'}</p>
            <a href={`tel:${phone}`} className="text-gold-dark">{phone}</a>
          </div>
          <button onClick={onClose} className="text-leaf-950/70 hover:text-leaf-950 text-2xl leading-none">×</button>
        </div>
        {err && <p className="text-red-700">{err}</p>}
        {!data && !err && <p className="text-leaf-950/60">Ачаалж байна…</p>}
        {data && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {data.customer ? <Pill color="#2F7A4D">Бүртгэлтэй · {formatDate(data.customer.createdAt).slice(0, 10)}</Pill> : <Pill color="#5B6B62">Бүртгэлгүй (зочин)</Pill>}
              {data.customer && (data.customer.marketingConsent
                ? <Pill color="#2F5F9E">SMS зөвшөөрсөн</Pill>
                : <Pill color="#B3372F">SMS зөвшөөрөөгүй</Pill>)}
              {data.customer?.email && <Pill>{data.customer.email}</Pill>}
            </div>

            <section>
              <h3 className="text-sm text-leaf-950/60 mb-2">Баярууд ({data.occasions.length})</h3>
              {data.occasions.length === 0 && <p className="text-leaf-950/60">Тэмдэглэсэн баяр алга</p>}
              <ul className="space-y-1.5">
                {data.occasions.map((o) => (
                  <li key={o._id} className="flex justify-between gap-3 text-leaf-950/80">
                    <span>{o.displayTitle}{o.relation ? ` · ${o.relation}` : ''} {o.source === 'order' && <Pill color="#6B4FA8">захиалгаас</Pill>}</span>
                    <span className="text-leaf-950/70 whitespace-nowrap">{o.nextDate ? shortDate(o.nextDate) : 'өнгөрсөн'}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="text-sm text-leaf-950/60 mb-2">Захиалгууд ({data.orders.length})</h3>
              {data.orders.length === 0 && <p className="text-leaf-950/60">Захиалга алга</p>}
              <ul className="space-y-1.5">
                {data.orders.map((o) => {
                  const st = getStatus(o.status)
                  return (
                    <li key={o._id} className="flex flex-wrap justify-between gap-2 text-leaf-950/80">
                      <span>
                        {formatDate(o.createdAt).slice(0, 10)}
                        {o.occasion?.type && ` · ${occasionLabel({ type: o.occasion.type })}`}
                        {o.occasion?.relation && ` (${o.occasion.relation})`}
                        {o.couponCode && <> · <Pill color="#2F7A4D">{o.couponCode}</Pill></>}
                      </span>
                      <span className="whitespace-nowrap">
                        {formatTugrik(o.totalPrice)} · <span style={{ color: st.tone }}>{st.label}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>

            {data.coupons.length > 0 && (
              <section>
                <h3 className="text-sm text-leaf-950/60 mb-2">Хөнгөлөлтийн кодууд</h3>
                <ul className="space-y-1.5">
                  {data.coupons.map((c) => (
                    <li key={c._id} className="flex justify-between gap-3 text-leaf-950/80">
                      <span>{c.code} · {c.occasionTitle}</span>
                      <span className="text-leaf-950/70">{c.usedAt ? '✅ ашигласан' : new Date(c.expiresAt) < new Date() ? 'хугацаа дууссан' : 'хүлээгдэж буй'}</span>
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

/* ── Хэрэглэгчдийн жагсаалт ── */
function CustomersTab({ onAuthError }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)

  useEffect(() => {
    fetchAdminCustomers().then(setData).catch((e) => {
      if (e instanceof AuthError) onAuthError()
      else setErr(e.message)
    })
  }, [onAuthError])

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

  if (err) return <p className="text-red-700">{err}</p>
  if (!data) return <p className="text-leaf-950/60">Ачаалж байна…</p>
  const s = data.summary

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <Stat label="Нийт хэрэглэгч" value={s.total} />
        <Stat label="Бүртгэлтэй" value={s.registered} accent="#2F7A4D" />
        <Stat label="SMS зөвшөөрсөн" value={s.consent} accent="#2F5F9E" />
        <Stat label="Давтан захиалсан" value={s.repeat} accent="#8A6210" />
        <Stat label="Төлөгдсөн орлого" value={formatTugrik(s.revenue)} accent="#8A6E2F" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input className={inputCls} placeholder="Нэр эсвэл утсаар хайх…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={`${inputCls} sm:w-56`} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Бүгд</option>
          <option value="registered">Зөвхөн бүртгэлтэй</option>
          <option value="repeat">Давтан захиалсан</option>
        </select>
      </div>

      <div className="rounded-2xl border bg-white border-leaf-900/15 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-leaf-950/60 text-sm">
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
                className="border-t border-leaf-900/15 cursor-pointer hover:bg-leaf-50 text-leaf-950/80">
                <td className="px-4 py-3">
                  <div>{c.name || '—'} {c.registered && <Pill color="#2F7A4D">бүртгэлтэй</Pill>}</div>
                  <div className="text-sm text-leaf-950/60">{c.phone}</div>
                </td>
                <td className="px-4 py-3">{c.orders}</td>
                <td className="px-4 py-3 whitespace-nowrap">{formatTugrik(c.spent)}</td>
                <td className="px-4 py-3">{c.registered ? c.occasions : '—'}</td>
                <td className="px-4 py-3 text-sm text-leaf-950/70 whitespace-nowrap">{formatDate(c.lastOrderAt || c.registeredAt).slice(0, 10)}</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-leaf-950/60">Хэрэглэгч олдсонгүй</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {open && <CustomerDetail phone={open} onClose={() => setOpen(null)} onAuthError={onAuthError} />}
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
      <div className="flex flex-wrap items-center gap-2 mb-4 text-leaf-950/70">
        <span>Дараагийн</span>
        {[7, 14, 30, 90].map((d) => (
          <button key={d} onClick={() => { if (d !== days) { setList(null); setDays(d) } }}
            className={`px-3 py-1 rounded-full border ${days === d ? 'border-gold-mid text-gold-dark' : 'border-leaf-900/15 hover:border-leaf-600/60'}`}>
            {d} хоног
          </button>
        ))}
      </div>
      {err && <p className="text-red-700">{err}</p>}
      {!list && !err && <p className="text-leaf-950/60">Ачаалж байна…</p>}
      {list && list.length === 0 && <p className="text-leaf-950/60">Энэ хугацаанд тэмдэглэсэн баяр алга.</p>}
      {list && list.length > 0 && (
        <ul className="space-y-2">
          {list.map((o) => (
            <li key={o.id} className="rounded-xl border bg-white border-leaf-900/15 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-leaf-950 text-lg">{o.title}{o.relation ? ` · ${o.relation}` : ''}</p>
                <p className="text-sm text-leaf-950/70">
                  {o.customer.name} · <a href={`tel:${o.customer.phone}`} className="hover:text-leaf-950">{o.customer.phone}</a>
                </p>
              </div>
              <div className="text-right">
                <p className="text-gold-dark">{shortDate(o.nextDate)} · {whenLabel(o.nextDate)}</p>
                <div className="flex gap-1.5 justify-end mt-1">
                  {o.reminded && <Pill color="#2F7A4D">сануулсан</Pill>}
                  {!o.remind && <Pill color="#5B6B62">сануулга унтраасан</Pill>}
                  {!o.customer.consent && <Pill color="#B3372F">SMS зөвшөөрөөгүй</Pill>}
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

  if (!data && !err) return <p className="text-leaf-950/60">Ачаалж байна…</p>

  return (
    <>
      {data && (
        <div className={`rounded-2xl border bg-white p-4 mb-5 ${data.smsConfigured ? 'border-gold-mid' : 'border-gold-mid'}`}>
          {data.smsConfigured
            ? <p className="text-emerald-800">✅ SMS холбогдсон. Өдөр бүр 10:00 цагт 7 хоногийн дараах баяртай хэрэглэгчдэд SMS автоматаар явна.</p>
            : <p className="text-amber-800">⚠ SMS үйлчилгээ холбогдоогүй байна. Сануулга бүр таны Telegram руу ирнэ, та хэрэглэгч рүү гараар илгээнэ.</p>}
        </div>
      )}

      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
          <Stat label="Илгээсэн код" value={data.stats.sent} />
          <Stat label="Ашигласан" value={data.stats.used} accent="#2F7A4D" />
          <Stat label="Кодоор орсон орлого" value={formatTugrik(data.stats.revenue)} accent="#8A6E2F" />
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-5">
        <button disabled={busy} onClick={() => run(true)}
          className="px-4 py-2 rounded-lg border border-leaf-900/15 text-leaf-950/80 hover:border-gold-mid disabled:opacity-50">
          Өнөөдөр хэнд явахыг харах
        </button>
        <button disabled={busy} onClick={() => run(false)}
          className="px-4 py-2 rounded-lg bg-leaf-100 border border-gold-mid text-gold-dark hover:bg-leaf-100 disabled:opacity-50">
          Одоо илгээх
        </button>
      </div>
      {err && <p className="text-red-700 mb-4">{err}</p>}

      {preview && (
        <div className="rounded-2xl border bg-white border-leaf-900/15 p-4 mb-6">
          <p className="text-leaf-950 mb-2">
            {preview.dry ? 'Урьдчилж харах' : 'Илгээлээ'} · {shortDate(preview.target)}-ний баяр · {preview.count} хэрэглэгч
          </p>
          {preview.count === 0 && <p className="text-leaf-950/60">Өнөөдөр илгээх сануулга алга.</p>}
          <ul className="space-y-2">
            {preview.results.map((r, i) => (
              <li key={i} className="text-sm text-leaf-950/80 border-t border-leaf-900/15 pt-2">
                <span className="text-leaf-950">{r.name} · {r.phone}</span>
                <p className="text-leaf-950/70 break-words">{r.message}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && (
        <div className="rounded-2xl border bg-white border-leaf-900/15 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-leaf-950/60">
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
                <tr key={c._id} className="border-t border-leaf-900/15 text-leaf-950/80">
                  <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(c.createdAt).slice(0, 10)}</td>
                  <td className="px-4 py-2.5">{c.customer?.name || '—'}<div className="text-leaf-950/60">{c.customer?.phone}</div></td>
                  <td className="px-4 py-2.5">{c.occasionTitle}</td>
                  <td className="px-4 py-2.5">{c.code}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {c.usedAt ? <Pill color="#2F7A4D">ашигласан</Pill>
                      : c.sentVia === 'sms' ? <Pill color="#2F5F9E">SMS явсан</Pill>
                        : <Pill color="#8A6210">гараар илгээх</Pill>}
                  </td>
                </tr>
              ))}
              {data.reminders.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-leaf-950/60">Одоогоор сануулга илгээгээгүй</td></tr>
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
    <AdminLayout>
        <h1 className="adm-title mb-5">Хэрэглэгч</h1>
        <div className="flex flex-wrap gap-2 mb-6">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-lg border transition-colors ${tab === t.key ? 'border-gold-mid text-gold-dark bg-leaf-100' : 'border-leaf-900/15 text-leaf-950/70 hover:text-leaf-950'}`}>
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'customers' && <CustomersTab onAuthError={onAuthError} />}
        {tab === 'upcoming' && <UpcomingTab onAuthError={onAuthError} />}
        {tab === 'reminders' && <RemindersTab onAuthError={onAuthError} />}
    </AdminLayout>
  )
}
