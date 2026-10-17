import { CheckCircle2, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import adminApi from '../../services/adminApi'

export default function AdminJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchJobs()
  }, [])

  async function fetchJobs() {
    try {
      setLoading(true)
      const data = await adminApi.getJobs(0, 50)
      setJobs(data?.content || [])
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể tải danh sách tin tuyển dụng.',
      })
    } finally {      setLoading(false)
    }
  }

  const handleApprove = async (id) => {
    try {
      await adminApi.approveJob(id)
      setMessage({ type: 'success', text: 'Đã phê duyệt tin tuyển dụng thành công.' })
      fetchJobs()
    } catch (err) {      setMessage({ type: 'error', text: 'Không thể phê duyệt tin này.' })
    }
  }

  const handleReject = async (id) => {
    const reason = prompt('Nhập lý do từ chối tin tuyển dụng này:')
    if (!reason) return
    try {
      await adminApi.rejectJob(id, reason)
      setMessage({ type: 'success', text: 'Đã từ chối bài đăng tuyển dụng.' })
      fetchJobs()
    } catch (err) {      setMessage({ type: 'error', text: 'Không thể từ chối tin này.' })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Kiểm duyệt Tin tuyển dụng"
        description="Thẩm định bài đăng tuyển dụng từ các doanh nghiệp trước khi hiển thị công khai."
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

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Đang tải danh sách bài đăng từ Database...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b text-slate-700 font-semibold">
                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">Tiêu đề bài đăng</th>
                  <th className="p-4">Doanh nghiệp</th>
                  <th className="p-4">Địa điểm</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {jobs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-6 text-center text-slate-500">
                      Chưa có tin tuyển dụng nào trong cơ sở dữ liệu.
                    </td>
                  </tr>
                ) : (
                  jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="p-4 font-medium">{job.id}</td>
                      <td className="p-4 font-semibold text-ink">{job.title}</td>
                      <td className="p-4">{job.company?.name || '—'}</td>
                      <td className="p-4">{job.location || '—'}</td>
                      <td className="p-4">
                        <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
                          {job.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => handleApprove(job.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        >
                          <CheckCircle2 size={14} /> Duyệt
                        </button>
                        <button
                          onClick={() => handleReject(job.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle size={14} /> Từ chối
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}