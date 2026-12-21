import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import {
  fetchFlowers, updateFlowerType, createFlowerType, deleteFlowerType, clearToken, getToken, AuthError,
} from '../../lib/api'
import { DEFAULT_CATALOG } from '../../lib/flowers'
import { fileToCompressedDataUrl } from '../../lib/imageUtils'

function fmt(n) {
  return '₮' + Number(n || 0).toLocaleString('mn-MN')
}

const isAvail = (c) => c.available !== false
const isSoldOut = (c) => typeof c.stock === 'number' && c.stock <= 0

const inputCls = 'adm-input'

/* Шинэ цэцгийн төрөл нэмэх маягт */
function NewTypeForm({ onCreated, onCancel, onAuthError }) {
  const [f, setF] = useState({ key: '', name: '', emoji: '🌸', hint: '' })
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setErr('') }

  async function submit() {
    setSaving(true)
    try {
      onCreated(await createFlowerType(f))
    } catch (e) {
      if (e instanceof AuthError) { onAuthError(); return }
      setErr(e.message || 'Алдаа гарлаа')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-2xl border bg-white border-gold-mid p-5 mb-5">
      <h3 className="font-semibold text-xl text-leaf-950 mb-3">Шинэ цэцгийн төрөл</h3>
      <div className="grid grid-cols-[64px_1fr] sm:grid-cols-[64px_1fr_1fr] gap-2">
        <input className={`${inputCls} text-center`} value={f.emoji} onChange={(e) => set('emoji', e.target.value)} title="Эможи" />
        <input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Нэр (жишээ: Лаванда)" />
        <input className={`${inputCls} font-mono text-sm col-span-2 sm:col-span-1`} value={f.key}
          onChange={(e) => set('key', e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))} placeholder="түлхүүр, латинаар (lavender)" />
        <input className={`${inputCls} col-span-2 sm:col-span-3`} value={f.hint} onChange={(e) => set('hint', e.target.value)} placeholder="Тайлбар (заавал биш)" />
      </div>
      <p className="text-xs text-leaf-950/60 mt-2">Төрлөө нэмсний дараа өнгө, үнэ, зураг, үлдэгдлээ оруулна.</p>
      <div className="flex items-center gap-3 mt-3">
        <button onClick={submit} disabled={saving}
          className="text-sm bg-leaf-900 text-white rounded-lg px-5 py-1.5 hover:opacity-85">{saving ? 'Нэмж…' : 'Нэмэх'}</button>
        <button onClick={onCancel} className="text-sm text-leaf-950/70 hover:text-leaf-950">Болих</button>
        {err && <span className="text-sm text-red-700">⚠ {err}</span>}
      </div>
    </div>
  )
}

/* Өнгөний зураг — зураг байхгүй/ачаалагдахгүй бол өнгөт дугуй */
function Thumb({ color, size = 'w-12 h-12', dim = false }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`${size} rounded-lg overflow-hidden flex-shrink-0 border border-leaf-900/15 ${dim ? 'opacity-35 grayscale' : ''}`}
      style={{ background: color.hex || '#C9A961' }}>
      {color.image && !failed && (
        <img src={color.image} alt={color.name} loading="lazy" onError={() => setFailed(true)}
          className="w-full h-full object-cover" />
      )}
    </div>
  )
}

