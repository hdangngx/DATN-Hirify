import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, ShieldCheck, Compass, Eye, EyeOff, FileCheck2, MessagesSquare } from 'lucide-react'
import { Link } from 'react-router'
import AuthStats from '../../components/AuthStats'
import BrandLogo from '../../components/BrandLogo'
import './auth.css'

const stories = {
  login: {
    headline: 'Hành trình mới bắt đầu từ một kết nối.',
    description: 'Khám phá cơ hội nghề nghiệp, quản lý ứng tuyển và kết nối cùng doanh nghiệp trên Hirify.',
  },
  register: {
    headline: 'Bước tiếp theo trong sự nghiệp của bạn.',
    description: 'Dù đang tìm việc hay tìm nhân tài, Hirify giúp bạn bắt đầu bằng một kết nối ý nghĩa.',
  },
  forgot: {
    headline: 'Khôi phục quyền truy cập tài khoản.',
    description: 'Thiết lập lại mật khẩu an toàn và nhanh chóng để tiếp tục hành trình sự nghiệp trên Hirify.',
  },
  verify: {
    headline: 'Xác thực tài khoản của bạn.',
    description: 'Bảo vệ an toàn cho tài khoản và hoàn tất quá trình tham gia cộng đồng Hirify.',
  },
}

const journey = [
  { number: '01', title: 'Khám phá', detail: 'Cơ hội phù hợp với định hướng của bạn', Icon: Compass },
  { number: '02', title: 'Ứng tuyển', detail: 'Hồ sơ và quá trình ứng tuyển tập trung', Icon: FileCheck2 },
  { number: '03', title: 'Kết nối', detail: 'Gặp gỡ doanh nghiệp và ứng viên', Icon: MessagesSquare },
]

export default function AuthShell({ mode = 'login', backTo = '/', backLabel = 'Về trang chủ', children }) {
  const story = stories[mode] || stories.login

  return (
    <div className="auth-shell">
      <div className="auth-layout">
        <aside className="auth-showcase" aria-label="Giới thiệu Hirify">
          <div className="auth-showcase-top">
            <BrandLogo variant="full" tone="inverse" size="md" />
            <span className="auth-brand-caption">Nền tảng tuyển dụng</span>
          </div>

          <div className="auth-story">
            <h2>{story.headline}</h2>
            <p>{story.description}</p>

            <div className="auth-journey">
              <div className="auth-journey-heading">
                <span>Đi cùng bạn trên từng chặng đường</span>
                <ArrowUpRight aria-hidden="true" size={20} />
              </div>
              <ol className="auth-journey-list">
                {journey.map(({ number, title, detail, Icon }) => (
                  <li key={number} className="auth-journey-item">
                    <span className="auth-journey-number">{number}</span>
                    <div className="auth-journey-text">
                      <strong>{title}</strong>
                      <span>{detail}</span>
                    </div>
                    <Icon aria-hidden="true" size={20} strokeWidth={1.6} />
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="auth-showcase-bottom">
            <div className="auth-stats"><AuthStats /></div>
            <p>Hirify — Tạo kết nối, mở tương lai.</p>
          </div>
        </aside>

        <main className="auth-main">
          <div className="auth-main-inner">
            <div className="auth-mobile-brand"><BrandLogo variant="full" tone="default" size="md" /></div>
            <div className="auth-back-row">
              <Link className="auth-back-link" to={backTo} viewTransition>
                <ArrowLeft aria-hidden="true" size={18} />
                {backLabel}
              </Link>
              <span className="auth-back-caption"><BriefcaseBusiness size={16} aria-hidden="true" /> Tài khoản Hirify</span>
            </div>
            {children}
            <p className="auth-security-note">
              <ShieldCheck aria-hidden="true" size={16} />
              Không chia sẻ mật khẩu hoặc mã OTP của bạn với bất kỳ ai.
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}

export function AuthTextField({
  id,
  label,
  Icon,
  error,
  helper,
  labelAction,
  passwordToggle = false,
  visible = false,
  onToggle,
  ...props
}) {
  const describedBy = error || helper ? `${id}-help` : undefined
  const type = passwordToggle ? (visible ? 'text' : 'password') : props.type || 'text'

  return (
    <div className={`auth-field${error ? ' auth-field-error' : ''}`}>
      <div className="auth-field-label-row">
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <div className="auth-input-wrap">
        {Icon && <Icon size={19} strokeWidth={1.8} aria-hidden="true" className="auth-field-icon" />}
        <input
          {...props}
          id={id}
          type={type}
          className={`auth-input${props.className ? ` ${props.className}` : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          aria-required={Boolean(props.required)}
        />
        {passwordToggle && (
          <button
            type="button"
            className="auth-reveal-button"
            aria-label={visible ? `Ẩn ${label.toLowerCase()}` : `Hiện ${label.toLowerCase()}`}
            aria-pressed={visible}
            onClick={onToggle}
          >
            {visible ? <EyeOff aria-hidden="true" size={19} /> : <Eye aria-hidden="true" size={19} />}
          </button>
        )}
      </div>
      <p id={`${id}-help`} className={`auth-field-help${error ? ' auth-help-error' : ''}`} aria-live="polite">
        {error || helper || '\u00a0'}
      </p>
    </div>
  )
}

export function AuthFormError({ children }) {
  if (!children) return null
  return <div className="auth-alert" role="alert">{children}</div>
}

export function AuthFormSuccess({ children }) {
  if (!children) return null
  return <div className="auth-alert-success" role="status">{children}</div>
}
