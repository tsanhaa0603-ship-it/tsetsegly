import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { DEFAULT_WRAPPINGS as WRAPPINGS } from '../../lib/wrappings'
import { RIBBONS } from './Step3Ribbon'
import { SHAPES, ShapeSVG } from './BouquetShapes'
import { PreviewCard } from './PreviewDock'
import { saveGift, giftUrl } from '../../lib/giftStore'
import { findWrapType } from '../../lib/wrapTypes'
import { PROMO, isPromoActive, discountOf } from '../../lib/promo'
import { createOrder, buildOrderPayload } from '../../lib/api'
import { flattenCatalog, calcTotal } from '../../lib/flowers'
import { calcDeliveryFee, findZone, findSlot, formatDate } from '../../lib/delivery'
import { normalizePhone, PHONE_ERROR } from '../../lib/phone'
import { trackBeginCheckout, trackPurchase, toItems } from '../../lib/analytics'
import QpayModal from './QpayModal'
import { OCCASION_TYPES } from '../../lib/occasions'
import { getCustomerToken, fetchMe, checkCoupon, getPendingCoupon, setPendingCoupon } from '../../lib/customer'

function fmt(n) {
  return '₮' + n.toLocaleString('mn-MN')
}

export default function Step4Summary({ order, catalog, wrappings, shapes, onChange, onPrev }) {
  const shapeList = shapes?.length ? shapes : SHAPES
  const wrapList = wrappings?.length ? wrappings : WRAPPINGS
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState({})
  const [giftId, setGiftId] = useState(null)
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const [offline, setOffline] = useState(false)
  const [showQpay, setShowQpay] = useState(false)
  const [paid, setPaid] = useState(false)
  const [me, setMe] = useState(null)                    // нэвтэрсэн үйлчлүүлэгч
  const [couponInput, setCouponInput] = useState(() => getPendingCoupon())
  const [coupon, setCoupon] = useState(null)            // { code, percent } — шалгагдсан
  const [couponMsg, setCouponMsg] = useState('')

  // Нэвтэрсэн бол нэр, утсыг бөглөнө; SMS-ээр ирсэн кодыг шалгана
  useEffect(() => {
    if (getCustomerToken()) {
      fetchMe().then((c) => {
        setMe(c)
        const fill = {}
        if (!order.name) fill.name = c.name || ''
        if (!order.phone) fill.phone = c.phone
        if (Object.keys(fill).length) onChange(fill)
      }).catch(() => {})
    }
    if (getPendingCoupon()) applyCoupon(getPendingCoupon())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function applyCoupon(code = couponInput) {
    const c = String(code || '').trim()
    if (!c) return
    setCouponMsg('')
    try {
      const r = await checkCoupon(c)
      setCoupon(r)
      setCouponInput(r.code)
    } catch (err) {
      setCoupon(null)
      setCouponMsg(err.message)
      setPendingCoupon(null)
    }
  }

  const flat = flattenCatalog(catalog)
  const selectedFlowers = Object.entries(order.flowers || {})
    .filter(([, qty]) => qty > 0)
    .map(([vKey, qty]) => ({ ...(flat[vKey] || { name: vKey, emoji: '🌸', price: 0 }), qty, vKey }))
  const flowerTotal = calcTotal(order.flowers, catalog)
  const wrappingItem = wrapList.find((w) => w.id === order.wrapping)
  const ribbonItem = RIBBONS.find((r) => r.id === order.ribbon)
  const wrappingCost = wrappingItem?.price || 0
  const wrapTypeItem = findWrapType(order.wrapType)
  const wrapTypeCost = wrapTypeItem?.price || 0
  // Бэлэн баглаа тогтсон үнэтэй — бүрэлдэхүүнээс нь дахин бодохгүй
  const ready = order.ready || null
  const subtotal = ready ? ready.price : flowerTotal + wrappingCost + wrapTypeCost
  const analyticsItems = ready
    ? [{ item_id: ready.slug || ready.id, item_name: ready.name, price: ready.price, quantity: 1 }]
    : toItems(selectedFlowers)
  const promoOn = isPromoActive()
  const promoDiscount = discountOf(subtotal)       // дэлгүүрийн хямдрал
  // Баярын код нь дэлгүүрийн хямдралтай давхардахгүй
  const couponDiscount = coupon && !promoOn ? Math.round(subtotal * coupon.percent / 100) : 0
  const discount = promoDiscount + couponDiscount   // хямдралаар хасагдах дүн
  const netSubtotal = subtotal - discount

  const dv = order.delivery || {}
  const zoneItem = findZone(dv.zone)
  const slotItem = findSlot(dv.slot)
  const { fee: deliveryFee, free: freeDelivery, negotiable: feeNegotiable, waived = 0 } =
    calcDeliveryFee(dv.zone, netSubtotal)
  const grandTotal = netSubtotal + deliveryFee
  const savings = discount + waived                // хэмнэсэн нийт дүн

  const gift = order.gift || {}
  // Boolean болгож хувиргана — photos.length === 0 бол JSX "0" гэж хэвлэдэг
  const hasGiftContent = Boolean(
    gift.recipientName || gift.letterText || gift.musicUrl || gift.photos?.length
  )

  function validate() {
    const e = {}
    if (!order.name.trim()) e.name = 'Нэрээ оруулна уу'
    if (!normalizePhone(order.phone)) e.phone = PHONE_ERROR
    return e
  }

  async function handleSubmit() {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }

    // Захиалга аль хэдийн backend-д үүссэн бол (giftId, offline биш) дахин үүсгэхгүй,
    // зөвхөн QPay цонхыг дахин нээнэ
    if (giftId && !offline) { setShowQpay(true); return }

    setSaving(true)
    setOffline(false)
    setErrors((x) => ({ ...x, submit: '' }))
    const fullOrder = {
      ...order, total: grandTotal, deliveryFee,
      discount,
      promo: couponDiscount ? `Баярын код −${coupon.percent}%` : promoOn ? `${PROMO.label} −${PROMO.percent}%` : '',
      couponCode: couponDiscount ? coupon.code : '',
    }

    try {
      // Backend-д шууд хадгална
      const { id } = await createOrder(buildOrderPayload(fullOrder, catalog))
      setGiftId(id)
      if (couponDiscount) setPendingCoupon(null)
      trackBeginCheckout({ value: grandTotal, items: analyticsItems })
      // Захиалга үүссэн — QPay төлбөрийн цонх нээнэ
      setShowQpay(true)
    } catch (err) {
      // Сервер хариу өгсөн (жишээ нь үлдэгдэл хүрэлцэхгүй) бол offline руу шилжихгүй — алдааг харуулна
      if (err?.status && err.status < 500) {
        setErrors((x) => ({ ...x, submit: err.message, stock: err.shortages?.length > 0 }))
        return
      }
      // Backend холбогдоогүй бол localStorage-д хадгална (offline fallback — төлбөргүй)
      const id = saveGift({
        ready,
        flowers: order.flowers,
        shape: order.shape,
        wrapType: order.wrapType,
        wrapping: order.wrapping,
        ribbon: order.ribbon,
        name: order.name,
        phone: order.phone,
        total: grandTotal,
        delivery: dv,
        deliveryFee,
        gift,
      })
      setGiftId(id)
      setOffline(true)
      setSubmitted(true)
    } finally {
      setSaving(false)
    }
  }

  // QPay төлбөр амжилттай төлөгдсөн
  function handlePaid() {
    setShowQpay(false)
    setPaid(true)
    setSubmitted(true)
    trackPurchase({ orderId: giftId, value: grandTotal, items: analyticsItems })
  }

  async function copyLink() {
    const url = giftUrl(giftId)
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // fallback
      const ta = document.createElement('textarea')
      ta.value = url
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  /* ─── Success screen ─── */
  if (submitted) {
    const url = giftUrl(giftId)
    return (
      <>
        <div className="text-center py-10 px-2">
          <div className="text-6xl mb-5">🌸</div>
          <h2 className="font-playfair italic text-3xl text-ink mb-3">Захиалга амжилттай!</h2>
          <div className="w-12 h-px mx-auto mb-5" style={{ background: 'linear-gradient(90deg,transparent,#C9A961,transparent)' }} />

          {paid && (
            <div className="mb-5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full"
              style={{ background: 'linear-gradient(135deg, #F4EBD3, #FEF8EC)', border: '1px solid #C9A961' }}>
              <span className="text-base">✓</span>
              <span className="font-cormorant text-sm tracking-wide text-gold-dark font-medium">
                Төлбөр төлөгдсөн — {fmt(grandTotal)}
              </span>
            </div>
          )}
          {savings > 0 && (
            <p className="font-cormorant text-base mb-4" style={{ color: '#B4383F' }}>
              🎉 Та {fmt(savings)} хэмнэлээ
            </p>
          )}

          <p className="font-cormorant text-lg text-ink/60 max-w-sm mx-auto leading-relaxed">
            <span className="text-gold-dark font-medium">{order.name}</span>, таны захиалгыг хүлээн авлаа.<br />
            Удахгүй <span className="text-gold-dark font-medium">{order.phone}</span> дугаарт холбогдоно.
          </p>

          {zoneItem && (
            <div className="mt-5 inline-block text-left rounded-xl border border-gold-light/80 px-5 py-3.5"
              style={{ background: 'linear-gradient(160deg, #FEFCF7, #FAF7F2)' }}>
              <p className="font-cormorant tracking-widest text-xs uppercase text-gold-dark/70 mb-1.5 flex items-center gap-1.5">
                <span>🚚</span> Хүргэлт
              </p>
              <p className="font-cormorant text-base text-ink">{formatDate(dv.date)}</p>
              <p className="font-cormorant text-sm text-ink/60">
                {slotItem?.label} · {zoneItem.name} дүүрэг
              </p>
              <p className="font-cormorant text-sm text-ink/50 mt-1">
                {dv.recipientName} · {dv.recipientPhone}
              </p>
            </div>
          )}

          {offline && (
            <p className="font-cormorant text-sm text-amber-600/70 mt-4 max-w-xs mx-auto">
              ⚠ Сервертэй холбогдсонгүй — захиалга энэ төхөөрөмжид түр хадгалагдлаа.
            </p>
          )}

          {/* Gift link card */}
          <div className="mt-8 rounded-2xl border border-gold-light/80 overflow-hidden text-left max-w-md mx-auto"
            style={{ background: 'linear-gradient(160deg, #FEFCF7, #FAF7F2)' }}>
            <div className="px-5 pt-5 pb-3">
              <p className="font-cormorant tracking-widest text-xs uppercase text-gold-dark/70 mb-1 flex items-center gap-2">
                <span>🔗</span> Таны NFC хуудасны линк
              </p>
              <p className="font-cormorant text-sm text-ink/50">
                Энэ хаягийг хүлээн авагч утсаараа нээхэд таны бэлэг харагдана
              </p>
            </div>

            <div className="px-5 pb-4">
              <div className="flex items-center gap-2 rounded-xl border border-gold-light/80 bg-white/70 px-3 py-2.5">
                <span className="font-mono text-xs text-ink/60 truncate flex-1">{url}</span>
                <button
                  onClick={copyLink}
                  className="flex-shrink-0 px-3 py-1.5 rounded-lg font-cormorant text-xs tracking-wide uppercase text-cream transition-opacity hover:opacity-85"
                  style={{ background: 'linear-gradient(135deg, #C9A961, #8A6E2F)' }}
                >
                  {copied ? '✓ Хууллаа' : 'Хуулах'}
                </button>
              </div>

              <div className="mt-3">
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-center px-4 py-2.5 rounded-xl font-cormorant text-sm tracking-wide uppercase text-ink border border-gold-mid/50 hover:bg-gold-light/30 transition-colors"
                >
                  👁 Хуудсыг үзэх
                </a>
              </div>
            </div>
          </div>

          <p className="font-cormorant text-sm text-ink/40 mt-8 tracking-widest uppercase">
            Tsetsegly — Made-to-order flowers
          </p>
        </div>
      </>
    )
  }

  /* ─── Summary + form ─── */
  return (
    <div>
      <div className="mb-6">
        <h2 className="font-playfair italic text-2xl text-ink">Захиалгын хураангуй</h2>
        <p className="font-cormorant text-ink/50 mt-0.5">Дэлгэрэнгүйг шалгаад захиалга өгнө үү</p>
      </div>

      {!ready && (
        <PreviewCard order={order} catalog={catalog} wrappings={wrapList} className="max-w-xs mx-auto mb-6" />
      )}

      {/* Summary card */}
      <div className="rounded-2xl border border-gold-light/80 overflow-hidden mb-6"
        style={{ background: 'linear-gradient(160deg, #FEFCF7, #FAF7F2)' }}
      >
        {/* Бэлэн баглаа */}
        {ready && (
          <div className="px-5 py-4 border-b border-gold-light/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {ready.image && <img src={ready.image} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />}
              <div>
                <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-0.5">Бэлэн баглаа</p>
                <p className="font-cormorant text-base text-ink">{ready.name}</p>
                <p className="font-cormorant text-sm text-ink/50">{ready.contents}</p>
              </div>
            </div>
            <span className="font-cormorant text-base text-gold-dark">{fmt(ready.price)}</span>
          </div>
        )}

        {/* Flowers */}
        {!ready && <div className="px-5 py-4 border-b border-gold-light/60">
          <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-3">Цэцгүүд</p>
          <div className="flex flex-col gap-2">
            {selectedFlowers.map((f) => (
              <div key={f.vKey} className="flex items-center justify-between">
                <span className="font-cormorant text-base text-ink flex items-center gap-2">
                  {f.image ? (
                    <img src={f.image} alt={f.name} className="w-6 h-6 rounded-md object-cover" />
                  ) : (
                    <span>{f.emoji}</span>
                  )}
                  {f.name}
                  <span className="text-ink/40">× {f.qty}</span>
                </span>
                <span className="font-cormorant text-base text-gold-dark">
                  {fmt(f.price * f.qty)}
                </span>
              </div>
            ))}
          </div>
        </div>}

        {/* Shape */}
        {order.shape && (() => {
          const shapeItem = shapeList.find((s) => s.id === order.shape)
          const wrapItem  = wrapList.find((w) => w.id === order.wrapping)
          return (
            <div className="px-5 py-4 border-b border-gold-light/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ShapeSVG
                  id={order.shape}
                  design={shapeItem?.design}
                  bloom="#DDACAB"
                  wrap={wrapItem?.svgWrap ?? '#EFE5D0'}
                  ribbon="#C9A961"
                  style={{ width: 32, height: 40 }}
                />
                <div>
                  <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-0.5">Хэлбэр</p>
                  <p className="font-cormorant text-base text-ink">{shapeItem?.name}</p>
                </div>
              </div>
              <span className="font-cormorant text-sm text-ink/30">Үнэгүй</span>
            </div>
          )
        })()}

        {/* Боолтын төрөл */}
        {!ready && wrapTypeItem && (
          <div className="px-5 py-4 border-b border-gold-light/60 flex items-center justify-between">
            <div>
              <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-0.5">Боолтын төрөл</p>
              <p className="font-cormorant text-base text-ink">{wrapTypeItem.name}</p>
            </div>
            <span className="font-cormorant text-base text-gold-dark">{fmt(wrapTypeCost)}</span>
          </div>
        )}

        {/* Wrapping */}
        {!ready && <div className="px-5 py-4 border-b border-gold-light/60 flex items-center justify-between">
          <div>
            <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-0.5">Боолтын цаас</p>
            <p className="font-cormorant text-base text-ink">{wrappingItem?.name}</p>
          </div>
          <span className="font-cormorant text-base text-gold-dark">{fmt(wrappingCost)}</span>
        </div>}

        {/* Ribbon */}
        <div className="px-5 py-4 border-b border-gold-light/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: ribbonItem?.color }} />
            <div>
              <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-0.5">Туузаа</p>
              <p className="font-cormorant text-base text-ink">{ribbonItem?.name} туузаа</p>
            </div>
          </div>
          <span className="font-cormorant text-sm text-ink/30">Үнэгүй</span>
        </div>

        {/* NFC chip content */}
        {gift.nfcText && (
          <div className="px-5 py-4 border-b border-gold-light/60">
            <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-1 flex items-center gap-1.5">
              <span>📲</span> NFC chip бичлэг
            </p>
            <p className="font-cormorant text-base text-ink/70 italic">"{gift.nfcText}"</p>
          </div>
        )}

        {/* Digital gift summary */}
        {hasGiftContent && (
          <div className="px-5 py-4 border-b border-gold-light/60">
            <p className="font-cormorant tracking-widest text-xs uppercase text-gold-dark/60 mb-2 flex items-center gap-1.5">
              <span>🎁</span> Дижитал бэлэг
            </p>
            <div className="flex flex-wrap gap-2">
              {gift.recipientName && (
                <span className="text-xs font-cormorant px-2.5 py-1 rounded-full bg-gold-light/40 text-ink/70">
                  💌 {gift.recipientName}-д
                </span>
              )}
              {gift.letterText && (
                <span className="text-xs font-cormorant px-2.5 py-1 rounded-full bg-gold-light/40 text-ink/70">
                  ✍ Захидал
                </span>
              )}
              {gift.musicUrl && (
                <span className="text-xs font-cormorant px-2.5 py-1 rounded-full bg-gold-light/40 text-ink/70">
                  🎵 Дуу
                </span>
              )}
              {gift.photos?.length > 0 && (
                <span className="text-xs font-cormorant px-2.5 py-1 rounded-full bg-gold-light/40 text-ink/70">
                  📸 {gift.photos.length} зураг
                </span>
              )}
            </div>
          </div>
        )}

        {/* Хүргэлт */}
        {zoneItem && (
          <div className="px-5 py-4 border-b border-gold-light/60">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-1 flex items-center gap-1.5">
                  <span>🚚</span> Хүргэлт
                </p>
                <p className="font-cormorant text-base text-ink">
                  {zoneItem.name} дүүрэг
                </p>
                {dv.address && (
                  <p className="font-cormorant text-sm text-ink/60 mt-0.5 whitespace-pre-line break-words">
                    {dv.address}
                  </p>
                )}
                {dv.note && (
                  <p className="font-cormorant text-sm text-ink/40 mt-0.5">{dv.note}</p>
                )}
                <p className="font-cormorant text-sm text-ink/60 mt-1.5">
                  {formatDate(dv.date)}
                  {slotItem && <span className="text-ink/40"> · {slotItem.label}</span>}
                </p>
                <p className="font-cormorant text-sm text-ink/60 mt-0.5">
                  Хүлээн авагч: {dv.recipientName}
                  <span className="text-ink/40"> · {dv.recipientPhone}</span>
                </p>
                {dv.surprise && (
                  <span className="inline-block mt-2 text-xs font-cormorant px-2.5 py-1 rounded-full bg-gold-light/40 text-ink/70">
                    🤫 Гэнэтийн бэлэг — урьдчилж залгахгүй
                  </span>
                )}
              </div>
              <span className="font-cormorant text-base text-gold-dark whitespace-nowrap">
                {waived > 0 && <span className="line-through text-ink/35 text-sm mr-1.5">{fmt(waived)}</span>}
                {feeNegotiable ? 'Тохиролцоно' : freeDelivery ? 'Үнэгүй' : fmt(deliveryFee)}
              </span>
            </div>
          </div>
        )}

        {/* Grand total */}
        <div className="px-5 py-4"
          style={{ background: 'linear-gradient(135deg, #F4EBD3 0%, #FEF8EC 100%)' }}
        >
          <div className="flex items-center justify-between text-ink/60">
            <span className="font-cormorant text-base">Баглаа</span>
            <span className="font-cormorant text-base">{fmt(subtotal)}</span>
          </div>
          {promoDiscount > 0 && (
            <div className="flex items-center justify-between mt-1" style={{ color: '#B4383F' }}>
              <span className="font-cormorant text-base">{PROMO.label} −{PROMO.percent}%</span>
              <span className="font-cormorant text-base">−{fmt(promoDiscount)}</span>
            </div>
          )}
          {couponDiscount > 0 && (
            <div className="flex items-center justify-between mt-1" style={{ color: '#B4383F' }}>
              <span className="font-cormorant text-base">Баярын код {coupon.code} −{coupon.percent}%</span>
              <span className="font-cormorant text-base">−{fmt(couponDiscount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-ink/60 mt-1">
            <span className="font-cormorant text-base">Хүргэлт</span>
            <span className="font-cormorant text-base">
              {waived > 0 && <span className="line-through text-ink/35 text-sm mr-1.5">{fmt(waived)}</span>}
              {feeNegotiable ? 'Тохиролцоно' : freeDelivery ? 'Үнэгүй' : fmt(deliveryFee)}
            </span>
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gold-mid/25">
            <span className="font-playfair text-lg text-ink">Нийт дүн</span>
            <span className="inline-flex items-baseline gap-2">
              {savings > 0 && (
                <span className="font-cormorant text-base line-through text-ink/35">{fmt(grandTotal + savings)}</span>
              )}
              <span className="font-playfair text-2xl text-ink">{fmt(grandTotal)}</span>
            </span>
          </div>
          {savings > 0 && (
            <div className="mt-3 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3"
              style={{ background: 'rgba(180,56,63,0.08)', border: '1px solid rgba(180,56,63,0.25)' }}>
              <span className="font-cormorant text-base" style={{ color: '#8E2A35' }}>
                🎉 Та энэ захиалгаар хэмнэлээ
                <span className="block text-xs opacity-75">
                  {discount > 0 && <>хямдрал {fmt(discount)}</>}
                  {discount > 0 && waived > 0 && ' + '}
                  {waived > 0 && <>үнэгүй хүргэлт {fmt(waived)}</>}
                </span>
              </span>
              <span className="font-playfair text-2xl whitespace-nowrap" style={{ color: '#B4383F' }}>{fmt(savings)}</span>
            </div>
          )}
          {feeNegotiable && (
            <p className="font-cormorant text-xs text-ink/45 mt-2">
              Бүсээс гадуурх хүргэлтийн төлбөр нийт дүнд ороогүй — утсаар тохирно.
            </p>
          )}
        </div>
      </div>

      {/* Баяр — бүртгэлтэй бол календарьт хадгалж, жил бүр сануулна */}
      <div className="rounded-2xl border border-gold-light/80 px-5 py-5 mb-6 bg-white/40">
        <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-1">🎁 Ямар баярт зориулсан бэ?</p>
        <p className="font-cormorant text-sm text-ink/40 mb-3">Заавал биш — сонговол дараа жил нь танд сануулна</p>
        <div className="flex flex-wrap gap-2">
          {OCCASION_TYPES.map((t) => {
            const on = order.occasion?.type === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChange({ occasion: { remember: !!me, ...order.occasion, type: on ? '' : t.id } })}
                className={`px-3 py-1.5 rounded-full border font-cormorant text-sm transition-colors ${on ? 'border-gold-mid bg-gold-light/50 text-ink' : 'border-gold-light/80 text-ink/60 hover:border-gold-mid'}`}
              >
                {t.emoji} {t.label}
              </button>
            )
          })}
        </div>
        {order.occasion?.type && (
          <div className="mt-4 flex flex-col gap-3">
            <div>
              <label className="font-cormorant text-sm text-ink/60 mb-1 block">Хэнд (заавал биш)</label>
              <input
                type="text"
                value={order.occasion.relation || ''}
                onChange={(e) => onChange({ occasion: { ...order.occasion, relation: e.target.value } })}
                placeholder="Жишээ нь: Ээж, Эхнэр, Найз Сараа"
                maxLength={60}
                className="w-full rounded-xl border px-4 py-2.5 font-cormorant text-base text-ink placeholder-ink/30 bg-white/60 focus:outline-none border-gold-light/80 focus:border-gold-mid"
              />
            </div>
            {me ? (
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!order.occasion.remember}
                  onChange={(e) => onChange({ occasion: { ...order.occasion, remember: e.target.checked } })}
                  className="mt-1 accent-[#C9A961]"
                />
                <span className="font-cormorant text-base text-ink/70">
                  Миний календарьт хадгалж, дараа жил нь 7 хоногийн өмнө сануулах
                  <span className="block text-sm text-ink/40">Хүргэлтийн огноо ({formatDate(dv.date)})-гоор хадгална</span>
                </span>
              </label>
            ) : (
              <p className="font-cormorant text-sm text-ink/55">
                💡 <Link to="/account" target="_blank" className="text-gold-dark underline">Бүртгүүлбэл</Link> энэ өдрийг жил бүр 7 хоногийн өмнө сануулж, урьдчилсан захиалгад 20% хямдрал санал болгоно.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Хямдралын код (баярын сануулгаар ирсэн) */}
      <div className="rounded-2xl border border-gold-light/80 px-5 py-4 mb-6 bg-white/40">
        <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-2">Хямдралын код</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCoupon(null); setCouponMsg('') }}
            placeholder="TS-XXXXXX"
            maxLength={12}
            className="flex-1 min-w-0 rounded-xl border px-4 py-2.5 font-cormorant text-base text-ink placeholder-ink/30 bg-white/60 focus:outline-none border-gold-light/80 focus:border-gold-mid uppercase"
          />
          <button
            type="button"
            onClick={() => applyCoupon()}
            className="px-4 rounded-xl border border-gold-mid font-cormorant text-sm tracking-widest uppercase text-gold-dark hover:bg-gold-light/40"
          >
            Хэрэглэх
          </button>
        </div>
        {coupon && !promoOn && (
          <p className="font-cormorant text-sm text-green-700 mt-2">✓ {coupon.percent}% хямдрал хэрэглэгдлээ</p>
        )}
        {coupon && promoOn && (
          <p className="font-cormorant text-sm text-ink/55 mt-2">
            Одоо {PROMO.label} идэвхтэй байгаа тул код давхар хэрэглэгдэхгүй — кодоо дараагийн захиалгадаа хэрэглэж болно.
          </p>
        )}
        {couponMsg && <p className="font-cormorant text-sm text-red-400 mt-2">{couponMsg}</p>}
      </div>

      {/* Contact form */}
      <div className="rounded-2xl border border-gold-light/80 px-5 py-5 mb-6 bg-white/40">
        <p className="font-cormorant tracking-widest text-xs uppercase text-ink/40 mb-1">Захиалагч</p>
        <p className="font-cormorant text-sm text-ink/40 mb-4">
          Захиалга баталгаажуулах, хүргэлтийн явцыг мэдэгдэхэд энэ дугаарт холбогдоно
        </p>
        <div className="flex flex-col gap-4">
          <div>
            <label className="font-cormorant text-sm text-ink/60 mb-1 block">Таны нэр</label>
            <input
              type="text"
              value={order.name}
              onChange={(e) => { onChange({ name: e.target.value }); setErrors((err) => ({ ...err, name: '' })) }}
              placeholder="Нэрийг бичнэ үү"
              className={`w-full rounded-xl border px-4 py-2.5 font-cormorant text-base text-ink placeholder-ink/30 bg-white/60 focus:outline-none transition-colors ${errors.name ? 'border-red-300' : 'border-gold-light/80 focus:border-gold-mid'}`}
            />
            {errors.name && <p className="font-cormorant text-xs text-red-400 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="font-cormorant text-sm text-ink/60 mb-1 block">Утасны дугаар</label>
            <input
              type="tel"
              value={order.phone}
              onChange={(e) => { onChange({ phone: e.target.value }); setErrors((err) => ({ ...err, phone: '' })) }}
              placeholder="8844 4310 эсвэл +82 10 1234 5678"
              autoComplete="tel"
              maxLength={24}
              className={`w-full rounded-xl border px-4 py-2.5 font-cormorant text-base text-ink placeholder-ink/30 bg-white/60 focus:outline-none transition-colors ${errors.phone ? 'border-red-300' : 'border-gold-light/80 focus:border-gold-mid'}`}
            />
            {errors.phone && <p className="font-cormorant text-xs text-red-400 mt-1">{errors.phone}</p>}
          </div>
        </div>
      </div>

      {errors.submit && (
        <div className="mb-4 rounded-xl border border-red-300 bg-red-50/70 px-4 py-3 font-cormorant text-base text-red-600">
          ⚠ {errors.submit}
          {errors.stock && (
            <span className="block text-sm text-red-500/80 mt-0.5">Цэцгийн сонголтоо өөрчлөөд дахин оролдоно уу.</span>
          )}
        </div>
      )}

      {/* Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center">
        <button
          onClick={onPrev}
          className="font-cormorant text-sm tracking-widest uppercase text-ink/40 hover:text-ink/70 transition-colors"
        >
          ← Буцах
        </button>
        <button
          onClick={handleSubmit}
          disabled={saving}
          className={`group relative px-12 py-4 font-cormorant text-base tracking-widest uppercase overflow-hidden w-full sm:w-auto ${saving ? 'opacity-60 cursor-wait' : ''}`}
        >
          <span className="absolute inset-0 transition-opacity duration-300"
            style={{ background: 'linear-gradient(135deg, #F4EBD3, #C9A961, #8A6E2F)' }}
          />
          {!saving && (
            <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{ background: 'linear-gradient(135deg, #8A6E2F, #C9A961, #F4EBD3)' }}
            />
          )}
          <span className="relative text-ink font-medium flex items-center justify-center gap-2">
            {saving ? 'Хадгалж байна…' : '💳 QPay-аар төлөх'}
          </span>
        </button>
      </div>

      {/* QPay төлбөрийн цонх */}
      {showQpay && giftId && (
        <QpayModal
          orderId={giftId}
          amount={grandTotal}
          onPaid={handlePaid}
          onClose={() => setShowQpay(false)}
        />
      )}
    </div>
  )
}
