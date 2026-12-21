import { useRef, useState } from 'react'
import GalleryVideo from './GalleryVideo'
import { isVideo, videoPoster } from '../lib/bouquetImages'

/* Баглааны зургийн галерей — утсан дээр хуруугаар гүйлгэнэ,
   компьютер дээр сум болон доорх жижиг зургаар солино. */
export default function ImageGallery({ images, alt, className = '' }) {
  const trackRef = useRef(null)
  const [index, setIndex] = useState(0)

  if (!images || images.length === 0) {
    return (
      <div className={`rounded-2xl border border-gold-light/70 aspect-[4/5] flex items-center justify-center text-7xl ${className}`}
        style={{ background: '#FAF7F2' }}>
        💐
      </div>
    )
  }

  function go(i) {
    const n = images.length
    const next = (i + n) % n
    const el = trackRef.current
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    setIndex(next)
  }

  function onScroll() {
    const el = trackRef.current
    if (!el || !el.clientWidth) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== index) setIndex(i)
  }

  const many = images.length > 1

  return (
    <div className={className}>
      <div className="relative rounded-2xl border border-gold-light/70 overflow-hidden" style={{ background: '#FAF7F2' }}>
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex overflow-x-auto snap-x snap-mandatory aspect-[4/5]"
          style={{ scrollbarWidth: 'none' }}
        >
          {images.map((src, i) => isVideo(src) ? (
            <GalleryVideo key={src} src={src} label={`${alt} — бичлэг`} active={i === index} />
          ) : (
            <img
              key={src}
              src={src}
              alt={i === 0 ? alt : `${alt} — зураг ${i + 1}`}
              className="w-full h-full object-cover flex-shrink-0 snap-center"
              loading={i === 0 ? 'eager' : 'lazy'}
              draggable={false}
            />
          ))}
        </div>

        {many && (
          <>
            <button
              type="button"
              aria-label="Өмнөх зураг"
              onClick={() => go(index - 1)}
              className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full items-center justify-center text-ink/80 hover:text-ink transition"
              style={{ background: 'rgba(250,247,242,0.85)' }}
            >‹</button>
            <button
              type="button"
              aria-label="Дараагийн зураг"
              onClick={() => go(index + 1)}
              className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full items-center justify-center text-ink/80 hover:text-ink transition"
              style={{ background: 'rgba(250,247,242,0.85)' }}
            >›</button>
            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={isVideo(src) ? 'Бичлэг' : `Зураг ${i + 1}`}
                  onClick={() => go(i)}
                  className="h-1.5 rounded-full transition-all"
                  style={{ width: i === index ? 18 : 6, background: i === index ? '#C9A961' : 'rgba(250,247,242,0.8)' }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {many && (
        <div className="flex gap-2 mt-3">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => go(i)}
              aria-label={isVideo(src) ? 'Бичлэг үзэх' : `Зураг ${i + 1} үзэх`}
              className={`relative w-16 aspect-[4/5] rounded-lg overflow-hidden border transition ${i === index ? 'border-gold-mid' : 'border-gold-light/60 opacity-60 hover:opacity-100'}`}
            >
              <img src={isVideo(src) ? videoPoster(src) : src} alt="" className="w-full h-full object-cover" loading="lazy" />
              {isVideo(src) && (
                <span className="absolute inset-0 flex items-center justify-center text-white" style={{ background: 'rgba(28,26,23,0.3)' }}>
                  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
