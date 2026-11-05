import {
  BarChart3, Bot, BriefcaseBusiness, Building2, ChevronDown, FileText, FolderKanban,
  LayoutDashboard, LogOut, Menu, MessageSquareText, Search, Tags, UserRound,
  UsersRound, X, Bookmark, Sparkles, AlertCircle
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import { useCompany } from '../context/CompanyContext'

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
    { to: '/recruiter/recommendations', label: 'Gợi ý ứng viên AI', icon: Sparkles },
    { to: '/recruiter/ai', label: 'Trợ lý tuyển dụng', icon: Bot },
  ],
  admin: [
    { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Người dùng', icon: UsersRound },
    { to: '/admin/companies', label: 'Công ty', icon: Building2 },
    { to: '/admin/jobs', label: 'Tin tuyển dụng', icon: BriefcaseBusiness },
    { to: '/admin/categories', label: 'Ngành nghề', icon: Tags },
    { to: '/admin/skills', label: 'Kỹ năng', icon: Tags },
    { to: '/admin/chat-logs', label: 'Lịch sử trò chuyện', icon: MessageSquareText },
  ],
}
const labels = { candidate: 'Ứng viên', recruiter: 'Nhà tuyển dụng', admin: 'Quản trị viên' }

export default function DashboardLayout() {
  const { user } = useAuth()
  return user?.role === 'recruiter' ? <RecruiterShell /> : <DashboardShell />
}

function RecruiterShell() {
  const companyState = useCompany()
  return <DashboardShell companyState={companyState} />
}

