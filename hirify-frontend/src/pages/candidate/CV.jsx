import { CheckCircle2, Download, FileText, Plus, Trash2, Upload, Star } from 'lucide-react'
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
    loadResumes()
  }, [])

  async function loadResumes() {      try {
      setLoading(true)
      const data = await candidateApi.getResumes()
      setResumes(Array.isArray(data) ? data : [])
    } catch (err) {
      setMessage({ type: 'error', text: 'Không thể tải danh sách CV từ hệ thống.' })
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) {
      setMessage({ type: 'error', text: 'Vui lòng chọn tệp CV định dạng PDF.' })
      return
    }
    if (!title.trim()) {
      setMessage({ type: 'error', text: 'Vui lòng nhập tiêu đề gợi nhớ cho CV.' })
      return
    }

    try {
      setUploading(true)
      setMessage({ type: '', text: '' })
      await candidateApi.uploadResume(title, file, isDefault)
      setMessage({ type: 'success', text: 'Tải lên CV thành công!' })
      setTitle('')
      setFile(null)
      setIsDefault(false)
      loadResumes()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Có lỗi xảy ra khi tải CV lên server.',
      })
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bản CV này?')) return
    try {
      await candidateApi.deleteResume(id)
      setMessage({ type: 'success', text: 'Đã xóa CV thành công.' })
      loadResumes()
    } catch (err) {
      setMessage({ type: 'error', text: 'Không thể xóa CV này.' })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản lý hồ sơ"
        title="CV của tôi"
        description="Tải lên và quản lý danh sách CV PDF của bạn để sẵn sàng ứng tuyển các cơ hội việc làm."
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

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-ink">Danh sách CV đã tải lên</h2>
          {loading ? (
            <div className="card p-8 text-center text-slate-500">Đang tải danh sách CV...</div>
          ) : resumes.length === 0 ? (
            <div className="card p-8 text-center text-slate-500">
              Bạn chưa có CV nào trên hệ thống. Hãy tải lên CV đầu tiên ở khung bên phải.
            </div>
          ) : (
            resumes.map((cv) => (
              <article key={cv.id} className="card card-hover p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-jade-50 text-jade-700">
                    <FileText size={24} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold truncate text-ink">{cv.title}</h3>
                      {cv.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          <Star size={12} fill="currentColor" /> Mặc định
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {cv.originalFileName || 'Tệp PDF'} • {formatFileSize(cv.fileSize)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={cv.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary px-3 py-2 text-sm flex items-center gap-1.5"
                  >
                    <Download size={16} /> Xem / Tải
                  </a>
                  <button
                    onClick={() => handleDelete(cv.id)}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100"
                    title="Xóa CV"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))
          )}
        </section>

        <aside className="card p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2 text-lg font-bold text-ink">
            <Upload size={20} className="text-jade-700" />
            <h2>Tải lên CV mới</h2>
          </div>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="label">Tiêu đề CV *</label>
              <input
                className="input"
                placeholder="Ví dụ: CV Frontend ReactJS - 2026"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Chọn file PDF (Max 5MB) *</label>
              <input
                type="file"
                accept=".pdf"
                className="input py-2.5"
                onChange={(e) => setFile(e.target.files[0])}
                required
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="isDefault"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-jade-700 focus:ring-jade-500"
              />
              <label htmlFor="isDefault" className="text-sm font-medium text-slate-700">
                Đặt làm CV mặc định khi ứng tuyển
              </label>
            </div>
            <button type="submit" className="btn-primary w-full" disabled={uploading}>
              {uploading ? 'Đang tải lên...' : 'Tải CV lên Server'}
            </button>
          </form>
        </aside>
      </div>
    </div>
  )
}

function formatFileSize(bytes) {
  if (!bytes) return 'N/A'
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}