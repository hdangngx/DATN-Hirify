import { CheckCircle2, KeyRound, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Logo from '../../components/Logo'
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
  const [resendSeconds, setResendSeconds] = useState(0)
  const resendStorageKey = `hirify_otp_resend_registration_${email.trim().toLowerCase()}`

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
      setError('Không tìm thấy email đăng ký. Vui lòng đăng ký lại.')
      return
    }

    if (otp.length !== 6) {
      setError('Mã OTP phải bao gồm đúng 6 chữ số.')
      return
    }

    setError('')
    setLoading(true)
    try {
      await verifyRegistrationOtp(email, otp)
      sessionStorage.removeItem('hirify_registration_email')
      setVerified(true)
      setTimeout(() => navigate('/login', { replace: true, viewTransition: true }), 1500)
    } catch (err) {
      setError(err?.response?.data?.message || 'Mã OTP không hợp lệ hoặc đã hết hạn.')
    } finally {
      setLoading(false)
    }
  }

  const resend = async () => {
    if (resendSeconds > 0) return
    setError('')
    setLoading(true)
    try {
      await resendRegistrationOtp(email)
      setOtp('')
      startResendCooldown()
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể gửi lại mã OTP. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f4] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-6"><Logo /></div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Xác thực đăng ký tài khoản
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Nhập mã OTP đã được gửi tới {email || 'email đăng ký của bạn'} để hoàn tất đăng ký Hirify.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200/80 rounded-2xl sm:px-10">
          {error && <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">{error}</div>}

          {!verified ? (
            <form onSubmit={submit} className="space-y-4">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Mã OTP đăng ký (6 chữ số)</label>
              <div className="relative">
                <KeyRound className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 font-mono tracking-widest text-center text-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-jade-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full btn-primary py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
              >
                {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
                {loading ? 'Đang xác thực...' : 'Hoàn tất đăng ký'}
              </button>
              {resendSeconds > 0 ? (
                <p className="w-full text-center text-xs text-slate-500">
                  Bạn có thể gửi lại OTP sau {resendSeconds} giây.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={resend}
                  disabled={loading}
                  className="w-full text-center text-xs text-slate-500 hover:text-slate-800"
                >
                  Gửi lại OTP
                </button>
              )}
            </form>
          ) : (
            <div className="text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600" />
              <p className="text-sm text-slate-700">Đăng ký tài khoản thành công. Đang chuyển tới trang đăng nhập...</p>
            </div>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <Link to="/register" className="text-xs font-semibold text-slate-600 hover:text-jade-700">
              Quay lại đăng ký
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
