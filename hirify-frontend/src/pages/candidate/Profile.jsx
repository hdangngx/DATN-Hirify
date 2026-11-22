import { Check, Edit3, Globe, Mail, MapPin, Phone, Save, Search, User } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'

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

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      setLoading(true)
      const [profileData, skillsData] = await Promise.all([
        candidateApi.getProfile(),
        candidateApi.getSkills(),
      ])

      if (profileData) {
        setProfile(profileData)
        setFullName(profileData.fullName || '')
        setHeadline(profileData.headline || '')
        setDesiredPosition(profileData.desiredPosition || '')
        setSummary(profileData.summary || '')
        setExperienceYears(profileData.experienceYears ?? '')
        setLocation(profileData.location || '')
        setPhoneNumber(profileData.phoneNumber || '')
        setPortfolioUrl(profileData.portfolioUrl || '')
        setSelectedSkillIds(profileData.skills ? profileData.skills.map((s) => s.id) : [])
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

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setMessage({ type: '', text: '' })
      const requestData = {
        fullName,
        headline,
        desiredPosition: desiredPosition || profile?.desiredPosition,
        summary,
        experienceYears: experienceYears !== '' ? Number(experienceYears) : null,
        location,
        phoneNumber,
        portfolioUrl,
        skillIds: selectedSkillIds,
      }
      const updatedProfile = await candidateApi.updateProfile(requestData)
      if (updatedProfile) {
        setProfile(updatedProfile)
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
    return <div className="card p-8 text-center text-slate-500">Đang tải hồ sơ cá nhân...</div>
  }

  return (
    <div className="workspace-page space-y-6">
      <PageHeader
        eyebrow="Hồ sơ ứng viên"
        title="Thông tin cá nhân"
        description="Cập nhật thông tin liên hệ, kinh nghiệm và kỹ năng hiển thị với nhà tuyển dụng."
        action={
          !isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Edit3 size={18} /> Chỉnh sửa hồ sơ
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary flex items-center gap-2"
            >
              <Save size={18} /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          )
        }
      />

      {message.text && (
        <div
          className={`rounded-xl border p-4 text-base font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSave} className="workspace-profile-grid grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Cột trái: Thông tin tổng quan */}
        <div className="space-y-6 lg:col-span-1">
          <div className="workspace-profile-card card p-6 space-y-4">
            <div className="flex flex-col items-center text-center">
              <div className="grid h-24 w-24 place-items-center rounded-full bg-jade-100 text-3xl font-bold text-jade-800">
                {fullName ? fullName.charAt(0).toUpperCase() : <User size={40} />}
              </div>
              {!isEditing ? (
                <>
                  <h2 className="mt-4 text-xl font-bold text-ink">{fullName || 'Chưa đặt tên'}</h2>
                  <p className="text-sm font-medium text-jade-700">{headline || 'Chưa cập nhật tiêu đề'}</p>
                </>
              ) : (
                <div className="mt-4 w-full space-y-3">
                  <div>
                    <label className="label text-left">Họ và tên</label>
                    <input
                      className="input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nhập họ và tên..."
                    />
                  </div>
                  <div>
                    <label className="label text-left">Tiêu đề nghề nghiệp</label>
                    <input
                      className="input"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="Ví dụ: Senior Java Backend Developer"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3 text-sm text-slate-600">
              <div className="flex items-center gap-2.5">
                <Mail size={16} className="text-slate-400 shrink-0" />
                <span className="truncate">{profile?.email}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone size={16} className="text-slate-400 shrink-0" />
                {!isEditing ? (
                  <span>{phoneNumber || 'Chưa cập nhật SĐT'}</span>
                ) : (
                  <input
                    className="input py-1.5 px-3 text-xs"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Số điện thoại"
                  />
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin size={16} className="text-slate-400 shrink-0" />
                {!isEditing ? (
                  <span>{location || 'Chưa cập nhật địa điểm'}</span>
                ) : (
                  <input
                    className="input py-1.5 px-3 text-xs"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Địa điểm (VD: Hà Nội)"
                  />
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <Globe size={16} className="text-slate-400 shrink-0" />
                {!isEditing ? (
                  portfolioUrl ? (
                    <a
                      href={portfolioUrl.startsWith('http') ? portfolioUrl : `https://${portfolioUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-jade-700 hover:underline truncate"
                    >
                      {portfolioUrl}
                    </a>
                  ) : (
                    <span>Chưa cập nhật Portfolio</span>
                  )
                ) : (
                  <input
                    className="input py-1.5 px-3 text-xs"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="URL Portfolio / GitHub"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Cột phải: Chi tiết kinh nghiệm, Giới thiệu & Kỹ năng */}
        <div className="space-y-6 lg:col-span-2">
          {/* Số năm kinh nghiệm & Giới thiệu */}
          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-ink">Giới thiệu bản thân</h3>
            <div>
              <label className="label">Số năm kinh nghiệm</label>
              {!isEditing ? (
                <p className="text-base text-slate-700">
                  {experienceYears != null && experienceYears !== ''
                    ? `${experienceYears} năm kinh nghiệm`
                    : 'Chưa cập nhật'}
                </p>
              ) : (
                <input
                  type="number"
                  min="0"
                  max="50"
                  className="input"
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  placeholder="Nhập số năm kinh nghiệm..."
                />
              )}
            </div>

            <div>
              <label className="label">Vị trí mong muốn</label>
              {!isEditing ? (
                <p className="text-base text-slate-700">
                  {desiredPosition || 'Chưa cập nhật'}
                </p>
              ) : (
                <input
                  type="text"
                  className="input"
                  value={desiredPosition}
                  onChange={(e) => setDesiredPosition(e.target.value)}
                  placeholder="Ví dụ: Backend Developer, Tech Lead..."
                />
              )}
            </div>

            <div>
              <label className="label">Tóm tắt tiểu sử / Tóm tắt hồ sơ</label>
              {!isEditing ? (
                <p className="whitespace-pre-line text-base leading-relaxed text-slate-600">
                  {summary || 'Chưa có thông tin giới thiệu bản thân.'}
                </p>
              ) : (
                <textarea
                  rows={5}
                  className="input"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Mô tả ngắn gọn về bản thân, định hướng nghề nghiệp và thế mạnh của bạn..."
                />
              )}
            </div>
          </div>

          {/* Kỹ năng chuyên môn */}
          <div className="card p-6 space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-ink">Kỹ năng chuyên môn</h3>
                <span className="text-sm font-semibold text-slate-500">
                  {selectedSkillIds.length} kỹ năng đã chọn
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {isEditing
                  ? 'Tìm kiếm hoặc lọc theo nhóm ngành để chọn kỹ năng nhanh hơn.'
                  : 'Danh sách kỹ năng chuyên môn của bạn.'}
              </p>
            </div>

            {!isEditing ? (
              <div className="flex flex-wrap gap-2">
                {selectedSkills.map((skill) => (
                  <span
                    key={skill.id}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-jade-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm"
                  >
                    <Check size={14} />
                    {skill.name}
                  </span>
                ))}
                {selectedSkills.length === 0 && (
                  <p className="text-sm text-slate-500">Chưa chọn kỹ năng nào.</p>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <div className="rounded-2xl border border-jade-100 bg-jade-50/60 p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h4 className="text-sm font-bold text-ink">
                      Kỹ năng đã chọn ({selectedSkills.length})
                    </h4>
                    {selectedSkills.length > 0 && (
                      <span className="text-xs text-slate-500">Nhấp để bỏ chọn</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedSkills.map((skill) => (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => toggleSkill(skill.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-jade-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-jade-800"
                      >
                        <Check size={14} />
                        {skill.name}
                      </button>
                    ))}
                    {selectedSkills.length === 0 && (
                      <p className="text-sm text-slate-500">Bạn chưa chọn kỹ năng nào.</p>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <Search
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Tìm Java, SEO, Figma, Excel..."
                    className="input pl-11"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {SKILL_CATEGORIES.map((category) => {
                    const isActive = activeSkillCategory === category.value
                    return (
                      <button
                        key={category.value}
                        type="button"
                        onClick={() => setActiveSkillCategory(category.value)}
                        aria-pressed={isActive}
                        className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                          isActive
                            ? 'border-jade-700 bg-jade-700 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-jade-300 hover:text-jade-800'
                        }`}
                      >
                        {category.label}
                      </button>
                    )
                  })}
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-ink">{activeSkillCategoryLabel}</h4>
                    <span className="text-xs font-medium text-slate-500">
                      {filteredSkills.length} kỹ năng
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {filteredSkills.map((skill) => {
                      const isSelected = selectedSkillIds.includes(skill.id)
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => toggleSkill(skill.id)}
                          aria-pressed={isSelected}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                            isSelected
                              ? 'bg-jade-700 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {isSelected && <Check size={14} />}
                          {skill.name}
                        </button>
                      )
                    })}
                    {filteredSkills.length === 0 && (
                      <div className="w-full rounded-xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-500">
                        Không tìm thấy kỹ năng phù hợp. Hãy thử từ khóa hoặc nhóm ngành khác.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}