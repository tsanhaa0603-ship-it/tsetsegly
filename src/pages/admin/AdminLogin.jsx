import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminLogin, setToken } from '../../lib/api'
import '../../admin.css'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!password.trim()) {
      setError('Нууц үгээ оруулна уу')
      return
    }
    setLoading(true)
    setError('')
    try {
      const { token } = await adminLogin(password)
      setToken(token)
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Нэвтрэхэд алдаа гарлаа')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="adm grid lg:grid-cols-[1fr_minmax(420px,0.8fr)] grid-rows-[34svh_1fr] lg:grid-rows-1">
      <div className="relative bg-leaf-900">
        <img src="/admin/login.webp" alt="" className="absolute inset-0 w-full h-full object-cover object-[50%_72%]" />
        <span className="absolute left-6 top-6 lg:left-10 lg:top-9 font-playfair italic text-4xl lg:text-5xl text-gold-light">Tsetsegly</span>
      </div>

      <div className="flex lg:items-center justify-center px-6 py-10">
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <h1 className="adm-title">Админ нэвтрэх</h1>
          <label htmlFor="admin-password" className="block mt-7 mb-1.5 text-sm font-medium">Нууц үг</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError('') }}
            autoFocus
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'admin-password-error' : undefined}
            className="adm-input"
            style={error ? { borderColor: '#B3372F' } : undefined}
          />
          {error && <p id="admin-password-error" role="alert" className="text-sm text-red-700 mt-2">{error}</p>}
          <button type="submit" disabled={loading}
            className="w-full mt-5 py-3 rounded-lg bg-leaf-900 text-white font-medium hover:bg-leaf-950 disabled:opacity-60 disabled:cursor-wait transition-colors">
            {loading ? 'Нэвтэрч байна…' : 'Нэвтрэх'}
          </button>
        </form>
      </div>
    </div>
  )
}
