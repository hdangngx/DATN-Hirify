import {
  BarChart3, Bot, BriefcaseBusiness, Building2, ChevronDown, Code2, FileText, FolderKanban,
  LayoutDashboard, LogOut, Menu, MessageSquareText, Search, Tags, UserRound,
  UsersRound, X, Bookmark, Sparkles, AlertCircle, KeyRound, Lock, Eye, EyeOff, CheckCircle2
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import DashboardDialog from '../components/DashboardDialog'
import './dashboard.css'
import './workspace.css'
import './admin.css'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import { useCompany } from '../context/CompanyContext'
import authService from '../services/authService'
import NotificationDropdown from '../components/NotificationDropdown'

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
    { to: '/admin/skills', label: 'Kỹ năng', icon: Code2 },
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
  const accountButtonRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  // State cho Modal Đổi mật khẩu
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPass, setShowCurrentPass] = useState(false)
  const [showNewPass, setShowNewPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)
  const [changingPass, setChangingPass] = useState(false)
  const [changeError, setChangeError] = useState('')
  const [changeSuccess, setChangeSuccess] = useState('')

  useEffect(() => { setAccountOpen(false); setMobileOpen(false) }, [location.pathname])

  useEffect(() => {
    if (!mobileOpen) return
    const desktop = window.matchMedia('(min-width: 64rem)')
    const closeOnDesktop = () => { if (desktop.matches) setMobileOpen(false) }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [mobileOpen])

  useEffect(() => {
    if (!accountOpen) return

    const closeOutside = (event) => {
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false)
    }

    const closeEscape = (event) => {
      if (event.key === 'Escape') {
        setAccountOpen(false)
        accountButtonRef.current?.focus()
      }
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

  const handleOpenChangePassword = () => {
    accountButtonRef.current?.focus()
    setAccountOpen(false)
    setChangeError('')
    setChangeSuccess('')
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setChangePasswordOpen(true)
  }

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault()
    setChangeError('')
    setChangeSuccess('')

    if (newPassword.length < 8) {
      setChangeError('Mật khẩu mới phải có ít nhất 8 ký tự.')
      return
    }

    if (newPassword !== confirmPassword) {
      setChangeError('Mật khẩu mới và xác nhận mật khẩu không khớp.')
      return
    }

    try {
      setChangingPass(true)
      await authService.changePassword({ currentPassword, newPassword })
      setChangeSuccess('Đổi mật khẩu thành công!')
      setTimeout(() => {
        logout().then(() => navigate('/login', { replace: true, viewTransition: true }))
      }, 1500)
    } catch (err) {
      setChangeError(err?.response?.data?.message || err?.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại.')
    } finally {
      setChangingPass(false)
    }
  }

  const menu = menus[user?.role] || []
  const currentItem = [...menu]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))

  const currentLabel = currentItem?.label || 'Không gian làm việc'
  const currentCompanyStatus = companyState?.company?.companyStatus || companyState?.company?.status || 'PENDING'

  const isAdmin = user?.role === 'admin'

  const sidebar = (
    <>
      <div className="workspace-brand flex h-[82px] items-center border-b border-[#e3e7e0] px-5"><Logo /></div>
      <div className="workspace-nav-body px-5 py-6">
        <div className="workspace-identity mb-5 flex items-center gap-3 rounded-xl border border-jade-100 bg-jade-50 p-4">
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-jade-300 text-sm font-semibold text-jade-900">{user?.avatar}</div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-ink">{user?.name}</p>
            <p className="mt-0.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">{labels[user?.role]}</p>
          </div>
        </div>
        <p className="workspace-nav-label mb-2 px-4 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#8b9388]">Điều hướng</p>
        <nav aria-label="Điều hướng chính" className="grid gap-1.5">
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
      <div className="workspace-nav-footer mt-auto border-t border-[#e3e7e0] p-4">
        <Link viewTransition to="/" className="flex items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-[#5f685c] transition-colors hover:bg-[#f4f6f2] hover:text-ink"><BriefcaseBusiness size={18} /> Trở về Hirify</Link>
        <button type="button" onClick={() => { setMobileOpen(false); setAccountOpen(true) }} className="mt-1 flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-[#5f685c] transition-colors hover:bg-[#f4f6f2] hover:text-ink"><UserRound size={18} /> Tài khoản</button>
        <button type="button" onClick={handleLogout} className="mt-1 flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-[#9a5548] transition-colors hover:bg-[#fbf3f0]"><LogOut size={18} /> Đăng xuất</button>
      </div>
    </>
  )

  return (
    <div className={`dashboard-layout hirify-workspace min-h-screen ${isAdmin ? "hirify-admin" : ""}`}>
      <a href="#workspace-content" className="dashboard-skip">Đến nội dung chính</a>
      <aside className="workspace-rail fixed inset-y-0 left-0 z-30 hidden w-[288px] flex-col overflow-y-auto border-r border-[#e1e5de] bg-white lg:flex">{sidebar}</aside>
      {mobileOpen && (
        <DashboardDialog id="dashboard-navigation" labelledBy="dashboard-navigation-title" onClose={() => setMobileOpen(false)} drawer>
          <div className="flex min-h-full flex-col">
            <h2 id="dashboard-navigation-title" className="sr-only">Điều hướng không gian làm việc</h2>
            <button type="button" data-initial-focus onClick={() => setMobileOpen(false)} aria-label="Đóng menu điều hướng" className="workspace-drawer-close absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-lg bg-[#f4f6f2]"><X size={19} /></button>
            {sidebar}
          </div>
        </DashboardDialog>
      )}
      <div className="workspace-column lg:pl-[288px]">
        <header className="workspace-toolbar sticky top-0 z-20 border-b border-[#e1e5de] bg-white/96 backdrop-blur-md">
          <div className="workspace-toolbar-row flex min-h-[82px] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-[120px] flex-1 items-center gap-3">
              <button type="button" onClick={() => setMobileOpen(true)} aria-label="Mở menu điều hướng" aria-haspopup="dialog" aria-expanded={mobileOpen} aria-controls={mobileOpen ? "dashboard-navigation" : undefined} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#dfe3dc] lg:hidden"><Menu size={20} /></button>
              <div className="min-w-0">
                <div className="workspace-breadcrumb flex items-center gap-2 truncate whitespace-nowrap text-[12px] font-medium text-muted">
                  <span>Hirify</span><span aria-hidden="true">/</span><span>{labels[user?.role]}</span>
                </div>
                <p className="workspace-current mt-0.5 truncate whitespace-nowrap font-semibold text-ink">{currentLabel}</p>
              </div>
            </div>

            <div className={`flex min-w-0 items-center gap-2 sm:shrink-0 sm:gap-3 ${companyState ? "w-full sm:w-auto" : "shrink-0"}`}>
              {companyState && (
                <div className="workspace-company-select flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#dce3d5] bg-white px-3 py-2 shadow-sm">
                  <Building2 size={17} className="shrink-0 text-jade-700" />
                  <select
                    aria-label="Công ty đang quản lý"
                    value={companyState.companyId ?? ''}
                    onChange={(event) => companyState.selectCompany(event.target.value)}
                    disabled={companyState.loading}
                    className="min-h-7 w-full min-w-0 cursor-pointer truncate bg-transparent text-[14px] font-semibold text-ink outline-none disabled:cursor-wait disabled:text-muted sm:w-[165px] xl:w-[210px]"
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

              <NotificationDropdown dashboard />
              <div
                ref={accountRef}
                className="relative shrink-0"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false)
                }}
              >
                <button
                  type="button"
                  ref={accountButtonRef}
                  aria-label="Mở menu tài khoản"
                  aria-expanded={accountOpen}
                  aria-controls="hirify-account-menu"
                  onClick={() => setAccountOpen((open) => !open)}
                  className="workspace-account-toggle flex h-11 items-center gap-2 rounded-xl border border-[#e1e5de] bg-white px-2.5 transition-colors hover:border-jade-300 hover:bg-jade-50"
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
                      <Link
                        to={'/' + user?.role}
                        viewTransition
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50"
                      >
                        <LayoutDashboard size={17} /> Tổng quan
                      </Link>

                      {user?.role === 'recruiter' && (
                        <Link
                          to="/recruiter/company"
                          viewTransition
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50"
                        >
                          <Building2 size={17} /> Công ty của tôi
                        </Link>
                      )}

                      {user?.role === 'candidate' && (
                        <Link
                          to="/candidate/profile"
                          viewTransition
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50"
                        >
                          <UserRound size={17} /> Hồ sơ cá nhân
                        </Link>
                      )}

                      <button type="button" onClick={handleOpenChangePassword}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50 cursor-pointer select-none transition-colors"
                      >
                        <KeyRound size={17} /> Đổi mật khẩu
                      </button>

                      <Link
                        to="/"
                        viewTransition
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-jade-50"
                      >
                        <BriefcaseBusiness size={17} /> Về trang chủ Hirify
                      </Link>

                      <div className="my-2 border-t border-[#edf0e9]" />

                      <button type="button" onClick={handleLogout}
                        style={{ color: '#a45749' }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium hover:bg-[#fbf3f0] cursor-pointer select-none transition-colors"
                      >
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

        <main id="workspace-content" tabIndex={-1} className="workspace-main min-w-0 p-4 sm:p-8 lg:p-10 xl:p-12">
          <div key={location.pathname} className="route-content"><Outlet /></div>
        </main>
      </div>

      {/* MODAL ĐỔI MẬT KHẨU TRỰC TIẾP */}
      {changePasswordOpen && (
        <DashboardDialog labelledBy="dashboard-password-title" onClose={() => setChangePasswordOpen(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 id="dashboard-password-title" className="font-bold text-slate-900 text-lg flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-jade-700" /> Đổi mật khẩu
              </h3>
              <button
                type="button"
                onClick={() => setChangePasswordOpen(false)}
                aria-label="Đóng"
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {changeError && (
              <div role="alert" className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                {changeError}
              </div>
            )}

            {changeSuccess && (
              <div role="status" className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium flex items-center gap-2">
                <CheckCircle2 size={16} /> {changeSuccess}
              </div>
            )}

            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
              <div>
                <label htmlFor="dashboard-password-current" className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu hiện tại *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="dashboard-password-current"
                    data-initial-focus
                    autoComplete="current-password"
                    type={showCurrentPass ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Nhập mật khẩu hiện tại"
                    className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-jade-500"
                  />
                  <button
                    type="button"
                    aria-label={showCurrentPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="dashboard-password-new" className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu mới (tối thiểu 8 ký tự) *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="dashboard-password-new"
                    autoComplete="new-password"
                    type={showNewPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Nhập mật khẩu mới"
                    className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-jade-500"
                  />
                  <button
                    type="button"
                    aria-label={showNewPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="dashboard-password-confirm" className="block text-xs font-semibold text-slate-700 mb-1">Xác nhận mật khẩu mới *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="dashboard-password-confirm"
                    autoComplete="new-password"
                    type={showConfirmPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-jade-500"
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setChangePasswordOpen(false)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={changingPass}
                  className="btn-primary py-2 px-4 text-xs font-semibold"
                >
                  {changingPass ? 'Đang cập nhật...' : 'Lưu mật khẩu'}
                </button>
              </div>
            </form>
          </div>
        </DashboardDialog>
      )}
    </div>
  )
}