import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import ChatWidget from './components/ChatWidget'
import ScrollToTop from './components/ScrollToTop'
import LegalFooter from './components/LegalFooter'
import Home from './pages/Home'
import Build from './pages/Build'
import Gift from './pages/Gift'
import About from './pages/About'
import Contact from './pages/Contact'
import Privacy from './pages/Privacy'
import Account from './pages/Account'
import CouponRedirect from './pages/CouponRedirect'
import ReadyBouquets from './pages/ReadyBouquets'
import ReadyBouquetDetail from './pages/ReadyBouquetDetail'
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminFlowers from './pages/admin/AdminFlowers'
import AdminReady from './pages/admin/AdminReady'
import AdminWrappings from './pages/admin/AdminWrappings'
import AdminShapes from './pages/admin/AdminShapes'
import AdminCustomers from './pages/admin/AdminCustomers'
import { getToken } from './lib/api'

/* Нэвтрээгүй бол /admin/login руу чиглүүлнэ */
function RequireAuth({ children }) {
  if (!getToken()) return <Navigate to="/admin/login" replace />
  return children
}

export default function App() {
  const location = useLocation()
  // Gift болон Admin хуудаснууд өөрийн бүтэн дэлгэцийн дизайнтай — navbar харуулахгүй
  const hideNav =
    location.pathname.startsWith('/gift/') || location.pathname.startsWith('/admin')
  // Чат товч admin-аас бусад бүх хуудсанд (gift хуудсанд ч мөн адил)
  const hideChat = location.pathname.startsWith('/admin')

  return (
    <>
      <ScrollToTop />
      {!hideNav && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/ready" element={<ReadyBouquets />} />
        <Route path="/ready/:slug" element={<ReadyBouquetDetail />} />
        <Route path="/build" element={<Build />} />
        <Route path="/gift/:id" element={<Gift />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<RequireAuth><AdminDashboard /></RequireAuth>} />
        <Route path="/admin/flowers" element={<RequireAuth><AdminFlowers /></RequireAuth>} />
        <Route path="/admin/ready" element={<RequireAuth><AdminReady /></RequireAuth>} />
        <Route path="/admin/wrappings" element={<RequireAuth><AdminWrappings /></RequireAuth>} />
        <Route path="/admin/shapes" element={<RequireAuth><AdminShapes /></RequireAuth>} />
        <Route path="/admin/customers" element={<RequireAuth><AdminCustomers /></RequireAuth>} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/account" element={<Account />} />
        <Route path="/r/:code" element={<CouponRedirect />} />
      </Routes>
      {!hideNav && <LegalFooter />}
      {!hideChat && <ChatWidget />}
    </>
  )
}
