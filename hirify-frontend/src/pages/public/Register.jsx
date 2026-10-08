import { ArrowRight, Building2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Logo from '../../components/Logo'
import { useAuth } from '../../context/AuthContext'

export default function Register() {
  const [role, setRole] = useState('candidate')
  const { login } = useAuth()
  const navigate = useNavigate()

  const submit = (e) => {
    e.preventDefault()
    login(role)
    navigate(role === 'candidate' ? '/candidate' : '/recruiter', { viewTransition: true })
  }

  return (
    <div className="min-h-screen bg-[#f6f7f4]">
      <header className="border-b border-[#e1e5de] bg-white"><div className="mx-auto flex h-[72px] max-w-[1120px] items-center px-5 sm:px-7"><Logo /></div></header>
      <main className="mx-auto max-w-[960px] px-5 py-10 sm:px-7 sm:py-14">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-ink">Tạo tài khoản Hirify</h1>
          <p className="mt-3 text-base leading-6 text-muted">Chọn vai trò phù hợp. Bạn có thể cập nhật thông tin chi tiết sau khi đăng ký.</p>
        </div>

        <div className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-2">
          <RoleOption active={role === 'candidate'} onClick={() => setRole('candidate')} icon={UserRound} title="Tôi là ứng viên" description="Tìm việc, quản lý CV và theo dõi ứng tuyển." />
          <RoleOption active={role === 'recruiter'} onClick={() => setRole('recruiter')} icon={Building2} title="Tôi là nhà tuyển dụng" description="Đăng tin, quản lý hồ sơ và theo dõi tuyển dụng." />
        </div>

        <form onSubmit={submit} className="card mx-auto mt-6 grid max-w-2xl gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <div className="sm:col-span-2"><label className="label">Họ và tên</label><input className="input" placeholder="Nguyễn Văn A" required /></div>
          {role === 'recruiter' && <div className="sm:col-span-2"><label className="label">Tên doanh nghiệp</label><input className="input" placeholder="Công ty ABC" required /></div>}
          <div><label className="label">Email</label><input className="input" type="email" placeholder="name@example.com" required /></div>
          <div><label className="label">Mật khẩu</label><input className="input" type="password" placeholder="Tối thiểu 8 ký tự" required minLength={8} /></div>
          <label className="flex items-start gap-2.5 text-sm leading-5 text-muted sm:col-span-2"><input type="checkbox" required className="mt-0.5 h-4 w-4 accent-[#76846b]" /> Tôi đồng ý với Điều khoản sử dụng và Chính sách bảo mật của Hirify.</label>
          <div className="flex flex-col gap-4 border-t border-[#e7eae4] pt-5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-base text-muted">Đã có tài khoản? <Link viewTransition to="/login" className="font-semibold text-jade-700">Đăng nhập</Link></p>
            <button className="btn-primary min-w-44">Tạo tài khoản <ArrowRight size={16} /></button>
          </div>
        </form>
      </main>
    </div>
  )
}

function RoleOption({ active, onClick, icon: Icon, title, description }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-xl border p-5 text-left transition ${active ? 'border-jade-500 bg-jade-50 ring-2 ring-jade-100' : 'border-[#e1e5de] bg-white hover:border-[#cdd4c8]'}`}>
      <span className={`grid h-10 w-10 place-items-center rounded-lg ${active ? 'bg-jade-200 text-jade-800' : 'bg-[#f3f5f1] text-[#6a7367]'}`}><Icon size={19} /></span>
      <h2 className="mt-4 text-base font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-sm leading-5 text-muted">{description}</p>
    </button>
  )
}
