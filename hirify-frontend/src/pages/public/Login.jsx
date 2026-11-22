import { ArrowRight, LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import AuthShell, { AuthFormError, AuthTextField } from './AuthShell'
import { useAuth } from '../../context/AuthContext'

const emailIsValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const emailError = !email.trim()
    ? 'Vui lòng nhập email.'
    : !emailIsValid(email)
      ? 'Email chưa đúng định dạng, ví dụ ban@example.com.'
      : ''
  const passwordError = !password ? 'Vui lòng nhập mật khẩu.' : ''

  const submit = async (event) => {
    event.preventDefault()
    setTouched({ email: true, password: true })
    setError('')
    if (emailError || passwordError || loading) return

    setLoading(true)
    try {
      const user = await login(email.trim(), password)
      const destination =
        user.role === 'admin' ? '/admin' : user.role === 'recruiter' ? '/recruiter' : '/candidate'
      navigate(location.state?.from || destination, { replace: true, viewTransition: true })
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Email hoặc mật khẩu không chính xác.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell mode="login">
      <header className="auth-heading">
        <h1>Đăng nhập Hirify</h1>
        <p>Đăng nhập để tiếp tục khám phá những cơ hội dành cho bạn.</p>
      </header>

      <form className="auth-form" onSubmit={submit} noValidate aria-busy={loading}>
        <AuthTextField
          id="login-email"
          label="Địa chỉ email"
          Icon={Mail}
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          spellCheck={false}
          placeholder="ban@example.com"
          required
          value={email}
          error={touched.email ? emailError : ''}
          onChange={(event) => { setEmail(event.target.value); if (error) setError('') }}
          onBlur={() => setTouched((current) => ({ ...current, email: true }))}
        />

        <AuthTextField
            id="login-password"
            label="Mật khẩu"
            labelAction={
            <Link to="/forgot-password" viewTransition className="auth-inline-link">
              Quên mật khẩu?
            </Link>
            }
            Icon={LockKeyhole}
            name="password"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            required
            passwordToggle
            visible={showPassword}
            onToggle={() => setShowPassword((current) => !current)}
            value={password}
            error={touched.password ? passwordError : ''}
            onChange={(event) => { setPassword(event.target.value); if (error) setError('') }}
            onBlur={() => setTouched((current) => ({ ...current, password: true }))}
          />

        <AuthFormError>{error}</AuthFormError>

        <button className="auth-submit" disabled={loading} type="submit">
          {loading ? <LoaderCircle size={20} aria-hidden="true" className="auth-spinner" /> : null}
          <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
          {!loading && <ArrowRight size={20} aria-hidden="true" />}
        </button>
      </form>

      <div className="auth-switch">
        <span>Chưa có tài khoản Hirify?</span>
        <Link to="/register" viewTransition>Đăng ký miễn phí <ArrowRight aria-hidden="true" size={16} /></Link>
      </div>
    </AuthShell>
  )
}
