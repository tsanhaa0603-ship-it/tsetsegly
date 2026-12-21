import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const navLinks = [
  { label: 'Нүүр', to: '/' },
  { label: 'Бэлэн баглаа', to: '/ready' },
  { label: 'Тухай', to: '/about' },
  { label: 'Холбоо барих', to: '/contact' },
  { label: 'Миний календарь', to: '/account' },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const current = (to) => ((to === '/' ? pathname === '/' : pathname.startsWith(to)) ? 'page' : undefined)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-cream/95 backdrop-blur-sm border-b border-gold-light">
      <nav aria-label="Үндсэн цэс" className="max-w-6xl mx-auto pl-6 pr-4 md:px-10 h-16 flex items-center justify-between">
        <Link to="/" onClick={() => setMenuOpen(false)} className="flex shrink-0 items-center gap-2.5 select-none">
          <img src="/logo.png" alt="" className="w-10 h-10 rounded-full object-cover bg-forest" />
          <span className="font-playfair italic text-2xl gold-text">Tsetsegly</span>
        </Link>

        {/* Компьютер */}
        <ul className="hidden lg:flex items-center gap-6 xl:gap-8">
          {navLinks.map(({ label, to }) => (
            <li key={to}>
              <Link
                to={to}
                aria-current={current(to)}
                className={`relative block py-2 font-cormorant text-lg whitespace-nowrap transition-colors duration-200 after:absolute after:inset-x-0 after:bottom-1 after:h-px after:bg-gold-mid after:origin-left after:transition-transform after:duration-300 ${
                  current(to) ? 'text-ink font-semibold' : 'text-ink/75 hover:text-ink after:scale-x-0 hover:after:scale-x-100'
                }`}
              >
                {label}
              </Link>
            </li>
          ))}
          <li>
            <Link to="/build" aria-current={current('/build')} className="btn btn-gold btn-sm whitespace-nowrap">Баглаа бүтээх</Link>
          </li>
        </ul>

        {/* Утас */}
        <button
          type="button"
          className="lg:hidden w-12 h-12 flex flex-col items-center justify-center gap-1.5 rounded-xl active:bg-gold-light/60 transition-colors"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Цэс хаах' : 'Цэс нээх'}
          aria-expanded={menuOpen}
        >
          <span className={`block w-6 h-0.5 bg-ink transition-transform duration-300 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block w-6 h-0.5 bg-ink transition-opacity duration-300 ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-6 h-0.5 bg-ink transition-transform duration-300 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </nav>

      {menuOpen && (
        <div className="menu-in lg:hidden bg-cream border-t border-gold-light px-6 pt-2 pb-6 shadow-xl shadow-ink/10">
          {navLinks.map(({ label, to }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMenuOpen(false)}
              aria-current={current(to)}
              className={`flex items-center min-h-[52px] border-b border-gold-light font-cormorant text-xl active:bg-gold-light/50 transition-colors ${
                current(to) ? 'text-gold-dark font-semibold' : 'text-ink'
              }`}
            >
              {label}
            </Link>
          ))}
          <Link to="/build" onClick={() => setMenuOpen(false)} className="btn btn-gold w-full mt-5">Баглаа бүтээх</Link>
        </div>
      )}
    </header>
  )
}
