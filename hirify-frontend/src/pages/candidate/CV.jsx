
import { CheckCircle, FileText, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import candidateApi from '../../services/candidateApi'
import { openResumePdf } from '../../services/resumeFileService'

export default function CandidateCV() {
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [isDefault, setIsDefault] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [viewingId, setViewingId] = useState(null)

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

    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
      setMessage({ type: 'error', text: 'Chỉ chấp nhận tệp PDF.' })
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Dung lượng CV không được vượt quá 5MB.' })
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
      e.currentTarget?.reset()

      await fetchResumes()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể tải CV lên.',
      })
    } finally {
      setUploading(false)
    }
  }

  const handleViewCV = async (resume) => {
    try {
      setViewingId(resume.id)
      setMessage({ type: '', text: '' })
      await openResumePdf(resume.fileUrl)
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || err.message || 'Không thể mở CV.',
      })
    } finally {
      setViewingId(null)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa CV này?')) return

    try {
      setMessage({ type: '', text: '' })
      await candidateApi.deleteResume(id)
      setMessage({ type: 'success', text: 'Đã xóa CV thành công.' })
      await fetchResumes()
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
          role="alert"
          className={`rounded-xl border p-4 text-base font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Tải lên CV */}
      <form onSubmit={handleUpload} className="card space-y-4 p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold text-ink">
          <Upload size={18} className="text-jade-700" />
          Tải lên CV mới (Định dạng PDF)
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="resume-title" className="label">
              Tiêu đề CV *
            </label>
            <input
              id="resume-title"
              type="text"
              className="input"
              placeholder="Ví dụ: CV Java Developer - 2026"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="resume-file" className="label">
              Tệp CV (PDF, tối đa 5MB) *
            </label>
            <input
              id="resume-file"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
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
        <h3 className="mb-4 text-lg font-bold text-ink">
          Danh sách CV của bạn
        </h3>

        {loading ? (
          <div className="py-6 text-center text-slate-500">
            Đang tải danh sách CV...
          </div>
        ) : resumes.length === 0 ? (
          <div className="py-6 text-center text-slate-500">
            Bạn chưa tải lên CV nào. Hãy tải lên CV đầu tiên để bắt đầu ứng tuyển!
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {resumes.map((resume) => (
              <div
                key={resume.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-jade-100 text-jade-800">
                    <FileText size={20} />
                  </div>

                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-semibold text-ink">
                      <span className="truncate">{resume.title}</span>

                      {resume.isDefault && (
                        <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle size={12} className="mr-1" />
                          Mặc định
                        </span>
                      )}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleViewCV(resume)}
                      disabled={!resume.fileUrl || viewingId === resume.id}
                      className="block max-w-full truncate text-left text-xs text-jade-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                      title={resume.originalFileName || 'Xem CV'}
                    >
                      {viewingId === resume.id
                        ? 'Đang mở CV...'
                        : resume.fileUrl
                          ? resume.originalFileName || 'Xem tệp PDF'
                          : 'Chưa có tệp PDF'}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(resume.id)}
                  className="shrink-0 rounded-lg p-2 text-rose-600 transition-colors hover:bg-rose-50"
                  title="Xóa CV"
                  aria-label={`Xóa CV ${resume.title}`}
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
