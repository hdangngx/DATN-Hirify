import { Briefcase, Building2, Calendar, CheckCircle, DollarSign, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import candidateApi from '../../services/candidateApi'
import publicApi from '../../services/publicApi'

export default function PublicJobDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchJobDetail()
  }, [id])

  async function fetchJobDetail() {
    try {
      setLoading(true)
      const data = await publicApi.getJobById(id)
      setJob(data)
    } catch (err) {
      setMessage({ type: 'error', text: 'Không thể tải thông tin chi tiết công việc.' })
    } finally {
      setLoading(false)
    }
  }

  const handleApply = async (e) => {
    e.preventDefault()
    try {
      setApplying(true)
      setMessage({ type: '', text: '' })

      await candidateApi.applyJob({
        jobId: Number(id),
        coverLetter: coverLetter,
      })

      setMessage({
        type: 'success',
        text: 'Ứng tuyển thành công! Nhà tuyển dụng sẽ xem xét hồ sơ của bạn.',
      })
      setCoverLetter('')
    } catch (err) {
      if (err?.response?.status === 401) {
        navigate('/login')
        return
      }
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Có lỗi xảy ra khi gửi ứng tuyển.',
      })
    } finally {
      setApplying(false)
    }
  }

  if (loading) {
    return <div className="card p-8 text-center text-slate-500">Đang tải thông tin chi tiết công việc...</div>
  }

  if (!job) {
    return <div className="card p-8 text-center text-slate-500">Công việc không tồn tại hoặc đã bị ẩn.</div>
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <section className="card p-6">
          <h1 className="text-2xl font-bold text-ink">{job.title}</h1>
          <div className="mt-3 flex flex-wrap gap-4 text-base text-slate-600 border-b pb-4">
            <span className="flex items-center gap-1.5">
              <Building2 size={18} /> {job.company?.name || 'Công ty ẩn tên'}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin size={18} /> {job.location || 'Toàn quốc'}
            </span>
            {(job.salaryMin || job.salaryMax) && (
              <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                <DollarSign size={18} /> {job.salaryMin} - {job.salaryMax} USD
              </span>
            )}
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-ink mb-2">Mô tả công việc</h3>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed">{job.description || 'Chưa cập nhật'}</p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-ink mb-2">Yêu cầu ứng viên</h3>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed">{job.requirements || 'Chưa cập nhật'}</p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-ink mb-2">Quyền lợi</h3>
              <p className="text-slate-700 whitespace-pre-line leading-relaxed">{job.benefits || 'Chưa cập nhật'}</p>
            </div>
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <div className="card p-6">
          <h3 className="text-xl font-bold text-ink mb-4">Nộp hồ sơ ứng tuyển</h3>

          {message.text && (
            <div
              className={`mb-4 rounded-xl border p-3 text-sm font-medium ${
                message.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {message.text}
            </div>
          )}

          <form onSubmit={handleApply} className="space-y-4">
            <div>
              <label className="label">Thư giới thiệu (Cover Letter)</label>
              <textarea
                rows={4}
                className="input resize-none"
                placeholder="Nêu lý do bạn phù hợp với vị trí này..."
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary w-full py-3" disabled={applying}>
              {applying ? 'Đang gửi hồ sơ...' : 'Ứng tuyển ngay'}
            </button>
          </form>
        </div>
      </aside>
    </div>
  )
}