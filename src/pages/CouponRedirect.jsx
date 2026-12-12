import { useEffect, useState } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import { checkCoupon, setPendingCoupon } from '../lib/customer'

/* SMS дээрх богино холбоос: /r/TS-XXXXXX
   Кодыг хадгалаад санал болгосон баглаа (эсвэл баглаа бүтээх) руу шилжүүлнэ.
   Код захиалгын сүүлийн алхамд автоматаар хэрэглэгдэнэ. */
export default function CouponRedirect() {
  const { code } = useParams()
  const [to, setTo] = useState(null)

  useEffect(() => {
    checkCoupon(code)
      .then((c) => {
        setPendingCoupon(c.code)
        setTo(c.suggestedBouquet ? `/ready/${c.suggestedBouquet}` : '/build')
      })
      .catch(() => setTo('/ready'))
  }, [code])

  if (to) return <Navigate to={to} replace />
  return (
    <div className="min-h-screen bg-cream pt-32 text-center font-cormorant text-ink/50">
      Таны хямдралыг идэвхжүүлж байна…
    </div>
  )
}
