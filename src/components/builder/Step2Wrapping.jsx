import { useState } from 'react'
import WizardNav from './WizardNav'
import { WRAP_TYPES } from '../../lib/wrapTypes'
import Price from '../Price'
import { DEFAULT_WRAPPINGS, WRAP_CATEGORIES } from '../../lib/wrappings'

/* Боолтын зураг — файл байхгүй бол өнгөт талбар руу шилжинэ */
function WrapVisual({ wrap, className = '', fallbackClassName = '' }) {
  const [failed, setFailed] = useState(false)

  if (wrap?.image && !failed) {
    return (
      <img
        src={wrap.image}
        alt={wrap.name}
        onError={() => setFailed(true)}
        loading="lazy"
        className={className}
      />
    )
  }
  return <div className={`${className} ${fallbackClassName}`} style={{ background: wrap?.dot || '#E8DCC4' }} />
}

/* ─── Main Component ─── */
export default function Step2Wrapping({
  selectedType, onChangeType, selected, onChange, onNext, onPrev, wrappings,
}) {
  const catalog = wrappings?.length ? wrappings : DEFAULT_WRAPPINGS
  const [cat, setCat] = useState('all')
  const canProceed = selectedType && selected

  // Идэвхтэй ангиллын боолтууд
  const visible = cat === 'all' ? catalog : catalog.filter((w) => w.category === cat)
  // Зөвхөн боолт байгаа ангиллыг харуулна
  const cats = WRAP_CATEGORIES.filter((c) => catalog.some((w) => w.category === c.key))

  function countOf(key) {
    return key === 'all' ? catalog.length : catalog.filter((w) => w.category === key).length
  }

  return (
    <div>
      <div className="flex flex-col gap-8">

          {/* ── Section 1: Боолтын төрөл ── */}
          <div>
            <div className="mb-4">
              <h2 className="font-playfair italic text-2xl text-ink">Боолтын төрөл</h2>
              <p className="font-cormorant text-ink/65 mt-0.5">Баглаагаа хэрхэн боолгохыг сонгоно уу</p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-md">
              {WRAP_TYPES.map((t) => {
                const active = selectedType === t.id
                return (
                  <button
                    key={t.id}
                    onClick={() => onChangeType(t.id)}
                    className={`relative rounded-xl border text-left px-4 py-3.5 transition-all duration-200 ${
                      active
                        ? 'border-gold-mid shadow-md shadow-gold-mid/25 scale-[1.02]'
                        : 'border-gold-light/50 hover:border-gold-mid/50'
                    }`}
                    style={{ background: active ? 'linear-gradient(160deg, #FFFDF8, #FEF6E4)' : '#FDFAF5' }}
                  >
                    {active && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-cream"
                        style={{ background: 'linear-gradient(135deg, #C9A961, #8A6E2F)' }}>
                        ✓
                      </div>
                    )}
                    <p className={`font-playfair text-base leading-tight ${active ? 'text-ink' : 'text-ink/70'}`}>{t.name}</p>
                    <p className="font-cormorant text-xs text-ink/65 mt-0.5">{t.desc}</p>
                    <p className="font-cormorant text-sm mt-1.5" style={{ color: '#8A6E2F' }}>
                      <Price value={t.price} prefix="+" className="font-cormorant text-sm" style={{ color: '#8A6E2F' }} />
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* ── Section 2: Wrapping ── */}
          <div>
            <div className="flex items-end justify-between mb-4 gap-3">
              <div>
                <h2 className="font-playfair italic text-2xl text-ink">Боолтын цаас</h2>
                <p className="font-cormorant text-ink/65 mt-0.5">{catalog.length} төрлөөс сонгоно уу</p>
              </div>
            </div>

            {/* Ангиллын шүүлт */}
            <div className="-mx-4 px-4 py-2 flex gap-2 overflow-x-auto [scrollbar-width:none] sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible mb-3">
              {[{ key: 'all', label: 'Бүгд' }, ...cats].map((c) => {
                const active = cat === c.key
                return (
                  <button
                    key={c.key}
                    onClick={() => setCat(c.key)}
                    className={`shrink-0 whitespace-nowrap min-h-11 flex items-center gap-1.5 rounded-full font-cormorant text-base px-4 py-2 transition-all duration-200 ${
                      active
                        ? 'text-ink font-medium shadow-md scale-105'
                        : 'text-ink/75 bg-white/60 border border-gold-light/70 hover:border-gold-mid/60 hover:text-ink'
                    }`}
                    style={active ? { background: 'linear-gradient(135deg, #F4EBD3, #C9A961)' } : undefined}
                  >
                    {c.label}
                    <span className={`text-xs ${active ? 'text-ink/65' : 'text-ink/65'}`}>{countOf(c.key)}</span>
                  </button>
                )
              })}
            </div>

            {/* Боолтын карт — зураг дүүрэн */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {visible.map((w) => {
                const active = selected === w.id
                return (
                  <button
                    key={w.id}
                    onClick={() => onChange(w.id)}
                    className={`group relative rounded-2xl overflow-hidden border-2 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl text-left ${
                      active
                        ? 'border-gold-mid shadow-lg shadow-gold-mid/30 ring-2 ring-gold-mid/30'
                        : 'border-gold-light/50 hover:border-gold-mid/70 shadow-sm'
                    }`}
                  >
                    {/* Зураг — харьцаа нь зурагтай тааруулсан тул бүтнээрээ харагдана */}
                    <div className="relative aspect-[7/5] overflow-hidden" style={{ background: '#FAF7F2' }}>
                      <WrapVisual
                        wrap={w}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      {/* Сонгосон тэмдэг */}
                      {active && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs text-cream shadow-md"
                          style={{ background: 'linear-gradient(135deg, #C9A961, #8A6E2F)' }}>
                          ✓
                        </div>
                      )}
                    </div>

                    {/* Нэр, үнэ — зургийн доор (зургийг халхлахгүй) */}
                    <div className="px-3 py-2.5" style={{ background: active ? 'linear-gradient(160deg, #FFFDF8, #FEF6E4)' : '#FFFFFF' }}>
                      <p className="font-playfair text-sm text-ink leading-tight truncate">{w.name}</p>
                      <p className="font-cormorant text-xs mt-0.5" style={{ color: '#8A6E2F' }}>
                        <Price value={w.price} prefix="+" className="font-cormorant text-xs" style={{ color: '#8A6E2F' }} />
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
      </div>

      <WizardNav onNext={onNext} onPrev={onPrev} nextDisabled={!canProceed} nextLabel="Туузаа сонгох" />
    </div>
  )
}
