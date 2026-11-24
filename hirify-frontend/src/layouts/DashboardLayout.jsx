import {
  AlertCircle,
  BarChart3,
  Bookmark,
  Bot,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  ChevronRight,
  Code2,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  Tags,
  UserRound,
  UsersRound,
  X,
  CheckCircle2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import DashboardDialog from '../components/DashboardDialog'
import NotificationDropdown from '../components/NotificationDropdown'
import { useAuth } from '../context/AuthContext'
import { useCompany } from '../context/CompanyContext'
import authService from '../services/authService'
import './dashboard.css'
import './workspace.css'
import './admin.css'
import './workspace-shell-p26a.css'
import './workspace-components-p26b.css'

const navGroupsByRole = {
  candidate: [
    {
      label: 'Không gian chính',
      items: [
        { to: '/candidate', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: LayoutDashboard, end: true },
        { to: '/jobs', label: 'Tìm việc làm', shortLabel: 'Tìm việc', icon: Search },
        { to: '/candidate/recommendations', label: 'Gợi ý cho bạn', shortLabel: 'Gợi ý AI', icon: Sparkles },
      ],
    },
    {
      label: 'Hồ sơ & Ứng tuyển',
      items: [
        { to: '/candidate/applications', label: 'Đã ứng tuyển', shortLabel: 'Ứng tuyển', icon: FolderKanban },
        { to: '/candidate/saved', label: 'Việc đã lưu', shortLabel: 'Đã lưu', icon: Bookmark },
        { to: '/candidate/cv', label: 'CV của tôi', shortLabel: 'CV', icon: FileText },
        { to: '/candidate/profile', label: 'Hồ sơ cá nhân', shortLabel: 'Hồ sơ', icon: UserRound },
      ],
    },
    {
      label: 'Trợ lý AI',
      items: [
        { to: '/candidate/ai', label: 'Trợ lý nghề nghiệp', shortLabel: 'AI Chat', icon: Bot },
      ],
    },
  ],
  recruiter: [
    {
      label: 'Không gian chính',
      items: [
        { to: '/recruiter', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: LayoutDashboard, end: true },
        { to: '/recruiter/company', label: 'Công ty của tôi', shortLabel: 'Công ty', icon: Building2 },
        { to: '/recruiter/statistics', label: 'Thống kê', shortLabel: 'Thống kê', icon: BarChart3 },
      ],
    },
    {
      label: 'Tuyển dụng',
      items: [
        { to: '/recruiter/jobs', label: 'Tin tuyển dụng', shortLabel: 'Tin tuyển', icon: BriefcaseBusiness },
        { to: '/recruiter/applications', label: 'Hồ sơ ứng viên', shortLabel: 'Ứng viên', icon: UsersRound },
        { to: '/recruiter/recommendations', label: 'Gợi ý ứng viên AI', shortLabel: 'Gợi ý AI', icon: Sparkles },
      ],
    },
    {
      label: 'Trợ lý AI',
      items: [
        { to: '/recruiter/ai', label: 'Trợ lý tuyển dụng', shortLabel: 'AI Chat', icon: Bot },
      ],
    },
  ],
  admin: [
    {
      label: 'Hệ thống',
      items: [
        { to: '/admin', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: LayoutDashboard, end: true },
        { to: '/admin/users', label: 'Người dùng', shortLabel: 'Người dùng', icon: UsersRound },
        { to: '/admin/companies', label: 'Công ty', shortLabel: 'Công ty', icon: Building2 },
      ],
    },
    {
      label: 'Kiểm duyệt & Danh mục',
      items: [
        { to: '/admin/jobs', label: 'Tin tuyển dụng', shortLabel: 'Tin tuyển', icon: BriefcaseBusiness },
        { to: '/admin/categories', label: 'Ngành nghề', shortLabel: 'Ngành', icon: Tags },
        { to: '/admin/skills', label: 'Kỹ năng', shortLabel: 'Kỹ năng', icon: Code2 },
        { to: '/admin/chat-logs', label: 'Lịch sử trò chuyện', shortLabel: 'Chat Logs', icon: MessageSquareText },
      ],
    },
  ],
}

const mobileTabRoutes = {
  candidate: ['/candidate', '/jobs', '/candidate/applications', '/candidate/ai'],
  recruiter: ['/recruiter', '/recruiter/jobs', '/recruiter/applications', '/recruiter/ai'],
  admin: ['/admin', '/admin/users', '/admin/companies', '/admin/jobs'],
}

const roleLabels = {
  candidate: 'Ứng viên',
  recruiter: 'Nhà tuyển dụng',
  admin: 'Quản trị viên',
}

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
  const [railCollapsed, setRailCollapsed] = useState(() => {
    try {
      return localStorage.getItem('hirify_rail_collapsed') === 'true'
    } catch {
      return false
    }
  })

  const accountRef = useRef(null)
  const accountButtonRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  // Modal Đổi mật khẩu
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

  useEffect(() => {
    setAccountOpen(false)
    setMobileOpen(false)
  }, [location.pathname])

  // Persist rail collapse & support Cmd+B / Ctrl+B shortcut
  const toggleRail = () => {
    setRailCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('hirify_rail_collapsed', String(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }

  useEffect(() => {
    const onShortcut = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        if (window.innerWidth >= 1024) {
          e.preventDefault()
          toggleRail()
        }
      }
    }
    document.addEventListener('keydown', onShortcut)
    return () => document.removeEventListener('keydown', onShortcut)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const desktop = window.matchMedia('(min-width: 64rem)')
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false)
    }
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
      setChangeError(
        err?.response?.data?.message || err?.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại.'
      )
    } finally {
      setChangingPass(false)
    }
  }

  const groups = navGroupsByRole[user?.role] || []
  const allMenuItems = groups.flatMap((g) => g.items)
  const currentItem = [...allMenuItems]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)))

  const currentLabel = currentItem?.label || 'Không gian làm việc'
  const currentCompanyStatus =
    companyState?.company?.companyStatus || companyState?.company?.status || 'PENDING'
  const isAdmin = user?.role === 'admin'

  const quickTabPaths = mobileTabRoutes[user?.role] || []
  const quickTabs = quickTabPaths
    .map((path) => allMenuItems.find((item) => item.to === path))
    .filter(Boolean)

  const renderSidebar = (isDrawer = false) => (
    <>
      <div className="p26a-rail-head">
        <Link viewTransition to="/" className="p26a-brand-link" aria-label="Hirify - Trang chủ">
          <span className="p26a-brand-mark" aria-hidden="true">H</span>
          <span className="p26a-brand-name">Hirify</span>
        </Link>

        {!isDrawer ? (
          <button
            type="button"
            onClick={toggleRail}
            className="p26a-rail-toggle"
            aria-label="Thu gọn thanh điều hướng"
            title="Thu gọn thanh điều hướng (⌘B)"
          >
            <PanelLeftClose size={16} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            data-initial-focus
            onClick={() => setMobileOpen(false)}
            aria-label="Đóng menu điều hướng"
            className="p26a-rail-toggle"
          >
            <X size={17} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Điều hướng chính" className="p26a-nav-scroll thin-scrollbar">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="p26a-nav-group-label">{group.label}</div>
            <div className="p26a-nav-list">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  viewTransition
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  title={railCollapsed && !isDrawer ? label : undefined}
                  aria-label={railCollapsed && !isDrawer ? label : undefined}
                  className="p26a-nav-link"
                >
                  <Icon size={18} strokeWidth={1.85} aria-hidden="true" />
                  <span className="p26a-nav-text">{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="p26a-rail-foot">
        <div className="p26a-rail-user">
          <div className="p26a-rail-avatar" aria-hidden="true">
            {user?.avatar || 'US'}
          </div>
          <div className="p26a-rail-user-meta">
            <p className="p26a-rail-user-name">{user?.name}</p>
            <p className="p26a-rail-user-role">{roleLabels[user?.role]}</p>
          </div>
        </div>

        <div className="p26a-rail-utils">
          <Link
            viewTransition
            to="/"
            className="p26a-rail-util-btn"
            title={railCollapsed && !isDrawer ? 'Trở về Hirify' : undefined}
          >
            <BriefcaseBusiness size={16} aria-hidden="true" />
            <span>Trở về Hirify</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false)
              setAccountOpen(true)
            }}
            className="p26a-rail-util-btn"
            title={railCollapsed && !isDrawer ? 'Tài khoản' : undefined}
          >
            <UserRound size={16} aria-hidden="true" />
            <span>Tài khoản</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="p26a-rail-util-btn is-danger"
            title={railCollapsed && !isDrawer ? 'Đăng xuất' : undefined}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    </>
  )

  return (
    <div
      className={`dashboard-layout hirify-workspace p26a-shell min-h-screen ${
        isAdmin ? 'hirify-admin' : ''
      } ${railCollapsed ? 'is-rail-collapsed' : ''}`}
    >
      <a href="#workspace-content" className="dashboard-skip">
        Đến nội dung chính
      </a>

      {/* Desktop Rail */}
      <aside className="workspace-rail fixed inset-y-0 left-0 z-30 hidden flex-col overflow-hidden lg:flex">
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer (<dialog>.showModal()) */}
      {mobileOpen && (
        <DashboardDialog
          id="dashboard-navigation"
          labelledBy="dashboard-navigation-title"
          onClose={() => setMobileOpen(false)}
          drawer
        >
          <div className="flex min-h-full flex-col">
            <h2 id="dashboard-navigation-title" className="sr-only">
              Điều hướng không gian làm việc
            </h2>
            {renderSidebar(true)}
          </div>
        </DashboardDialog>
      )}

      {/* Main Column */}
      <div className="workspace-column">
        <header className="workspace-toolbar sticky top-0 z-20">
          <div className="workspace-toolbar-row">
            <div className="p26a-toolbar-left">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Mở menu điều hướng"
                aria-haspopup="dialog"
                aria-expanded={mobileOpen}
                aria-controls={mobileOpen ? 'dashboard-navigation' : undefined}
                className="p26a-mobile-menu-btn"
              >
                <Menu size={19} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={toggleRail}
                aria-label="Mở rộng thanh điều hướng"
                title="Mở rộng thanh điều hướng (⌘B)"
                className="p26a-toolbar-icon-btn p26a-toolbar-expand"
              >
                <PanelLeftOpen size={17} aria-hidden="true" />
              </button>

              <div className="p26a-breadcrumb">
                <span className="p26a-crumb-role">{roleLabels[user?.role]}</span>
                <ChevronRight size={14} className="p26a-crumb-sep" aria-hidden="true" />
                <p className="p26a-crumb-page">{currentLabel}</p>
              </div>
            </div>

            <div className="p26a-toolbar-right">
              {companyState && (
                <div className="p26a-company-pill">
                  <Building2 size={15} className="shrink-0 text-jade-700" aria-hidden="true" />
                  <select
                    aria-label="Công ty đang quản lý"
                    value={companyState.companyId ?? ''}
                    onChange={(event) => companyState.selectCompany(event.target.value)}
                    disabled={companyState.loading}
                    className="p26a-company-select"
                  >
                    {!companyState.companyId && <option value="">Chưa có công ty</option>}
                    {companyState.companies.map((comp) => {
                      const compStatus = comp.companyStatus || comp.status || 'PENDING'
                      const statusText =
                        compStatus === 'APPROVED'
                          ? 'Đã duyệt'
                          : compStatus === 'REJECTED'
                          ? 'Từ chối'
                          : 'Chờ duyệt'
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
                  className="p26a-account-btn"
                >
                  <span className="p26a-account-avatar" aria-hidden="true">
                    {user?.avatar}
                  </span>
                  <span className="p26a-account-name">{user?.name}</span>
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`text-muted transition-transform ${accountOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {accountOpen && (
                  <div id="hirify-account-menu" className="p26a-account-popover">
                    <div className="p26a-account-popover-head">
                      <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{user?.email}</p>
                      <span className="p26a-crumb-role mt-2">{roleLabels[user?.role]}</span>
                    </div>

                    <nav aria-label="Điều hướng tài khoản" className="p-1.5">
                      <Link
                        to={'/' + user?.role}
                        viewTransition
                        onClick={() => setAccountOpen(false)}
                        className="p26a-popover-item"
                      >
                        <LayoutDashboard size={16} aria-hidden="true" /> Tổng quan
                      </Link>

                      {user?.role === 'recruiter' && (
                        <Link
                          to="/recruiter/company"
                          viewTransition
                          onClick={() => setAccountOpen(false)}
                          className="p26a-popover-item"
                        >
                          <Building2 size={16} aria-hidden="true" /> Công ty của tôi
                        </Link>
                      )}

                      {user?.role === 'candidate' && (
                        <Link
                          to="/candidate/profile"
                          viewTransition
                          onClick={() => setAccountOpen(false)}
                          className="p26a-popover-item"
                        >
                          <UserRound size={16} aria-hidden="true" /> Hồ sơ cá nhân
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={handleOpenChangePassword}
                        className="p26a-popover-item"
                      >
                        <KeyRound size={16} aria-hidden="true" /> Đổi mật khẩu
                      </button>

                      <Link
                        to="/"
                        viewTransition
                        onClick={() => setAccountOpen(false)}
                        className="p26a-popover-item"
                      >
                        <BriefcaseBusiness size={16} aria-hidden="true" /> Về trang chủ Hirify
                      </Link>

                      <div className="my-1.5 border-t border-[#eaefe7]" />

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="p26a-popover-item is-danger"
                      >
                        <LogOut size={16} aria-hidden="true" /> Đăng xuất
                      </button>
                    </nav>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {user?.role === 'recruiter' && currentCompanyStatus !== 'APPROVED' && (
          <div className="p26a-status-banner">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>
              {currentCompanyStatus === 'REJECTED'
                ? 'Công ty của bạn đã bị từ chối duyệt. Tính năng đăng tin và quản trị sẽ bị giới hạn.'
                : 'Công ty của bạn đang chờ Admin phê duyệt. Tính năng đăng tin tuyển dụng tạm thời bị giới hạn.'}
            </span>
          </div>
        )}

        <main id="workspace-content" tabIndex={-1} className="workspace-main min-w-0">
          <div key={location.pathname} className="route-content">
            <Outlet />
          </div>
        </main>

        {/* Native App-like Bottom Navigation for Mobile (hidden on AI Chat) */}
        <nav className="p26a-mobile-tabbar" aria-label="Điều hướng nhanh di động">
          {quickTabs.map(({ to, shortLabel, icon: Icon, end }) => (
            <NavLink key={to} viewTransition to={to} end={end} className="p26a-tab-item">
              <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
              <span className="p26a-tab-label">{shortLabel}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p26a-tab-item"
            aria-label="Mở tất cả menu"
          >
            <Menu size={18} strokeWidth={1.9} aria-hidden="true" />
            <span className="p26a-tab-label">Thêm</span>
          </button>
        </nav>
      </div>

      {/* MODAL ĐỔI MẬT KHẨU TRỰC TIẾP */}
      {changePasswordOpen && (
        <DashboardDialog
          labelledBy="dashboard-password-title"
          onClose={() => setChangePasswordOpen(false)}
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3
                id="dashboard-password-title"
                className="font-bold text-slate-900 text-lg flex items-center gap-2"
              >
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
              <div
                role="alert"
                className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium"
              >
                {changeError}
              </div>
            )}

            {changeSuccess && (
              <div
                role="status"
                className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium flex items-center gap-2"
              >
                <CheckCircle2 size={16} /> {changeSuccess}
              </div>
            )}

            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="dashboard-password-current"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Mật khẩu hiện tại *
                </label>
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
                    aria-label={showCurrentPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="dashboard-password-new"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Mật khẩu mới (tối thiểu 8 ký tự) *
                </label>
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
                    aria-label={showNewPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="dashboard-password-confirm"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Xác nhận mật khẩu mới *
                </label>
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
                    aria-label={showConfirmPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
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
