import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import {
  fetchAllReadyBouquets, createReadyBouquet, updateReadyBouquet, deleteReadyBouquet,
  getToken, AuthError,
} from '../../lib/api'

function fmt(n) {
  return '₮' + Number(n || 0).toLocaleString('mn-MN')
}

const EMPTY = { name: '', contents: '', price: 0, image: '', images: [], active: true }

function BouquetForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState({ ...EMPTY, ...initial })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))

  async function submit() {
    if (!f.name.trim()) return
    setSaving(true)
    try { await onSave(f) } finally { setSaving(false) }
  }

  const inputCls = 'adm-input'

  return (
    <div className="rounded-2xl border bg-white border-leaf-900/15 p-5 mb-5">
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-leaf-950/70 mb-1 block">Нэр</label>
          <input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Баглааны нэр" />
        </div>
        <div>
          <label className="text-sm text-leaf-950/70 mb-1 block">Үнэ (₮)</label>
          <input type="number" className={inputCls} value={f.price} onChange={(e) => set('price', e.target.value)} />
        </div>
        <div>
          <label className="text-sm text-leaf-950/70 mb-1 block">Дараалал (бага нь эхэнд)</label>
          <input type="number" className={inputCls} value={f.order ?? 0} onChange={(e) => set('order', Number(e.target.value) || 0)} />
        </div>
        <div className="sm:col-span-2">
          <label className="text-sm text-leaf-950/70 mb-1 block">Агуулга</label>
          <input className={inputCls} value={f.contents} onChange={(e) => set('contents', e.target.value)} placeholder="Жишээ: 5 улаан сарнай, 3 пеони, крем боолт" />
        </div>
        <div className="sm:col-span-2">
          <label className="text-sm text-leaf-950/70 mb-1 block">Зургийн URL</label>
          <input className={inputCls} value={f.image} onChange={(e) => set('image', e.target.value)} placeholder="/flowers/rose-red.png" />
        </div>
        <div className="sm:col-span-2">
          <label className="text-sm text-leaf-950/70 mb-1 block">Нэмэлт зураг, бичлэг (мөр бүрт нэг URL, бичлэг бол .mp4)</label>
          <textarea rows={3} className={inputCls}
            value={Array.isArray(f.images) ? f.images.join('\n') : (f.images || '')}
            onChange={(e) => set('images', e.target.value.split('\n'))}
            placeholder={'/ready/be-mine-2.jpg\n/ready/be-mine-3.jpg'} />
        </div>
      </div>
      <div className="flex items-center gap-4 mt-4">
        <label className="flex items-center gap-2 cursor-pointer text-leaf-950/80">
          <input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} className="w-4 h-4 accent-leaf-900" />
          Идэвхтэй
        </label>
        <div className="flex-1" />
        <button onClick={onCancel} className="text-sm text-leaf-950/70 hover:text-leaf-950 px-3 py-1.5">Болих</button>
        <button onClick={submit} disabled={saving} className="text-sm bg-leaf-900 text-white rounded-lg px-5 py-1.5 hover:opacity-85">
          {saving ? 'Хадгалж…' : 'Хадгалах'}
        </button>
      </div>
      <p className="text-xs text-leaf-950/60 mt-3">
        💡 Цэцэг/боолт/туузаа тохиргоо (preset) нь жишээ баглаанд урьдчилан суулгасан. Баглаа энд оруулсан үнээрээ зарагдана, preset хоосон байж болно.
      </p>
    </div>
  )
}

export default function AdminReady() {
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
    try {
      const data = await fetchAllReadyBouquets()
      setList(data)
    } catch (err) {
      if (!guard(err)) setError(err.message || 'Алдаа')
    }
  }

  useEffect(() => {
    if (!getToken()) { navigate('/admin/login', { replace: true }); return }
    let active = true
    ;(async () => {
      try {
        const data = await fetchAllReadyBouquets()
        if (active) setList(data)
      } catch (err) {
        if (active && !guard(err)) setError(err.message || 'Алдаа')
      }
    })()
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleCreate(f) {
    try {
      await createReadyBouquet({ ...f, price: Number(f.price) || 0 })
      setAdding(false)
      load()
    } catch (err) { guard(err) }
  }
  async function handleUpdate(id, f) {
    try {
      await updateReadyBouquet(id, { ...f, price: Number(f.price) || 0 })
      setEditId(null)
      load()
    } catch (err) { guard(err) }
  }
  async function toggleActive(b) {
    try {
      await updateReadyBouquet(b._id, { active: !b.active })
      load()
    } catch (err) { guard(err) }
  }
  async function handleDelete(b) {
    if (!window.confirm(`"${b.name}" баглааг устгах уу?`)) return
    try {
      await deleteReadyBouquet(b._id)
      load()
    } catch (err) { guard(err) }
  }

  return (
    <AdminLayout>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="adm-title">Бэлэн баглаа</h1>
            <p className="text-leaf-950/60 mt-1">Бэлэн баглаа нэмэх, засах, идэвхжүүлэх</p>
          </div>
          {!adding && (
            <button onClick={() => { setAdding(true); setEditId(null) }} className="text-sm bg-leaf-900 text-white rounded-lg px-5 py-2 hover:opacity-85">
              + Шинэ баглаа
            </button>
          )}
        </div>

        {adding && <BouquetForm onSave={handleCreate} onCancel={() => setAdding(false)} />}

        {error ? (
          <div className="text-center py-16 text-red-700">⚠ {error}</div>
        ) : list === null ? (
          <div className="text-center py-16 text-leaf-950/60">Уншиж байна…</div>
        ) : list.length === 0 ? (
          <div className="text-center py-16 text-leaf-950/60">Бэлэн баглаа алга байна.</div>
        ) : (
          <div className="flex flex-col gap-3">
            {list.map((b) => (
              editId === b._id ? (
                <BouquetForm key={b._id} initial={b} onSave={(f) => handleUpdate(b._id, f)} onCancel={() => setEditId(null)} />
              ) : (
                <div key={b._id} className={`rounded-2xl border bg-white p-4 flex items-center gap-4 ${b.active ? 'border-leaf-900/15' : 'border-leaf-900/10 opacity-55'}`}>
                  <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0" style={{ background: '#F3F5EF' }}>
                    {b.image ? <img src={b.image} alt={b.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-2xl">💐</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-lg text-leaf-950">{b.name}</p>
                      {!b.active && <span className="text-xs text-leaf-950/60 border border-leaf-900/10 rounded-full px-2">идэвхгүй</span>}
                    </div>
                    <p className="text-sm text-leaf-950/70 truncate">{b.contents}</p>
                    <p className="text-base text-gold-dark mt-0.5">{fmt(b.price)}</p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 flex-shrink-0">
                    <button onClick={() => toggleActive(b)} className="text-xs text-leaf-950/70 border border-leaf-900/15 rounded-lg px-3 py-1.5 hover:bg-leaf-100">
                      {b.active ? 'Идэвхгүй болгох' : 'Идэвхжүүлэх'}
                    </button>
                    <button onClick={() => { setEditId(b._id); setAdding(false) }} className="text-xs text-gold-dark border border-leaf-900/15 rounded-lg px-3 py-1.5 hover:bg-leaf-100">Засах</button>
                    <button onClick={() => handleDelete(b)} className="text-xs text-red-700 border border-red-700/25 rounded-lg px-3 py-1.5 hover:bg-red-50">Устгах</button>
                  </div>
                </div>
              )
            ))}
          </div>
        )}
    </AdminLayout>
  )
}
