import { ArrowRight, BriefcaseBusiness, LoaderCircle, LockKeyhole, Mail, UserRound, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import AuthShell, { AuthFormError, AuthTextField } from './AuthShell'
import { registerApi } from '../../services/authService'

const emailIsValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

const initialForm = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: 'candidate',
}

export default function Register() {
  const [form, setForm] = useState(initialForm)
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const errors = {
    fullName: !form.fullName.trim()
      ? 'Vui lòng nhập họ và tên.'
      : form.fullName.trim().length < 2
        ? 'Họ và tên cần ít nhất 2 ký tự.'
        : '',
    email: !form.email.trim()
      ? 'Vui lòng nhập địa chỉ email.'
      : !emailIsValid(form.email)
        ? 'Email chưa đúng định dạng, ví dụ ban@example.com.'
        : '',
    password: !form.password
      ? 'Vui lòng tạo mật khẩu.'
      : form.password.length < 8
        ? 'Mật khẩu cần có ít nhất 8 ký tự.'
        : '',
    confirmPassword: !form.confirmPassword
      ? 'Vui lòng xác nhận mật khẩu.'
      : form.password !== form.confirmPassword
        ? 'Hai mật khẩu chưa trùng khớp.'
        : '',
  }

  const change = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    if (error) setError('')
  }
  const markTouched = (field) => setTouched((current) => ({ ...current, [field]: true }))

  const submit = async (event) => {
    event.preventDefault()
    setTouched({ fullName: true, email: true, password: true, confirmPassword: true })
    setError('')
    if (Object.values(errors).some(Boolean) || loading) return

    setLoading(true)
    try {
      await registerApi({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role === 'recruiter' ? 'ROLE_RECRUITER' : 'ROLE_CANDIDATE',
      })

      const normalizedEmail = form.email.trim()
      sessionStorage.setItem('hirify_registration_email', normalizedEmail)
      localStorage.setItem(
        `hirify_otp_resend_registration_${normalizedEmail.toLowerCase()}`,
        String(Date.now() + 60000)
      )
      navigate('/verify-registration', {
        state: { email: normalizedEmail },
        replace: true,
        viewTransition: true,
      })
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Đăng ký chưa thành công. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell mode="register">
      <header className="auth-heading auth-register-heading">
        <h1>Tạo tài khoản Hirify</h1>
        <p>Tạo tài khoản để tìm việc làm hoặc kết nối với ứng viên phù hợp.</p>
      </header>

      <form className="auth-form auth-register-form" onSubmit={submit} noValidate aria-busy={loading}>
        <fieldset className="auth-role-fieldset">
          <legend>Bạn muốn sử dụng Hirify với vai trò nào?</legend>
          <div className="auth-role-options">
            <label className={`auth-role-option${form.role === 'candidate' ? ' auth-role-selected' : ''}`}>
              <input
                type="radio"
                name="role"
                value="candidate"
                checked={form.role === 'candidate'}
                onChange={change}
              />
              <UsersRound aria-hidden="true" size={22} />
              <span><strong>Ứng viên</strong><small>Tìm cơ hội mới</small></span>
            </label>
            <label className={`auth-role-option${form.role === 'recruiter' ? ' auth-role-selected' : ''}`}>
              <input
                type="radio"
                name="role"
                value="recruiter"
                checked={form.role === 'recruiter'}
                onChange={change}
              />
              <BriefcaseBusiness aria-hidden="true" size={22} />
              <span><strong>Nhà tuyển dụng</strong><small>Tìm đúng nhân tài</small></span>
            </label>
          </div>
        </fieldset>

        <AuthTextField
          id="register-name"
          label="Họ và tên"
          Icon={UserRound}
          name="fullName"
          placeholder="Nguyễn Văn An"
          autoComplete="name"
          required
          value={form.fullName}
          onChange={change}
          onBlur={() => markTouched('fullName')}
          error={touched.fullName ? errors.fullName : ''}
        />
        <AuthTextField
          id="register-email"
          label="Địa chỉ email"
          Icon={Mail}
          name="email"
          type="email"
          inputMode="email"
          spellCheck={false}
          autoComplete="email"
          placeholder="ban@example.com"
          required
          value={form.email}
          onChange={change}
          onBlur={() => markTouched('email')}
          error={touched.email ? errors.email : ''}
        />
        <div className="auth-form-grid">
          <AuthTextField
            id="register-password"
            label="Mật khẩu"
            Icon={LockKeyhole}
            name="password"
            autoComplete="new-password"
            placeholder="Ít nhất 8 ký tự"
            helper="Tối thiểu 8 ký tự"
            required
            minLength={8}
            passwordToggle
            visible={showPassword}
            onToggle={() => setShowPassword((current) => !current)}
            value={form.password}
            onChange={change}
            onBlur={() => markTouched('password')}
            error={touched.password ? errors.password : ''}
          />
          <AuthTextField
            id="register-confirm-password"
            label="Xác nhận mật khẩu"
            Icon={LockKeyhole}
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu"
            helper="Nhập lại mật khẩu vừa tạo"
            required
            minLength={8}
            passwordToggle
            visible={showConfirmation}
            onToggle={() => setShowConfirmation((current) => !current)}
            value={form.confirmPassword}
            onChange={change}
            onBlur={() => markTouched('confirmPassword')}
            error={touched.confirmPassword ? errors.confirmPassword : ''}
          />
        </div>

        <AuthFormError>{error}</AuthFormError>
        <button className="auth-submit" disabled={loading} type="submit">
          {loading ? <LoaderCircle size={20} aria-hidden="true" className="auth-spinner" /> : null}
          <span>{loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}</span>
          {!loading && <ArrowRight size={20} aria-hidden="true" />}
        </button>
        <p className="auth-otp-hint">Chúng tôi sẽ gửi mã OTP đến email để xác minh tài khoản.</p>
      </form>

      <div className="auth-switch">
        <span>Đã có tài khoản Hirify?</span>
        <Link to="/login" viewTransition>Đăng nhập <ArrowRight aria-hidden="true" size={16} /></Link>
      </div>
    </AuthShell>
  )
}
