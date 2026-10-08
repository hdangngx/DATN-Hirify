import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) {
    const home = user.role === 'admin' ? '/admin' : user.role === 'recruiter' ? '/recruiter' : '/candidate'
    return <Navigate to={home} replace />
  }
  return children
}
