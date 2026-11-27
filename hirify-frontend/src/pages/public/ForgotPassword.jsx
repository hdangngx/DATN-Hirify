import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  RefreshCw,
} from 'lucide-react'
import AuthShell, { AuthFormError, AuthFormSuccess, AuthTextField } from './AuthShell'
import { useAuth } from '../../context/AuthContext'

const emailIsValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

export default function ForgotPassword() {
  const { forgotPassword, resendPasswordOtp, verifyOtp, resetPassword } = useAuth()
  const navigate = useNavigate()

  // 4 bước: 1: Nhập email, 2: Nhập OTP, 3: Nhập mật khẩu mới, 4: Thành công
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPass, setShowNewPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)
  const resendStorageKey = `hirify_otp_resend_password_${email.trim().toLowerCase()}`

  useEffect(() => {
    if (step !== 2 || !email) return undefined

    const updateCountdown = () => {
      const availableAt = Number(localStorage.getItem(resendStorageKey) || 0)
      setResendSeconds(Math.max(0, Math.ceil((availableAt - Date.now()) / 1000)))
    }

    updateCountdown()
    const timer = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(timer)
  }, [step, email, resendStorageKey])

  const startResendCooldown = () => {
    const availableAt = Date.now() + 60000
    localStorage.setItem(resendStorageKey, String(availableAt))
    setResendSeconds(60)
  }

  // Bước 1: Gửi yêu cầu nhận mã OTP
  const handleSendOtp = async (e) => {
    e.preventDefault()
    if (!email.trim()) {
      setError('Vui lòng nhập địa chỉ email.')
      return
    }
    if (!emailIsValid(email)) {
      setError('Email chưa đúng định dạng, ví dụ ban@example.com.')
      return
    }

    setError('')
    setSuccessMsg('')
    setLoading(true)
    try {
      await forgotPassword(email.trim())
      setSuccessMsg(`Mã OTP đã được gửi tới email ${email.trim()}. Vui lòng kiểm tra hộp thư.`)
      setStep(2)
      startResendCooldown()
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể gửi mã OTP. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  // Gửi lại mã OTP
  const handleResendOtp = async () => {
    if (resendSeconds > 0 || loading) return
    setError('')
    setSuccessMsg('')
    setLoading(true)
    try {
      await resendPasswordOtp(email.trim())
      setOtp('')
      setSuccessMsg(`Mã OTP mới đã được gửi tới email ${email.trim()}.`)
      startResendCooldown()
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể gửi lại mã OTP. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  // Bước 2: Xác nhận OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (otp.length !== 6) {
      setError('Mã OTP phải bao gồm đúng 6 chữ số.')
      return
    }
    setError('')
    setSuccessMsg('')
    setLoading(true)
    try {
      const data = await verifyOtp(email.trim(), otp.trim())
      const token = data?.resetSessionToken || data?.data?.resetSessionToken || ''
      setResetToken(token)
      setSuccessMsg('Xác thực OTP thành công. Vui lòng thiết lập mật khẩu mới.')
      setStep(3)
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Mã OTP không hợp lệ hoặc đã hết hạn.')
    } finally {
      setLoading(false)
    }
  }

  // Bước 3: Đổi mật khẩu mới
  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (newPassword.length < 8) {
      setError('Mật khẩu mới phải có ít nhất 8 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.')
      return
    }

    setError('')
    setSuccessMsg('')
    setLoading(true)
    try {
      await resetPassword(resetToken, newPassword)
      setStep(4)
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell mode="forgot" backTo="/login" backLabel="Quay lại đăng nhập">
      {/* Chỉ báo các bước */}
      <div className="auth-steps-indicator" aria-hidden="true">
        <span className={`auth-step-pill ${step >= 1 ? 'auth-step-pill-active' : ''}`} />
        <span className={`auth-step-pill ${step >= 2 ? 'auth-step-pill-active' : ''}`} />
        <span className={`auth-step-pill ${step >= 3 ? 'auth-step-pill-active' : ''}`} />
        <span className={`auth-step-pill ${step >= 4 ? 'auth-step-pill-active' : ''}`} />
      </div>

      <header className="auth-heading">
        {step === 1 && (
          <>
            <h1>Quên mật khẩu</h1>
            <p>Nhập email tài khoản của bạn để nhận mã OTP khôi phục mật khẩu.</p>
          </>
        )}
        {step === 2 && (
          <>
            <h1>Xác thực mã OTP</h1>
            <p>Nhập mã xác thực 6 chữ số đã được gửi tới <strong>{email}</strong>.</p>
          </>
        )}
        {step === 3 && (
          <>
            <h1>Tạo mật khẩu mới</h1>
            <p>Vui lòng thiết lập mật khẩu an toàn có tối thiểu 8 ký tự.</p>
          </>
        )}
        {step === 4 && (
          <>
            <h1>Đổi mật khẩu thành công</h1>
            <p>Mật khẩu tài khoản Hirify của bạn đã được cập nhật thành công.</p>
          </>
        )}
      </header>

      {/* Thông báo phản hồi */}
      <div className="mt-4 space-y-3">
        <AuthFormError>{error}</AuthFormError>
        {step !== 4 && <AuthFormSuccess>{successMsg}</AuthFormSuccess>}
      </div>

      {/* ── BƯỚC 1: NHẬP EMAIL ── */}
      {step === 1 && (
        <form className="auth-form" onSubmit={handleSendOtp} noValidate aria-busy={loading}>
          <AuthTextField
            id="forgot-email"
            label="Địa chỉ email đã đăng ký"
            Icon={Mail}
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            spellCheck={false}
            placeholder="ban@example.com"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (error) setError('')
            }}
          />

          <button className="auth-submit" disabled={loading || !email.trim()} type="submit">
            {loading ? <LoaderCircle size={20} aria-hidden="true" className="auth-spinner" /> : null}
            <span>{loading ? 'Đang gửi mã...' : 'Nhận mã xác thực OTP'}</span>
            {!loading && <ArrowRight size={20} aria-hidden="true" />}
          </button>
        </form>
      )}

      {/* ── BƯỚC 2: NHẬP MÃ OTP ── */}
      {step === 2 && (
        <form className="auth-form" onSubmit={handleVerifyOtp} noValidate aria-busy={loading}>
          <div className="auth-field">
            <div className="auth-field-label-row">
              <label htmlFor="forgot-otp">Mã xác thực OTP (6 chữ số)</label>
              <button
                type="button"
                className="auth-inline-link"
                onClick={() => {
                  setStep(1)
                  setOtp('')
                  setError('')
                  setSuccessMsg('')
                }}
              >
                Đổi email
              </button>
            </div>
            <div className="auth-input-wrap">
              <KeyRound size={19} strokeWidth={1.8} aria-hidden="true" className="auth-field-icon" />
              <input
                id="forgot-otp"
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
                onClick={handleResendOtp}
                disabled={loading}
                className="auth-resend-button"
              >
                Gửi lại mã OTP
              </button>
            )}
          </div>

          <button className="auth-submit" disabled={loading || otp.length !== 6} type="submit">
            {loading ? <LoaderCircle size={20} aria-hidden="true" className="auth-spinner" /> : null}
            <span>{loading ? 'Đang kiểm tra...' : 'Xác nhận mã OTP'}</span>
            {!loading && <ArrowRight size={20} aria-hidden="true" />}
          </button>
        </form>
      )}

      {/* ── BƯỚC 3: TẠO MẬT KHẨU MỚI ── */}
      {step === 3 && (
        <form className="auth-form" onSubmit={handleResetPassword} noValidate aria-busy={loading}>
          <AuthTextField
            id="forgot-new-password"
            label="Mật khẩu mới"
            Icon={LockKeyhole}
            name="newPassword"
            autoComplete="new-password"
            placeholder="Tối thiểu 8 ký tự"
            helper="Tối thiểu 8 ký tự"
            required
            minLength={8}
            passwordToggle
            visible={showNewPass}
            onToggle={() => setShowNewPass((prev) => !prev)}
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value)
              if (error) setError('')
            }}
          />

          <AuthTextField
            id="forgot-confirm-password"
            label="Xác nhận mật khẩu mới"
            Icon={LockKeyhole}
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            helper="Nhập lại mật khẩu vừa nhập"
            required
            minLength={8}
            passwordToggle
            visible={showConfirmPass}
            onToggle={() => setShowConfirmPass((prev) => !prev)}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value)
              if (error) setError('')
            }}
          />

          <button
            className="auth-submit"
            disabled={loading || !newPassword || !confirmPassword}
            type="submit"
          >
            {loading ? <LoaderCircle size={20} aria-hidden="true" className="auth-spinner" /> : null}
            <span>{loading ? 'Đang lưu...' : 'Lưu mật khẩu mới'}</span>
            {!loading && <ArrowRight size={20} aria-hidden="true" />}
          </button>
        </form>
      )}

      {/* ── BƯỚC 4: HOÀN TẤT THÀNH CÔNG ── */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="auth-success-box">
            <div className="auth-success-icon">
              <CheckCircle2 size={32} strokeWidth={2.2} />
            </div>
            <h2 className="auth-success-title">Mật khẩu đã được cập nhật an toàn</h2>
            <p className="auth-success-desc">
              Bạn có thể sử dụng mật khẩu mới để đăng nhập ngay vào tài khoản Hirify của mình.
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

      {/* Đường dẫn phụ chuyển đổi */}
      {step !== 4 && (
        <div className="auth-switch">
          <span>Đã nhớ mật khẩu?</span>
          <Link to="/login" viewTransition>
            Đăng nhập ngay <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      )}
    </AuthShell>
  )
}
