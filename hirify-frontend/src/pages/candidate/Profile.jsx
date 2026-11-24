import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Edit3,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import candidateApi from '../../services/candidateApi'
import { getProfileCompletion } from '../../utils/candidateData'
import './profile-p25a.css'

const SKILL_CATEGORIES = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'INFORMATION_TECHNOLOGY', label: 'Công nghệ thông tin' },
  { value: 'BUSINESS', label: 'Kinh doanh' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'FINANCE', label: 'Tài chính' },
  { value: 'DESIGN', label: 'Thiết kế' },
  { value: 'HUMAN_RESOURCES', label: 'Nhân sự' },
  { value: 'OTHER', label: 'Khác' },
]

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function ProfileSkeleton() {
  return (
    <div className="p25a-profile" aria-label="Đang tải hồ sơ cá nhân" aria-busy="true">
      <div
        className="p25a-prof-skel-box p25a-prof-skeleton-pulse"
        style={{ height: 158, marginBottom: 24 }}
      />
      <div className="p25a-prof-grid">
        <div className="p25a-prof-rail">
          <div className="p25a-prof-skel-box p25a-prof-skeleton-pulse" style={{ height: 220 }} />
          <div className="p25a-prof-skel-box p25a-prof-skeleton-pulse" style={{ height: 250 }} />
        </div>
        <div className="p25a-prof-main">
          <div className="p25a-prof-skel-box p25a-prof-skeleton-pulse" style={{ height: 280 }} />
          <div className="p25a-prof-skel-box p25a-prof-skeleton-pulse" style={{ height: 220 }} />
        </div>
      </div>
    </div>
  )
}