function DashboardShell({ companyState = null }) {
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => { setAccountOpen(false) }, [location.pathname])
  useEffect(() => {
    if (!accountOpen) return
    const closeOutside = (event) => {
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false)
    }
    const closeEscape = (event) => {
      if (event.key === 'Escape') setAccountOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeEscape)
    }
  }, [accountOpen])

  async function handleLogout() {
    setAccountOpen(false)
    await logout()
    navigate('/', { viewTransition: true })
  }

  const menu = menus[user?.role] || []
  const currentItem = [...menu]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))
  const currentLabel = currentItem?.label || 'Không gian làm việc'

  const currentCompanyStatus = companyState?.company?.companyStatus || companyState?.company?.status || 'PENDING'

  const sidebar = (
    <>
      <div className="flex h-[82px] items-center border-b border-[#e3e7e0] px-5"><Logo /></div>
      <div className="px-5 py-6">
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-jade-100 bg-jade-50 p-4">
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-jade-300 text-sm font-semibold text-jade-900">{user?.avatar}</div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-ink">{user?.name}</p>
            <p className="mt-0.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">{labels[user?.role]}</p>
          </div>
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
        <button type="button" onClick={() => { setMobileOpen(false); setAccountOpen(true) }} className="mt-1 flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-[#5f685c] transition-colors hover:bg-[#f4f6f2] hover:text-ink"><UserRound size={18} /> Tài khoản</button>
        <button type="button" onClick={handleLogout} className="mt-1 flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-[#9a5548] transition-colors hover:bg-[#fbf3f0]"><LogOut size={18} /> Đăng xuất</button>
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
        <header className="sticky top-0 z-20 border-b border-[#e1e5de] bg-white/96 backdrop-blur-md">
          <div className="flex min-h-[82px] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-[120px] flex-1 items-center gap-3">
              <button type="button" onClick={() => setMobileOpen(true)} aria-label="Mở menu điều hướng" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#dfe3dc] lg:hidden"><Menu size={20} /></button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 truncate whitespace-nowrap text-[12px] font-medium text-muted">
                  <span>Hirify</span><span className="text-[#b2b8af]">/</span><span>{labels[user?.role]}</span>
                </div>
                <h1 className="mt-0.5 truncate whitespace-nowrap text-[20px] font-semibold tracking-[-0.02em] text-ink sm:text-[22px]">{currentLabel}</h1>
              </div>
            </div>
            <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
              {companyState && (
                <div className="flex min-w-0 items-center gap-2 rounded-xl border border-[#dce3d5] bg-white px-3 py-2 shadow-sm">
                  <Building2 size={17} className="shrink-0 text-jade-700" />
                  <select
                    aria-label="Công ty đang quản lý"
                    value={companyState.companyId ?? ''}
                    onChange={(event) => companyState.selectCompany(event.target.value)}
                    disabled={companyState.loading}
                    className="w-[125px] min-w-0 cursor-pointer truncate bg-transparent text-[14px] font-semibold text-ink outline-none disabled:cursor-wait disabled:text-muted sm:w-[165px] xl:w-[210px]"
                  >
                    {!companyState.companyId && <option value="">Chưa có công ty</option>}
                    {companyState.companies.map((comp) => {
                      const compStatus = comp.companyStatus || comp.status || 'PENDING'
                      const statusText = compStatus === 'APPROVED' ? 'Đã duyệt' : compStatus === 'REJECTED' ? 'Từ chối' : 'Chờ duyệt'
                      return (
                        <option key={comp.companyId} value={comp.companyId}>
                          {comp.name} ({statusText})
                        </option>
                      )
                    })}
                  </select>
                </div>
              )}
              <div ref={accountRef} className="relative shrink-0">
                <button
                  type="button"
                  aria-label="Mở menu tài khoản"
                  aria-expanded={accountOpen}
                  aria-controls="hirify-account-menu"
                  onClick={() => setAccountOpen((open) => !open)}
                  className="flex h-11 items-center gap-2 rounded-xl border border-[#e1e5de] bg-white px-2.5 transition-colors hover:border-jade-300 hover:bg-jade-50"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-jade-200 text-sm font-semibold text-jade-900">{user?.avatar}</span>
                  <ChevronDown size={15} className={'text-muted transition-transform ' + (accountOpen ? 'rotate-180' : '')} />
                </button>
                {accountOpen && (
                  <div id="hirify-account-menu" className="absolute right-0 top-full z-50 mt-2 w-[min(88vw,300px)] overflow-hidden rounded-xl border border-[#e1e5de] bg-white shadow-[0_14px_40px_rgba(31,41,31,0.14)]">
                    <div className="border-b border-[#edf0e9] px-4 py-4">
                      <p className="truncate text-[15px] font-semibold text-ink">{user?.name}</p>
                      <p className="mt-1 truncate text-[13px] text-muted">{user?.email}</p>
                      <p className="mt-1 text-[12px] font-medium text-jade-700">{labels[user?.role]}</p>
                    </div>
                    <nav aria-label="Điều hướng tài khoản" className="p-2">
                      <Link to={'/' + user?.role} viewTransition onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50">
                        <LayoutDashboard size={17} /> Tổng quan
                      </Link>
                      {user?.role === 'recruiter' && (
                        <Link to="/recruiter/company" viewTransition onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50">
                          <Building2 size={17} /> Công ty của tôi
                        </Link>
                      )}
                      {user?.role === 'candidate' && (
                        <Link to="/candidate/profile" viewTransition onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50">
                          <UserRound size={17} /> Hồ sơ cá nhân
                        </Link>
                      )}
                      <Link to="/" viewTransition onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50">
                        <BriefcaseBusiness size={17} /> Về trang chủ Hirify
                      </Link>
                      <div className="my-2 border-t border-[#edf0e9]" />
                      <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[14px] font-semibold text-[#a45749] hover:bg-[#fbf3f0]">
                        <LogOut size={17} /> Đăng xuất
                      </button>
                    </nav>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {user?.role === 'recruiter' && currentCompanyStatus !== 'APPROVED' && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 text-amber-800 text-sm font-medium flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" />
            {currentCompanyStatus === 'REJECTED'
              ? 'Công ty của bạn đã bị từ chối duyệt. Bạn không thể tạo tin tuyển dụng hay thực hiện thao tác quản trị cho công ty này.'
              : 'Công ty của bạn đang trong trạng thái chờ Admin phê duyệt. Tính năng đăng tin tuyển dụng sẽ tạm thời bị giới hạn cho đến khi được duyệt.'}
          </div>
        )}

        <main className="p-6 sm:p-8 lg:p-10 xl:p-12">
          <div key={location.pathname} className="route-content"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}