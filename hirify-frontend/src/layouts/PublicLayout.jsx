import { Bell, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'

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
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const dashboardPath = user?.role === 'admin' ? '/admin' : user?.role === 'recruiter' ? '/recruiter' : '/candidate'

  const handleLogout = () => {
    logout()
    navigate('/', { viewTransition: true })
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-[#e1e5de] bg-white/96 backdrop-blur-md">
        <div className="container-page grid h-[84px] grid-cols-[1fr_auto_1fr] items-center gap-6 xl:gap-10">
          <div className="justify-self-start"><Logo /></div>

          <nav className="hidden items-center gap-1.5 lg:flex" aria-label="Điều hướng chính">
            {navItems.map((item) => (
              <NavLink
                viewTransition
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `rounded-lg px-3.5 py-2.5 text-base font-semibold transition-[color,background-color] duration-200 ${isActive ? 'bg-jade-50 text-jade-900' : 'text-[#596257] hover:bg-[#f6f7f4] hover:text-ink'}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 justify-self-end lg:flex">
            {user ? (
              <>
                <button className="grid h-11 w-11 place-items-center rounded-lg text-muted transition-colors hover:bg-jade-50 hover:text-ink" aria-label="Thông báo"><Bell size={19} /></button>
                <Link viewTransition to={dashboardPath} className="group inline-flex items-center gap-3 rounded-xl border border-[#dfe3dc] bg-white px-3 py-2 transition-[border-color,box-shadow] duration-200 hover:border-[#c7d0bd] hover:shadow-sm">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-jade-200 text-sm font-semibold text-jade-900">{user.avatar}</span>
                  <span className="min-w-0 leading-tight">
                    <span className="block max-w-36 truncate text-base font-semibold text-ink">{user.name}</span>
                    <span className="mt-0.5 block text-[13px] font-medium text-muted">{roleLabels[user.role]}</span>
                  </span>
                </Link>
                <button onClick={handleLogout} className="rounded-lg px-3 py-2 text-base font-medium text-muted transition-colors hover:bg-[#f6f7f4] hover:text-ink">Đăng xuất</button>
              </>
            ) : (
              <>
                <Link viewTransition to="/login" className="rounded-lg px-3 py-2.5 text-base font-medium text-[#4e574c] hover:bg-[#f6f7f4] hover:text-ink">Đăng nhập</Link>
                <Link viewTransition to="/register" className="btn-secondary py-2.5">Đăng ký</Link>
                <Link viewTransition to="/login?role=recruiter" className="btn-primary py-2.5">Dành cho nhà tuyển dụng</Link>
              </>
            )}
          </div>

          <button onClick={() => setOpen(!open)} className="col-start-3 grid h-11 w-11 place-items-center justify-self-end rounded-lg border border-[#dfe3dc] bg-white lg:hidden" aria-label="Mở menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {open && (
          <div className="border-t border-[#e7eae4] bg-white px-5 py-5 lg:hidden">
            <div className="grid gap-1.5">
              {navItems.map((item) => (
                <NavLink
                  viewTransition
                  key={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  to={item.to}
                  className={({ isActive }) => `rounded-lg px-4 py-3 text-base font-semibold ${isActive ? 'bg-jade-50 text-jade-900' : 'text-[#555f53] hover:bg-[#f6f7f4]'}`}
                >
                  {item.label}
                </NavLink>
              ))}
              {user ? (
                <Link viewTransition to={dashboardPath} onClick={() => setOpen(false)} className="btn-primary mt-3">Vào {roleLabels[user.role]?.toLowerCase()}</Link>
              ) : (
                <div className="mt-3 grid gap-2"><Link viewTransition to="/login" className="btn-secondary">Đăng nhập</Link><Link viewTransition to="/register" className="btn-primary">Đăng ký</Link></div>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        <div key={location.pathname} className="route-content"><Outlet /></div>
      </main>

      <footer className="border-t border-[#e1e5de] bg-[#252a24] text-white">
        <div className="container-page grid gap-10 py-14 md:grid-cols-[1.45fr_1fr_1fr_1fr]">
          <div>
            <Logo inverse />
            <p className="mt-5 max-w-sm text-base leading-7 text-[#bdc4ba]">Nền tảng tuyển dụng giúp ứng viên và doanh nghiệp kết nối rõ ràng, thuận tiện và hiệu quả hơn.</p>
          </div>
          <FooterColumn title="Ứng viên" items={[[ 'Tìm việc', '/jobs'], ['Quản lý CV', '/candidate/cv'], ['Việc làm gợi ý', '/candidate/recommendations']]} />
          <FooterColumn title="Nhà tuyển dụng" items={[[ 'Đăng tin tuyển dụng', '/login?role=recruiter'], ['Danh sách công ty', '/companies'], ['Quản lý ứng viên', '/login?role=recruiter']]} />
          <FooterColumn title="Hirify" items={[[ 'Về chúng tôi', '/' ], [ 'Điều khoản sử dụng', '/' ], [ 'Chính sách bảo mật', '/' ]]} />
        </div>
        <div className="border-t border-white/10 py-5 text-center text-base text-[#aeb6aa]">© 2026 Hirify. All rights reserved.</div>
      </footer>
    </div>
  )
}

function FooterColumn({ title, items }) {
  return (
    <div>
      <h4 className="text-base font-semibold text-white">{title}</h4>
      <div className="mt-4 grid gap-3 text-base text-[#bdc4ba]">
        {items.map(([label, to]) => <Link viewTransition key={label} to={to} className="transition-colors hover:text-white">{label}</Link>)}
      </div>
    </div>
  )
}
