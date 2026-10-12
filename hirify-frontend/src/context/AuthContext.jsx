import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  loginApi,
  getMeApi,
  logoutApi,
} from '../services/authService'

const AuthContext = createContext(null)

function normalizeUser(data) {
  if (!data) return null

  const name = data.fullName || data.name || ''

  return {
    ...data,
    name,
    role: data.role?.replace('ROLE_', '').toLowerCase(),
    backendRole: data.role,
    avatar:
      data.avatar ||
      name
        .split(' ')
        .filter(Boolean)
        .map((word) => word[0])
        .slice(-2)
        .join('')
        .toUpperCase() ||
      'HR',
  }
}

function clearAuthStorage() {
  localStorage.removeItem('hirify_user')
  localStorage.removeItem('hirify_access_token')
  localStorage.removeItem('hirify_refresh_token')

  localStorage.removeItem('hirify_token')
  localStorage.removeItem('jobspace_user')
  localStorage.removeItem('jobspace_token')
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)

  useEffect(() => {
    const restoreSession = async () => {
      const accessToken = localStorage.getItem(
        'hirify_access_token'
      )

      if (!accessToken) {
        clearAuthStorage()
        setIsAuthLoading(false)
        return
      }

      try {
        const response = await getMeApi()
        const currentUser = normalizeUser(response.data)

        setUser(currentUser)

        localStorage.setItem(
          'hirify_user',
          JSON.stringify(currentUser)
        )
      } catch {
        clearAuthStorage()
        setUser(null)
      } finally {
        setIsAuthLoading(false)
      }
    }

    restoreSession()
  }, [])

  const login = async (email, password) => {
    try {
      const response = await loginApi({
        email,
        password,
      })

      const { accessToken, refreshToken } =
        response.data

      if (!accessToken) {
        throw new Error(
          'Backend không trả về access token'
        )
      }

      localStorage.setItem(
        'hirify_access_token',
        accessToken
      )

      if (refreshToken) {
        localStorage.setItem(
          'hirify_refresh_token',
          refreshToken
        )
      }

      const meResponse = await getMeApi()

      const currentUser = normalizeUser(
        meResponse.data
      )

      setUser(currentUser)

      localStorage.setItem(
        'hirify_user',
        JSON.stringify(currentUser)
      )

      return currentUser
    } catch (error) {
      clearAuthStorage()
      setUser(null)

      throw error
    }
  }

  const logout = async () => {
    try {
      await logoutApi()
    } catch {
      // Vẫn logout frontend nếu backend lỗi
    } finally {
      clearAuthStorage()
      setUser(null)
    }
  }

  const value = useMemo(
    () => ({
      user,
      login,
      logout,
      isAuthenticated: Boolean(user),
      isAuthLoading,
    }),
    [user, isAuthLoading]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)

  if (!ctx) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return ctx
}