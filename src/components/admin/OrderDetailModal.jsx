import { useEffect, useState } from 'react'
import { SHAPES } from '../builder/BouquetShapes'
import { DEFAULT_WRAPPINGS as WRAPPINGS } from '../../lib/wrappings'
import { RIBBONS } from '../builder/Step3Ribbon'
import { findWrapType } from '../../lib/wrapTypes'
import { giftUrl } from '../../lib/giftStore'
import { STATUSES, formatTugrik, formatDate } from '../../lib/orderStatus'
import { findZone, findSlot, formatDate as formatDeliveryDate } from '../../lib/delivery'

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-6 py-2.5 border-b border-leaf-900/10">
      <span className="text-sm text-leaf-950/70 flex-shrink-0">{label}</span>
      <span className="text-right min-w-0 break-words">{children}</span>
    </div>
  )
}

export default function OrderDetailModal({ order, onClose, onStatusChange }) {
  const [copied, setCopied] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [statusError, setStatusError] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  if (!order) return null

  const shape = SHAPES.find((s) => s.id === order.bouquetShape)
  const wrap = WRAPPINGS.find((w) => w.id === order.wrapping)
  const ribbon = RIBBONS.find((r) => r.id === order.ribbon)
  const url = giftUrl(order._id)

  async function copyLink() {
    try { await navigator.clipboard.writeText(url) } catch { /* ignore */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  async function changeStatus(next) {
    if (next === order.status) return
    setUpdating(true)
    setStatusError('')
    try {
      await onStatusChange(order._id, next)
    } catch (err) {
      setStatusError(err.message || 'Явц хадгалагдсангүй. Дахин оролдоно уу.')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-stretch justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-leaf-950/50" />

      <div role="dialog" aria-modal="true" aria-label={`Захиалга: ${order.customerName}`}
        className="adm-drawer relative w-full sm:max-w-[480px] max-h-[92svh] sm:max-h-none overflow-y-auto overscroll-contain bg-white rounded-t-2xl sm:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-white border-b border-leaf-900/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold truncate">{order.customerName}</h2>
            <p className="text-sm text-leaf-950/70">{formatDate(order.createdAt)}</p>
          </div>
          <button onClick={onClose} aria-label="Хаах"
            className="w-11 h-11 -mr-2 -mt-1 rounded-full flex items-center justify-center text-lg hover:bg-leaf-50 flex-shrink-0">✕</button>
        </div>

        <div className="px-5 sm:px-6 py-5">
          {/* Явц солих */}
          <h3 className="adm-h2 mb-2">Явц</h3>
          <div className="grid grid-cols-4 gap-1 mb-2">
            {STATUSES.map((s) => (
              <button key={s.id} aria-pressed={order.status === s.id} disabled={updating} onClick={() => changeStatus(s.id)}
                className="adm-stage rounded-xl pt-2 pb-2.5 px-1 flex flex-col items-center disabled:cursor-wait">
                <img src={s.image} alt="" className="h-20 w-auto" />
                <span className="text-[13px] leading-tight mt-2 text-center"
                  style={order.status === s.id ? { color: s.tone, fontWeight: 600 } : undefined}>{s.label}</span>
              </button>
            ))}
          </div>
          <p className="text-sm min-h-5 mb-4" aria-live="polite">
            {updating ? 'Хадгалж байна…' : <span className="text-red-700">{statusError}</span>}
          </p>

          {order.readyBouquet?.name && (
            <div className="mb-5">
              <Row label="Бэлэн баглаа">
                {order.readyBouquet.name} · {formatTugrik(order.readyBouquet.price)}
                <span className="block text-sm text-leaf-950/70">{order.readyBouquet.contents}</span>
              </Row>
            </div>
          )}

          {/* Flowers */}
          <h3 className="adm-h2 mt-7 mb-1">Цэцгүүд</h3>
          <div className="flex flex-wrap gap-2 mb-5">
            {(order.flowers || []).map((f, i) => (
              <span key={i} className="text-sm px-3 py-1.5 rounded-full border border-leaf-900/15 text-leaf-950/70 flex items-center gap-1.5">
                <span>{f.emoji}</span>{f.name}
                {f.qty > 1 && <span className="text-leaf-950/70">×{f.qty}</span>}
              </span>
            ))}
            {(!order.flowers || order.flowers.length === 0) && (
              <span className="text-sm text-leaf-950/70">—</span>
            )}
          </div>

          {/* Bouquet details */}
          <div className="mb-5">
            {order.bouquetShape && <Row label="Хэлбэр">{shape?.name || '—'}</Row>}
            <Row label="Боолтын төрөл">{findWrapType(order.wrapType)?.name || '—'}</Row>
            <Row label="Боолт">{wrap?.name || '—'}</Row>
            <Row label="Тууз">
              {ribbon ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full border border-leaf-900/20" style={{ background: ribbon.color }} />
                  {ribbon.name}
                </span>
              ) : '—'}
            </Row>
            {order.recipientName && <Row label="Хүлээн авагч">{order.recipientName}</Row>}
            {order.nfcText && <Row label="NFC текст"><span className="italic text-leaf-950/70">"{order.nfcText}"</span></Row>}
            {order.letterText && (
              <Row label="Захидал"><span className="italic text-leaf-950/70 text-sm">"{order.letterText.slice(0, 60)}{order.letterText.length > 60 ? '…' : ''}"</span></Row>
            )}
          </div>

          {/* Delivery */}
          {order.delivery?.zone && (() => {
            const dv = order.delivery
            const zone = findZone(dv.zone)
            const slot = findSlot(dv.slot)
            return (
              <>
                <h3 className="adm-h2 mt-7 mb-1">
                  Хүргэлт
                </h3>
                <div className="mb-5">
                  <Row label="Бүс">{zone?.name || dv.zone}</Row>
                  <Row label="Хаяг"><span className="whitespace-pre-line">{dv.address}</span></Row>
                  {dv.note && <Row label="Чиглүүлэг">{dv.note}</Row>}
                  <Row label="Хэзээ">
                    {formatDeliveryDate(dv.date)}{slot ? ` · ${slot.label}` : ''}
                  </Row>
                  <Row label="Хүлээн авагч">{dv.recipientName}</Row>
                  <Row label="Т. утас">
                    <a href={`tel:${dv.recipientPhone}`} className="text-gold-dark hover:underline">
                      {dv.recipientPhone}
                    </a>
                  </Row>
                  {dv.surprise && (
                    <Row label="Анхаар">
                      <span className="text-petal">Гэнэтийн бэлэг — урьдчилж бүү залга</span>
                    </Row>
                  )}
                </div>
              </>
            )
          })()}

          {/* Customer */}
          <h3 className="adm-h2 mt-7 mb-1">Захиалагч</h3>
          <div className="mb-5">
            <Row label="Нэр">{order.customerName}</Row>
            <Row label="Утас"><a href={`tel:${order.customerPhone}`} className="text-gold-dark hover:underline">{order.customerPhone}</a></Row>
            {order.deliveryFee > 0 && (
              <Row label="Хүргэлт">{formatTugrik(order.deliveryFee)}</Row>
            )}
            {order.discount > 0 && (
              <Row label="Хямдрал">
                <span className="text-red-700">−{formatTugrik(order.discount)}</span>
                {order.promo && <span className="block text-xs text-leaf-950/70">{order.promo}</span>}
              </Row>
            )}
            <Row label="Нийт үнэ"><span className="font-semibold text-lg">{formatTugrik(order.totalPrice)}</span></Row>
            <Row label="Төлбөр">{order.paymentStatus === 'paid' ? <span className="text-emerald-800">Төлсөн</span> : 'Төлөөгүй'}</Row>
          </div>

          {/* NFC link */}
          <h3 className="adm-h2 mt-7 mb-1">NFC линк</h3>
          <div className="flex items-center gap-2 rounded-xl border border-leaf-900/15 bg-leaf-50 px-3 py-2.5 mb-5">
            <span className="font-mono text-xs text-leaf-950/70 truncate flex-1">{url}</span>
            <button
              onClick={copyLink}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs bg-leaf-900 text-white hover:opacity-85 transition-opacity"
            >
              {copied ? '✓ Хууллаа' : 'Хуулах'}
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}
