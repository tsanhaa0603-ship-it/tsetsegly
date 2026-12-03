import { isPromoActive, salePrice } from '../lib/promo'

function fmt(n) {
  return '₮' + Number(n || 0).toLocaleString('mn-MN')
}

/* Үнэ — хямдралын үед анхны үнийг зурж, хажууд нь хямдарсан үнийг харуулна.
   prefix: '+' гэх мэт урд нь залгах тэмдэгт. */
export default function Price({ value, className = '', style, oldClassName = '', prefix = '' }) {
  if (!isPromoActive() || !value) {
    return <span className={className} style={style}>{prefix}{fmt(value)}</span>
  }
  return (
    <span className="inline-flex items-baseline gap-1.5 flex-wrap">
      <span className={`line-through text-ink/35 font-normal ${oldClassName}`} style={{ fontSize: '0.8em' }}>
        {prefix}{fmt(value)}
      </span>
      <span className={className} style={{ ...style, color: '#B4383F' }}>{prefix}{fmt(salePrice(value))}</span>
    </span>
  )
}
