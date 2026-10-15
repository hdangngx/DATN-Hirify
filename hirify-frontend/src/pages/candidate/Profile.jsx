import { CheckCircle2, MapPin, Save, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'
import { getProfileCompletion } from '../../utils/candidateData'

const emptyForm = {
  phoneNumber: '',
  location: '',
  headline: '',
  summary: '',
  experienceYears: '',
  resumeUrl: '',
  portfolioUrl: '',
  skillIds: [],
}

export default function CandidateProfile() {
  const [profile, setProfile] = useState(null)
  const [skills, setSkills] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      setError('')
      const [profileData, skillData] = await Promise.all([
        candidateApi.getProfile(),
        candidateApi.getSkills(),
      ])

      setProfile(profileData)
      setSkills(Array.isArray(skillData) ? skillData : [])
      setForm({
        phoneNumber: profileData?.phoneNumber || '',
        location: profileData?.location || '',
        headline: profileData?.headline || '',
        summary: profileData?.summary || '',
        experienceYears: profileData?.experienceYears ?? '',
        resumeUrl: profileData?.resumeUrl || '',
        portfolioUrl: profileData?.portfolioUrl || '',
        skillIds: (profileData?.skills || []).map((skill) => skill.id),
      })
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể tải hồ sơ ứng viên.')
    } finally {
      setLoading(false)
    }
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function toggleSkill(id) {
    setForm((current) => ({
      ...current,
      skillIds: current.skillIds.includes(id)
        ? current.skillIds.filter((item) => item !== id)
        : [...current.skillIds, id],
    }))
  }

  async function save() {
    try {
      setSaving(true)
      setError('')
      setMessage('')
      const updated = await candidateApi.updateProfile({
        phoneNumber: form.phoneNumber.trim() || null,
        location: form.location.trim() || null,
        headline: form.headline.trim() || null,
        summary: form.summary.trim() || null,
        experienceYears:
          form.experienceYears === '' ? null : Number(form.experienceYears),
        resumeUrl: form.resumeUrl.trim() || null,
        portfolioUrl: form.portfolioUrl.trim() || null,
        skillIds: form.skillIds,
      })
      setProfile(updated)
      setMessage('Đã lưu hồ sơ.')
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể lưu hồ sơ.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="card p-8 text-muted">Đang tải hồ sơ...</div>

  const completion = getProfileCompletion(profile)

  return (
    <div>
      <PageHeader
        eyebrow="Hồ sơ cá nhân"
        title="Thông tin ứng viên"
        description="Dữ liệu này được lấy trực tiếp từ tài khoản và hồ sơ ứng viên của bạn."
        action={
          <button className="btn-primary" onClick={save} disabled={saving}>
            <Save size={17} /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        }
      />

      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
      {message && <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-700">{message}</div>}

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <aside className="card h-fit p-6">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-xl bg-jade-400 text-2xl font-semibold text-white">
            {(profile?.fullName || 'U').split(' ').filter(Boolean).map((x) => x[0]).slice(-2).join('').toUpperCase()}
          </div>
          <h2 className="mt-4 text-center text-xl font-semibold">{profile?.fullName || 'Ứng viên'}</h2>
          <p className="mt-1 text-center text-base text-slate-500">{form.headline || 'Chưa cập nhật vị trí mong muốn'}</p>

          <div className="mt-5 rounded-xl bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-base font-bold text-emerald-700">
              <CheckCircle2 size={17} /> Hồ sơ hoàn thiện {completion}%
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-emerald-100">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${completion}%` }} />
            </div>
          </div>

          <div className="mt-5 space-y-3 text-base text-slate-600">
            <p className="flex items-center gap-2"><MapPin size={16} /> {form.location || 'Chưa cập nhật địa điểm'}</p>
            <p className="flex items-center gap-2"><UserRound size={16} /> {profile?.email}</p>
          </div>
        </aside>

        <main className="space-y-6">
          <section className="card p-6">
            <h2 className="text-lg font-semibold">Thông tin cơ bản</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field label="Họ và tên" value={profile?.fullName || ''} readOnly />
              <Field label="Email" value={profile?.email || ''} readOnly />
              <Field label="Số điện thoại" name="phoneNumber" value={form.phoneNumber} onChange={handleChange} />
              <Field label="Địa điểm" name="location" value={form.location} onChange={handleChange} />
              <Field label="Vị trí / tiêu đề nghề nghiệp" name="headline" value={form.headline} onChange={handleChange} />
              <Field label="Số năm kinh nghiệm" type="number" min="0" name="experienceYears" value={form.experienceYears} onChange={handleChange} />
              <Field label="URL CV chính" name="resumeUrl" value={form.resumeUrl} onChange={handleChange} />
              <Field label="Portfolio URL" name="portfolioUrl" value={form.portfolioUrl} onChange={handleChange} />
              <div className="sm:col-span-2">
                <label className="label">Giới thiệu bản thân</label>
                <textarea className="input min-h-32 resize-y" name="summary" value={form.summary} onChange={handleChange} />
              </div>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="text-lg font-semibold">Kỹ năng</h2>
            <p className="mt-1 text-sm text-muted">Chọn từ danh sách kỹ năng đang có trong hệ thống.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {skills.map((skill) => {
                const active = form.skillIds.includes(skill.id)
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkill(skill.id)}
                    className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${active ? 'border-jade-300 bg-jade-50 text-jade-800' : 'border-slate-200 bg-white text-slate-600'}`}
                  >
                    {skill.name}
                  </button>
                )
              })}
              {skills.length === 0 && <p className="text-muted">Chưa có kỹ năng trong hệ thống.</p>}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

function Field({ label, readOnly = false, ...props }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" readOnly={readOnly} {...props} />
    </div>
  )
}
