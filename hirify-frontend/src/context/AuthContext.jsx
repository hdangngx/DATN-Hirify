import { createContext, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)

const demoUsers = {
  candidate: { id: 1, name: 'Nguyễn Văn A', email: 'candidate@hirify.vn', role: 'candidate', avatar: 'NA' },
  recruiter: { id: 2, name: 'FPT Recruiter', email: 'recruiter@hirify.vn', role: 'recruiter', avatar: 'FR' },
  admin: { id: 3, name: 'Quản trị viên', email: 'admin@hirify.vn', role: 'admin', avatar: 'QT' },
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const current = localStorage.getItem('hirify_user')
      const legacy = localStorage.getItem('jobspace_user')
      const parsed = JSON.parse(current || legacy || 'null')
      if (!current && parsed) localStorage.setItem('hirify_user', JSON.stringify(parsed))
      return parsed
    } catch {
      return null
    }
  })

  const login = (role = 'candidate') => {
    const nextUser = demoUsers[role] || demoUsers.candidate
    setUser(nextUser)
    localStorage.setItem('hirify_user', JSON.stringify(nextUser))
    localStorage.setItem('hirify_token', 'demo-jwt-token')
    return nextUser
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('hirify_user')
    localStorage.removeItem('jobspace_user')
    localStorage.removeItem('hirify_token')
    localStorage.removeItem('jobspace_token')
  }

  const value = useMemo(() => ({ user, login, logout, isAuthenticated: Boolean(user) }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
