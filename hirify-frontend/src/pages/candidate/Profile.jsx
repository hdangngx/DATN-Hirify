import { Check, Edit3, Globe, Mail, MapPin, Phone, Save, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'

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
  const [summary, setSummary] = useState('')
  const [experienceYears, setExperienceYears] = useState('')
  const [location, setLocation] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [portfolioUrl, setPortfolioUrl] = useState('')
  const [selectedSkillIds, setSelectedSkillIds] = useState([])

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
        setSummary(profileData.summary || '')
        setExperienceYears(profileData.experienceYears ?? '')
        setLocation(profileData.location || '')
        setPhoneNumber(profileData.phoneNumber || '')
        setPortfolioUrl(profileData.portfolioUrl || '')
        setSelectedSkillIds(profileData.skills ? profileData.skills.map((s) => s.id) : [])
      }

      setSkills(skillsData || [])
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

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setMessage({ type: '', text: '' })

      const requestData = {
        fullName,
        headline,
        summary,
        experienceYears: experienceYears !== '' ? Number(experienceYears) : null,
        location,
        phoneNumber,
        portfolioUrl,
        skillIds: selectedSkillIds,
      }

      const updatedProfile = await candidateApi.updateProfile(requestData)
      setProfile(updatedProfile)
      setIsEditing(false)
      setMessage({ type: 'success', text: 'Cập nhật hồ sơ cá nhân thành công!' })
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể cập nhật hồ sơ.',
      })
    } finally {      setSaving(false)
    }
  }

  if (loading) {
    return <div className="card p-8 text-center text-slate-500">Đang tải hồ sơ cá nhân...</div>
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hồ sơ ứng viên"
        title="Thông tin cá nhân"
        description="Quản lý thông tin profile, giới thiệu bản thân và kỹ năng hiển thị với Nhà tuyển dụng."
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

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-3">
        {/* Cột trái: Thông tin tổng quan */}
        <div className="space-y-6 lg:col-span-1">
          <div className="card p-6 space-y-4">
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
                      href={portfolioUrl}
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
                  {experienceYears != null ? `${experienceYears} năm kinh nghiệm` : 'Chưa cập nhật'}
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
          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-ink">Kỹ năng chuyên môn</h3>
            <p className="text-sm text-slate-500">
              {isEditing
                ? 'Nhấp chọn các kỹ năng hệ thống bên dưới để thêm vào hồ sơ của bạn.'
                : 'Danh sách kỹ năng chuyên môn của bạn.'}
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              {skills.map((skill) => {
                const isSelected = selectedSkillIds.includes(skill.id)
                if (!isEditing && !isSelected) return null

                return (
                  <button
                    key={skill.id}
                    type="button"
                    disabled={!isEditing}
                    onClick={() => toggleSkill(skill.id)}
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

              {!isEditing && selectedSkillIds.length === 0 && (
                <p className="text-sm text-slate-500">Chưa chọn kỹ năng nào.</p>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}