import { Navigate, useLocation } from 'react-router'
import BrandLogo from './BrandLogo'
import { useAuth } from '../context/AuthContext'
import { getPostLoginPath } from '../utils/authRoutes'

export default function GuestRoute({ children }) {
  const { user, isAuthenticated, isAuthLoading } = useAuth()
  const location = useLocation()

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f6f7f4]" role="status" aria-label="Đang kiểm tra phiên đăng nhập">
        <BrandLogo variant="icon" tone="default" size="lg" to={null} alt="" />
        <div className="h-7 w-7 animate-spin rounded-full border-4 border-[#d8ddd3] border-t-[#475142]" aria-hidden="true" />
      </div>
    )
  }
  const switchRole = location.state?.switchRole
  if (isAuthenticated && (!switchRole || user?.role === switchRole)) {
    return <Navigate to={getPostLoginPath(user?.role, location.state?.from)} replace />
  }
  return children
}
