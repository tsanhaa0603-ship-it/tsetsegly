import { NavLink, useNavigate } from 'react-router-dom'
import { clearToken } from '../../lib/api'
import '../../admin.css'

const NAV = [
  { to: '/admin', end: true, label: 'Захиалга', d: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5' },
  { to: '/admin/customers', label: 'Хэрэглэгч', d: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-3.600 3-5.500 6.500-5.500s6.100 1.900 6.500 5.500M15.500 4.300a3.500 3.500 0 0 1 0 6.400M18 14.900c2 .7 3.200 2.400 3.500 5.100' },
  { to: '/admin/ready', label: 'Бэлэн баглаа', short: 'Баглаа', d: 'M12 13 5 7.500C6.500 4.500 9.500 3 12 3s5.500 1.500 7 4.500zM5 7.500 10.500 21h3L19 7.500M9 16.500h6' },
  { to: '/admin/flowers', label: 'Цэцэг', d: 'M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM12 9.500c-3-2.500-2-6 0-6s3 3.500 0 6zM14.500 12c2.500-3 6-2 6 0s-3.500 3-6 0zM12 14.500c3 2.500 2 6 0 6s-3-3.500 0-6zM9.500 12c-2.500 3-6 2-6 0s3.500-3 6 0z' },
  { to: '/admin/wrappings', label: 'Боолт', d: 'M4 6.500C4 5 5 4 6.500 4H17v13.500M4 6.500V17a3 3 0 0 0 3 3h10.500a2.500 2.500 0 0 0 2.500-2.500H9.500A2.500 2.500 0 0 1 7 20M8 8h5' },
  { to: '/admin/shapes', label: 'Хэлбэр', d: 'M12 20S4 15 4 9.300C4 6.500 6 4.500 8.300 4.500c1.600 0 3 .9 3.700 2.300.7-1.400 2.100-2.300 3.700-2.300C18 4.500 20 6.500 20 9.300 20 15 12 20 12 20z' },
]

function Icon({ d, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-shrink-0"><path d={d} /></svg>
  )
}

const EXIT = 'M14 4H6v16h8M10 12h10M16.500 8.500 20 12l-3.500 3.500'

export default function AdminLayout({ children }) {
  const navigate = useNavigate()
  function logout() {
    clearToken()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="adm lg:pl-60">
      {/* Компьютер: хажуугийн цэс */}
      <aside className="adm-side hidden lg:flex flex-col fixed inset-y-0 left-0 w-60 px-4 py-6 z-30">
        <span className="font-playfair italic text-[28px] leading-none text-gold-light px-3 mb-8">Tsetsegly</span>
        <nav className="flex flex-col gap-1" aria-label="Админ цэс">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="adm-nav"><Icon d={n.d} />{n.label}</NavLink>
          ))}
        </nav>
        <button onClick={logout} className="adm-nav mt-4"><Icon d={EXIT} />Гарах</button>
      </aside>

      {/* Утас: дээд мөр */}
      <header className="lg:hidden flex items-center justify-between px-4 h-14 bg-[#1F2921]">
        <span className="font-playfair italic text-2xl text-gold-light">Tsetsegly</span>
        <button onClick={logout} className="adm-tab flex items-center gap-2 h-11 px-2 text-sm"><Icon d={EXIT} />Гарах</button>
      </header>

      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 pb-28 lg:pb-12">{children}</main>

      {/* Утас: доод цэс */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#1F2921] grid grid-cols-6 pb-[env(safe-area-inset-bottom)]" aria-label="Админ цэс">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className="adm-tab flex flex-col items-center justify-center gap-1 h-[60px] text-[11px]">
            <Icon d={n.d} size={22} />{n.short || n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
