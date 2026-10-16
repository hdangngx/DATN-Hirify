import {
  BarChart3, Bot, BriefcaseBusiness, Building2, ChevronDown, FileText, FolderKanban,
  LayoutDashboard, LogOut, Menu, MessageSquareText, Search, Settings, Tags, UserRound,
  UsersRound, X, Bookmark, Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'

const menus = {
  candidate: [
    { to: '/candidate', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/jobs', label: 'Tìm việc làm', icon: Search },
    { to: '/candidate/recommendations', label: 'Gợi ý cho bạn', icon: Sparkles },
    { to: '/candidate/applications', label: 'Đã ứng tuyển', icon: FolderKanban },
    { to: '/candidate/saved', label: 'Việc đã lưu', icon: Bookmark },
    { to: '/candidate/cv', label: 'CV của tôi', icon: FileText },
    { to: '/candidate/profile', label: 'Hồ sơ cá nhân', icon: UserRound },
    { to: '/candidate/ai', label: 'Trợ lý nghề nghiệp', icon: Bot },
  ],
  recruiter: [
    { to: '/recruiter', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/recruiter/company', label: 'Công ty của tôi', icon: Building2 },
    { to: '/recruiter/jobs', label: 'Tin tuyển dụng', icon: BriefcaseBusiness },
    { to: '/recruiter/applications', label: 'Hồ sơ ứng viên', icon: UsersRound },
    { to: '/recruiter/statistics', label: 'Thống kê', icon: BarChart3 },
  ],
  admin: [
    { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Người dùng', icon: UsersRound },
    { to: '/admin/companies', label: 'Công ty', icon: Building2 },
    { to: '/admin/jobs', label: 'Tin tuyển dụng', icon: BriefcaseBusiness },
    { to: '/admin/categories', label: 'Ngành nghề', icon: Tags },
    { to: '/admin/chat-logs', label: 'Lịch sử trò chuyện', icon: MessageSquareText },
  ],
}

const labels = { candidate: 'Ứng viên', recruiter: 'Nhà tuyển dụng', admin: 'Quản trị viên' }

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const menu = menus[user?.role] || []
  const currentItem = [...menu]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))
  const currentLabel = currentItem?.label || 'Không gian làm việc'
  const accountPath =
    user?.role === 'candidate'
      ? '/candidate/profile'
      : user?.role === 'recruiter'
        ? '/recruiter/company'
        : '/admin/users'

  async function handleLogout() {
    setAccountOpen(false)
    await logout()
    navigate('/', { viewTransition: true })
  }

  const sidebar = (
    <>
      <div className="flex h-[82px] items-center border-b border-[#e3e7e0] px-5"><Logo /></div>
      <div className="px-5 py-6">
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-jade-100 bg-jade-50 p-4">
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-jade-300 text-sm font-semibold text-jade-900">{user?.avatar}</div>
          <div className="min-w-0"><p className="truncate text-base font-semibold text-ink">{user?.name}</p><p className="mt-0.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">{labels[user?.role]}</p></div>
        </div>

        <p className="mb-2 px-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#8b9388]">Điều hướng</p>
        <nav className="grid gap-1.5">
          {menu.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              viewTransition
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `relative flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-base font-semibold transition-[color,background-color,box-shadow] duration-200 ${isActive ? 'bg-jade-100 text-jade-900 shadow-[inset_3px_0_0_#76846b]' : 'text-[#5f685c] hover:bg-[#f4f6f2] hover:text-ink'}`}
            >
              <Icon size={20} strokeWidth={1.8} /> {label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-auto border-t border-[#e3e7e0] p-4">
        <Link viewTransition to="/" className="flex items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-[#5f685c] transition-colors hover:bg-[#f4f6f2] hover:text-ink"><BriefcaseBusiness size={18} /> Trở về Hirify</Link>
        <Link
          viewTransition
          to={accountPath}
          className="mt-1 flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-[#5f685c] transition-colors hover:bg-[#f4f6f2] hover:text-ink"
        >
          <Settings size={18} />
          {user?.role === 'candidate' ? 'Cài đặt hồ sơ' : user?.role === 'recruiter' ? 'Cài đặt công ty' : 'Quản lý tài khoản'}
        </Link>
        <button onClick={() => { logout(); navigate('/', { viewTransition: true }) }} className="mt-1 flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-[#9a5548] transition-colors hover:bg-[#fbf3f0]"><LogOut size={18} /> Đăng xuất</button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-[#f6f7f4]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[288px] flex-col border-r border-[#e1e5de] bg-white lg:flex">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/35" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-80 flex-col bg-white shadow-xl">
            {sidebar}
            <button onClick={() => setMobileOpen(false)} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-lg bg-[#f4f6f2]"><X size={19} /></button>
          </aside>
        </div>
      )}

      <div className="lg:pl-[288px]">
        <header className="sticky top-0 z-20 flex h-[82px] items-center justify-between border-b border-[#e1e5de] bg-white/96 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button onClick={() => setMobileOpen(true)} className="grid h-12 w-12 place-items-center rounded-lg border border-[#dfe3dc] lg:hidden"><Menu size={20} /></button>
            <div>
              <div className="flex items-center gap-2 text-[13px] font-medium text-muted"><span>Hirify</span><span className="text-[#b2b8af]">/</span><span>{labels[user?.role]}</span></div>
              <p className="mt-0.5 text-xl font-semibold tracking-[-0.02em] text-ink">{currentLabel}</p>
            </div>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((value) => !value)}
              className="flex items-center gap-2 rounded-xl border border-[#e1e5de] bg-white px-2.5 py-2 transition-colors hover:bg-[#f8f9f7]"
              aria-label="Tài khoản"
              aria-expanded={accountOpen}
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-jade-200 text-sm font-semibold text-jade-900">
                {user?.avatar}
              </span>
              <ChevronDown
                size={15}
                className={`text-muted transition-transform ${accountOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {accountOpen && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-30 cursor-default"
                  aria-label="Đóng menu tài khoản"
                  onClick={() => setAccountOpen(false)}
                />

                <div className="absolute right-0 top-[calc(100%+10px)] z-40 w-64 overflow-hidden rounded-xl border border-[#e1e5de] bg-white shadow-lg">
                  <div className="border-b border-[#edf0eb] px-4 py-3">
                    <p className="truncate font-semibold text-ink">
                      {user?.name || 'Tài khoản Hirify'}
                    </p>
                    <p className="mt-1 truncate text-sm text-muted">
                      {user?.email}
                    </p>
                  </div>

                  <div className="p-2">
                    <Link
                      to={accountPath}
                      viewTransition
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#5f685c] transition-colors hover:bg-[#f4f6f2] hover:text-ink"
                    >
                      <UserRound size={17} />
                      {user?.role === 'candidate'
                        ? 'Hồ sơ cá nhân'
                        : user?.role === 'recruiter'
                          ? 'Công ty của tôi'
                          : 'Quản lý người dùng'}
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#9a5548] transition-colors hover:bg-[#fbf3f0]"
                    >
                      <LogOut size={17} />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </header>
        <main className="p-6 sm:p-8 lg:p-10 xl:p-12">
          <div key={location.pathname} className="route-content"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}
