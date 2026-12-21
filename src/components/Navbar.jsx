import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

const navLinks = [
  { label: 'Нүүр', to: '/' },
  { label: 'Бэлэн баглаа', to: '/ready' },
  { label: 'Баглаа бүтээх', to: '/build' },
  { label: 'Тухай', to: '/about' },
  { label: 'Холбоо барих', to: '/contact' },
  { label: 'Миний календарь', to: '/account' },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-cream/90 backdrop-blur-sm border-b border-gold-light/60">
      <nav className="max-w-6xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5 select-none">
          <img
            src="/logo.png"
            alt="Tsetsegly"
            className="w-9 h-9 rounded-full object-cover ring-1 ring-gold-mid/40 shadow-sm"
            style={{ backgroundColor: '#17392B' }}
          />
          <span className="font-playfair italic text-2xl tracking-wide gold-text">Tsetsegly</span>
        </Link>

        {/* Desktop nav */}
        <ul className="hidden lg:flex items-center gap-5 xl:gap-8">
          {navLinks.map((link) => {
            const active = location.pathname === link.to
            return (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className={`font-cormorant text-base tracking-wide xl:tracking-widest uppercase whitespace-nowrap transition-colors duration-200 ${
                    active
                      ? 'gold-text font-medium'
                      : 'text-ink/60 hover:text-ink'
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            )
          })}
        </ul>

        {/* Mobile hamburger */}
        <button
          className="lg:hidden flex flex-col gap-1.5 p-2"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Цэс нээх"
        >
          <span className={`block w-6 h-px bg-ink transition-all duration-300 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block w-6 h-px bg-ink transition-all duration-300 ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-6 h-px bg-ink transition-all duration-300 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="lg:hidden bg-cream border-t border-gold-light/60 px-6 py-6 flex flex-col gap-5">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className="font-cormorant text-lg tracking-widest uppercase text-ink/70 hover:text-ink transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  )
}
