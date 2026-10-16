import { Briefcase, CheckCircle2, Globe, Mail, MapPin, Phone, Plus, User, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'

export default function CandidateProfile() {
  const [profile, setProfile] = useState(null)
  const [skillsList, setSkillsList] = useState([])
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  // Form state
  const [formData, setFormData] = useState({
    fullName: '',
    headline: '',
    summary: '',
    experienceYears: 0,
    location: '',
    phoneNumber: '',
    portfolioUrl: '',
    skillIds: [],
  })

  useEffect(() => {
    fetchProfileAndSkills()
  }, [])

  async function fetchProfileAndSkills() {
    try {
      setLoading(true)
      const [profileRes, skillsRes] = await Promise.all([
        candidateApi.getProfile(),
        candidateApi.getAllSkills(),
      ])

      const data = profileRes
      setProfile(data)
      setSkillsList(skillsRes || [])

      setFormData({
        fullName: data.fullName || '',
        headline: data.headline || '',
        summary: data.summary || '',
        experienceYears: data.experienceYears ?? 0,
        location: data.location || '',
        phoneNumber: data.phoneNumber || '',
        portfolioUrl: data.portfolioUrl || '',
        skillIds: data.skills ? data.skills.map((s) => s.id) : [],
      })
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể tải thông tin hồ sơ từ server.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSkillToggle = (skillId) => {
    setFormData((prev) => {
      const exists = prev.skillIds.includes(skillId)
      return {
        ...prev,
        skillIds: exists
          ? prev.skillIds.filter((id) => id !== skillId)
          : [...prev.skillIds, skillId],
      }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      setMessage({ type: '', text: '' })

      const updated = await candidateApi.updateProfile(formData)
      setProfile(updated)
      setIsEditing(false)
      setMessage({ type: 'success', text: 'Cập nhật hồ sơ thành công vào cơ sở dữ liệu!' })
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Lỗi khi cập nhật hồ sơ.',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="card p-8 text-center text-slate-500">
        Đang tải hồ sơ từ máy chủ...
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow="Thông tin cá nhân"
        title="Hồ sơ ứng viên"
        description="Quản lý thông tin cá nhân, kỹ năng và kinh nghiệm làm việc thực tế được đồng bộ với hệ thống Backend."
        action={
          !isEditing && (
            <button className="btn-primary" onClick={() => setIsEditing(true)}>
              Chỉnh sửa hồ sơ
            </button>
          )
        }
      />

      {message.text && (
        <div
          className={`mb-6 rounded-xl border p-4 text-base font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      {isEditing ? (
        <form onSubmit={handleSubmit} className="card p-6 space-y-6">
          <h2 className="text-xl font-bold text-ink border-b pb-3">Chỉnh sửa hồ sơ</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label">Họ và tên</label>
              <input
                className="input"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Nhập họ và tên"
                required
              />
            </div>
            <div>
              <label className="label">Chức danh / Tiêu đề nghề nghiệp</label>
              <input
                className="input"
                value={formData.headline}
                onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
                placeholder="Ví dụ: Java Backend Developer"
              />
            </div>
            <div>
              <label className="label">Số điện thoại</label>
              <input
                className="input"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                placeholder="0912345678"
              />
            </div>
            <div>
              <label className="label">Địa điểm làm việc</label>
              <input
                className="input"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Hà Nội, TP.HCM..."
              />
            </div>
            <div>
              <label className="label">Số năm kinh nghiệm</label>
              <input
                type="number"
                min="0"
                className="input"
                value={formData.experienceYears}
                onChange={(e) =>
                  setFormData({ ...formData, experienceYears: parseInt(e.target.value) || 0 })
                }
              />
            </div>
            <div>
              <label className="label">Liên kết Portfolio / GitHub</label>
              <input
                className="input"
                value={formData.portfolioUrl}
                onChange={(e) => setFormData({ ...formData, portfolioUrl: e.target.value })}
                placeholder="https://github.com/username"
              />
            </div>
          </div>

          <div>
            <label className="label">Giới thiệu bản thân (Summary)</label>
            <textarea
              rows={4}
              className="input resize-none"
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              placeholder="Tóm tắt kinh nghiệm, mục tiêu nghề nghiệp..."
            />
          </div>

          <div>
            <label className="label mb-3">Kỹ năng chuyên môn (Chọn từ hệ thống)</label>
            <div className="flex flex-wrap gap-2.5">
              {skillsList.map((skill) => {
                const selected = formData.skillIds.includes(skill.id)
                return (
                  <button
                    type="button"
                    key={skill.id}
                    onClick={() => handleSkillToggle(skill.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                      selected
                        ? 'bg-jade-700 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {skill.name}
                    {selected ? <X size={14} /> : <Plus size={14} />}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t pt-5">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setIsEditing(false)}
              disabled={saving}
            >
              Hủy
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            <section className="card p-6">
              <div className="flex items-start gap-5">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-jade-100 text-2xl font-bold text-jade-800">
                  {profile?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-ink">{profile?.fullName}</h2>
                  <p className="mt-1 text-lg font-medium text-jade-700">
                    {profile?.headline || 'Chưa cập nhật tiêu đề nghề nghiệp'}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-4 text-base text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Mail size={16} /> {profile?.email}
                    </span>
                    {profile?.phoneNumber && (
                      <span className="flex items-center gap-1.5">
                        <Phone size={16} /> {profile.phoneNumber}
                      </span>
                    )}
                    {profile?.location && (
                      <span className="flex items-center gap-1.5">
                        <MapPin size={16} /> {profile.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="card p-6">
              <h3 className="text-lg font-bold text-ink mb-3">Giới thiệu bản thân</h3>
              <p className="text-base leading-7 text-slate-600 whitespace-pre-line">
                {profile?.summary || 'Chưa có thông tin giới thiệu.'}
              </p>
            </section>

            <section className="card p-6">
              <h3 className="text-lg font-bold text-ink mb-4">Kỹ năng đã xác nhận</h3>
              <div className="flex flex-wrap gap-2">
                {profile?.skills && profile.skills.length > 0 ? (
                  profile.skills.map((skill) => (
                    <span
                      key={skill.id}
                      className="rounded-lg bg-jade-50 border border-jade-200 px-3.5 py-2 text-sm font-semibold text-jade-800"
                    >
                      {skill.name}
                    </span>
                  ))
                ) : (
                  <p className="text-slate-500">Chưa chọn kỹ năng nào.</p>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <div className="card p-5">
              <h3 className="text-lg font-bold text-ink mb-4">Thông tin bổ sung</h3>
              <div className="space-y-4 text-base">
                <div>
                  <p className="text-slate-500 text-sm">Kinh nghiệm</p>
                  <p className="font-semibold text-ink">
                    {profile?.experienceYears != null
                      ? `${profile.experienceYears} năm`
                      : 'Chưa cập nhật'}
                  </p>
                </div>
                {profile?.portfolioUrl && (
                  <div>
                    <p className="text-slate-500 text-sm">Portfolio / Website</p>
                    <a
                      href={profile.portfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-jade-700 hover:underline truncate block"
                    >
                      {profile.portfolioUrl}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}