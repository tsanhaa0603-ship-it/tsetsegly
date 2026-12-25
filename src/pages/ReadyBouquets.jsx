import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { fetchReadyBouquets } from '../lib/api'
import BouquetCard, { BouquetCardSkeleton } from '../components/BouquetCard'
import PageHead from '../components/PageHead'
import { salePrice } from '../lib/promo'

export default function ReadyBouquets() {
  const [bouquets, setBouquets] = useState(null)

  useEffect(() => {
    let active = true
    fetchReadyBouquets().then((b) => {
      // Хямдаас үнэтэй рүү: зарнаас орсон хүн эхлээд боломжийн үнийг харна
      if (active) setBouquets([...b].sort((x, y) => (Number(x.price) || 0) - (Number(y.price) || 0)))
    })
    return () => { active = false }
  }, [])

  const fromPrice = salePrice(bouquets?.find((b) => Number(b.price) > 0)?.price)

  return (
    <div className="bg-cream min-h-screen">
      <PageHead title="Бэлэн баглаа">
        Баглаа бүрт утсаар нээгддэг мэндчилгээ дагалдана: таны үг, дуу, зураг.
        {/* Үнэ ирэхээс өмнө ч зайг нь эзэлнэ: хуудас үсрэхгүй */}
        <span className="block mt-2 min-h-[1.65em] text-gold-dark font-medium">
          {fromPrice > 0 && <>₮{fromPrice.toLocaleString('mn-MN')}-өөс эхэлнэ</>}
        </span>
      </PageHead>

      <section className="px-4 sm:px-6 pb-20" aria-busy={bouquets === null}>
        <div className="max-w-6xl mx-auto">
          {bouquets?.length === 0 ? (
            <div className="text-center py-12">
              <p className="font-cormorant text-xl text-ink/75 mb-6">
                Одоогоор бэлэн баглаа алга байна. Цэцгээ сонгоод өөрөө баглаа бүтээгээрэй.
              </p>
              <Link to="/build" className="btn btn-gold">Баглаа бүтээх</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-14">
              {bouquets === null
                ? Array.from({ length: 6 }, (_, i) => <BouquetCardSkeleton key={i} />)
                : bouquets.map((b) => <BouquetCard key={b._id} bouquet={b} />)}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
