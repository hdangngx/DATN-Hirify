import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import Logo from '../../components/Logo'
import { useAuth } from '../../context/AuthContext'

export default function Login() {
  const [params] = useSearchParams()
  const initialRole = params.get('role') === 'recruiter' ? 'recruiter' : 'candidate'
  const [role, setRole] = useState(initialRole)
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState(initialRole === 'recruiter' ? 'recruiter@hirify.vn' : 'candidate@hirify.vn')
  const [password, setPassword] = useState('12345678')
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const dashboard = useMemo(() => role === 'recruiter' ? '/recruiter' : '/candidate', [role])

  const handleRole = (nextRole) => {
    setRole(nextRole)
    setEmail(nextRole === 'recruiter' ? 'recruiter@hirify.vn' : 'candidate@hirify.vn')
  }

  const submit = (e) => {
    e.preventDefault()
    login(role)
    navigate(location.state?.from || dashboard, { viewTransition: true })
  }

  const loginAdmin = () => { login('admin'); navigate('/admin', { viewTransition: true }) }

  return (
    <div className="min-h-screen bg-[#f6f7f4]">
      <div className="mx-auto grid min-h-screen max-w-[1280px] lg:grid-cols-[.95fr_1.05fr]">
        <aside className="hidden bg-[#e9eee5] p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
          <Logo />
          <div className="max-w-lg">
            <p className="text-base font-semibold text-jade-700">Chào mừng bạn quay lại</p>
            <h1 className="mt-4 text-[42px] font-semibold leading-[1.15] tracking-[-0.04em] text-ink">Tiếp tục hành trình nghề nghiệp của bạn.</h1>
            <p className="mt-5 max-w-md text-base leading-7 text-muted">Theo dõi cơ hội phù hợp, quản lý hồ sơ ứng tuyển và kết nối với doanh nghiệp trên một nền tảng thống nhất.</p>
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
            <div className="mb-9 lg:hidden"><Logo /></div>
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-ink">Đăng nhập</h2>
            <p className="mt-2 text-base leading-6 text-muted">Chọn đúng vai trò để vào không gian làm việc của bạn.</p>

            <div className="mt-7 grid grid-cols-2 rounded-xl bg-[#f2f4f0] p-1">
              <button onClick={() => handleRole('candidate')} className={`rounded-lg px-4 py-2.5 text-base font-medium transition ${role === 'candidate' ? 'bg-white text-ink shadow-sm' : 'text-muted'}`}>Ứng viên</button>
              <button onClick={() => handleRole('recruiter')} className={`rounded-lg px-4 py-2.5 text-base font-medium transition ${role === 'recruiter' ? 'bg-white text-ink shadow-sm' : 'text-muted'}`}>Nhà tuyển dụng</button>
            </div>

            <form onSubmit={submit} className="mt-7 space-y-5">
              <div>
                <label className="label">Email</label>
                <div className="relative"><Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929b90]" /><input className="input pl-11" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between"><label className="text-base font-medium text-[#3e463b]">Mật khẩu</label><button type="button" className="text-sm font-medium text-jade-700">Quên mật khẩu?</button></div>
                <div className="relative"><LockKeyhole size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#929b90]" /><input className="input px-11" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#929b90]">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
              </div>
              <button className="btn-primary w-full py-3.5">Đăng nhập <ArrowRight size={17} /></button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-[#e6e9e3] pt-5 text-base">
              <span className="text-muted">Chưa có tài khoản?</span>
              <Link viewTransition to="/register" className="font-semibold text-jade-700 hover:text-jade-800">Đăng ký ngay</Link>
            </div>

            <button onClick={loginAdmin} className="mt-6 text-sm font-medium text-[#8a9287] hover:text-ink">Mở tài khoản Admin demo</button>
            <p className="mt-2 text-sm leading-5 text-[#9aa198]">Bản demo frontend đang dùng tài khoản mẫu. Khi nối Spring Boot, luồng này sẽ dùng xác thực JWT thực tế.</p>
          </div>
        </main>
      </div>
    </div>
  )
}

function InfoBox({ value, label }) {
  return <div className="rounded-xl bg-white/70 p-4"><p className="text-lg font-semibold text-ink">{value}</p><p className="mt-1 text-sm text-muted">{label}</p></div>
}
