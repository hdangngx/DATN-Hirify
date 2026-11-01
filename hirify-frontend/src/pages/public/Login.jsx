import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Logo from '../../components/Logo'
import { useAuth } from '../../context/AuthContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(email, password)
      const destination =
        user.role === 'admin'
          ? '/admin'
          : user.role === 'recruiter'
          ? '/recruiter'
          : '/candidate'
      navigate(location.state?.from || destination, { replace: true, viewTransition: true })
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Email hoặc mật khẩu không chính xác.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f4]">
      <div className="mx-auto grid min-h-screen max-w-[1280px] lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="hidden bg-[#e9eee5] p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
          <Logo />
          <div className="max-w-lg">
            <p className="font-semibold text-jade-700">Chào mừng bạn quay lại</p>
            <h1 className="mt-4 text-[42px] font-semibold leading-[1.15] tracking-[-0.04em] text-ink">
              Tiếp tục hành trình nghề nghiệp của bạn.
            </h1>
            <p className="mt-5 max-w-md leading-7 text-muted">
              Theo dõi cơ hội phù hợp, quản lý hồ sơ ứng tuyển và kết nối với doanh nghiệp trên Hirify.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-3">
              <InfoBox value="1.2K+" label="Việc làm" />
              <InfoBox value="480+" label="Công ty" />
              <InfoBox value="12K+" label="Ứng viên" />
            </div>
          </div>
          <p className="text-sm text-[#7d867a]">Hirify · Nền tảng tuyển dụng trực tuyến</p>
        </aside>

        <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:bg-white">
          <div className="w-full max-w-[460px]">
            <div className="mb-9 lg:hidden">
              <Logo />
            </div>
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink">Đăng nhập</h2>
            <p className="mt-2 text-base text-muted">Đăng nhập để tiếp tục sử dụng Hirify.</p>

            <form onSubmit={submit} className="mt-8 space-y-5">
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929b90]" />
                  <input
                    type="email"
                    className="input pl-11"
                    placeholder="Nhập email của bạn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-medium text-[#3e463b]">Mật khẩu</label>
                  <Link
                    to="/forgot-password"
                    viewTransition
                    className="text-sm font-medium text-jade-700 hover:text-jade-800 hover:underline"
                  >
                    Quên mật khẩu?
                  </Link>
                </div>
                <div className="relative">
                  <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929b90]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input px-11"
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#929b90] hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex w-full items-center justify-center gap-2 py-3.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-[#e6e9e3] pt-5">
              <span className="text-muted">Chưa có tài khoản?</span>
              <Link to="/register" viewTransition className="font-semibold text-jade-700 hover:text-jade-800">
                Đăng ký ngay
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

function InfoBox({ value, label }) {
  return (
    <div className="rounded-xl bg-white/70 p-4">
      <p className="text-lg font-semibold text-ink">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  )
}