import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import BrandLogo from '../components/BrandLogo'
import { useAuth } from '../context/AuthContext'
import NotificationDropdown from '../components/NotificationDropdown'
import './public-market.css'
import './public-redesign.css'

const navItems = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/jobs', label: 'Việc làm' },
  { to: '/companies', label: 'Công ty' },
  { to: '/candidate/cv', label: 'CV của tôi' },
  { to: '/candidate/ai', label: 'Trợ lý nghề nghiệp' },
]

const roleLabels = {
  candidate: 'Không gian ứng viên',
  recruiter: 'Không gian nhà tuyển dụng',
  admin: 'Không gian quản trị',
}

export default function PublicLayout() {
  const [open, setOpen] = useState(false)
  const menuButton = useRef(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const dashboardPath = user?.role === 'admin' ? '/admin' : user?.role === 'recruiter' ? '/recruiter' : '/candidate'

  const handleLogout = () => {
    logout()
    navigate('/', { viewTransition: true })
  }

  const handleRoleLinkClick = (event, item) => {
    if (!item.role) return
    if (user?.role === item.role) return

    event.preventDefault()
    const loginPath = item.role === 'recruiter' ? '/login?role=recruiter' : '/login'
    navigate(loginPath, { viewTransition: true, state: { from: item.to, switchRole: item.role } })
  }

  return (
    <div className="public-layout public-redesign min-h-screen bg-canvas">
      <a href="#public-content" className="market-skip">Đến nội dung chính</a>
      <header
        className="market-header"
        onKeyDown={(event) => {
          if (open && event.key === 'Escape') {
            setOpen(false)
            menuButton.current?.focus()
          }
        }}
      >
        <div className="container-page market-header-row">
          <BrandLogo variant="full" tone="default" size="md" />

          <nav className="market-desktop-nav" aria-label="Điều hướng chính">
            {navItems.map((item) => (
              <NavLink viewTransition key={item.to} to={item.to} end={item.end} className="market-nav-link">
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="market-header-actions">
            {user ? (
              <>
                <NotificationDropdown />
                <Link viewTransition to={dashboardPath} className="market-account">
                  <span className="market-avatar">{user.avatar}</span>
                  <span className="min-w-0">
                    <strong className="block truncate">{user.name}</strong>
                    <small>{roleLabels[user.role]}</small>
                  </span>
                </Link>
                <button type="button" onClick={handleLogout} className="market-nav-link">Đăng xuất</button>
              </>
            ) : (
              <>
                <Link viewTransition to="/login" className="market-nav-link">Đăng nhập</Link>
                <Link viewTransition to="/register" className="market-button market-button-secondary">Đăng ký</Link>
                <Link viewTransition to="/login?role=recruiter" className="market-button market-button-primary">
                  Dành cho nhà tuyển dụng <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen(!open)}
            className="market-menu-toggle market-button market-button-secondary"
            aria-label={open ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={open}
            aria-controls="public-mobile-nav"
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>

        <nav id="public-mobile-nav" aria-label="Điều hướng chính" className="market-mobile-nav" hidden={!open}>
          <div className="container-page">
            {navItems.map((item) => (
              <NavLink viewTransition key={item.to} end={item.end} onClick={() => setOpen(false)} to={item.to} className="market-nav-link">
                {item.label}
              </NavLink>
            ))}
            {user ? (
              <Link viewTransition to={dashboardPath} onClick={() => setOpen(false)} className="market-button market-button-primary">
                Vào {roleLabels[user.role]?.toLowerCase()}
              </Link>
            ) : (
              <div className="market-mobile-actions">
                <Link viewTransition to="/login" onClick={() => setOpen(false)} className="market-button market-button-secondary">Đăng nhập</Link>
                <Link viewTransition to="/register" onClick={() => setOpen(false)} className="market-button market-button-primary">Đăng ký</Link>
                <Link viewTransition to="/login?role=recruiter" onClick={() => setOpen(false)} className="market-nav-link">
                  Dành cho nhà tuyển dụng <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </nav>
      </header>

      <main id="public-content" tabIndex={-1}>
        <div key={location.pathname} className="route-content"><Outlet /></div>
      </main>

      <footer className="border-t border-[#e1e5de] bg-[#252a24] text-white">
        <div className="container-page grid gap-10 py-14 md:grid-cols-[1.45fr_1fr_1fr_1fr]">
          <div>
            <BrandLogo variant="full" tone="inverse" size="md" loading="lazy" />
            <p className="mt-5 max-w-sm text-base leading-7 text-[#bdc4ba]">Nền tảng tuyển dụng giúp ứng viên và doanh nghiệp kết nối rõ ràng, thuận tiện và hiệu quả hơn.</p>
          </div>
          <FooterColumn
            title="Ứng viên"
            onItemClick={handleRoleLinkClick}
            items={[
              { label: 'Tìm việc', to: '/jobs' },
              { label: 'Quản lý CV', to: '/candidate/cv', role: 'candidate' },
              { label: 'Việc làm gợi ý', to: '/candidate/recommendations', role: 'candidate' },
            ]}
          />
          <FooterColumn
            title="Nhà tuyển dụng"
            onItemClick={handleRoleLinkClick}
            items={[
              { label: 'Đăng tin tuyển dụng', to: '/recruiter/jobs/new', role: 'recruiter' },
              { label: 'Danh sách công ty', to: '/companies' },
              { label: 'Quản lý ứng viên', to: '/recruiter/applications', role: 'recruiter' },
            ]}
          />
          <FooterColumn
            title="Hirify"
            onItemClick={handleRoleLinkClick}
            items={[
              { label: 'Về chúng tôi', to: '/about' },
              { label: 'Điều khoản sử dụng', to: '/terms' },
              { label: 'Chính sách bảo mật', to: '/privacy' },
            ]}
          />
        </div>
        <div className="border-t border-white/10 py-5 text-center text-base text-[#aeb6aa]">© 2026 Hirify. All rights reserved.</div>
      </footer>
    </div>
  )
}

function FooterColumn({ title, items, onItemClick }) {
  return (
    <div>
      <h4 className="text-base font-semibold text-white">{title}</h4>
      <div className="mt-4 grid gap-3 text-base text-[#bdc4ba]">
        {items.map((item) => (
          <Link
            viewTransition
            key={item.label}
            to={item.to}
            onClick={(event) => onItemClick?.(event, item)}
            className="transition-colors hover:text-white"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
