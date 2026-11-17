// src/pages/public/ForgotPassword.jsx
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Mail, RefreshCw, ShieldCheck } from 'lucide-react'
import Logo from '../../components/Logo'
import { useAuth } from '../../context/AuthContext'

export default function ForgotPassword() {
  const { forgotPassword, resendPasswordOtp, verifyOtp, resetPassword } = useAuth()
  const navigate = useNavigate()

  // 3 bước: 1: Nhập email, 2: Nhập OTP, 3: Nhập mật khẩu mới, 4: Thành công
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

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
    setError('')
    setLoading(true)
    try {
      await forgotPassword(email)
      setSuccessMsg(`Mã OTP đã được gửi tới email ${email}. Vui lòng kiểm tra hộp thư.`)
      setStep(2)
      startResendCooldown()
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể gửi mã OTP. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    if (resendSeconds > 0) return
    setError('')
    setLoading(true)
    try {
      await resendPasswordOtp(email)
      setOtp('')
      setSuccessMsg(`Mã OTP mới đã được gửi tới email ${email}.`)
      startResendCooldown()
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể gửi lại mã OTP. Vui lòng thử lại.')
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
    setLoading(true)
    try {
      const data = await verifyOtp(email, otp)
      setResetToken(data.resetSessionToken)
      setSuccessMsg('Xác thực OTP thành công. Vui lòng nhập mật khẩu mới.')
      setStep(3)
    } catch (err) {
      setError(err?.response?.data?.message || 'Mã OTP không hợp lệ hoặc đã hết hạn.')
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
      setError('Mật khẩu xác nhận không khớp.')
      return
    }
    setError('')
    setLoading(true)
    try {
      await resetPassword(resetToken, newPassword)
      setStep(4)
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể đặt lại mật khẩu.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f4] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-6">
          <Logo />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {step === 1 && 'Quên mật khẩu'}
          {step === 2 && 'Xác thực mã OTP'}
          {step === 3 && 'Tạo mật khẩu mới'}
          {step === 4 && 'Đổi mật khẩu thành công'}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {step === 1 && 'Nhập email tài khoản để nhận mã OTP khôi phục.'}
          {step === 2 && `Mã xác thực 6 chữ số đã gửi tới ${email}.`}
          {step === 3 && 'Vui lòng thiết lập mật khẩu an toàn tối thiểu 8 ký tự.'}
          {step === 4 && 'Mật khẩu của bạn đã được cập nhật thành công.'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200/80 rounded-2xl sm:px-10">
          {error && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
              {error}
            </div>
          )}
          {successMsg && step !== 4 && (
            <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl">
              {successMsg}
            </div>
          )}

          {/* BƯỚC 1: NHẬP EMAIL */}
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Email đăng ký</label>
                <div className="relative">
                  <Mail className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jade-500 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || !email}
                className="w-full btn-primary py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
              >
                {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
                {loading ? 'Đang gửi mã...' : 'Nhận mã xác thực OTP'}
              </button>
            </form>
          )}

          {/* BƯỚC 2: NHẬP MÃ OTP */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Mã xác thực OTP (6 chữ số)</label>
                <div className="relative">
                  <KeyRound className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 font-mono tracking-widest text-center text-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-jade-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full btn-primary py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
              >
                {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
                {loading ? 'Đang kiểm tra...' : 'Xác nhận mã OTP'}
              </button>
              {resendSeconds > 0 ? (
                <p className="w-full text-center text-xs text-slate-500">
                  Bạn có thể gửi lại OTP sau {resendSeconds} giây.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="w-full text-center text-xs text-slate-500 hover:text-slate-800"
                >
                  Gửi lại OTP
                </button>
              )}
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-800"
              >
                Gửi lại mã OTP tới email khác
              </button>
            </form>
          )}

          {/* BƯỚC 3: MẬT KHẨU MỚI */}
          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu mới</label>
                <div className="relative">
                  <Lock className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-jade-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Xác nhận mật khẩu mới</label>
                <div className="relative">
                  <Lock className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-jade-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
              >
                {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
                {loading ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
              </button>
            </form>
          )}

          {/* BƯỚC 4: HOÀN TẤT */}
          {step === 4 && (
            <div className="text-center space-y-5">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="text-sm text-slate-700">
                Mật khẩu của bạn đã được thay đổi an toàn. Bạn có thể đăng nhập ngay với mật khẩu mới.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login', { replace: true })}
                className="w-full btn-primary py-2.5 rounded-xl text-sm"
              >
                Về trang đăng nhập
              </button>
            </div>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-jade-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Quay lại Đăng nhập
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}