/* Нэг өнгөний мөр */
function ColorRow({ c, onChange, onRemove }) {
  const [showImg, setShowImg] = useState(!c.image)
  const avail = isAvail(c)
  const soldOut = isSoldOut(c)

  async function pickFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      onChange('image', await fileToCompressedDataUrl(file, 500, 0.8))
    } catch {
      alert('Зургийг уншиж чадсангүй')
    }
  }

  return (
    <div className={`rounded-xl border bg-white px-3 py-2.5 transition-colors ${avail && !soldOut ? 'border-leaf-900/15 bg-white' : 'border-red-700/25 bg-leaf-50'}`}>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
        <button onClick={() => setShowImg((s) => !s)} title="Зураг солих" className="relative group">
          <Thumb color={c} dim={!avail || soldOut} />
          <span className="absolute inset-0 rounded-lg bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-xs text-leaf-950 transition-opacity">✎</span>
        </button>

        <label className="relative flex-shrink-0 cursor-pointer" title="Өнгө">
          <span className="block w-6 h-6 rounded-full border border-leaf-900/15" style={{ background: c.hex }} />
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#C9A961'}
            onChange={(e) => onChange('hex', e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
        </label>

        <input type="text" value={c.name} onChange={(e) => onChange('name', e.target.value)} placeholder="Өнгөний нэр"
          className={`flex-1 min-w-[140px] rounded-lg border border-leaf-900/15 bg-white text-sm px-3 py-1.5 focus:outline-none focus:border-leaf-600 ${avail ? 'text-leaf-950' : 'text-leaf-950/60 line-through'}`} />

        <div className="flex items-center gap-1">
          <span className="text-leaf-950/60 text-sm">₮</span>
          <input type="number" min="0" step="500" value={c.price} onChange={(e) => onChange('price', e.target.value)}
            className="w-24 rounded-lg border border-leaf-900/15 bg-white text-gold-dark text-sm px-2 py-1.5 focus:outline-none focus:border-leaf-600" />
        </div>

        {/* Үлдэгдэл */}
        <div className="flex items-center gap-1" title="Үлдэгдэл ширхэг. Хоосон = хязгааргүй">
          <button onClick={() => onChange('stock', Math.max(0, (Number(c.stock) || 0) - 1))}
            className="w-6 h-7 rounded-md border border-leaf-900/15 text-leaf-950/70 hover:text-leaf-950 text-sm">−</button>
          <input type="number" min="0" value={c.stock ?? ''} placeholder="∞"
            onChange={(e) => onChange('stock', e.target.value === '' ? null : Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            className={`w-14 text-center rounded-lg border bg-white text-sm px-1 py-1.5 focus:outline-none focus:border-leaf-600 ${
              soldOut ? 'border-red-700/25 text-red-700' : 'border-leaf-900/15 text-leaf-950'}`} />
          <button onClick={() => onChange('stock', (Number(c.stock) || 0) + 1)}
            className="w-6 h-7 rounded-md border border-leaf-900/15 text-leaf-950/70 hover:text-leaf-950 text-sm">+</button>
          <span className="text-xs text-leaf-950/60">ш</span>
        </div>

        {/* Вэб дээр харагдах / нуух */}
        <button onClick={() => onChange('available', !avail)}
          className={`flex-shrink-0 rounded-full text-xs px-3 py-1.5 border transition-colors ${
            !avail ? 'border-leaf-900/10 text-leaf-950/60 bg-leaf-50 hover:bg-leaf-50'
              : soldOut ? 'border-red-700/25 text-red-700 bg-red-50 hover:bg-red-50'
              : 'border-emerald-700/30 text-emerald-800 bg-emerald-50 hover:bg-emerald-50'}`}
          title="Вэб дээр харагдах эсэх">
          {!avail ? '◌ Нуусан' : soldOut ? '○ Дууссан' : '● Байгаа'}
        </button>

        <button onClick={onRemove} aria-label="Устгах" title="Бүр мөсөн устгах"
          className="flex-shrink-0 w-7 h-7 rounded-full border border-red-700/25 text-red-700 hover:bg-red-50 transition-colors text-sm">✕</button>
      </div>

      {showImg && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <input type="text" value={c.image?.startsWith('data:') ? '(файлаас оруулсан зураг)' : c.image || ''}
            onChange={(e) => onChange('image', e.target.value.trim())} placeholder="/flowers/rose-red.png эсвэл https://…"
            className="flex-1 min-w-[200px] rounded-lg border border-leaf-900/15 bg-white text-leaf-950/80 font-mono text-xs px-3 py-1.5 focus:outline-none focus:border-leaf-600" />
          <label className="text-xs text-gold-dark border border-leaf-900/15 rounded-lg px-3 py-1.5 hover:bg-leaf-100 cursor-pointer">
            Файлаас…
            <input type="file" accept="image/*" onChange={pickFile} className="hidden" />
          </label>
        </div>
      )}
    </div>
  )
}

const metaOf = (f) => ({ name: f.name || '', emoji: f.emoji || '', hint: f.hint || '' })

function FlowerEditor({ flower, open, onToggle, onSaved, onDeleted, onAuthError }) {
  const [colors, setColors] = useState(() => flower.colors.map((c) => ({ ...c })))
  const [meta, setMeta] = useState(() => metaOf(flower))
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  const dirty = JSON.stringify(colors) !== JSON.stringify(flower.colors) ||
    JSON.stringify(meta) !== JSON.stringify(metaOf(flower))
  const availCount = colors.filter((c) => isAvail(c) && !isSoldOut(c)).length
  const totalStock = colors.some((c) => typeof c.stock === 'number')
    ? colors.reduce((s, c) => s + (Number(c.stock) || 0), 0) : null

  async function removeType() {
    if (!confirm(`"${flower.name}" төрлийг бүх өнгөтэй нь устгах уу? Буцаах боломжгүй.`)) return
    try {
      await deleteFlowerType(flower.key)
      onDeleted(flower.key)
    } catch (e) {
      if (e instanceof AuthError) { onAuthError(); return }
      setMsg('⚠ ' + (e.message || 'Алдаа'))
    }
  }

  // Анхдагч каталогт байсан ч одоо хасагдсан өнгөнүүд — нэг товшилтоор сэргээнэ
  const removedDefaults = useMemo(() => {
    const def = DEFAULT_CATALOG.find((f) => f.key === flower.key)
    const have = new Set(colors.map((c) => c.key))
    return (def?.colors || []).filter((c) => !have.has(c.key))
  }, [colors, flower.key])

  function setColor(i, field, value) {
    setColors((cs) => cs.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)))
    setMsg('')
  }
  function removeColor(i) {
    if (!confirm(`"${colors[i].name || 'Энэ өнгө'}"-г бүр мөсөн устгах уу?\n\nТүр дууссан бол"Дууссан" товчийг ашиглаарай.`)) return
    setColors((cs) => cs.filter((_, idx) => idx !== i))
    setMsg('')
  }
  function addColor() {
    setColors((cs) => [...cs, { key: `c${Date.now().toString(36)}`, name: '', hex: '#C9A961', price: 0, image: '', available: true }])
    setMsg('')
  }
  function restore(c) {
    setColors((cs) => [...cs, { ...c, available: true }])
    setMsg('')
  }
  function setAll(available) {
    setColors((cs) => cs.map((c) => ({ ...c, available })))
    setMsg('')
  }

  async function save() {
    setSaving(true)
    setMsg('')
    try {
      const clean = colors
        .filter((c) => c.name.trim())
        .map((c) => ({
          key: c.key, name: c.name.trim(), hex: c.hex, image: c.image || '',
          price: Number(c.price) || 0, available: isAvail(c),
          stock: c.stock === '' || c.stock === undefined ? null : c.stock,
        }))
      if (!meta.name.trim()) { setMsg('⚠ Цэцгийн нэр хоосон байна'); return }
      const updated = await updateFlowerType(flower.key, {
        colors: clean, name: meta.name.trim(), emoji: meta.emoji.trim() || '🌸', hint: meta.hint.trim(),
      })
      setColors(updated.colors.map((c) => ({ ...c })))
      setMeta(metaOf(updated))
      onSaved(updated)
      setMsg('✓ Хадгалагдлаа')
      setTimeout(() => setMsg(''), 2000)
    } catch (e) {
      if (e instanceof AuthError) { onAuthError(); return }
      setMsg('⚠ ' + (e.message || 'Алдаа'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={`rounded-2xl border bg-white overflow-hidden ${dirty ? 'border-gold-mid' : 'border-leaf-900/15'}`}>
      {/* Толгой — дарж нээх/хаах */}
      <button onClick={onToggle} className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-leaf-50 transition-colors">
        <span className="text-2xl">{meta.emoji || flower.emoji}</span>
        <div className="min-w-0">
          <h3 className="font-semibold text-xl text-leaf-950 leading-tight">{meta.name || flower.name}</h3>
          <p className="text-sm text-leaf-950/60">
            {availCount}/{colors.length} өнгө байгаа
            {totalStock !== null && <span> · үлдэгдэл {totalStock} ш</span>}
            {availCount === 0 && colors.length > 0 && <span className="text-red-700"> · вэб дээр харагдахгүй</span>}
            {dirty && <span className="text-gold-dark"> · хадгалаагүй өөрчлөлттэй</span>}
          </p>
        </div>
        {/* Жижиг зургууд */}
        <div className="hidden sm:flex items-center -space-x-2 ml-auto">
          {colors.slice(0, 6).map((c) => (
            <div key={c.key} className="rounded-lg ring-2 ring-white"><Thumb color={c} size="w-8 h-8" dim={!isAvail(c) || isSoldOut(c)} /></div>
          ))}
          {colors.length > 6 && <span className="pl-3 text-xs text-leaf-950/60">+{colors.length - 6}</span>}
        </div>
        <span className={`ml-2 sm:ml-3 text-leaf-950/60 transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>

      {open && (
        <div className="px-5 pb-5">
          {/* Төрлийн мэдээлэл */}
          <div className="grid grid-cols-[64px_1fr] sm:grid-cols-[64px_1fr_1fr] gap-2 mb-4">
            <input value={meta.emoji} onChange={(e) => { setMeta((m) => ({ ...m, emoji: e.target.value })); setMsg('') }}
              placeholder="🌸" title="Эможи" className={`${inputCls} text-center`} />
            <input value={meta.name} onChange={(e) => { setMeta((m) => ({ ...m, name: e.target.value })); setMsg('') }}
              placeholder="Төрлийн нэр" className={inputCls} />
            <input value={meta.hint} onChange={(e) => { setMeta((m) => ({ ...m, hint: e.target.value })); setMsg('') }}
              placeholder="Тайлбар (жишээ: Хайр дурлалын бэлэг)" className={`${inputCls} col-span-2 sm:col-span-1`} />
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            <button onClick={() => setAll(true)} className="text-xs text-emerald-800 border border-emerald-700/30 rounded-full px-3 py-1 hover:bg-emerald-50">Бүгдийг харуулах</button>
            <button onClick={() => setAll(false)} className="text-xs text-red-700 border border-red-700/25 rounded-full px-3 py-1 hover:bg-red-50">Бүгдийг нуух</button>
          </div>

          <div className="flex flex-col gap-2.5">
            {colors.map((c, i) => (
              <ColorRow key={c.key + i} c={c} onChange={(field, v) => setColor(i, field, v)} onRemove={() => removeColor(i)} />
            ))}
          </div>

          {removedDefaults.length > 0 && (
            <div className="mt-4 rounded-xl border bg-white border-dashed border-leaf-900/15 px-3 py-2.5">
              <p className="text-xs text-leaf-950/60 mb-2">Устгагдсан өнгө — дарж сэргээнэ:</p>
              <div className="flex flex-wrap gap-2">
                {removedDefaults.map((c) => (
                  <button key={c.key} onClick={() => restore(c)}
                    className="flex items-center gap-2 rounded-lg border border-leaf-900/15 bg-white pl-1 pr-3 py-1 hover:border-leaf-600/60">
                    <Thumb color={c} size="w-7 h-7" />
                    <span className="text-sm text-leaf-950/80">{c.name}</span>
                    <span className="text-xs text-leaf-950/60">{fmt(c.price)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 mt-4">
            <button onClick={addColor}
              className="text-sm text-gold-dark border border-leaf-900/15 rounded-lg px-3 py-1.5 hover:bg-leaf-100 transition-colors">+ Өнгө нэмэх</button>
            <button onClick={removeType}
              className="text-sm text-red-700 hover:text-red-700 px-2 py-1.5">Төрөл устгах</button>
            {dirty && (
              <button onClick={() => { setColors(flower.colors.map((c) => ({ ...c }))); setMeta(metaOf(flower)); setMsg('') }}
                className="text-sm text-leaf-950/70 hover:text-leaf-950 px-2 py-1.5">Буцаах</button>
            )}
            <button onClick={save} disabled={saving || !dirty}
              className={`ml-auto text-sm bg-leaf-900 text-white rounded-lg px-5 py-1.5 transition-opacity ${saving || !dirty ? 'opacity-40 cursor-not-allowed' : 'hover:opacity-85'}`}>{saving ? 'Хадгалж…' : 'Хадгалах'}</button>
            {msg && <span className="text-sm text-leaf-950/70">{msg}</span>}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminFlowers() {
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all') // all | out
  const [openKeys, setOpenKeys] = useState(() => new Set())
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    if (!getToken()) { navigate('/admin/login', { replace: true }); return }
    let active = true
    fetchFlowers()
      .then((c) => { if (active) setCatalog(c) })
      .catch(() => { if (active) setError('Каталог татахад алдаа гарлаа') })
    return () => { active = false }
  }, [navigate])

  function handleSaved(updated) {
    setCatalog((prev) => prev.map((f) => (f.key === updated.key ? updated : f)))
  }

  function logout() {
    clearToken()
    navigate('/admin/login', { replace: true })
  }

  function toggle(key) {
    setOpenKeys((s) => {
      const n = new Set(s)
      if (n.has(key)) n.delete(key)
      else n.add(key)
      return n
    })
  }

  const stats = useMemo(() => {
    const all = (catalog || []).flatMap((f) => f.colors || [])
    return {
      flowers: catalog?.length || 0,
      colors: all.length,
      out: all.filter((c) => !isAvail(c) || isSoldOut(c)).length,
      low: all.filter((c) => typeof c.stock === 'number' && c.stock > 0 && c.stock <= 5).length,
    }
  }, [catalog])

  const q = query.trim().toLowerCase()
  const visible = (catalog || []).filter((f) => {
    const matches = !q || f.name.toLowerCase().includes(q) || f.colors.some((c) => c.name.toLowerCase().includes(q))
    const outOk = filter !== 'out' || f.colors.some((c) => !isAvail(c) || isSoldOut(c))
    return matches && outOk
  })
  const searching = Boolean(q) || filter === 'out'

  return (
    <AdminLayout>
        <div className="mb-6">
          <h1 className="adm-title">Цэцгийн каталог</h1>
          <p className="text-leaf-950/60 mt-1">
            Өнгө бүрийн үлдэгдлийг ширхэгээр оруулна — төлөгдсөн захиалгын цэцэг автоматаар хасагдаж, 0 болбол вэб дээр
            <span className="text-red-700"> “Дууссан”</span> гэж харагдана. Хоосон (∞) бол үлдэгдэл хянахгүй.
          </p>
        </div>

        {catalog && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              {[
                { label: 'Төрөл', value: stats.flowers },
                { label: 'Нийт өнгө', value: stats.colors },
                { label: 'Цөөхөн (≤5)', value: stats.low, warn: stats.low > 0 },
                { label: 'Дууссан', value: stats.out, warn: stats.out > 0 },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border bg-white border-leaf-900/15 px-4 py-3 bg-white">
                  <p className="text-xs text-leaf-950/60">{s.label}</p>
                  <p className={`font-semibold text-2xl ${s.warn ? 'text-red-700' : 'text-leaf-950'}`}>{s.value}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-5">
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Цэцэг, өнгө хайх…"
                className="adm-input flex-1 min-w-[180px] !w-auto" />
              {[{ k: 'all', l: 'Бүгд' }, { k: 'out', l: 'Дууссантай' }].map((o) => (
                <button key={o.k} onClick={() => setFilter(o.k)}
                  className={`text-sm rounded-lg px-3 py-2 border transition-colors ${filter === o.k ? 'border-gold-mid text-gold-dark bg-leaf-100' : 'border-leaf-900/15 text-leaf-950/70 hover:text-leaf-950'}`}>
                  {o.l}
                </button>
              ))}
              <button onClick={() => setOpenKeys(openKeys.size ? new Set() : new Set(catalog.map((f) => f.key)))}
                className="text-sm text-leaf-950/70 hover:text-leaf-950 px-2 py-2">
                {openKeys.size ? 'Бүгдийг хаах' : 'Бүгдийг нээх'}
              </button>
              <button onClick={() => setAdding(true)}
                className="text-sm bg-leaf-900 text-white rounded-lg px-4 py-2 hover:opacity-85">+ Шинэ төрөл</button>
            </div>

            {adding && (
              <NewTypeForm onCancel={() => setAdding(false)} onAuthError={logout}
                onCreated={(f) => {
                  setCatalog((prev) => [...prev, f])
                  setOpenKeys((s) => new Set(s).add(f.key))
                  setAdding(false)
                }} />
            )}
          </>
        )}

        {error ? (
          <div className="text-center py-16 text-red-700">⚠ {error}</div>
        ) : !catalog ? (
          <div className="text-center py-16 text-leaf-950/60">Уншиж байна…</div>
        ) : visible.length === 0 ? (
          <div className="text-center py-16 text-leaf-950/60">Илэрц олдсонгүй</div>
        ) : (
          <div className="flex flex-col gap-3">
            {visible.map((f) => (
              <FlowerEditor key={f.key} flower={f} open={searching || openKeys.has(f.key)} onToggle={() => toggle(f.key)}
                onSaved={handleSaved} onAuthError={logout}
                onDeleted={(key) => setCatalog((prev) => prev.filter((x) => x.key !== key))} />
            ))}
          </div>
        )}
    </AdminLayout>
  )
}
