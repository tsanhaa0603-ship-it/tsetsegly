import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchOrders, updateOrderStatus, AuthError } from '../../lib/api'
import { STATUSES, getStatus, formatTugrik, formatDate, isToday } from '../../lib/orderStatus'
import { findSlot, formatDate as formatDeliveryDate } from '../../lib/delivery'
import { ubToday } from '../../lib/promo'
import AdminLayout from '../../components/admin/AdminLayout'
import OrderDetailModal from '../../components/admin/OrderDetailModal'
import { StageStrip, TodayDeliveries, RevenueCard } from '../../components/admin/OrderSummary'

function StatusLabel({ status }) {
  const s = getStatus(status)
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap" style={{ color: s.tone }}>
      <span className="w-2 h-2 rounded-full" style={{ background: s.tone }} />{s.label}
    </span>
  )
}

/* Захиалгын цэцгийн зураг (байхгүй бол баглаа) */
function OrderThumb({ order }) {
  const src = (order.flowers || []).find((f) => f.image)?.image || '/admin/stage-4.webp'
  return <img src={src} alt="" loading="lazy" className="w-11 h-11 rounded-lg object-cover bg-leaf-50 flex-shrink-0" />
}

/* Өнөөдрийг оролцуулсан сүүлийн n хоногийн огноо (YYYY-MM-DD) */
function lastDays(n) {
  const now = Date.now()
  return Array.from({ length: n }, (_, i) => ubToday(new Date(now - (n - 1 - i) * 86400000)))
}

