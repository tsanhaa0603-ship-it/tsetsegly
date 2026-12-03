import { PROMO, isPromoActive, promoRangeLabel } from '../lib/promo'

/* Хямдралын туузан зар — хямдралын хугацаанд л харагдана */
export default function PromoBanner({ className = '' }) {
  if (!isPromoActive()) return null
  return (
    <div
      className={`rounded-2xl px-5 py-3.5 text-center shadow-sm ${className}`}
      style={{ background: 'linear-gradient(135deg, #B4383F, #8E2A35)', color: '#FFF8EE' }}
    >
      <p className="font-playfair italic text-xl md:text-2xl leading-tight">
        {PROMO.label} — бүх захиалга <span className="font-semibold not-italic">−{PROMO.percent}%</span>
      </p>
      <p className="font-cormorant text-sm md:text-base tracking-wide opacity-90 mt-0.5">
        {promoRangeLabel()}
        {PROMO.freeDelivery && <> · Улаанбаатарт <b>хүргэлт үнэгүй</b></>}
      </p>
    </div>
  )
}
