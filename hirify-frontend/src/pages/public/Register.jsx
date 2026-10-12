import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Logo from '../../components/Logo'
import { useAuth } from '../../context/AuthContext'
import { registerApi } from '../../services/authService'

export default function Register() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'candidate',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  const change = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }

    setLoading(true)

    try {
      await registerApi({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        role: form.role === 'recruiter' ? 'ROLE_RECRUITER' : 'ROLE_CANDIDATE',
      })

      const user = await login(form.email, form.password)
      navigate(user.role === 'recruiter' ? '/recruiter' : '/candidate', {
        replace: true,
        viewTransition: true,
      })
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng ký không thành công. Vui lòng thử lại.')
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
            <p className="font-semibold text-jade-700">Bắt đầu cùng Hirify</p>

            <h1 className="mt-4 text-[42px] font-semibold leading-[1.15] tracking-[-0.04em] text-ink">
              Tạo tài khoản và tìm cơ hội phù hợp với bạn.
            </h1>

            <p className="mt-5 max-w-md leading-7 text-muted">
              Kết nối ứng viên với doanh nghiệp, quản lý hồ sơ và theo dõi toàn bộ quá trình tuyển dụng trên một nền tảng.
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
          <div className="w-full max-w-[480px]">
            <div className="mb-8 lg:hidden"><Logo /></div>

            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink">Tạo tài khoản</h2>
            <p className="mt-2 text-base text-muted">Đăng ký để bắt đầu sử dụng Hirify.</p>

            <form onSubmit={submit} className="mt-7 space-y-4">
              <div>
                <label className="label">Bạn là</label>

                <div className="grid grid-cols-2 gap-3">
                  <RoleButton active={form.role === 'candidate'} onClick={() => setForm({ ...form, role: 'candidate' })}>
                    Ứng viên
                  </RoleButton>

                  <RoleButton active={form.role === 'recruiter'} onClick={() => setForm({ ...form, role: 'recruiter' })}>
                    Nhà tuyển dụng
                  </RoleButton>
                </div>
              </div>

              <div>
                <label className="label">Họ và tên</label>

                <div className="relative">
                  <UserRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929b90]" />
                  <input
                    name="fullName"
                    value={form.fullName}
                    onChange={change}
                    className="input pl-11"
                    placeholder="Nhập họ và tên"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label">Email</label>

                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929b90]" />
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={change}
                    className="input pl-11"
                    placeholder="Nhập email của bạn"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label">Mật khẩu</label>

                <div className="relative">
                  <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929b90]" />

                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={change}
                    className="input px-11"
                    placeholder="Nhập mật khẩu"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#929b90]"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="label">Xác nhận mật khẩu</label>

                <div className="relative">
                  <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929b90]" />

                  <input
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={change}
                    className="input pl-11"
                    placeholder="Nhập lại mật khẩu"
                    minLength={8}
                    required
                  />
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
                {loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-[#e6e9e3] pt-5">
              <span className="text-muted">Đã có tài khoản?</span>

              <Link to="/login" viewTransition className="font-semibold text-jade-700 hover:text-jade-800">
                Đăng nhập
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

function RoleButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-4 py-3 font-medium transition ${
        active ? 'border-jade-600 bg-jade-50 text-jade-800' : 'border-[#dfe4dc] bg-white text-[#596156] hover:border-jade-500'
      }`}
    >
      {children}
    </button>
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