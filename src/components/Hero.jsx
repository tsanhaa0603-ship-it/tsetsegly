import { Link } from 'react-router-dom'
import { CITY_DELIVERY_FEE, LAST_SAME_DAY_HOUR } from '../lib/delivery'
import { PROMO, isPromoActive } from '../lib/promo'

/* Нүүр хэсэг: логоны ногоон дээр манай жинхэнэ баглаа.
   Утсан дээр зураг дээрээ, бичиг доороо; компьютерт зэрэгцэнэ. */
export default function Hero() {
  const freeDelivery = PROMO.freeDelivery && isPromoActive()
  return (
    <section className="on-dark relative overflow-hidden bg-forest pt-16 md:min-h-[min(100svh,800px)] md:flex md:items-center">
      <picture className="hero-photo block md:absolute md:inset-0">
        <source media="(min-width: 768px)" srcSet="/hero/roses.webp" width="1920" height="1084" />
        <img
          src="/hero/roses-mobile.webp"
          alt="Улаан, ягаан сарнайн баглаа, цагаан боолт, улаан тууз"
          width="900" height="966"
          fetchPriority="high"
          className="w-full h-[44svh] min-h-[260px] object-cover object-[50%_35%] md:h-full md:object-[78%_50%]"
        />
      </picture>
      {/* Зургийн ирмэг дэвсгэртээ уусна */}
      <div aria-hidden="true" className="hidden md:block absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-forest/90 via-forest/60 to-transparent" />

      <div className="relative w-full max-w-6xl mx-auto px-6 md:px-10 pb-12 md:py-16 before:absolute before:inset-x-0 before:bottom-[calc(100%-1px)] before:h-20 before:bg-gradient-to-b before:from-transparent before:to-forest md:before:hidden">
        <div className="relative max-w-md lg:max-w-xl">
          <h1 className="font-playfair italic text-[2.75rem] leading-[1.08] md:text-6xl lg:text-7xl text-cream">
            Made-to-order{' '}
            <span className="block text-gold-mid">flowers</span>
          </h1>
          <p className="font-cormorant text-xl md:text-2xl text-cream/90 leading-snug mt-4 md:mt-6 max-w-sm lg:max-w-md">
            Таны мэдрэмж, таны өнгө, таны түүхийг нэг баглаанд хувиргана.
          </p>
          <div className="mt-7 md:mt-9 flex flex-wrap gap-3">
            <Link to="/build" className="btn btn-gold grow sm:grow-0">Баглаа бүтээх</Link>
            <Link to="/ready" className="btn btn-cream grow sm:grow-0">Бэлэн баглаа үзэх</Link>
          </div>
          <p className="font-cormorant text-base text-cream/80 mt-6 pr-16 md:pr-0">
            {LAST_SAME_DAY_HOUR}:00 цагаас өмнө захиалбал өнөөдөртөө хүргэнэ.{' '}
            {freeDelivery ? 'Хүргэлт үнэгүй.' : `Хүргэлт ₮${CITY_DELIVERY_FEE.toLocaleString('mn-MN')}.`}
          </p>
        </div>
      </div>
    </section>
  )
}
