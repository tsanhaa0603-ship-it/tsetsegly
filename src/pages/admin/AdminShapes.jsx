import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import {
  fetchAllShapes, createShape, updateShape, deleteShape,
  getToken, AuthError,
} from '../../lib/api'
import { ShapeSVG, SHAPE_DESIGNS } from '../../components/builder/BouquetShapes'

const EMPTY = { id: '', design: 'round', name: '', desc: '', en: '', active: true, order: 0 }
const inputCls = 'adm-input'

/* Нэмэх / засах маягт */
function ShapeForm({ initial, isNew, onSave, onCancel }) {
  const [f, setF] = useState({ ...EMPTY, ...initial })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setErr('') }

  async function submit() {
    if (!f.name.trim()) { setErr('Нэр оруулна уу'); return }
    if (isNew && !f.id.trim()) { setErr('id оруулна уу (жишээ: heart1)'); return }
    setSaving(true)
    try {
      await onSave({ ...f, order: Number(f.order) || 0 })
    } catch (e) {
      setErr(e.message || 'Алдаа гарлаа')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-2xl border bg-white border-leaf-900/15 p-5 mb-4">
      <div className="flex flex-col sm:flex-row gap-5 mb-4">
        {/* Урьдчилан харах */}
        <div className="flex-shrink-0 text-center">
          <div className="w-28 h-36 mx-auto rounded-xl border bg-white border-leaf-900/15 flex items-center justify-center" style={{ background: '#F3F5EF' }}>
            <ShapeSVG design={f.design} bloom="#DDACAB" wrap="#EFE5D0" ribbon="#C9A961" style={{ width: 84, height: 105 }} />
          </div>
          <p className="text-xs text-leaf-950/60 mt-1.5">Урьдчилан харах</p>
        </div>

        <div className="flex-1 min-w-0 grid grid-cols-[minmax(0,1fr)] sm:grid-cols-2 gap-3">
          {isNew && (
            <div>
              <label className="text-sm text-leaf-950/70 mb-1 block">id (латинаар, давхардахгүй)</label>
              <input className={inputCls} value={f.id} onChange={(e) => set('id', e.target.value.trim())} placeholder="heart1" />
            </div>
          )}
          <div>
            <label className="text-sm text-leaf-950/70 mb-1 block">Нэр</label>
            <input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Бөөрөнхий" />
          </div>
          <div>
            <label className="text-sm text-leaf-950/70 mb-1 block">SVG загвар</label>
            <select className={inputCls} value={f.design} onChange={(e) => set('design', e.target.value)}>
              {SHAPE_DESIGNS.map((d) => (
                <option key={d.key} value={d.key}>{d.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm text-leaf-950/70 mb-1 block">Англи нэр</label>
            <input className={inputCls} value={f.en} onChange={(e) => set('en', e.target.value)} placeholder="Round bouquet" />
          </div>
          <div>
            <label className="text-sm text-leaf-950/70 mb-1 block">Дараалал</label>
            <input type="number" className={inputCls} value={f.order} onChange={(e) => set('order', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-sm text-leaf-950/70 mb-1 block">Товч тайлбар</label>
            <input className={inputCls} value={f.desc} onChange={(e) => set('desc', e.target.value)} placeholder="Сонгодог дугариг хэлбэр" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 cursor-pointer text-leaf-950/80">
          <input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} className="w-4 h-4 accent-leaf-900" />
          Идэвхтэй
        </label>
        {err && <span className="text-sm text-red-700">⚠ {err}</span>}
        <div className="flex-1" />
        <button onClick={onCancel} className="text-sm text-leaf-950/70 hover:text-leaf-950 px-3 py-1.5">Болих</button>
        <button onClick={submit} disabled={saving}
          className="text-sm bg-leaf-900 text-white rounded-lg px-5 py-1.5 hover:opacity-85">
          {saving ? 'Хадгалж…' : 'Хадгалах'}
        </button>
      </div>
    </div>
  )
}

export default function AdminShapes() {
  const navigate = useNavigate()
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [editId, setEditId] = useState(null)

  function guard(err) {
    if (err instanceof AuthError) { navigate('/admin/login', { replace: true }); return true }
    return false
  }

  async function load() {
    try { setList(await fetchAllShapes()) }
    catch (err) { if (!guard(err)) setError(err.message || 'Алдаа') }
  }

  useEffect(() => {
    if (!getToken()) { navigate('/admin/login', { replace: true }); return }
    let active = true
    ;(async () => {
      try {
        const data = await fetchAllShapes()
        if (active) setList(data)
      } catch (err) {
        if (active && !guard(err)) setError(err.message || 'Алдаа')
      }
    })()
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleCreate(f) { await createShape(f); setAdding(false); load() }
  async function handleUpdate(mongoId, f) { await updateShape(mongoId, f); setEditId(null); load() }
  async function toggleActive(s) {
    try { await updateShape(s._id, { active: !s.active }); load() } catch (e) { guard(e) }
  }
  async function handleDelete(s) {
    if (!window.confirm(`"${s.name}" хэлбэрийг устгах уу?`)) return
    try { await deleteShape(s._id); load() } catch (e) { guard(e) }
  }

  return (
    <AdminLayout>
        <div className="flex items-center justify-between mb-5 gap-3">
          <div>
            <h1 className="adm-title">Баглааны хэлбэр</h1>
            <p className="text-leaf-950/60 mt-1">
              {list ? `${list.length} хэлбэр` : 'Уншиж байна…'} — нэр, тайлбар, SVG загварыг засна
            </p>
          </div>
          {!adding && (
            <button onClick={() => { setAdding(true); setEditId(null) }}
              className="text-sm bg-leaf-900 text-white rounded-lg px-5 py-2 hover:opacity-85 flex-shrink-0">
              + Шинэ хэлбэр
            </button>
          )}
        </div>

        {adding && <ShapeForm isNew initial={EMPTY} onSave={handleCreate} onCancel={() => setAdding(false)} />}

        {error ? (
          <div className="text-center py-16 text-red-700">⚠ {error}</div>
        ) : !list ? (
          <div className="text-center py-16 text-leaf-950/60">Уншиж байна…</div>
        ) : list.length === 0 ? (
          <div className="text-center py-16 text-leaf-950/60">Хэлбэр алга байна.</div>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-2 gap-3">
            {list.map((s) => (
              editId === s._id ? (
                <div key={s._id} className="sm:col-span-2">
                  <ShapeForm initial={s} onSave={(f) => handleUpdate(s._id, f)} onCancel={() => setEditId(null)} />
                </div>
              ) : (
                <div key={s._id}
                  className={`rounded-2xl border bg-white p-3 flex items-center gap-4 ${s.active ? 'border-leaf-900/15' : 'border-leaf-900/10 opacity-50'}`}>
                  <div className="w-16 h-20 rounded-xl flex-shrink-0 flex items-center justify-center" style={{ background: '#F3F5EF' }}>
                    <ShapeSVG id={s.id} design={s.design} bloom="#DDACAB" wrap="#EFE5D0" ribbon="#C9A961" style={{ width: 52, height: 65 }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-base text-leaf-950 truncate">{s.name}</p>
                      {!s.active && <span className="text-[10px] text-leaf-950/60 border border-leaf-900/10 rounded-full px-1.5 flex-shrink-0">идэвхгүй</span>}
                    </div>
                    <p className="text-xs text-leaf-950/60 truncate">{s.desc}</p>
                    <p className="text-xs text-gold-dark mt-0.5">{s.en}</p>
                  </div>
                  <div className="flex flex-col gap-1.5 flex-shrink-0">
                    <button onClick={() => { setEditId(s._id); setAdding(false) }}
                      className="text-xs text-gold-dark border border-leaf-900/15 rounded-lg px-2.5 py-1 hover:bg-leaf-100">Засах</button>
                    <button onClick={() => toggleActive(s)}
                      className="text-xs text-leaf-950/70 border border-leaf-900/15 rounded-lg px-2.5 py-1 hover:bg-leaf-100">
                      {s.active ? 'Нуух' : 'Гаргах'}
                    </button>
                    <button onClick={() => handleDelete(s)}
                      className="text-xs text-red-700 border border-red-700/25 rounded-lg px-2.5 py-1 hover:bg-red-50">Устгах</button>
                  </div>
                </div>
              )
            ))}
          </div>
        )}
    </AdminLayout>
  )
}
