import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Hero from '../components/Hero'
import { fetchReadyBouquets } from '../lib/api'
import PromoBanner from '../components/PromoBanner'
import BouquetCard, { BouquetCardSkeleton } from '../components/BouquetCard'

function ReadySection() {
  const [bouquets, setBouquets] = useState(null)

  useEffect(() => {
    let active = true
    fetchReadyBouquets().then((b) => { if (active) setBouquets(b.slice(0, 4)) })
    return () => { active = false }
  }, [])

  return (
    <section className="px-4 sm:px-6 pt-14 pb-16 md:pt-20 md:pb-24">
      <div className="max-w-6xl mx-auto">
        <PromoBanner className="mb-12 max-w-2xl mx-auto" />
        {bouquets?.length !== 0 && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 mb-8 md:mb-10">
              <h2 className="font-playfair italic text-4xl md:text-5xl text-ink">Бэлэн баглаа</h2>
              <Link to="/ready" className="link-more">Бүх баглааг үзэх</Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
              {bouquets === null
                ? Array.from({ length: 4 }, (_, i) => <BouquetCardSkeleton key={i} />)
                : bouquets.map((b) => <BouquetCard key={b._id} bouquet={b} headingLevel="h3" />)}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

/* Өөрөө бүтээх: манай каталогийн жинхэнэ цэцгүүд */
const STEMS = ['rose-red', 'peony-pink', 'hydrangea-blue', 'tulip-yellow', 'gerbera-pink', 'lily-white']

function BuildSection() {
  return (
    <section className="bg-gold-light/50 px-4 sm:px-6 py-14 md:py-20">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-[2fr_3fr] gap-10 lg:gap-14 items-center">
        <div>
          <h2 className="font-playfair italic text-4xl md:text-5xl leading-tight text-ink">Өөрөө бүтээх</h2>
          <p className="font-cormorant text-xl text-ink/80 leading-relaxed mt-4 max-w-md">
            Цэцэг, боолт, туузаа сонгоход баглаа тань дэлгэцэн дээр бүтнэ. Дараа нь мэндчилгээ,
            хүргүүлэх хаягаа бичээд захиална.
          </p>
          <Link to="/build" className="btn btn-gold mt-7 w-full sm:w-auto">Баглаа бүтээх</Link>
        </div>
        <div aria-hidden="true" className="grid grid-cols-3 gap-2 sm:gap-3">
          {STEMS.map((id) => (
            <img key={id} src={`/flowers/${id}.png`} alt="" loading="lazy"
              className="w-full aspect-square object-cover rounded-xl bg-white" />
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <main className="bg-cream">
      <Hero />
      <ReadySection />
      <BuildSection />
    </main>
  )
}
