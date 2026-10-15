import { CheckCircle2, ExternalLink, FileText, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'
import { getProfileCompletion } from '../../utils/candidateData'

const emptyForm = { title: '', fileUrl: '', isDefault: false }

export default function CandidateCV() {
  const [resumes, setResumes] = useState([])
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      setLoading(true)
      setError('')
      const [resumeData, profileData] = await Promise.all([
        candidateApi.getResumes(),
        candidateApi.getProfile(),
      ])
      setResumes(Array.isArray(resumeData) ? resumeData : [])
      setProfile(profileData)
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể tải danh sách CV.')
    } finally {
      setLoading(false)
    }
  }

  async function createResume(event) {
    event.preventDefault()
    try {
      setSaving(true)
      setError('')
      await candidateApi.createResume({
        title: form.title.trim(),
        fileUrl: form.fileUrl.trim(),
        isDefault: form.isDefault,
      })
      setForm(emptyForm)
      setShowForm(false)
      await loadData()
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể thêm CV.')
    } finally {
      setSaving(false)
    }
  }

  async function setDefault(resume) {
    try {
      setError('')
      await Promise.all(
        resumes
          .filter((item) => item.id !== resume.id && item.isDefault)
          .map((item) =>
            candidateApi.updateResume(item.id, {
              title: item.title,
              fileUrl: item.fileUrl,
              isDefault: false,
            }),
          ),
      )
      await candidateApi.updateResume(resume.id, {
        title: resume.title,
        fileUrl: resume.fileUrl,
        isDefault: true,
      })
      await loadData()
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể đặt CV mặc định.')
    }
  }

  async function removeResume(id) {
    if (!window.confirm('Xóa CV này?')) return
    try {
      setError('')
      await candidateApi.deleteResume(id)
      await loadData()
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể xóa CV.')
    }
  }

  const completion = getProfileCompletion(profile)

  return (
    <div>
      <PageHeader
        eyebrow="Hồ sơ ứng tuyển"
        title="CV của tôi"
        description="Danh sách CV được lấy trực tiếp từ hồ sơ ứng viên trong hệ thống."
        action={
          <button className="btn-primary" onClick={() => setShowForm((value) => !value)}>
            <Plus size={17} /> Thêm CV
          </button>
        }
      />

      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}

      {showForm && (
        <form onSubmit={createResume} className="card mb-6 grid gap-5 p-6">
          <div>
            <label className="label">Tên CV</label>
            <input
              className="input"
              required
              value={form.title}
              onChange={(e) => setForm((current) => ({ ...current, title: e.target.value }))}
              placeholder="Ví dụ: CV Frontend 2026"
            />
          </div>
          <div>
            <label className="label">Đường dẫn file CV</label>
            <input
              className="input"
              required
              type="url"
              value={form.fileUrl}
              onChange={(e) => setForm((current) => ({ ...current, fileUrl: e.target.value }))}
              placeholder="https://..."
            />
            <p className="mt-2 text-sm text-muted">Backend hiện lưu URL CV; chưa có API upload file trực tiếp.</p>
          </div>
          <label className="flex items-center gap-3 text-base text-muted">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((current) => ({ ...current, isDefault: e.target.checked }))}
            />
            Đặt làm CV mặc định
          </label>
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Hủy</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu CV'}</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card p-8 text-muted">Đang tải CV...</div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {resumes.map((resume) => (
            <div key={resume.id} className="card p-5">
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-rose-50 text-rose-600"><FileText size={22} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-bold">{resume.title}</h3>
                    {resume.isDefault && <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">Mặc định</span>}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">Cập nhật {formatDate(resume.updatedAt || resume.createdAt)}</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <a href={resume.fileUrl} target="_blank" rel="noreferrer" className="btn-secondary">
                  <ExternalLink size={16} /> Mở CV
                </a>
                {!resume.isDefault && (
                  <button className="btn-secondary" onClick={() => setDefault(resume)}>
                    <CheckCircle2 size={16} /> Đặt mặc định
                  </button>
                )}
                <button className="btn-secondary text-rose-600" onClick={() => removeResume(resume.id)}>
                  <Trash2 size={16} /> Xóa
                </button>
              </div>
            </div>
          ))}
          {resumes.length === 0 && <div className="card p-10 text-center text-muted lg:col-span-2">Bạn chưa có CV nào.</div>}
        </div>
      )}

      <div className="card mt-6 p-6">
        <h2 className="text-lg font-semibold">Dữ liệu hồ sơ đang dùng để matching</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Metric label="Kỹ năng" value={profile?.skills?.length || 0} />
          <Metric label="Kinh nghiệm" value={profile?.experienceYears == null ? 'Chưa cập nhật' : `${profile.experienceYears} năm`} />
          <Metric label="Độ hoàn thiện" value={`${completion}%`} />
        </div>
      </div>
    </div>
  )
}

function Metric({ label, value }) {
  return <div className="rounded-xl bg-slate-50 p-4"><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-lg font-semibold">{value}</p></div>
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('vi-VN')
}
