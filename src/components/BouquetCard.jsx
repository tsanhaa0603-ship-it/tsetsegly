import { Link, useNavigate } from 'react-router-dom'
import { bouquetImages, isVideo } from '../lib/bouquetImages'
import { readyOrderState } from '../lib/readyOrder'
import Price from './Price'

/* slug байхгүй баглаа (хуучин бичлэг) дээр /ready/undefined руу
   заасан эвдэрсэн холбоос үүсгэхгүй: энгийн элемент болгож харуулна. */
function MaybeLink({ slug, className, children }) {
  if (!slug) return <div className={className}>{children}</div>
  return <Link to={`/ready/${slug}`} className={className}>{children}</Link>
}

/* Бэлэн баглааны карт: нүүр, жагсаалт, "Бусад баглаа" гурвуулаа үүнийг ашиглана */
export default function BouquetCard({ bouquet: b, headingLevel: H = 'h2' }) {
  const navigate = useNavigate()
  const media = bouquetImages(b)
  const imgs = media.filter((x) => !isVideo(x))
  const hasVideo = media.length > imgs.length

  return (
    <article className="group flex flex-col">
      <MaybeLink slug={b.slug} className="flex flex-col flex-1 rounded-2xl">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gold-light">
          {imgs[0] && (
            <img src={imgs[0]} alt={b.name} loading="lazy" className="w-full h-full object-cover" />
          )}
          {imgs[1] && (
            <img src={imgs[1]} alt="" aria-hidden="true" loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-500 [@media(hover:hover)]:group-hover:opacity-100" />
          )}
          {hasVideo && (
            <span role="img" aria-label="Бичлэгтэй" className="absolute bottom-3 right-3 w-8 h-8 rounded-full flex items-center justify-center bg-cream/90 text-ink">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </span>
          )}
        </div>
        <H className="font-playfair italic text-xl sm:text-2xl leading-tight text-ink mt-4 transition-colors group-hover:text-gold-dark">
          {b.name}
        </H>
        <p className="font-cormorant text-base text-ink/75 mt-1 line-clamp-2 sm:line-clamp-3">{b.contents}</p>
      </MaybeLink>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Price value={b.price} className="font-playfair text-xl text-gold-dark" />
        <button type="button" onClick={() => navigate('/build', { state: readyOrderState(b) })}
          aria-label={`Захиалах: ${b.name}`} className="btn btn-gold btn-sm">
          Захиалах
        </button>
      </div>
    </article>
  )
}

/* Уншиж байх үеийн хоосон карт: хуудас үсрэхгүй */
export function BouquetCardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="aspect-[4/5] rounded-2xl bg-gold-light/70" />
      <div className="h-5 w-2/3 rounded bg-gold-light/70 mt-4" />
      <div className="h-4 w-full rounded bg-gold-light/50 mt-3" />
      <div className="h-11 w-full rounded-xl bg-gold-light/50 mt-4" />
    </div>
  )
}
