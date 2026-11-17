// src/context/AuthContext.jsx
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  authService,
  loginApi,
  getMeApi,
  logoutApi,
} from '../services/authService'
import { clearAllTokens } from '../services/api'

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
      'US',
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)

  // Khôi phục session khi tải lại trang (F5)
  useEffect(() => {
    const restoreSession = async () => {
      const accessToken = localStorage.getItem('hirify_access_token')
      if (!accessToken) {
        clearAllTokens()
        setIsAuthLoading(false)
        return
      }
      try {
        const response = await getMeApi()
        const currentUser = normalizeUser(response.data)
        setUser(currentUser)
        localStorage.setItem('hirify_user', JSON.stringify(currentUser))
      } catch (err) {
        clearAllTokens()
        setUser(null)
      } finally {
        setIsAuthLoading(false)
      }
    }
    restoreSession()
  }, [])

  // Đăng nhập
  const login = async (email, password) => {
    try {
      const response = await loginApi({ email, password })
      const { accessToken, refreshToken } = response.data || {}
      if (!accessToken) {
        throw new Error('Backend không trả về Access Token.')
      }

      localStorage.setItem('hirify_access_token', accessToken)
      if (refreshToken) {
        localStorage.setItem('hirify_refresh_token', refreshToken)
      }

      const meResponse = await getMeApi()
      const currentUser = normalizeUser(meResponse.data)
      setUser(currentUser)
      localStorage.setItem('hirify_user', JSON.stringify(currentUser))
      return currentUser
    } catch (error) {
      clearAllTokens()
      setUser(null)
      throw error
    }
  }

  // Đăng ký
  const register = async (registerData) => {
    return await authService.register(registerData)
  }

  // Đăng xuất
  const logout = async () => {
    try {
      await logoutApi()
    } catch {
      // Bỏ qua lỗi server khi logout
    } finally {
      clearAllTokens()
      setUser(null)
    }
  }

  // Phương thức hỗ trợ Quên & Đặt lại mật khẩu
  const forgotPassword = async (email) => {
    return await authService.forgotPassword(email)
  }

  const resendPasswordOtp = async (email) => {
    return await authService.resendPasswordOtp(email)
  }

  const verifyOtp = async (email, otp) => {
    return await authService.verifyOtp(email, otp)
  }

  const resetPassword = async (resetSessionToken, newPassword) => {
    return await authService.resetPassword(resetSessionToken, newPassword)
  }

  const verifyRegistrationOtp = async (email, otp) => {
    return await authService.verifyRegistrationOtp(email, otp)
  }

  const resendRegistrationOtp = async (email) => {
    return await authService.resendRegistrationOtp(email)
  }

  const value = useMemo(
    () => ({
      user,
      login,
      register,
      logout,
      forgotPassword,
      resendPasswordOtp,
      verifyOtp,
      resetPassword,
      verifyRegistrationOtp,
      resendRegistrationOtp,
      isAuthenticated: Boolean(user),
      isAuthLoading,
    }),
    [user, isAuthLoading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}