import { useEffect, useState } from 'react'
import BouquetPreview from './BouquetPreview'
import { RIBBONS } from './Step3Ribbon'
import { findWrapType } from '../../lib/wrapTypes'

/* Захиалгын төлвөөс харагдацын тохиргоог гаргана */
function previewProps(order, catalog, wrappings) {
  return {
    selected: order.flowers,
    catalog,
    wrap: wrappings.find((w) => w.id === order.wrapping),
    wrapType: order.wrapType,
    ribbon: RIBBONS.find((r) => r.id === order.ribbon),
  }
}

export function PreviewCard({ order, catalog, wrappings, className = '' }) {
  const p = previewProps(order, catalog, wrappings)
  const count = Object.values(order.flowers).reduce((a, b) => a + b, 0)
  const parts = [
    count > 0 && `${count} цэцэг`,
    findWrapType(order.wrapType)?.name,
    p.wrap?.name,
    p.ribbon && `${p.ribbon.name} тууз`,
  ].filter(Boolean)

  return (
    <div className={`rounded-2xl border border-gold-light/70 overflow-hidden ${className}`}
      style={{ background: 'linear-gradient(160deg, #FEFCF7, #F6EFE2)' }}>
      <p className="font-cormorant tracking-widest text-xs uppercase text-ink/50 text-center pt-4">Таны баглаа</p>
      <BouquetPreview {...p} className={`block w-full h-auto ${count ? '' : 'opacity-45'}`} />
      <div className="px-4 pb-4 text-center">
        <p className="font-cormorant text-base text-ink/75 leading-snug">
          {count ? parts.join(' · ') : 'Цэцгээ нэмэхэд баглаа тань энд бүтнэ'}
        </p>
        {count > 0 && (
          <p className="font-cormorant text-sm text-ink/50 mt-1 leading-snug">
            Жишээ зураг. Бодит баглаа бага зэрэг өөр харагдаж болно.
          </p>
        )}
      </div>
    </div>
  )
}

/* Компьютерт хажуугийн багана, утсанд дарж томруулдаг жижиг зураг */
export default function PreviewDock({ order, catalog, wrappings, children }) {
  const [open, setOpen] = useState(false)
  const [overFooter, setOverFooter] = useState(false)
  const hasFlowers = Object.values(order.flowers).some((q) => q > 0)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  /* Доод хэсэг жижиг зургийн доогуур орж ирэхэд зургийг нууна (80px = bottom-20) */
  useEffect(() => {
    const footer = document.querySelector('footer')
    if (!footer) return
    const io = new IntersectionObserver(
      ([e]) => setOverFooter(e.isIntersecting),
      { rootMargin: '0px 0px -80px 0px' },
    )
    io.observe(footer)
    return () => io.disconnect()
  }, [])

  return (
    <div className="lg:flex lg:gap-8">
      <div className="flex-1 min-w-0">{children}</div>

      <aside className="hidden lg:block w-80 flex-shrink-0">
        <PreviewCard order={order} catalog={catalog} wrappings={wrappings} className="sticky top-24" />
      </aside>

      {hasFlowers && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Баглаагаа томоор харах"
          className={`lg:hidden fixed right-3 bottom-20 z-40 w-[72px] rounded-2xl border-2 border-gold-mid/70 shadow-xl bg-cream overflow-hidden active:scale-95 transition-all duration-200 ${overFooter ? 'invisible opacity-0' : ''}`}
        >
          <BouquetPreview {...previewProps(order, catalog, wrappings)} className="block w-full h-auto" />
        </button>
      )}

      {open && (
        <div
          role="dialog" aria-modal="true" aria-label="Таны баглаа"
          onClick={() => setOpen(false)}
          className="lg:hidden fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 p-5 bg-ink/60"
        >
          <div className="w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <PreviewCard order={order} catalog={catalog} wrappings={wrappings} />
          </div>
          <button type="button" autoFocus onClick={() => setOpen(false)}
            className="font-cormorant text-lg text-ink bg-cream rounded-full px-8 py-2.5">
            Хаах
          </button>
        </div>
      )}
    </div>
  )
}
