import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { getPostLoginPath } from '../utils/authRoutes'

export default function GuestRoute({ children }) {
  const { user, isAuthenticated, isAuthLoading } = useAuth()
  const location = useLocation()

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f4]" role="status" aria-label="Đang kiểm tra phiên đăng nhập">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#d8ddd3] border-t-[#AEB8A0]" aria-hidden="true" />
      </div>
    )
  }
  const switchRole = location.state?.switchRole
  if (isAuthenticated && (!switchRole || user?.role === switchRole)) {
    return <Navigate to={getPostLoginPath(user?.role, location.state?.from)} replace />
  }
  return children
}