/* 12/22, өөр онд бол 2025/12/22 */
function shortDay(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${iso.slice(0, 4) === ubToday().slice(0, 4) ? '' : `${y}/`}${m}/${d}`
}

function deliveryText(o) {
  if (!o.delivery?.date) return ''
  const slot = findSlot(o.delivery.slot)
  return `${o.delivery.date === ubToday() ? 'өнөөдөр' : shortDay(o.delivery.date)}${slot ? ` ${slot.label}` : ''}`
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  // filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortDesc, setSortDesc] = useState(true)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const data = await fetchOrders()
        if (active) setOrders(data)
      } catch (err) {
        if (err instanceof AuthError) {
          navigate('/admin/login', { replace: true })
          return
        }
        if (active) setError(err.message || 'Алдаа гарлаа')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [navigate])

  async function handleStatusChange(id, status) {
    try {
      const updated = await updateOrderStatus(id, status)
      setOrders((prev) => prev.map((o) => (o._id === id ? { ...o, status: updated.status } : o)))
      setSelected((prev) => (prev && prev._id === id ? { ...prev, status: updated.status } : prev))
    } catch (err) {
      if (err instanceof AuthError) { navigate('/admin/login', { replace: true }); return }
      throw err // цонхонд алдааг харуулна
    }
  }

  // ── Stats ──
  const stats = useMemo(() => {
    const today = ubToday()
    const counts = {}
    const byDay = {}
    let total = 0
    let paid = 0
    for (const o of orders) {
      const sum = o.totalPrice || 0
      counts[o.status] = (counts[o.status] || 0) + 1
      total += sum
      if (o.paymentStatus === 'paid') paid += sum
      if (o.createdAt) {
        const d = (byDay[ubToday(new Date(o.createdAt))] ||= { sum: 0, count: 0 })
        d.sum += sum
        d.count += 1
      }
    }
    const days = lastDays(14).map((date) => ({ date, sum: 0, count: 0, ...byDay[date] }))
    return {
      counts, total, paid, days,
      today: orders.filter((o) => isToday(o.createdAt)).length,
      deliveries: orders.filter((o) => o.delivery?.date === today),
    }
  }, [orders])

  // ── Filtered + sorted ──
  const visible = useMemo(() => {
    let list = [...orders]
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (o) =>
          (o.customerName || '').toLowerCase().includes(q) ||
          (o.customerPhone || '').includes(q)
      )
    }
    if (statusFilter !== 'all') {
      list = list.filter((o) => o.status === statusFilter)
    }
    list.sort((a, b) => {
      const da = new Date(a.createdAt).getTime()
      const db = new Date(b.createdAt).getTime()
      return sortDesc ? db - da : da - db
    })
    return list
  }, [orders, search, statusFilter, sortDesc])

  return (
    <AdminLayout>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="adm-title">Захиалга</h1>
        <p className="text-leaf-950/70">{formatDeliveryDate(ubToday())}{!loading && !error && `. Өнөөдөр ${stats.today} захиалга ирсэн`}</p>
      </div>

      {loading ? (
        <p className="text-center py-24 text-leaf-950/70">Захиалгуудыг уншиж байна…</p>
      ) : error ? (
        <div className="text-center py-24">
          <p className="text-red-700">{error}</p>
          <button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-leaf-900 text-white px-5 py-2.5">Дахин ачаалах</button>
        </div>
      ) : (
        <>
          <StageStrip counts={stats.counts} active={statusFilter} onSelect={setStatusFilter} />

          <div className="mt-5 grid gap-5 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_310px] items-start">
            <div className="contents xl:grid xl:grid-cols-[minmax(0,1fr)] xl:gap-5 xl:order-2">
              <div className="order-1"><TodayDeliveries orders={stats.deliveries} onOpen={setSelected} /></div>
              <div className="order-3"><RevenueCard total={stats.total} paid={stats.paid} days={stats.days} /></div>
            </div>

            <section className="bg-white rounded-2xl overflow-hidden min-w-0 order-2 xl:order-1" aria-label="Захиалгын жагсаалт">
              <div className="flex flex-col sm:flex-row gap-3 p-4 sm:p-5">
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Нэр эсвэл утсаар хайх" aria-label="Захиалга хайх" className="adm-input sm:flex-1" />
                <div className="flex gap-3">
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Явцаар шүүх" className="adm-input sm:w-44">
                    <option value="all">Бүх явц</option>
                    {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                  <button onClick={() => setSortDesc((v) => !v)}
                    className="rounded-lg border border-leaf-900/20 px-3.5 py-2 text-sm whitespace-nowrap hover:bg-leaf-50">
                    {sortDesc ? 'Шинэ нь эхэнд' : 'Хуучин нь эхэнд'}
                  </button>
                </div>
              </div>

              {visible.length === 0 ? (
                <p className="text-center px-5 py-16 text-leaf-950/70">
                  {orders.length === 0 ? 'Захиалга хараахан ирээгүй байна.' : 'Тохирох захиалга олдсонгүй. Хайлт, шүүлтээ өөрчилнө үү.'}
                </p>
              ) : (
                <ul className="border-t border-leaf-900/10 divide-y divide-leaf-900/10">
                  {visible.map((o) => (
                    <li key={o._id}>
                      <button onClick={() => setSelected(o)}
                        className="w-full text-left px-4 sm:px-5 py-3 flex items-center gap-3 sm:gap-4 hover:bg-leaf-50 transition-colors">
                        <OrderThumb order={o} />
                        <span className="flex-1 min-w-0 grid md:grid-cols-[minmax(0,1fr)_206px] md:gap-4 md:items-center">
                          <span className="min-w-0">
                            <span className="block font-medium truncate">{o.customerName}</span>
                            <span className="block text-sm text-leaf-950/70">{o.customerPhone}</span>
                          </span>
                          <span className="min-w-0 text-sm text-leaf-950/70">
                            <span className="block truncate">{deliveryText(o) && `Хүргэх ${deliveryText(o)}`}</span>
                            <span className="hidden md:block">Ирсэн {o.createdAt && `${shortDay(ubToday(new Date(o.createdAt)))} ${formatDate(o.createdAt).slice(-5)}`}</span>
                          </span>
                        </span>
                        <span className="text-right flex-shrink-0 md:flex md:flex-row-reverse md:items-center md:gap-5">
                          <span className="block md:w-24">
                            <span className="block font-medium whitespace-nowrap">{formatTugrik(o.totalPrice)}</span>
                            <span className={`block text-[13px] ${o.paymentStatus === 'paid' ? 'text-emerald-800' : 'text-leaf-950/70'}`}>
                              {o.paymentStatus === 'paid' ? 'Төлсөн' : 'Төлөөгүй'}
                            </span>
                          </span>
                          <span className="block md:w-[124px] md:text-left"><StatusLabel status={o.status} /></span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {visible.length > 0 && (
                <p className="text-sm text-leaf-950/70 px-5 py-4 border-t border-leaf-900/10">{orders.length} захиалгаас {visible.length} харагдаж байна</p>
              )}
            </section>
          </div>
        </>
      )}

      {selected && (
        <OrderDetailModal order={selected} onClose={() => setSelected(null)} onStatusChange={handleStatusChange} />
      )}
    </AdminLayout>
  )
}
