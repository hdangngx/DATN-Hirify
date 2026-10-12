import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ role, children }) {
  const { user, isAuthenticated, isAuthLoading } = useAuth()
  const location = useLocation()

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f4]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#d8ddd3] border-t-[#AEB8A0]" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (role && user?.role !== role) {
    const home =
      user?.role === 'admin' ? '/admin' :
      user?.role === 'recruiter' ? '/recruiter' :
      '/candidate'

    return <Navigate to={home} replace />
  }

  return children
}