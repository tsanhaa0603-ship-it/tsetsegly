import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Hero from '../components/Hero'
import { fetchReadyBouquets } from '../lib/api'
import Price from '../components/Price'
import PromoBanner from '../components/PromoBanner'

/* slug байхгүй баглаа дээр /ready/undefined руу заасан
   эвдэрсэн холбоос үүсгэхгүй — энгийн элемент болгож харуулна. */
function MaybeLink({ slug, className, style, children }) {
  if (!slug) return <div className={className} style={style}>{children}</div>
  return <Link to={`/ready/${slug}`} className={className} style={style}>{children}</Link>
}

/* Нүүр хуудасны "Бэлэн баглаа" хэсэг */
function ReadySection() {
  const navigate = useNavigate()
  const [bouquets, setBouquets] = useState([])

  useEffect(() => {
    let active = true
    fetchReadyBouquets().then((b) => { if (active) setBouquets(b.slice(0, 3)) })
    return () => { active = false }
  }, [])

  if (bouquets.length === 0) return null

  return (
    <section className="px-6 py-20" style={{ background: '#FAF7F2' }}>
      <div className="max-w-5xl mx-auto">
        <PromoBanner className="mb-10 max-w-2xl mx-auto" />
        <div className="text-center mb-12">
          <p className="font-cormorant tracking-[0.4em] text-sm uppercase text-gold-dark/70 mb-3">Бэлэн цуглуулга</p>
          <h2 className="font-playfair italic text-4xl md:text-5xl text-ink">Бэлэн баглаа</h2>
          <div className="w-16 h-px mx-auto mt-5" style={{ background: 'linear-gradient(90deg, transparent, #C9A961, transparent)' }} />
          <p className="font-cormorant text-lg text-ink/60 mt-5 max-w-lg mx-auto">
            Манай гар хийцийн бэлэн баглаануудаас сонгоод, шууд захиалаарай.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {bouquets.map((b) => (
            <div
              key={b._id}
              className="group rounded-2xl border border-gold-light/70 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              style={{ background: 'linear-gradient(160deg, #FFFDF8, #FAF7F2)' }}
            >
              <MaybeLink slug={b.slug} className="relative aspect-[4/3] overflow-hidden block" style={{ background: '#FAF7F2' }}>
                {b.image
                  ? <img src={b.image} alt={b.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                  : <div className="w-full h-full flex items-center justify-center text-5xl">💐</div>}
              </MaybeLink>
              <div className="p-5 flex flex-col flex-1">
                <h3 className="font-playfair italic text-xl text-ink mb-1">
                  <MaybeLink slug={b.slug} className="hover:text-gold-dark transition-colors">{b.name}</MaybeLink>
                </h3>
                <p className="font-cormorant text-sm text-ink/55 flex-1">{b.contents}</p>
                <div className="flex items-center justify-between mt-3">
                  <Price value={b.price} className="font-playfair text-lg" style={{ color: '#8A6E2F' }} />
                  <button
                    onClick={() => navigate('/build', { state: { preset: b.preset, startStep: 3 } })}
                    className="font-cormorant text-sm tracking-widest uppercase text-gold-dark border-b border-gold-mid/50 hover:border-gold-mid transition-colors pb-0.5"
                  >
                    Сонгох →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-10">
          <Link
            to="/ready"
            className="font-cormorant text-base tracking-widest uppercase text-ink/70 hover:text-ink border-b border-gold-mid/50 pb-0.5 transition-colors"
          >
            Бүх бэлэн баглаа үзэх →
          </Link>
        </div>
      </div>
    </section>
  )
}

/* "Миний календарь" урилга */
function CalendarInvite() {
  return (
    <section className="px-6 py-16" style={{ background: 'linear-gradient(160deg, #FEFCF7, #F4EBD3)' }}>
      <div className="max-w-3xl mx-auto text-center">
        <div className="text-5xl mb-4">🗓</div>
        <h2 className="font-playfair italic text-3xl md:text-4xl text-ink">Чухал өдрүүдээ бүү март</h2>
        <div className="w-16 h-px mx-auto mt-5" style={{ background: 'linear-gradient(90deg, transparent, #C9A961, transparent)' }} />
        <p className="font-cormorant text-lg text-ink/65 mt-5 max-w-xl mx-auto leading-relaxed">
          Хайртай хүмүүсийнхээ төрсөн өдөр, ойн баярыг тэмдэглээд орхи. Баяр болохоос
          <b> 7 хоногийн өмнө</b> бид сануулж, урьдчилсан захиалгад{' '}
          <b style={{ color: '#B4383F' }}>20% хямдрал</b> санал болгоно.
        </p>
        <Link to="/account"
          className="inline-block mt-7 font-cormorant tracking-widest uppercase text-sm px-8 py-3 rounded-full text-white transition-transform hover:-translate-y-0.5"
          style={{ background: 'linear-gradient(135deg, #C9A961, #8A6E2F)' }}>
          Календараа үүсгэх
        </Link>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <main>
      <Hero />
      <ReadySection />
      <CalendarInvite />
    </main>
  )
}
