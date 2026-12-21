import { useId, useMemo, useState } from 'react'
import { flattenCatalog } from '../../lib/flowers'
import { layoutBouquet, bloomImage } from '../../lib/bouquetLayout'

const CX = 200
const TIE = 408 // тууз уях өндөр
const NO_WRAP = '#EFE5D0'
const NO_RIBBON = { color: '#C9A961', accent: '#8A6E2F' }

function Leaf({ x, y, rot, len, fill }) {
  return (
    <path
      d={`M0 0C${len * 0.34} ${-len * 0.3} ${len * 0.26} ${-len * 0.8} 0 ${-len}C${-len * 0.26} ${-len * 0.8} ${-len * 0.34} ${-len * 0.3} 0 0Z`}
      transform={`translate(${x} ${y}) rotate(${rot})`}
      fill={fill}
    />
  )
}

/* Нэг цэцэг: тасалсан зураг → байхгүй бол дугуй хүрээтэй зураг → өнгөт дугуй */
function Bloom({ bloom, meta, x, y, clipId, shadeId }) {
  const cut = bloomImage(meta.image)
  const [failed, setFailed] = useState([])
  const src = [cut, meta.image].find((s) => s && !failed.includes(s))
  const { r, rot } = bloom
  return (
    <g
      className="motion-safe:transition-transform motion-safe:duration-500"
      style={{ transform: `translate(${x}px, ${y}px) rotate(${rot}deg)` }}
    >
      <ellipse cy={r * 0.16} rx={r * 1.02} ry={r * 0.92} fill={`url(#${shadeId})`} />
      {src ? (
        <image
          href={src}
          x={-r} y={-r} width={r * 2} height={r * 2}
          preserveAspectRatio={src === cut ? 'xMidYMid meet' : 'xMidYMid slice'}
          clipPath={src === cut ? undefined : `url(#${clipId})`}
          onError={() => setFailed((f) => [...f, src])}
        />
      ) : (
        <circle r={r * 0.85} fill={meta.hex || '#DDACAB'} />
      )}
    </g>
  )
}

