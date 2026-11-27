import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Mail,
  RefreshCw,
} from 'lucide-react'
import AuthShell, { AuthFormError, AuthFormSuccess } from './AuthShell'
import { useAuth } from '../../context/AuthContext'

export default function VerifyRegistration() {
  const { verifyRegistrationOtp, resendRegistrationOtp } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [email] = useState(
    () => location.state?.email || sessionStorage.getItem('hirify_registration_email') || ''
  )
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)

  const normalizedEmail = email.trim().toLowerCase()
  const resendStorageKey = `hirify_otp_resend_registration_${normalizedEmail}`

  useEffect(() => {
    if (!email || verified) return undefined

    const updateCountdown = () => {
      const availableAt = Number(localStorage.getItem(resendStorageKey) || 0)
      setResendSeconds(Math.max(0, Math.ceil((availableAt - Date.now()) / 1000)))
    }

    updateCountdown()
    const timer = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(timer)
  }, [email, resendStorageKey, verified])

  const startResendCooldown = () => {
    const availableAt = Date.now() + 60000
    localStorage.setItem(resendStorageKey, String(availableAt))
    setResendSeconds(60)
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!email) {
      setError('Không tìm thấy thông tin email đăng ký. Vui lòng đăng ký lại.')
      return
    }

    if (otp.length !== 6) {
      setError('Mã OTP phải bao gồm đúng 6 chữ số.')
      return
    }

    setError('')
    setSuccessMsg('')
    setLoading(true)
    try {
      await verifyRegistrationOtp(email.trim(), otp.trim())
      sessionStorage.removeItem('hirify_registration_email')
      setVerified(true)
      setTimeout(() => {
        navigate('/login', { replace: true, viewTransition: true })
      }, 1800)
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Mã OTP không hợp lệ hoặc đã hết hạn.')
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (resendSeconds > 0 || loading || !email) return
    setError('')
    setSuccessMsg('')
    setLoading(true)
    try {
      await resendRegistrationOtp(email.trim())
      setOtp('')
      setSuccessMsg(`Mã OTP mới đã được gửi tới email ${email.trim()}.`)
      startResendCooldown()
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể gửi lại mã OTP. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell mode="verify" backTo="/register" backLabel="Quay lại đăng ký">
      <header className="auth-heading">
        <h1>Xác thực tài khoản</h1>
        <p>
          {email ? (
            <>
              Nhập mã OTP 6 chữ số đã được gửi tới <strong>{email}</strong> để hoàn tất kích hoạt tài khoản Hirify.
            </>
          ) : (
            'Nhập mã OTP 6 chữ số đã được gửi tới email của bạn để kích hoạt tài khoản.'
          )}
        </p>
      </header>

      <div className="mt-4 space-y-3">
        <AuthFormError>{error}</AuthFormError>
        {successMsg && !verified && <AuthFormSuccess>{successMsg}</AuthFormSuccess>}
      </div>

      {!verified ? (
        <form className="auth-form" onSubmit={submit} noValidate aria-busy={loading}>
          <div className="auth-field">
            <div className="auth-field-label-row">
              <label htmlFor="verify-otp">Mã xác thực OTP (6 chữ số)</label>
            </div>
            <div className="auth-input-wrap">
              <KeyRound size={19} strokeWidth={1.8} aria-hidden="true" className="auth-field-icon" />
              <input
                id="verify-otp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                required
                className="auth-input auth-otp-input"
                placeholder="••••••"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, ''))
                  if (error) setError('')
                }}
                autoFocus
              />
            </div>
          </div>

          <div className="auth-resend-row">
            <span>Không nhận được mã?</span>
            {resendSeconds > 0 ? (
              <span>Gửi lại sau <strong>{resendSeconds}s</strong></span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={loading || !email}
                className="auth-resend-button"
              >
                Gửi lại mã OTP
              </button>
            )}
          </div>

          <button className="auth-submit" disabled={loading || otp.length !== 6 || !email} type="submit">
            {loading ? <LoaderCircle size={20} aria-hidden="true" className="auth-spinner" /> : null}
            <span>{loading ? 'Đang xác thực...' : 'Hoàn tất kích hoạt'}</span>
            {!loading && <ArrowRight size={20} aria-hidden="true" />}
          </button>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="auth-success-box">
            <div className="auth-success-icon">
              <CheckCircle2 size={32} strokeWidth={2.2} />
            </div>
            <h2 className="auth-success-title">Tài khoản đã được kích hoạt thành công</h2>
            <p className="auth-success-desc">
              Chào mừng bạn đến với Hirify! Đang tự động chuyển hướng tới trang đăng nhập...
            </p>
          </div>

          <button
            type="button"
            className="auth-submit"
            onClick={() => navigate('/login', { replace: true, viewTransition: true })}
          >
            <span>Đăng nhập ngay</span>
            <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="auth-switch">
        <span>Cần chỉnh sửa thông tin?</span>
        <Link to="/register" viewTransition>
          Đăng ký lại với email khác <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </div>
    </AuthShell>
  )
}
