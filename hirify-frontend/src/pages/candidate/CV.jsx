import { CheckCircle, FileText, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'

export default function CandidateCV() {
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [isDefault, setIsDefault] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchResumes()
  }, [])

  async function fetchResumes() {
    try {
      setLoading(true)
      const data = await candidateApi.getResumes()
      setResumes(Array.isArray(data) ? data : [])
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể tải danh sách CV.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!title.trim() || !file) {
      setMessage({ type: 'error', text: 'Vui lòng điền tiêu đề và chọn file PDF.' })
      return
    }

    try {
      setUploading(true)
      setMessage({ type: '', text: '' })
      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('isDefault', isDefault)
      formData.append('file', file)

      await candidateApi.uploadResume(formData)
      setMessage({ type: 'success', text: 'Tải CV lên thành công!' })
      setTitle('')
      setFile(null)
      setIsDefault(false)
      fetchResumes()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể tải CV lên.',
      })
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa CV này?')) return
    try {
      await candidateApi.deleteResume(id)
      setMessage({ type: 'success', text: 'Đã xóa CV thành công.' })
      fetchResumes()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể xóa CV.',
      })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hồ sơ ứng viên"
        title="Quản lý CV"
        description="Tải lên và quản lý danh sách CV cá nhân để ứng tuyển công việc."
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

      {/* Form Upload CV */}
      <form onSubmit={handleUpload} className="card space-y-4 p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold text-ink">
          <Upload size={18} className="text-jade-700" /> Tải lên CV mới (Định dạng PDF)
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Tiêu đề CV *</label>
            <input
              type="text"
              className="input"
              placeholder="Ví dụ: CV Java Developer - 2026"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Tệp CV (PDF, tối đa 5MB) *</label>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setFile(e.target.files[0] || null)}
              className="input py-3"
              required
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isDefault"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-jade-700 focus:ring-jade-500"
          />
          <label htmlFor="isDefault" className="text-sm font-medium text-slate-700">
            Đặt làm CV mặc định
          </label>
        </div>
        <button type="submit" disabled={uploading} className="btn-primary">
          {uploading ? 'Đang tải lên...' : 'Tải lên CV'}
        </button>
      </form>

      {/* Danh sách CV */}
      <div className="card p-6">
        <h3 className="mb-4 text-lg font-bold text-ink">Danh sách CV của bạn</h3>
        {loading ? (
          <div className="py-6 text-center text-slate-500">Đang tải danh sách CV...</div>
        ) : resumes.length === 0 ? (
          <div className="py-6 text-center text-slate-500">
            Bạn chưa tải lên CV nào. Hãy tải lên CV đầu tiên để bắt đầu ứng tuyển!
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {resumes.map((resume) => (
              <div
                key={resume.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-jade-100 text-jade-800">
                    <FileText size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate font-semibold text-ink">
                      {resume.title}
                      {resume.isDefault && (
                        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle size={12} className="mr-1" /> Mặc định
                        </span>
                      )}
                    </p>
                    <a
                      href={resume.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-xs text-jade-700 hover:underline"
                    >
                      {resume.originalFileName || 'Xem tệp PDF'}
                    </a>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(resume.id)}
                  className="rounded-lg p-2 text-rose-600 transition-colors hover:bg-rose-50"
                  title="Xóa CV"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}