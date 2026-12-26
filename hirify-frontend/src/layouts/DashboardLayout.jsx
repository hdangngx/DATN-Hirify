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
import BrandLogo from '../components/BrandLogo'
import ErrorBoundary from '../components/ErrorBoundary'
import NotificationDropdown from '../components/NotificationDropdown'
import { useAuth } from '../context/AuthContext'
import { useCompany } from '../context/CompanyContext'
import authService from '../services/authService'
import './dashboard.css'
import './workspace.css'
import './admin.css'
import './workspace-shell.css'
import './workspace-components.css'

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
  const hasCompany = Boolean(companyState?.company && companyState?.company?.companyId)
  const currentCompanyStatus = companyState?.companyStatus || (!hasCompany ? 'NO_COMPANY' : 'PENDING')
  const isCompanyApproved = currentCompanyStatus === 'APPROVED'
  const isCompanyRejected = currentCompanyStatus === 'REJECTED'
  const isAdmin = user?.role === 'admin'

  const quickTabPaths = mobileTabRoutes[user?.role] || []
  const quickTabs = quickTabPaths
    .map((path) => allMenuItems.find((item) => item.to === path))
    .filter(Boolean)

  const renderSidebar = (isDrawer = false) => (
    <>
      <div className="workspace-shell-rail-head">
        <BrandLogo
          variant={railCollapsed && !isDrawer ? 'icon' : 'full'}
          tone="inverse"
          size="sm"
          className="workspace-shell-brand-link"
          title={railCollapsed && !isDrawer ? 'Hirify - Trang chủ' : undefined}
        />

        {!isDrawer ? (
          <button
            type="button"
            onClick={toggleRail}
            className="workspace-shell-rail-toggle"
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
            className="workspace-shell-rail-toggle"
          >
            <X size={17} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Điều hướng chính" className="workspace-shell-nav-scroll thin-scrollbar">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="workspace-shell-nav-group-label">{group.label}</div>
            <div className="workspace-shell-nav-list">
              {group.items.map(({ to, label, icon: Icon, end }) => {
                const isRestricted = user?.role === 'recruiter' && currentCompanyStatus !== 'APPROVED' &&
                  ['/recruiter', '/recruiter/jobs', '/recruiter/applications', '/recruiter/statistics', '/recruiter/recommendations'].includes(to)

                return (
                  <NavLink
                    viewTransition
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setMobileOpen(false)}
                    title={railCollapsed && !isDrawer ? label : undefined}
                    aria-label={railCollapsed && !isDrawer ? label : undefined}
                    className={`workspace-shell-nav-link ${isRestricted ? 'opacity-85' : ''}`}
                  >
                    <Icon size={18} strokeWidth={1.85} aria-hidden="true" />
                    <span className="workspace-shell-nav-text flex items-center justify-between flex-1 gap-1.5">
                      <span>{label}</span>
                      {isRestricted && (
                        <Lock size={12} className="text-amber-600/90 shrink-0" title="Yêu cầu Admin phê duyệt công ty" />
                      )}
                    </span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="workspace-shell-rail-foot">
        <div className="workspace-shell-rail-user">
          <div className="workspace-shell-rail-avatar" aria-hidden="true">
            {user?.avatar || 'US'}
          </div>
          <div className="workspace-shell-rail-user-meta">
            <p className="workspace-shell-rail-user-name">{user?.name}</p>
            <p className="workspace-shell-rail-user-role">{roleLabels[user?.role]}</p>
          </div>
        </div>

        <div className="workspace-shell-rail-utils">
          <Link
            viewTransition
            to="/"
            className="workspace-shell-rail-util-btn"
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
            className="workspace-shell-rail-util-btn"
            title={railCollapsed && !isDrawer ? 'Tài khoản' : undefined}
          >
            <UserRound size={16} aria-hidden="true" />
            <span>Tài khoản</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="workspace-shell-rail-util-btn is-danger"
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
      className={`dashboard-layout hirify-workspace workspace-shell min-h-screen ${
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
            <div className="workspace-shell-toolbar-left">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Mở menu điều hướng"
                aria-haspopup="dialog"
                aria-expanded={mobileOpen}
                aria-controls={mobileOpen ? 'dashboard-navigation' : undefined}
                className="workspace-shell-mobile-menu-btn"
              >
                <Menu size={19} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={toggleRail}
                aria-label="Mở rộng thanh điều hướng"
                title="Mở rộng thanh điều hướng (⌘B)"
                className="workspace-shell-toolbar-icon-btn workspace-shell-toolbar-expand"
              >
                <PanelLeftOpen size={17} aria-hidden="true" />
              </button>

              <div className="workspace-shell-breadcrumb">
                <span className="workspace-shell-crumb-role">{roleLabels[user?.role]}</span>
                <ChevronRight size={14} className="workspace-shell-crumb-sep" aria-hidden="true" />
                <p className="workspace-shell-crumb-page">{currentLabel}</p>
              </div>
            </div>

            <div className="workspace-shell-toolbar-right">
              {companyState && (
                <div className="workspace-shell-company-pill">
                  <Building2 size={15} className="shrink-0 text-jade-700" aria-hidden="true" />
                  <select
                    aria-label="Công ty đang quản lý"
                    value={companyState.companyId ?? ''}
                    onChange={(event) => companyState.selectCompany(event.target.value)}
                    disabled={companyState.loading}
                    className="workspace-shell-company-select"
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
                  className="workspace-shell-account-btn"
                >
                  <span className="workspace-shell-account-avatar" aria-hidden="true">
                    {user?.avatar}
                  </span>
                  <span className="workspace-shell-account-name">{user?.name}</span>
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`text-muted transition-transform ${accountOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {accountOpen && (
                  <div id="hirify-account-menu" className="workspace-shell-account-popover">
                    <div className="workspace-shell-account-popover-head">
                      <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{user?.email}</p>
                      <span className="workspace-shell-crumb-role mt-2">{roleLabels[user?.role]}</span>
                    </div>

                    <nav aria-label="Điều hướng tài khoản" className="p-1.5">
                      <Link
                        to={'/' + user?.role}
                        viewTransition
                        onClick={() => setAccountOpen(false)}
                        className="workspace-shell-popover-item"
                      >
                        <LayoutDashboard size={16} aria-hidden="true" /> Tổng quan
                      </Link>

                      {user?.role === 'recruiter' && (
                        <Link
                          to="/recruiter/company"
                          viewTransition
                          onClick={() => setAccountOpen(false)}
                          className="workspace-shell-popover-item"
                        >
                          <Building2 size={16} aria-hidden="true" /> Công ty của tôi
                        </Link>
                      )}

                      {user?.role === 'candidate' && (
                        <Link
                          to="/candidate/profile"
                          viewTransition
                          onClick={() => setAccountOpen(false)}
                          className="workspace-shell-popover-item"
                        >
                          <UserRound size={16} aria-hidden="true" /> Hồ sơ cá nhân
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={handleOpenChangePassword}
                        className="workspace-shell-popover-item"
                      >
                        <KeyRound size={16} aria-hidden="true" /> Đổi mật khẩu
                      </button>

                      <Link
                        to="/"
                        viewTransition
                        onClick={() => setAccountOpen(false)}
                        className="workspace-shell-popover-item"
                      >
                        <BriefcaseBusiness size={16} aria-hidden="true" /> Về trang chủ Hirify
                      </Link>

                      <div className="my-1.5 border-t border-[#eaefe7]" />

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="workspace-shell-popover-item is-danger"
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
          <div className={`workspace-shell-status-banner ${
            currentCompanyStatus === 'REJECTED'
              ? 'bg-rose-50 text-rose-800 border-b border-rose-200'
              : 'bg-amber-50 text-amber-900 border-b border-amber-200'
          } px-4 py-2.5 text-sm font-medium flex items-center gap-2.5 shadow-xs`}>
            <AlertCircle size={18} className={`shrink-0 ${currentCompanyStatus === 'REJECTED' ? 'text-rose-600' : 'text-amber-600'}`} aria-hidden="true" />
            <span>
              {currentCompanyStatus === 'NO_COMPANY'
                ? 'Bạn chưa có công ty. Bạn không thể đăng bài, xem biểu đồ, xem hồ sơ ứng viên hay xem thống kê. Vui lòng vào mục "Công ty của tôi" để tạo hoặc chọn công ty.'
                : currentCompanyStatus === 'REJECTED'
                ? `Công ty "${companyState?.company?.name || ''}" đã bị Admin từ chối duyệt. Bạn không thể đăng bài, xem biểu đồ, xem hồ sơ ứng viên hay xem thống kê. Vui lòng cập nhật hoặc xóa công ty tại mục "Công ty của tôi".`
                : `Công ty "${companyState?.company?.name || ''}" đang chờ Admin phê duyệt. Bạn không thể đăng bài, xem biểu đồ, xem hồ sơ ứng viên hay xem thống kê cho đến khi được Admin duyệt.`}
            </span>
          </div>
        )}

        <main id="workspace-content" tabIndex={-1} className="workspace-main min-w-0">
          <div key={location.pathname} className="route-content">
            <ErrorBoundary
              scope="page"
              resetKey={location.pathname}
              homePath={`/${user?.role || ''}`}
            >
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>

        {/* Native App-like Bottom Navigation for Mobile (hidden on AI Chat) */}
        <nav className="workspace-shell-mobile-tabbar" aria-label="Điều hướng nhanh di động">
          {quickTabs.map(({ to, shortLabel, icon: Icon, end }) => (
            <NavLink key={to} viewTransition to={to} end={end} className="workspace-shell-tab-item">
              <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
              <span className="workspace-shell-tab-label">{shortLabel}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="workspace-shell-tab-item"
            aria-label="Mở tất cả menu"
          >
            <Menu size={18} strokeWidth={1.9} aria-hidden="true" />
            <span className="workspace-shell-tab-label">Thêm</span>
          </button>
        </nav>
      </div>

      {/* MODAL ĐỔI MẬT KHẨU TRỰC TIẾP */}
      {changePasswordOpen && (
        <DashboardDialog
          labelledBy="dashboard-password-title"
          returnFocus={accountButtonRef}
          onClose={() => setChangePasswordOpen(false)}
        >
          <div className="workspace-page w-md max-w-full overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e5ebe1] bg-[#fafaf6] px-5 py-4">
              <h2
                id="dashboard-password-title"
                className="text-base font-bold text-ink flex items-center gap-2"
              >
                <KeyRound className="w-5 h-5 text-[#285043]" /> Đổi mật khẩu
              </h2>
              <button
                type="button"
                onClick={() => setChangePasswordOpen(false)}
                aria-label="Đóng"
                className="admin-icon-action"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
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
                    className="label"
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
                      className="input w-full pl-9 pr-9"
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
                    className="label"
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
                      className="input w-full pl-9 pr-9"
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
                    className="label"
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
                      className="input w-full pl-9 pr-9"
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

                <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-[#e5ebe1]">
                  <button
                    type="button"
                    onClick={() => setChangePasswordOpen(false)}
                    className="btn-secondary"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={changingPass}
                    className="btn-primary"
                  >
                    {changingPass ? 'Đang cập nhật...' : 'Lưu mật khẩu'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </DashboardDialog>
      )}
    </div>
  )
}
