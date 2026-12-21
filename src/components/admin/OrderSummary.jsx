import { useState } from 'react'
import { STATUSES, getStatus, formatTugrik } from '../../lib/orderStatus'
import { TIME_SLOTS, findZone } from '../../lib/delivery'

/* Явц — цэцэг дэлбээлж баглаа болох 4 үе шат. Дарж жагсаалтыг шүүнэ. */
export function StageStrip({ counts, active, onSelect }) {
  return (
    <section aria-label="Захиалгын явц" className="bg-white rounded-2xl overflow-hidden grid grid-cols-2 md:grid-cols-4 gap-px">
      {STATUSES.map((s) => (
        <button key={s.id} aria-pressed={active === s.id} onClick={() => onSelect(active === s.id ? 'all' : s.id)}
          className="adm-stage flex items-end justify-between pl-3.5 sm:pl-6 sm:pr-4 pt-4 h-36 sm:h-48 overflow-hidden">
          <span className="self-center">
            <span className="adm-num block text-[40px] sm:text-[56px] leading-none">{counts[s.id] || 0}</span>
            <span className="flex items-center gap-1.5 sm:gap-2 mt-2 text-[13px] sm:text-[15px] leading-tight font-medium">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.tone }} />{s.label}
            </span>
          </span>
          <img src={s.image} alt="" width="360" height="484" className="h-[70%] sm:h-[86%] w-auto flex-shrink-0 self-end -mb-1" />
        </button>
      ))}
    </section>
  )
}

/* Өнөөдөр хүргэх захиалгууд, цагийн хуваариар */
export function TodayDeliveries({ orders, onOpen }) {
  const slots = [...TIME_SLOTS, { id: '', label: 'Цаг заагаагүй' }]
  const known = new Set(TIME_SLOTS.map((s) => s.id))
  const left = orders.filter((o) => o.status !== 'delivered').length

  return (
    <section className="bg-white rounded-2xl p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="adm-h2">Өнөөдөр хүргэх</h2>
        {orders.length > 0 && <span className="text-sm text-leaf-950/70">{left ? `${left} үлдсэн` : 'Бүгд хүргэгдсэн'}</span>}
      </div>
      {orders.length === 0 && <p className="mt-2 text-sm text-leaf-950/70">Өнөөдөр хүргэх захиалга алга.</p>}
      {slots.map((slot) => {
        const list = orders.filter((o) => (known.has(o.delivery.slot) ? o.delivery.slot : '') === slot.id)
        if (!list.length) return null
        return (
          <div key={slot.id} className="mt-4">
            <h3 className="text-sm font-medium text-gold-dark mb-1">{slot.label}</h3>
            <ul>
              {list.map((o) => {
                const st = getStatus(o.status)
                return (
                  <li key={o._id}>
                    <button onClick={() => onOpen(o)} className="w-full text-left flex items-center gap-3 py-2 px-2 -mx-2 rounded-lg hover:bg-leaf-50">
                      <span className="flex-1 min-w-0">
                        <span className={`block truncate ${o.status === 'delivered' ? 'text-leaf-950/60 line-through' : ''}`}>
                          {o.delivery.recipientName || o.customerName}
                        </span>
                        <span className="block truncate text-[13px] text-leaf-950/70">
                          {[findZone(o.delivery.zone)?.name, o.delivery.address].filter(Boolean).join(', ')}
                        </span>
                      </span>
                      <span className="text-[13px] font-medium whitespace-nowrap" style={{ color: st.tone }}>{st.label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

/* Орлого + сүүлийн 14 хоногийн захиалгын дүн */
export function RevenueCard({ total, paid, days }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(...days.map((d) => d.sum), 1)
  const shown = hover === null ? null : days[hover]
  const md = (iso) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`

  return (
    <section className="bg-white rounded-2xl p-5">
      <h2 className="adm-h2">Нийт захиалгын дүн</h2>
      <p className="adm-num text-[32px] leading-tight mt-1">{formatTugrik(total)}</p>
      <p className="text-sm text-leaf-950/70">Үүнээс төлөгдсөн {formatTugrik(paid)}</p>

      <p className="mt-5 text-sm text-leaf-950/70 h-5" aria-live="polite">
        {shown ? <><b className="font-medium text-leaf-950">{formatTugrik(shown.sum)}</b>, {md(shown.date)}, {shown.count} захиалга</> : 'Сүүлийн 14 хоног'}
      </p>
      <div className="flex h-24 mt-2 border-b border-leaf-900/20" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => (
          <button key={d.date} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => setHover(i)}
            aria-label={`${md(d.date)}: ${formatTugrik(d.sum)}, ${d.count} захиалга`}
            className="flex-1 h-full flex items-end justify-center px-px">
            <span className="w-full max-w-[18px] rounded-t transition-colors"
              style={{ height: d.sum ? `${Math.max(4, (d.sum / max) * 100)}%` : 0, background: hover === i ? '#22352A' : '#6F8F7A' }} />
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[13px] text-leaf-950/70 mt-1.5">
        <span>{md(days[0].date)}</span><span>Өнөөдөр</span>
      </div>
    </section>
  )
}