/* Сонголтоос баглааг шууд зурна. wrap — боолтын цаас, wrapType — 'simple' | 'fancy' */
export default function BouquetPreview({ selected, catalog, wrap, wrapType, ribbon, className, style }) {
  const uid = useId().replace(/[^\w]/g, '')
  const flat = useMemo(() => flattenCatalog(catalog), [catalog])
  const { blooms, radius } = useMemo(() => layoutBouquet(selected, flat), [selected, flat])

  const R = Math.max(radius, 62)
  const cy = TIE - 96 - R * 1.02
  const color = wrap?.svgWrap || wrap?.dot || NO_WRAP
  const bow = ribbon || NO_RIBBON
  const sheer = wrap?.category === 'sheer' || wrap?.category === 'mesh'
  const floral = /^floral/.test(wrap?.id || '') && wrap?.image
  const fancy = wrapType === 'fancy'

  const paper = floral ? `url(#${uid}photo)` : color
  const alpha = sheer ? 0.72 : 1
  const top = cy - R * 0.98 - 12
  const side = R + 24
  const mouth = cy + R * 0.42

  // Ар талын дэлгэсэн цааснууд
  const angles = fancy ? [-30, 30, -19, 19, -7, 8] : [-20, 20, 0]
  const sheetH = TIE - top
  const sheetW = R * (fancy ? 0.66 : 0.8)

  const label = blooms.length ? 'Таны сонгосон цэцэг, боолт, туузтай баглааны жишээ зураг' : 'Хоосон баглаа'

  return (
    <svg viewBox="0 0 400 500" role="img" aria-label={label} className={className} style={style}>
      <defs>
        <clipPath id={`${uid}clip`} clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".46" /></clipPath>
        <linearGradient id={`${uid}back`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".38" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".16" />
        </linearGradient>
        <linearGradient id={`${uid}l`} x1="0" y1="0" x2="1" y2=".25">
          <stop offset="0" stopColor="#000" stopOpacity=".1" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".3" />
          <stop offset="1" stopColor="#000" stopOpacity=".12" />
        </linearGradient>
        <linearGradient id={`${uid}r`} x1="1" y1="0" x2="0" y2=".25">
          <stop offset="0" stopColor="#000" stopOpacity=".16" />
          <stop offset=".4" stopColor="#fff" stopOpacity=".22" />
          <stop offset="1" stopColor="#000" stopOpacity=".04" />
        </linearGradient>
        <radialGradient id={`${uid}shade`}>
          <stop offset=".55" stopColor="#1E2A1B" stopOpacity=".5" />
          <stop offset="1" stopColor="#1E2A1B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}floor`}>
          <stop offset="0" stopColor="#2A241E" stopOpacity=".2" />
          <stop offset="1" stopColor="#2A241E" stopOpacity="0" />
        </radialGradient>
        {wrap?.category === 'mesh' && (
          <pattern id={`${uid}tex`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0H7M0 0V7" stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" />
          </pattern>
        )}
        {wrap?.category === 'textured' && (
          <pattern id={`${uid}tex`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <circle cx="4" cy="4" r="2.2" fill="#fff" fillOpacity=".22" />
          </pattern>
        )}
        {floral && (
          // Зургийн зүүн дээд буланд атираа байдаг тул баруун доод хэсгийг нь авна
          <pattern id={`${uid}photo`} width="150" height="100" patternUnits="userSpaceOnUse">
            <image href={wrap.image} x="-100" y="-70" width="250" height="180" preserveAspectRatio="xMidYMid slice" />
          </pattern>
        )}
      </defs>

      <ellipse cx={CX} cy="484" rx="92" ry="11" fill={`url(#${uid}floor)`} />

      {/* Ар талын цаас */}
      {angles.map((a, i) => {
        const w = sheetW
        const h = sheetH * (1 - Math.abs(a) * 0.0032)
        const d = `M-10 0L${-w} ${-h * 0.72}Q${-w * 0.98} ${-h * 0.86} ${-w * 0.7} ${-h * 0.9}Q${-w * 0.2} ${-h * 0.93} ${w * 0.05} ${-h}Q${w * 0.4} ${-h * 0.95} ${w * 0.78} ${-h * 0.88}Q${w} ${-h * 0.84} ${w} ${-h * 0.7}L10 0Z`
        return (
          <g key={a} transform={`translate(${CX} ${TIE}) rotate(${a})`} opacity={alpha}>
            <path d={d} fill={paper} />
            {fancy && i % 2 === 1 && <path d={d} fill="#fff" opacity=".28" />}
            <path d={d} fill={`url(#${uid}back)`} stroke="#2A241E" strokeOpacity=".1" />
          </g>
        )
      })}

      {/* Навч */}
      {blooms.length > 0 && Array.from({ length: 13 }, (_, i) => {
        const a = -205 + i * (230 / 12)
        const rad = (a * Math.PI) / 180
        return (
          <Leaf
            key={i}
            x={CX + Math.cos(rad) * R * 0.62} y={cy + Math.sin(rad) * R * 0.55}
            rot={a + 90} len={R * (i % 2 ? 0.5 : 0.42)} fill={i % 2 ? '#5E7F55' : '#7C9A6B'}
          />
        )
      })}
      {blooms.length > 0 && <ellipse cx={CX} cy={cy + R * 0.06} rx={R * 0.74} ry={R * 0.68} fill="#4F6E49" />}

      {/* Цэцгүүд */}
      {blooms.map((b) => (
        <Bloom key={b.id} bloom={b} meta={flat[b.key]} x={CX + b.x} y={cy + b.y} clipId={`${uid}clip`} shadeId={`${uid}shade`} />
      ))}

      {/* Доод талын иш */}
      {[-16, -8, 0, 8, 16].map((dx) => (
        <path key={dx} d={`M${CX + dx * 0.5} ${TIE}L${CX + dx * 1.7} 474`} stroke={dx % 16 ? '#7C9A6B' : '#5E7F55'} strokeWidth="5" strokeLinecap="round" />
      ))}

      {/* Урд талын цаас */}
      {[
        ['l', `M${CX - side} ${mouth - 26}Q${CX - side * 0.5} ${mouth + 34} ${CX + side * 0.34} ${mouth + 58}L${CX + 15} ${TIE}L${CX + 40} 456Q${CX} 446 ${CX - 38} 458L${CX - 15} ${TIE}Z`],
        ['r', `M${CX + side} ${mouth - 26}Q${CX + side * 0.45} ${mouth + 22} ${CX - side * 0.16} ${mouth + 74}L${CX - 13} ${TIE}L${CX + 15} ${TIE}Z`],
      ].map(([s, d]) => (
        <g key={s} opacity={sheer ? 0.86 : 1}>
          <path d={d} fill={paper} />
          {(wrap?.category === 'mesh' || wrap?.category === 'textured') && <path d={d} fill={`url(#${uid}tex)`} />}
          <path d={d} fill={`url(#${uid}${s})`} stroke="#2A241E" strokeOpacity=".12" />
        </g>
      ))}

      {/* Тууз */}
      <g transform={`translate(${CX} ${TIE})`} stroke={bow.accent} strokeOpacity=".55" strokeWidth="1">
        <path d="M-4 4C-16 28 -22 44 -34 66L-22 63L-16 73C-8 50 0 28 4 6Z" fill={bow.color} />
        <path d="M4 4C14 26 22 40 36 58L25 59L21 70C10 48 2 28 -2 6Z" fill={bow.color} />
        <rect x="-19" y="-7" width="38" height="14" rx="5" fill={bow.color} />
        <path d="M0 0C-20 -30 -56 -28 -54 -4C-53 18 -22 16 0 0Z" fill={bow.color} />
        <path d="M0 0C20 -30 56 -28 54 -4C53 18 22 16 0 0Z" fill={bow.color} />
        <path d="M-6 -1C-20 -14 -40 -15 -42 -4C-42 6 -22 7 -6 -1Z" fill={bow.accent} opacity=".45" stroke="none" />
        <path d="M6 -1C20 -14 40 -15 42 -4C42 6 22 7 6 -1Z" fill={bow.accent} opacity=".45" stroke="none" />
        <rect x="-9" y="-10" width="18" height="20" rx="6" fill={bow.color} />
      </g>
    </svg>
  )
}
