import { Navigate, useLocation } from 'react-router'
import BrandLogo from './BrandLogo'
import { useAuth } from '../context/AuthContext'
import { getDashboardPath } from '../utils/authRoutes'

export default function ProtectedRoute({ role, children }) {
  const { user, isAuthenticated, isAuthLoading } = useAuth()
  const location = useLocation()

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f6f7f4]" role="status" aria-label="Đang tải dữ liệu">
        <BrandLogo variant="icon" tone="default" size="lg" to={null} alt="" />
        <div className="h-7 w-7 animate-spin rounded-full border-4 border-[#d8ddd3] border-t-[#475142]" aria-hidden="true" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }} />
  }

  if (role && user?.role !== role) {
    return <Navigate to={getDashboardPath(user?.role)} replace />
  }

  return children
}