export default function CandidateProfile() {
  const [profile, setProfile] = useState(null)
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  // Form State
  const [fullName, setFullName] = useState('')
  const [headline, setHeadline] = useState('')
  const [desiredPosition, setDesiredPosition] = useState('')
  const [summary, setSummary] = useState('')
  const [experienceYears, setExperienceYears] = useState('')
  const [location, setLocation] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [portfolioUrl, setPortfolioUrl] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState([])
  const [skillSearch, setSkillSearch] = useState('')
  const [activeSkillCategory, setActiveSkillCategory] = useState('ALL')

  const formRef = useRef(null)
  const formHeadingId = useId()
  const fullNameId = useId()
  const headlineId = useId()
  const phoneId = useId()
  const locationId = useId()
  const portfolioId = useId()
  const expId = useId()
  const desiredPosId = useId()
  const summaryId = useId()
  const skillSearchId = useId()

  useEffect(() => {
    fetchData()
  }, [])

  function syncFormFromProfile(data) {
    if (!data) return
    setFullName(data.fullName || '')
    setHeadline(data.headline || '')
    setDesiredPosition(data.desiredPosition || '')
    setSummary(data.summary || '')
    setExperienceYears(data.experienceYears ?? '')
    setLocation(data.location || '')
    setPhoneNumber(data.phoneNumber || '')
    setPortfolioUrl(data.portfolioUrl || '')
    setSelectedSkillIds(Array.isArray(data.skills) ? data.skills.map((s) => s.id) : [])
  }

  async function fetchData() {
    try {
      setLoading(true)
      const [profileData, skillsData] = await Promise.all([
        candidateApi.getProfile(),
        candidateApi.getSkills(),
      ])

      if (profileData) {
        setProfile(profileData)
        syncFormFromProfile(profileData)
      }
      setSkills(Array.isArray(skillsData) ? skillsData : [])
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể tải thông tin hồ sơ cá nhân.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleStartEdit = () => {
    setMessage({ type: '', text: '' })
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    syncFormFromProfile(profile)
    setSkillSearch('')
    setActiveSkillCategory('ALL')
    setIsEditing(false)
    setMessage({ type: '', text: '' })
  }

  const toggleSkill = (skillId) => {
    if (!isEditing) return
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    )
  }

  const selectedSkills = useMemo(
    () =>
      skills
        .filter((skill) => selectedSkillIds.includes(skill.id))
        .sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' })),
    [skills, selectedSkillIds]
  )

  const filteredSkills = useMemo(() => {
    const keyword = skillSearch.trim().toLowerCase()
    return skills
      .filter((skill) => {
        const matchesCategory =
          activeSkillCategory === 'ALL' || skill.category === activeSkillCategory
        const matchesSearch = !keyword || skill.name.toLowerCase().includes(keyword)
        return matchesCategory && matchesSearch
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' }))
  }, [skills, skillSearch, activeSkillCategory])

  const activeSkillCategoryLabel =
    SKILL_CATEGORIES.find((category) => category.value === activeSkillCategory)?.label || 'Tất cả'

  // Live completion based on current form/profile values
  const liveProfileSnapshot = useMemo(
    () => ({
      ...profile,
      fullName,
      headline,
      desiredPosition,
      summary,
      experienceYears: experienceYears !== '' ? Number(experienceYears) : null,
      location,
      phoneNumber,
      portfolioUrl,
      skills: selectedSkills,
    }),
    [
      profile,
      fullName,
      headline,
      desiredPosition,
      summary,
      experienceYears,
      location,
      phoneNumber,
      portfolioUrl,
      selectedSkills,
    ]
  )

  const completion = getProfileCompletion(liveProfileSnapshot)

  const checklistItems = useMemo(
    () => [
      { label: 'Tiêu đề nghề nghiệp', done: Boolean(headline?.trim()) },
      { label: 'Giới thiệu bản thân', done: Boolean(summary?.trim()) },
      { label: 'Kinh nghiệm', done: experienceYears !== '' && experienceYears !== null },
      { label: 'Địa điểm', done: Boolean(location?.trim()) },
      { label: 'Số điện thoại', done: Boolean(phoneNumber?.trim()) },
      { label: 'Portfolio / GitHub', done: Boolean(portfolioUrl?.trim()) },
      { label: 'Kỹ năng', done: selectedSkillIds.length > 0 },
      { label: 'CV đính kèm', done: Boolean(profile?.resumeUrl) },
    ],
    [
      headline,
      summary,
      experienceYears,
      location,
      phoneNumber,
      portfolioUrl,
      selectedSkillIds.length,
      profile?.resumeUrl,
    ]
  )

  const handleSave = async (e) => {
    e.preventDefault()
    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.reportValidity()
      const firstInvalid = formRef.current.querySelector(':invalid')
      if (firstInvalid) firstInvalid.focus()
      return
    }

    try {
      setSaving(true)
      setMessage({ type: '', text: '' })
      const requestData = {
        fullName: fullName.trim(),
        headline: headline.trim(),
        desiredPosition: desiredPosition.trim() || profile?.desiredPosition,
        summary: summary.trim(),
        experienceYears: experienceYears !== '' ? Number(experienceYears) : null,
        location: location.trim(),
        phoneNumber: phoneNumber.trim(),
        portfolioUrl: portfolioUrl.trim(),
        skillIds: selectedSkillIds,
      }
      const updatedProfile = await candidateApi.updateProfile(requestData)
      if (updatedProfile) {
        setProfile(updatedProfile)
        syncFormFromProfile(updatedProfile)
      }
      setIsEditing(false)
      setMessage({ type: 'success', text: 'Cập nhật hồ sơ cá nhân thành công!' })
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể cập nhật hồ sơ.',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <ProfileSkeleton />
  }

  const initials = getInitials(fullName)
  const normalizedPortfolio = portfolioUrl
    ? portfolioUrl.startsWith('http')
      ? portfolioUrl
      : `https://${portfolioUrl}`
    : ''

  return (
    <div className="p25a-profile workspace-page">
      {/* ══════════════ PROFILE HERO HEADER ══════════════ */}
      <header className="p25a-prof-hero p25a-prof-enter p25a-prof-enter-1">
        <div className="p25a-prof-hero-mesh" aria-hidden="true" />
        <div className="p25a-prof-hero-ring" aria-hidden="true" />

        <div className="p25a-prof-hero-inner">
          <div className="p25a-prof-identity">
            <div className="p25a-prof-avatar-wrap">
              <div className="p25a-prof-avatar" aria-hidden="true">
                {initials || <User size={30} />}
              </div>
              <span className="p25a-prof-avatar-badge" title="Mức hoàn thiện hồ sơ">
                {completion}%
              </span>
            </div>

            <div className="p25a-prof-head-text">
              <div className="p25a-prof-eyebrow">
                <span className="p25a-prof-dot p25a-prof-dot-live" aria-hidden="true" />
                Hồ sơ ứng viên
              </div>
              <h1 className="p25a-prof-name">{fullName || 'Chưa đặt tên'}</h1>
              <p className="p25a-prof-headline">
                {headline || 'Thêm tiêu đề nghề nghiệp để nhà tuyển dụng dễ nhận diện'}
              </p>

              <div className="p25a-prof-meta-pills">
                {location && (
                  <span className="p25a-prof-meta-pill">
                    <MapPin size={12} aria-hidden="true" />
                    {location}
                  </span>
                )}
                {experienceYears !== '' && experienceYears !== null && (
                  <span className="p25a-prof-meta-pill">
                    <BriefcaseBusiness size={12} aria-hidden="true" />
                    {experienceYears} năm kinh nghiệm
                  </span>
                )}
                <span className="p25a-prof-meta-pill">
                  <Sparkles size={12} aria-hidden="true" />
                  {selectedSkillIds.length} kỹ năng
                </span>
              </div>
            </div>
          </div>

          <div className="p25a-prof-hero-actions">
            {!isEditing ? (
              <button
                type="button"
                onClick={handleStartEdit}
                className="p25a-prof-btn-primary"
              >
                <Edit3 size={16} aria-hidden="true" />
                Chỉnh sửa hồ sơ
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className="p25a-prof-btn-ghost"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Hủy
                </button>
                <button
                  type="submit"
                  form="candidate-profile-form"
                  disabled={saving}
                  className="p25a-prof-btn-primary"
                >
                  <Save size={16} aria-hidden="true" />
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Status feedback (accessible live region) ── */}
      {message.text && (
        <div
          role={message.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`p25a-prof-alert p25a-prof-enter ${
            message.type === 'success' ? 'p25a-prof-alert-success' : 'p25a-prof-alert-error'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : (
            <AlertCircle size={18} aria-hidden="true" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* ── Active Editing Mode Indicator ── */}
      {isEditing && (
        <div className="p25a-prof-edit-banner p25a-prof-enter" role="status">
          <span>
            <strong>Đang ở chế độ chỉnh sửa</strong> — Cập nhật thông tin rồi nhấn{' '}
            <em>Lưu thay đổi</em> để đồng bộ lên hệ thống.
          </span>
          <span>{selectedSkillIds.length} kỹ năng đã chọn</span>
        </div>
      )}

      {/* ══════════════ MAIN FORM & BENTO GRID ══════════════ */}
      <form
        id="candidate-profile-form"
        ref={formRef}
        onSubmit={handleSave}
        aria-labelledby={formHeadingId}
        noValidate
      >
        <h2 id={formHeadingId} className="sr-only">
          Biểu mẫu hồ sơ ứng viên
        </h2>

        <div className="p25a-prof-grid">
          {/* ─── LEFT RAIL: Readiness & Contact ─── */}
          <aside className="p25a-prof-rail">
            {/* Completion Card */}
            <section
              className="p25a-prof-card p25a-prof-card-ivory p25a-prof-enter p25a-prof-enter-2"
              aria-label="Độ hoàn thiện hồ sơ"
            >
              <div className="p25a-prof-card-head" style={{ marginBottom: 14 }}>
                <div>
                  <h3 className="p25a-prof-card-title">
                    <span className="p25a-prof-card-icon" aria-hidden="true">
                      <Award size={16} />
                    </span>
                    Độ hoàn thiện
                  </h3>
                  <p className="p25a-prof-card-sub">
                    Hồ sơ đầy đủ giúp tăng tỷ lệ khớp việc AI.
                  </p>
                </div>
              </div>

              <div
                className="p25a-prof-meter-box"
                role="meter"
                aria-valuenow={completion}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Độ hoàn thiện hồ sơ"
              >
                <div className="p25a-prof-meter-row">
                  <span>Tiến độ hiện tại</span>
                  <strong>{completion}%</strong>
                </div>
                <div className="p25a-prof-track">
                  <div className="p25a-prof-fill" style={{ width: `${completion}%` }} />
                </div>
              </div>

              <ul className="p25a-prof-checklist" aria-label="Danh sách tiêu chí hồ sơ">
                {checklistItems.map((item) => (
                  <li
                    key={item.label}
                    className={`p25a-prof-check-item ${item.done ? 'is-done' : ''}`}
                  >
                    {item.done ? (
                      <CheckCircle2 size={13} aria-hidden="true" />
                    ) : (
                      <span
                        aria-hidden="true"
                        style={{
                          width: 13,
                          height: 13,
                          borderRadius: '50%',
                          border: '1.5px solid #a8baa9',
                          display: 'inline-block',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Contact & Identity Card */}
            <section
              className="p25a-prof-card p25a-prof-enter p25a-prof-enter-3"
              aria-label="Thông tin liên hệ"
            >
              <div className="p25a-prof-card-head">
                <div>
                  <h3 className="p25a-prof-card-title">
                    <span className="p25a-prof-card-icon" aria-hidden="true">
                      <User size={16} />
                    </span>
                    Thông tin liên hệ
                  </h3>
                  <p className="p25a-prof-card-sub">
                    Kênh liên lạc hiển thị với nhà tuyển dụng.
                  </p>
                </div>
              </div>

              {!isEditing ? (
                <div className="p25a-prof-info-list">
                  <div className="p25a-prof-info-row">
                    <div className="p25a-prof-info-icon" aria-hidden="true">
                      <Mail size={15} />
                    </div>
                    <div className="p25a-prof-info-content">
                      <span className="p25a-prof-info-label">Email</span>
                      <div className="p25a-prof-info-value">
                        {profile?.email || 'Chưa cập nhật'}
                      </div>
                    </div>
                  </div>

                  <div className="p25a-prof-info-row">
                    <div className="p25a-prof-info-icon" aria-hidden="true">
                      <Phone size={15} />
                    </div>
                    <div className="p25a-prof-info-content">
                      <span className="p25a-prof-info-label">Số điện thoại</span>
                      <div className="p25a-prof-info-value">
                        {phoneNumber || 'Chưa cập nhật SĐT'}
                      </div>
                    </div>
                  </div>

                  <div className="p25a-prof-info-row">
                    <div className="p25a-prof-info-icon" aria-hidden="true">
                      <MapPin size={15} />
                    </div>
                    <div className="p25a-prof-info-content">
                      <span className="p25a-prof-info-label">Địa điểm</span>
                      <div className="p25a-prof-info-value">
                        {location || 'Chưa cập nhật địa điểm'}
                      </div>
                    </div>
                  </div>

                  <div className="p25a-prof-info-row">
                    <div className="p25a-prof-info-icon" aria-hidden="true">
                      <Globe size={15} />
                    </div>
                    <div className="p25a-prof-info-content">
                      <span className="p25a-prof-info-label">Portfolio / GitHub</span>
                      <div className="p25a-prof-info-value">
                        {portfolioUrl ? (
                          <a
                            href={normalizedPortfolio}
                            target="_blank"
                            rel="noreferrer"
                            className="p25a-prof-info-link"
                          >
                            <span className="truncate">{portfolioUrl}</span>
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </a>
                        ) : (
                          'Chưa cập nhật Portfolio'
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <fieldset className="p25a-prof-fieldset">
                  <legend className="sr-only">Chỉnh sửa thông tin liên hệ</legend>
                  <div className="p25a-prof-info-list">
                    <div className="p25a-prof-field">
                      <label className="p25a-prof-label" htmlFor={fullNameId}>
                        Họ và tên <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id={fullNameId}
                        name="fullName"
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        autoComplete="name"
                        className="p25a-prof-input"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nhập họ và tên..."
                      />
                      <span className="p25a-prof-field-error">
                        <AlertCircle size={12} aria-hidden="true" />
                        Vui lòng nhập họ và tên (tối thiểu 2 ký tự).
                      </span>
                    </div>

                    <div className="p25a-prof-field">
                      <label className="p25a-prof-label" htmlFor={headlineId}>
                        Tiêu đề nghề nghiệp
                      </label>
                      <input
                        id={headlineId}
                        name="headline"
                        type="text"
                        maxLength={120}
                        autoComplete="organization-title"
                        className="p25a-prof-input"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="Ví dụ: Senior Java Backend Developer"
                      />
                    </div>

                    <div className="p25a-prof-field">
                      <label className="p25a-prof-label" htmlFor={phoneId}>
                        Số điện thoại
                      </label>
                      <input
                        id={phoneId}
                        name="phoneNumber"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        pattern="[0-9+\-\s()]{8,20}"
                        className="p25a-prof-input"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="Ví dụ: 0912345678"
                      />
                      <span className="p25a-prof-field-error">
                        <AlertCircle size={12} aria-hidden="true" />
                        Số điện thoại gồm 8–20 ký tự số hợp lệ.
                      </span>
                    </div>

                    <div className="p25a-prof-field">
                      <label className="p25a-prof-label" htmlFor={locationId}>
                        Địa điểm
                      </label>
                      <input
                        id={locationId}
                        name="location"
                        type="text"
                        maxLength={100}
                        autoComplete="address-level1"
                        className="p25a-prof-input"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Ví dụ: Hà Nội, TP. Hồ Chí Minh"
                      />
                    </div>

                    <div className="p25a-prof-field">
                      <label className="p25a-prof-label" htmlFor={portfolioId}>
                        Portfolio / GitHub
                      </label>
                      <input
                        id={portfolioId}
                        name="portfolioUrl"
                        type="url"
                        inputMode="url"
                        autoComplete="url"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        className="p25a-prof-input"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        placeholder="https://github.com/username"
                      />
                      <span className="p25a-prof-field-error">
                        <AlertCircle size={12} aria-hidden="true" />
                        Nhập URL hợp lệ bắt đầu bằng http:// hoặc https://
                      </span>
                    </div>
                  </div>
                </fieldset>
              )}
            </section>
          </aside>

          {/* ─── RIGHT MAIN COLUMN: Career Overview & Skills ─── */}
          <div className="p25a-prof-main">
            {/* Experience & Bio Card */}
            <section
              className="p25a-prof-card p25a-prof-enter p25a-prof-enter-2"
              aria-label="Giới thiệu bản thân và định hướng"
            >
              <div className="p25a-prof-card-head">
                <div>
                  <h3 className="p25a-prof-card-title">
                    <span className="p25a-prof-card-icon" aria-hidden="true">
                      <FileText size={16} />
                    </span>
                    Giới thiệu bản thân
                  </h3>
                  <p className="p25a-prof-card-sub">
                    Kinh nghiệm, vị trí mong muốn và tóm tắt năng lực chuyên môn.
                  </p>
                </div>
              </div>

              {!isEditing ? (
                <>
                  <div className="p25a-prof-kpi-strip">
                    <div className="p25a-prof-kpi-box">
                      <div className="p25a-prof-kpi-label">Số năm kinh nghiệm</div>
                      <div className="p25a-prof-kpi-val">
                        {experienceYears != null && experienceYears !== ''
                          ? `${experienceYears} năm kinh nghiệm`
                          : 'Chưa cập nhật'}
                      </div>
                    </div>
                    <div className="p25a-prof-kpi-box">
                      <div className="p25a-prof-kpi-label">Vị trí mong muốn</div>
                      <div className="p25a-prof-kpi-val">
                        {desiredPosition || 'Chưa cập nhật'}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="p25a-prof-kpi-label" style={{ marginBottom: 6 }}>
                      Tóm tắt tiểu sử / Tóm tắt hồ sơ
                    </div>
                    <div className="p25a-prof-bio-box">
                      {summary || 'Chưa có thông tin giới thiệu bản thân.'}
                    </div>
                  </div>
                </>
              ) : (
                <fieldset className="p25a-prof-fieldset">
                  <legend className="sr-only">Chỉnh sửa kinh nghiệm và giới thiệu</legend>
                  <div className="p25a-prof-fields-grid">
                    <div className="p25a-prof-field">
                      <label className="p25a-prof-label" htmlFor={expId}>
                        Số năm kinh nghiệm
                      </label>
                      <input
                        id={expId}
                        name="experienceYears"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={50}
                        className="p25a-prof-input"
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(e.target.value)}
                        placeholder="Ví dụ: 3"
                      />
                      <span className="p25a-prof-field-error">
                        <AlertCircle size={12} aria-hidden="true" />
                        Nhập số năm từ 0 đến 50.
                      </span>
                    </div>

                    <div className="p25a-prof-field">
                      <label className="p25a-prof-label" htmlFor={desiredPosId}>
                        Vị trí mong muốn
                      </label>
                      <input
                        id={desiredPosId}
                        name="desiredPosition"
                        type="text"
                        maxLength={120}
                        className="p25a-prof-input"
                        value={desiredPosition}
                        onChange={(e) => setDesiredPosition(e.target.value)}
                        placeholder="Ví dụ: Backend Developer, Tech Lead..."
                      />
                    </div>

                    <div className="p25a-prof-field p25a-prof-field-full">
                      <label className="p25a-prof-label" htmlFor={summaryId}>
                        <span>Tóm tắt tiểu sử / Tóm tắt hồ sơ</span>
                        <span className="p25a-prof-hint">{summary.length}/1500</span>
                      </label>
                      <textarea
                        id={summaryId}
                        name="summary"
                        rows={5}
                        maxLength={1500}
                        className="p25a-prof-textarea"
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                        placeholder="Mô tả ngắn gọn về bản thân, định hướng nghề nghiệp và thế mạnh của bạn..."
                      />
                    </div>
                  </div>
                </fieldset>
              )}
            </section>

            {/* Skills Mastery & Selector Card */}
            <section
              className="p25a-prof-card p25a-prof-enter p25a-prof-enter-3"
              aria-label="Kỹ năng chuyên môn"
            >
              <div className="p25a-prof-card-head">
                <div>
                  <h3 className="p25a-prof-card-title">
                    <span className="p25a-prof-card-icon" aria-hidden="true">
                      <Sparkles size={16} />
                    </span>
                    Kỹ năng chuyên môn
                  </h3>
                  <p className="p25a-prof-card-sub">
                    {isEditing
                      ? 'Tìm kiếm hoặc lọc theo nhóm ngành để chọn kỹ năng nhanh hơn.'
                      : 'Danh sách kỹ năng chuyên môn nổi bật của bạn.'}
                  </p>
                </div>
                <span
                  className="p25a-prof-chip p25a-prof-chip-idle"
                  style={{ pointerEvents: 'none', minHeight: 32 }}
                >
                  {selectedSkillIds.length} kỹ năng
                </span>
              </div>

              {!isEditing ? (
                <div className="p25a-prof-skill-chips">
                  {selectedSkills.map((skill) => (
                    <span
                      key={skill.id}
                      className="p25a-prof-chip p25a-prof-chip-selected p25a-prof-chip-anim"
                    >
                      <Check size={14} aria-hidden="true" />
                      {skill.name}
                    </span>
                  ))}
                  {selectedSkills.length === 0 && (
                    <div
                      style={{
                        width: '100%',
                        padding: '24px 16px',
                        borderRadius: 12,
                        border: '1px dashed #cad7c5',
                        textAlign: 'center',
                        color: '#56685a',
                        fontSize: '0.875rem',
                      }}
                    >
                      Chưa chọn kỹ năng nào. Nhấn <strong>Chỉnh sửa hồ sơ</strong> để bổ sung kỹ năng.
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  {/* Selected tray */}
                  <div className="p25a-prof-skill-tray">
                    <div className="p25a-prof-skill-tray-head">
                      <h4 className="p25a-prof-skill-tray-title">
                        Kỹ năng đã chọn ({selectedSkills.length})
                      </h4>
                      {selectedSkills.length > 0 && (
                        <span className="p25a-prof-hint">Nhấp vào thẻ để bỏ chọn</span>
                      )}
                    </div>
                    <div className="p25a-prof-skill-chips">
                      {selectedSkills.map((skill) => (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => toggleSkill(skill.id)}
                          aria-label={`Bỏ chọn ${skill.name}`}
                          className="p25a-prof-chip p25a-prof-chip-selected p25a-prof-chip-anim"
                        >
                          <Check size={13} aria-hidden="true" />
                          <span>{skill.name}</span>
                          <X size={13} aria-hidden="true" style={{ opacity: 0.8 }} />
                        </button>
                      ))}
                      {selectedSkills.length === 0 && (
                        <p className="p25a-prof-hint" style={{ margin: 0 }}>
                          Bạn chưa chọn kỹ năng nào bên dưới.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Semantic search landmark */}
                  <search className="p25a-prof-search-wrap">
                    <label htmlFor={skillSearchId} className="sr-only">
                      Tìm kiếm kỹ năng
                    </label>
                    <Search
                      size={17}
                      className="p25a-prof-search-icon"
                      aria-hidden="true"
                    />
                    <input
                      id={skillSearchId}
                      type="search"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={skillSearch}
                      onChange={(e) => setSkillSearch(e.target.value)}
                      placeholder="Tìm Java, React, SEO, Figma, Excel..."
                      className="p25a-prof-input p25a-prof-search-input"
                    />
                    {skillSearch && (
                      <button
                        type="button"
                        onClick={() => setSkillSearch('')}
                        aria-label="Xóa từ khóa tìm kiếm"
                        className="p25a-prof-search-clear"
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    )}
                  </search>

                  {/* Category filter pills */}
                  <div className="p25a-prof-cats" role="group" aria-label="Lọc theo nhóm ngành">
                    {SKILL_CATEGORIES.map((category) => {
                      const isActive = activeSkillCategory === category.value
                      return (
                        <button
                          key={category.value}
                          type="button"
                          onClick={() => setActiveSkillCategory(category.value)}
                          aria-pressed={isActive}
                          className="p25a-prof-cat-pill"
                        >
                          {category.label}
                        </button>
                      )
                    })}
                  </div>

                  {/* Filtered skills list */}
                  <div style={{ borderTop: '1px solid #edf2ea', paddingTop: 14 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 12,
                      }}
                    >
                      <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700 }}>
                        {activeSkillCategoryLabel}
                      </h4>
                      <span className="p25a-prof-hint">{filteredSkills.length} kỹ năng</span>
                    </div>

                    <div className="p25a-prof-skill-chips">
                      {filteredSkills.map((skill) => {
                        const isSelected = selectedSkillIds.includes(skill.id)
                        return (
                          <button
                            key={skill.id}
                            type="button"
                            onClick={() => toggleSkill(skill.id)}
                            aria-pressed={isSelected}
                            className={`p25a-prof-chip ${
                              isSelected ? 'p25a-prof-chip-selected' : 'p25a-prof-chip-idle'
                            }`}
                          >
                            {isSelected && <Check size={13} aria-hidden="true" />}
                            {skill.name}
                          </button>
                        )
                      })}
                      {filteredSkills.length === 0 && (
                        <div
                          style={{
                            width: '100%',
                            padding: '20px 16px',
                            borderRadius: 12,
                            border: '1px dashed #cbd7c6',
                            textAlign: 'center',
                            fontSize: '0.875rem',
                            color: '#56685a',
                          }}
                        >
                          Không tìm thấy kỹ năng phù hợp. Hãy thử từ khóa hoặc nhóm ngành khác.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Sticky bottom save bar in edit mode */}
            {isEditing && (
              <div className="p25a-prof-sticky-bar p25a-prof-enter" role="region" aria-label="Thanh lưu thay đổi">
                <span style={{ fontSize: '0.8125rem', color: '#cfe0d1' }}>
                  Sẵn sàng cập nhật hồ sơ của bạn
                </span>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={saving}
                    className="p25a-prof-btn-ghost"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="p25a-prof-btn-primary"
                  >
                    <Save size={15} aria-hidden="true" />
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}
