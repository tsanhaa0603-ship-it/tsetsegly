import { useEffect, useRef, useState } from 'react'
import { videoPoster } from '../lib/bouquetImages'

/* Галерейн бичлэг — слайд нь харагдах үед л дуугүй, давтагдан тоглоно.
   Хуудас нээгдэхэд файлыг татахгүй (preload="none"). */
export default function GalleryVideo({ src, label, active }) {
  const ref = useRef(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (active && !calm) v.play().catch(() => {}) // хөтөч зөвшөөрөхгүй бол товчоор тоглуулна
    else v.pause()
  }, [active])

  function toggle() {
    const v = ref.current
    if (!v) return
    if (v.paused) v.play().catch(() => {})
    else v.pause()
  }

  return (
    <div className="relative w-full h-full flex-shrink-0 snap-center">
      <video
        ref={ref}
        src={src}
        poster={videoPoster(src)}
        aria-label={label}
        className="w-full h-full object-cover"
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        tabIndex={active ? 0 : -1}
        aria-label={playing ? 'Бичлэгийг зогсоох' : 'Бичлэгийг тоглуулах'}
        className="absolute right-3 bottom-3 w-10 h-10 rounded-full flex items-center justify-center text-ink/80 hover:text-ink transition"
        style={{ background: 'rgba(250,247,242,0.85)' }}
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
          {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5v14l11-7z" />}
        </svg>
      </button>
    </div>
  )
}
